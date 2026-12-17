import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ApiRoute } from '../api.ts';
import { jstYmd } from './solves.ts';

/**
 * いま同じゲームを開いている人: who else has the same game page open right now, and small
 * signals between them (合図 — a knock, and the knock sent back; "someone just finished").
 *
 *   POST /api/here { slug, id, kind?, after? } -> { others, events: [{ n, kind }], last }
 *
 * `id` is a random string a page makes when it opens; it is not stored in the browser, so a
 * reload is a new visitor. Everything lives in memory only and disappears with each deploy;
 * nothing is written to the database. A page calls this every few seconds while it is visible
 * (`kind` omitted = "still here"), and once with `kind: "leave"` when it goes away.
 *
 * The one thing kept: how many knocks were sent and sent back each Japan day (totals only),
 * for the home page's 「きのう返った合図」.
 *
 *   GET /api/here/signals?day=YYYY-MM-DD -> { day, knocks, replies }   (default: yesterday)
 */

export const HERE_ID = /^[a-z0-9]{8,40}$/;
export const HERE_KINDS = ['knock', 'reply', 'solve', 'round', 'leave'] as const;
export type HereKind = (typeof HERE_KINDS)[number];
export type SignalKind = Exclude<HereKind, 'leave'>;

/** A page that has not called for this long has gone. */
export const STAY_MS = 45_000;
/** Signals older than this are not handed out. */
const EVENT_MS = 60_000;
/** One visitor may knock (or knock back) once in this long. */
export const KNOCK_GAP_MS = 8_000;
const MAX_PEOPLE = 300;
const MAX_EVENTS = 40;

export interface HereInput {
  slug: string;
  id: string;
  kind?: HereKind;
  after: number;
}

export function parseHere(body: unknown, slugs: ReadonlySet<string>): HereInput | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const { slug, id, kind, after } = body as Record<string, unknown>;
  if (typeof slug !== 'string' || !slugs.has(slug)) return undefined;
  if (typeof id !== 'string' || !HERE_ID.test(id)) return undefined;
  if (kind !== undefined && !(HERE_KINDS as readonly unknown[]).includes(kind)) return undefined;
  const cursor = after === undefined ? 0 : after;
  if (typeof cursor !== 'number' || !Number.isSafeInteger(cursor) || cursor < 0) return undefined;
  return { slug, id, kind: kind as HereKind | undefined, after: cursor };
}

interface Room {
  people: Map<string, { seen: number; knocked: number }>;
  events: { n: number; at: number; from: string; kind: SignalKind }[];
}

export interface HereReply {
  /** People on the page besides the caller. */
  others: number;
  /** Signals from other people after `after`, oldest first. */
  events: { n: number; kind: SignalKind }[];
  /** The newest signal number; send it back as `after`. */
  last: number;
}

/** Called once for every knock or reply that was really passed on. */
export type OnSignal = (kind: 'knock' | 'reply', now: number) => void;

/** The rooms, one per game. Pure apart from the clock passed in. */
export function createRooms(onSignal?: OnSignal) {
  const rooms = new Map<string, Room>();
  // Starts above 0, so every reply's `last` is a real cursor and 0 always means "just came".
  let counter = 1;

  const sweep = (room: Room, now: number) => {
    for (const [id, p] of room.people) if (now - p.seen > STAY_MS) room.people.delete(id);
    while (room.events.length && (now - room.events[0].at > EVENT_MS || room.events.length > MAX_EVENTS)) room.events.shift();
  };

  return {
    call(input: HereInput, now: number): HereReply {
      let room = rooms.get(input.slug);
      if (!room) {
        room = { people: new Map(), events: [] };
        rooms.set(input.slug, room);
      }
      sweep(room, now);
      const { id, kind } = input;
      if (kind === 'leave') {
        room.people.delete(id);
      } else {
        const me = room.people.get(id) ?? { seen: now, knocked: -Infinity };
        me.seen = now;
        if (room.people.has(id) || room.people.size < MAX_PEOPLE) room.people.set(id, me);
        if (kind && room.people.has(id)) {
          const knock = kind === 'knock' || kind === 'reply';
          // Knocks only make sense with someone to hear them, and not as a flood.
          if (!knock || (room.people.size > 1 && now - me.knocked >= KNOCK_GAP_MS)) {
            if (knock) {
              me.knocked = now;
              onSignal?.(kind, now);
            }
            room.events.push({ n: ++counter, at: now, from: id, kind });
            sweep(room, now);
          }
        }
      }
      const others = Math.max(0, room.people.size - (room.people.has(id) ? 1 : 0));
      // A first call (after = 0) gets no old signals: they happened before this page came.
      const events = input.after > 0 ? room.events.filter((e) => e.n > input.after && e.from !== id).map(({ n, kind: k }) => ({ n, kind: k })) : [];
      if (!room.people.size && !room.events.length) rooms.delete(input.slug);
      return { others, events, last: counter };
    },
    size: () => rooms.size,
  };
}

/** Reads the published games the build writes to `game-slugs.json` (once; a deploy restarts the server). */
export function gameSlugsFromFile(staticRoot: string): () => ReadonlySet<string> {
  let cached: ReadonlySet<string> | undefined;
  return () => {
    if (!cached) {
      try {
        const data = JSON.parse(readFileSync(join(staticRoot, 'game-slugs.json'), 'utf8')) as { slugs?: unknown };
        cached = new Set(Array.isArray(data.slugs) ? data.slugs.filter((k): k is string => typeof k === 'string') : []);
      } catch {
        cached = new Set();
      }
    }
    return cached;
  };
}

export function hereRoute(slugs: () => ReadonlySet<string>, clock: () => number = Date.now): ApiRoute {
  return (api, { db }) => {
    const bump = db.prepare(
      'insert into here_signals (day, kind, n) values (?, ?, 1) on conflict (day, kind) do update set n = n + 1',
    );
    const read = db.prepare('select kind, n from here_signals where day = ?');
    const rooms = createRooms((kind, now) => {
      try {
        bump.run(jstYmd(now), kind);
      } catch {
        /* a full or read-only database only loses the count */
      }
    });
    api.get('/here/signals', (c) => {
      const asked = c.req.query('day') ?? '';
      const day = /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : jstYmd(clock() - 86_400_000);
      const rows = read.all(day) as { kind: string; n: number }[];
      const get = (k: string) => Number(rows.find((r) => r.kind === k)?.n ?? 0);
      return c.json({ day, knocks: get('knock'), replies: get('reply') });
    });
    api.post('/here', async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'bad request' }, 400);
      }
      const input = parseHere(body, slugs());
      if (!input) return c.json({ error: 'bad request' }, 400);
      return c.json(rooms.call(input, clock()));
    });
  };
}
