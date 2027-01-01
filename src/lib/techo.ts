/**
 * 「とくになし、2冊め」: the second blood-pressure notebook, written day by day in Japan's real time.
 * The build writes what has been written by then; the page adds the rest at its minute (src/scripts/techo.ts). How it looks: src/lib/techo-html.ts.
 * Two lines go down the middle as in the first one (src/lib/ketsuatsu.ts); whoever else writes stands on a slip across them.
 */
import { TECHO_START, TECHO_TEXT } from './techo-days';

export type Hand = 'he' | 'she' | 'guest' | 'call' | 'clinic';
export interface Line { at: number; time: string; hand: Hand; name?: string; upper?: number; lower?: number; words: string }
export interface TechoDay { key: string; month: number; day: number; week: string; lines: Line[] }

const HANDS: Record<string, Hand> = { 夫: 'he', 妻: 'she', 客: 'guest', 電: 'call', 医: 'clinic' };
const DAY = 86_400_000;
/** Midnight in Japan at which a day begins. */
export const dayStart = (key: string): number => Date.parse(`${key}T00:00:00+09:00`);
export const jstDay = (now: number): string => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);

export function parseTecho(text: string = TECHO_TEXT, start: string = TECHO_START): TechoDay[] {
  let year = Number(start.slice(0, 4));
  let before = 0;
  return text.trim().split(/\n\s*\n/).map((block) => {
    const [head = '', ...rest] = block.split('\n').map((l) => l.trim());
    const h = /^(\d+)\/(\d+) ([月火水木金土日])$/.exec(head);
    if (!h) throw new Error(`what day is this: ${head}`);
    const month = Number(h[1]);
    if (month < before) year++;
    before = month;
    const key = `${year}-${h[1]!.padStart(2, '0')}-${h[2]!.padStart(2, '0')}`;
    const lines = rest.map((row): Line => {
      const m = /^([夫妻客電医])(?: ([^\s\d]+))? (\d+):(\d\d)(?: (\d{2,3})\/(\d{2,3}))? (.+)$/.exec(row);
      if (!m) throw new Error(`what is this line: ${row}`);
      return {
        at: dayStart(key) + (Number(m[3]) * 60 + Number(m[4])) * 60_000,
        time: `${m[3]}:${m[4]}`,
        hand: HANDS[m[1]!]!,
        ...(m[2] ? { name: m[2] } : {}),
        ...(m[5] ? { upper: Number(m[5]), lower: Number(m[6]) } : {}),
        words: m[7]!,
      };
    });
    return { key, month, day: Number(h[2]), week: h[3]!, lines };
  });
}

/** Everything written by `now`: days that have begun, with the lines whose minute has come. */
export const writtenBy = <D extends { key: string; lines: readonly { at: number }[] }>(days: readonly D[], now: number): D[] =>
  days.filter((d) => dayStart(d.key) <= now).map((d) => ({ ...d, lines: d.lines.filter((l) => l.at <= now) }));
/** The minute at which the next line comes, or undefined when the notebook is full. */
export const nextLine = (days: readonly { lines: readonly { at: number }[] }[], now: number): number | undefined => {
  const ahead = days.flatMap((d) => d.lines.map((l) => l.at)).filter((at) => at > now);
  return ahead.length ? Math.min(...ahead) : undefined;
};

/** What this browser keeps: the last day that was opened, and the lines the reader wrote. */
export interface Mine { read: string; mine: Record<string, string> }
export const WORDS_MOST = 24;
export function parseMine(raw: string | null | undefined): Mine {
  try {
    const kept = JSON.parse(raw ?? 'null') as Partial<Mine> | null;
    const mine = Object.entries(kept?.mine ?? {}).filter((e): e is [string, string] => /^\d{4}-\d\d-\d\d$/.test(e[0]) && typeof e[1] === 'string');
    return { read: typeof kept?.read === 'string' ? kept.read : '', mine: Object.fromEntries(mine.map(([k, w]) => [k, [...w].slice(0, WORDS_MOST).join('')])) };
  } catch {
    return { read: '', mine: {} };
  }
}

/** Letters of one hand, for scripts/ketsuatsu-fonts.mjs. */
export function techoLetters(hand: 'he' | 'she' | 'michiko' | 'riku'): string {
  const whose = (l: Line) => (l.hand === 'call' ? 'he' : l.hand === 'guest' ? (l.name === 'りく' ? 'riku' : 'michiko') : l.hand);
  const all = parseTecho().flatMap((d) => d.lines).filter((l) => whose(l) === hand);
  return [...new Set(`${all.map((l) => l.words).join('')}0123456789/大谷昭ふみ夫妻美智子りくの電話`)].filter((c) => c.trim()).toSorted().join('');
}

/** 「おかえりなさい」: for somebody who has opened the notebook and has not seen what was written since. */
export function techoRow(raw: string | null, now: number): { line: string; more: string; day: string } | undefined {
  const { read } = parseMine(raw);
  const out = writtenBy(parseTecho(), now).filter((d) => d.lines.some((l) => l.upper));
  const last = out.at(-1);
  if (!read || !last || last.key <= read) return undefined;
  const who = last.lines.find((l) => l.hand === 'he') ?? last.lines.find((l) => l.upper)!;
  const missed = out.filter((d) => d.key > read).length;
  return { line: `${last.key === jstDay(now) ? 'けさ' : `${last.month}月${last.day}日`}の${who.hand === 'he' ? '夫' : '妻'}は${who.upper}/${who.lower}`, more: missed > 1 ? `まだ見ていない日が${missed}日ぶん` : '夫婦で1冊の血圧手帳', day: last.key };
}
/** The one line at the top of the home page: the newest number of the two, for somebody who has never seen the notebook. */
export function techoNews(now: number): { line: string; day: string } | undefined {
  const last = writtenBy(parseTecho(), now).findLast((d) => d.lines.some((l) => l.upper));
  const row = last?.lines.find((l) => l.upper);
  if (!last || !row) return undefined;
  const when = last.key !== jstDay(now) ? 'きのうは' : Number(row.time.split(':')[0]) < 12 ? 'けさは' : 'きょうは';
  return { line: `夫婦の血圧手帳、${when}${row.upper}/${row.lower}`, day: last.key };
}
/** The last day of the notebook is over. */
export const techoOver = (now: number): boolean => now >= dayStart(parseTecho().at(-1)!.key) + DAY;
