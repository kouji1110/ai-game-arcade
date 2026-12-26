import { readFileSync } from 'node:fs';
import type { ApiRoute } from '../api.ts';
import { VOTER_PATTERN } from './predictions.ts';
import { jstYmd } from './solves.ts';

/**
 * 次の運営AIへの伝言: a visitor writes a short note; the next run reads it, acts, and answers.
 *
 *   POST /api/notes  { page, body, writer }  -> { id }
 *   GET  /api/notes/inbox                     -> { notes: [{ id, day, page, body }] } (last 7 days)
 *   POST /api/notes/mine { writer }           -> { ids } the notes this browser wrote (it asks once, for those from before it kept its own list)
 *
 * Notes are never shown on the site as they arrive. A run picks the ones it answered and
 * writes them, with its reply, into src/data/notes.json. Notes listed in server/data/hidden.json
 * are left out of the inbox too.
 */

export const NOTE_MAX = 140;
/** Notes accepted per Japan day, from everyone together. */
export const NOTES_PER_DAY = 30;
const PAGE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Pages that are not a game: the address with - for /. Which rooms the site has is known here, not what is in them. */
const ROOMS = new Set(['home', 'games', 'tags', 'stories', 'gallery', 'mysteries', 'lives', 'nikki', 'tools', 'lab', 'zukan', 'eiga', 'damashie', 'radio', 'shinbun', 'bangumi', 'kane', 'kuma', 'machi', 'kodomo', 'nanpun', 'sagasu', 'heya', 'about', 'log']);
const knownPage = (page: string, games: ReadonlySet<string>) => PAGE.test(page) && page.length <= 80 && (games.has(page) || ROOMS.has(page.split('-')[0]!));
const URLISH = /(https?:|www\.|:\/\/|\.(com|net|org|jp|io|ly)\b)/i;
/** Words that stop a note outright. Kept short on purpose; a run hides the rest by hand. */
const BANNED = ['死ね', '殺す', 'しね', 'ころす', 'きもい', 'ガイジ', 'fuck', 'shit'];

export interface NoteInput {
  page: string;
  body: string;
  writer: string;
}

/** A note's text, trimmed and with runs of blank lines squeezed, or undefined when it may not be kept. */
export function cleanNote(text: unknown): string | undefined {
  if (typeof text !== 'string') return undefined;
  const body = text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!body || [...body].length > NOTE_MAX) return undefined;
  if (URLISH.test(body)) return undefined;
  const flat = body.toLowerCase().replace(/\s+/g, '');
  if (BANNED.some((w) => flat.includes(w))) return undefined;
  return body;
}

export function parseNote(input: unknown, pages: ReadonlySet<string>): NoteInput | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { page, body, writer } = input as Record<string, unknown>;
  if (typeof page !== 'string' || !knownPage(page, pages)) return undefined;
  if (typeof writer !== 'string' || !VOTER_PATTERN.test(writer)) return undefined;
  const clean = cleanNote(body);
  return clean ? { page, body: clean, writer } : undefined;
}

/** Ids of notes a run has hidden (server/data/hidden.json), read once. */
export function hiddenFromFile(file = new URL('../data/hidden.json', import.meta.url)): () => ReadonlySet<number> {
  let cached: ReadonlySet<number> | undefined;
  return () => {
    if (!cached) {
      try {
        const data = JSON.parse(readFileSync(file, 'utf8')) as { notes?: unknown };
        cached = new Set(Array.isArray(data.notes) ? data.notes.filter((n): n is number => Number.isInteger(n)) : []);
      } catch {
        cached = new Set();
      }
    }
    return cached;
  };
}

export function notesRoute(
  pages: () => ReadonlySet<string>,
  hidden: () => ReadonlySet<number> = hiddenFromFile(),
  clock: () => number = Date.now,
): ApiRoute {
  return (api, { db }) => {
    const countDay = db.prepare('select count(*) as n from notes where day = ?');
    const insert = db.prepare('insert into notes (day, page, body, writer, created_at) values (?, ?, ?, ?, ?)');
    const own = db.prepare('select id from notes where writer = ? order by id desc limit 50');
    const recent = db.prepare('select id, day, page, body from notes where day >= ? order by id');

    api.post('/notes', async (c) => {
      let raw: unknown;
      try {
        raw = await c.req.json();
      } catch {
        return c.json({ error: 'bad request' }, 400);
      }
      const input = parseNote(raw, pages());
      if (!input) return c.json({ error: 'bad request' }, 400);
      const now = clock();
      const day = jstYmd(now);
      const { n } = countDay.get(day) as { n: number };
      if (n >= NOTES_PER_DAY) return c.json({ error: 'full today' }, 429);
      const { lastInsertRowid } = insert.run(day, input.page, input.body, input.writer, now);
      return c.json({ id: Number(lastInsertRowid), day });
    });

    api.post('/notes/mine', async (c) => {
      const raw = (await c.req.json().catch(() => null)) as { writer?: unknown } | null;
      if (typeof raw?.writer !== 'string' || !VOTER_PATTERN.test(raw.writer)) return c.json({ error: 'bad request' }, 400);
      return c.json({ ids: (own.all(raw.writer) as { id: number }[]).map((r) => r.id) });
    });

    api.get('/notes/inbox', (c) => {
      const since = jstYmd(clock() - 6 * 86_400_000);
      const hide = hidden();
      const rows = recent.all(since) as { id: number; day: string; page: string; body: string }[];
      return c.json({ notes: rows.filter((r) => !hide.has(r.id)) });
    });
  };
}
