/**
 * 「半分ずつの顔」 (/tools/kao-hanbun/): two people who live apart each press half of a face once a day.
 * The whole notebook travels in the link they send each other, so it needs no server and survives another browser.
 */
export type Side = 'a' | 'b';
export interface Kind {
  id: string;
  say: string;
  /** What lies outside the disc or on it in the colour of the half. */
  ink: string;
  /** What is left open in the disc: the ground shows through. */
  gap: string;
}
const dot = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const line = (d: string, w = 7) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flat = (d: string) => `<path d="${d}"/>`;

/** Left halves of a face in 200 × 200, centre 100. Every mouth meets the middle at a height of about 138, so that any two make one. */
export const KINDS: readonly Kind[] = [
  { id: 'a', say: 'とくになし', ink: '', gap: dot(60, 92, 8) + line('M101 138H74') },
  { id: 'b', say: 'よくねた', ink: flat('M20 46L4 14L38 26L36 -4L64 14Z'), gap: line('M44 96q15 -18 30 0') + line('M101 146Q80 146 68 128') },
  { id: 'c', say: 'ねむい', ink: '', gap: flat('M42 90h38a19 15 0 0 1 -38 0Z') + line('M38 90h46', 5) + flat('M101 118Q84 120 84 140T101 162Z') },
  { id: 'd', say: '食べすぎた', ink: dot(12, 134, 30), gap: dot(62, 84, 14) + line('M101 138q-6 -9 -14 -3') + dot(68, 152, 3.5) + dot(56, 142, 3) + dot(74, 164, 3) + line('M30 122q-10 12 0 26', 5) },
  { id: 'e', say: 'よく歩いた', ink: '', gap: dot(62, 96, 8) + flat('M101 126H64Q70 162 101 162Z') + flat('M24 82q-12 20 0 24q12 -4 0 -24Z') + line('M46 74l26 5', 6) },
  { id: 'f', say: 'さむかった', ink: '', gap: line('M46 82l24 12l-24 12') + line('M101 138l-8 -7l-9 11l-9 -11l-9 9', 6) + line('M22 160Q56 180 101 180', 6) + line('M58 176v18M76 180v18', 5) },
  { id: 'g', say: 'かぜぎみ', ink: '', gap: line('M46 86q14 10 28 2') + flat('M101 110Q76 110 52 122V150Q70 176 101 176Z') + line('M52 126L6 104M54 154L14 156', 5) },
  { id: 'h', say: 'いいことあり', ink: '', gap: flat('M60 68q4 18 20 22q-16 4 -20 22q-4 -18 -20 -22q16 -4 20 -22Z') + flat('M101 126H56Q62 168 101 168Z') },
  { id: 'i', say: 'つかれた', ink: '', gap: line('M42 84q16 14 34 4') + line('M48 106q12 8 24 2', 4) + line('M101 142Q82 134 70 154') },
  { id: 'j', say: '声がききたい', ink: line('M0 52Q-16 100 0 148', 24), gap: line('M20 62Q8 100 20 138', 6) + dot(66, 88, 13) + flat('M101 128Q90 128 90 139T101 150Z') },
  { id: 'k', say: 'よく笑った', ink: '', gap: line('M46 78l28 13l-28 13') + flat('M101 118H54Q56 176 101 176Z') + flat('M30 112q-12 18 0 22q12 -4 0 -22Z') },
  { id: 'l', say: '風呂あがり', ink: flat('M101 -14H58Q44 -14 44 0V24H101Z') + line('M12 26q-9 -10 0 -20t0 -20', 5), gap: line('M50 24H101', 6) + line('M44 92q15 13 30 0') + line('M101 142Q86 142 76 130') + line('M36 116l-6 9M48 118l-6 9', 4) },
];
export const kindOf = (id: string | undefined): Kind | undefined => KINDS.find((k) => k.id === id);
/** One half as the inside of an `<svg viewBox="-20 -24 240 230">`; `b` is the same drawing turned over. */
export function halfSvg(kind: Kind, side: Side, name: string): string {
  const turn = side === 'b' ? ' transform="matrix(-1 0 0 1 200 0)"' : '';
  return `<g${turn}><mask id="${name}" maskUnits="userSpaceOnUse" x="-40" y="-40" width="141" height="260"><rect x="-40" y="-40" width="141" height="260" fill="#fff"/><g fill="#000" color="#000">${kind.gap}</g></mask>`
    + `<g mask="url(#${name})" fill="currentColor">${kind.ink}<path d="M100.500 0A100 100 0 0 0 100.500 200Z"/></g></g>`;
}
export const EMPTY_HALF = { a: 'M97 3A97 97 0 0 0 97 197Z', b: 'M103 3A97 97 0 0 1 103 197Z' } as const;

export interface Pair { a?: string; b?: string }
export interface Book {
  id: string;
  /** Which half is pressed in this browser. */
  me: Side;
  /** By day, counted from 1 January 1970 in Japan. */
  days: Record<number, Pair>;
}
export const other = (s: Side): Side => (s === 'a' ? 'b' : 'a');
export const dayNo = (now: number): number => Math.floor((now + 9 * 3_600_000) / 86_400_000);
export const dayWords = (n: number): string => {
  const d = new Date(n * 86_400_000);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
};
/** The first day this could be used, 1 December 2026. */
const FIRST = 20_788;
/** So many days go into a link; the browser keeps more. */
export const LINK_DAYS = 62;
const KEEP_DAYS = 400;
const ID = /^[a-z0-9]{4}$/;
const letter = (v: unknown): string | undefined => (typeof v === 'string' ? kindOf(v)?.id : undefined);
const daysOf = (b: Pick<Book, 'days'>): number[] => Object.keys(b.days).map(Number).filter((n) => b.days[n]!.a || b.days[n]!.b).sort((x, y) => x - y);

export const newId = (rand: () => number = Math.random): string => Array.from({ length: 4 }, () => Math.floor(rand() * 36).toString(36)).join('');

/** `#k=<id>.<who sends>.<first day>.<two letters a day>`: a day and a letter, never a word or a name. */
export function hashOf(b: Book): string {
  const all = daysOf(b);
  const last = all.at(-1);
  if (last === undefined) return '';
  const first = Math.max(all[0]!, last - LINK_DAYS + 1);
  let s = '';
  for (let n = first; n <= last; n++) s += (b.days[n]?.a ?? '-') + (b.days[n]?.b ?? '-');
  return `#k=${b.id}.${b.me}.${first.toString(36)}.${s}`;
}
/** A book that came by link, seen from whoever opens it: the half that did not send it. */
export function readHash(hash: string, today: number): Book | undefined {
  const m = /^#k=([a-z0-9]{4})\.([ab])\.([a-z0-9]{3,4})\.((?:[a-z-]{2})+)$/.exec(hash);
  if (!m || m[4]!.length > LINK_DAYS * 2) return undefined;
  const first = parseInt(m[3]!, 36);
  const days: Record<number, Pair> = {};
  for (let i = 0; i < m[4]!.length; i += 2) {
    const n = first + i / 2;
    const [a, b] = [letter(m[4]![i]), letter(m[4]![i + 1])];
    // A clock that runs a little ahead may already be in tomorrow.
    if (n < FIRST || n > today + 1 || !(a || b)) continue;
    days[n] = { ...(a && { a }), ...(b && { b }) };
  }
  return Object.keys(days).length ? { id: m[1]!, me: other(m[2] as Side), days } : undefined;
}
/** What came joins what is here: one's own half stays as this browser has it, the other's as it came. */
export function merge(here: Book | undefined, came: Book): Book {
  if (!here) return came;
  const [me, you] = [here.me, other(here.me)];
  const days: Record<number, Pair> = {};
  for (const n of new Set([...daysOf(here), ...daysOf(came)])) {
    const mine = here.days[n]?.[me] ?? came.days[n]?.[me];
    const theirs = came.days[n]?.[you] ?? here.days[n]?.[you];
    days[n] = { ...(mine && { [me]: mine }), ...(theirs && { [you]: theirs }) };
  }
  return { ...here, days };
}
/** The day whose half is to be pressed: the newest of the last three on which only the other has pressed, else today. */
export function dayToPress(b: Book, today: number): number {
  for (let n = today + 1; n > today - 3; n--) if (b.days[n]?.[other(b.me)] && !b.days[n]?.[b.me]) return n;
  return today;
}
export const press = (b: Book, n: number, id: string): Book => ({ ...b, days: { ...b.days, [n]: { ...b.days[n], [b.me]: id } } });
export const isWhole = (p: Pair | undefined): boolean => !!(p?.a && p.b);
export const wholeDays = (b: Book): number => daysOf(b).filter((n) => isWhole(b.days[n])).length;
/** From the first day to today, the days nobody pressed too: they stay open and nobody says anything about them. */
export function sheet(b: Book, today: number): number[] {
  const first = daysOf(b)[0];
  if (first === undefined) return [];
  const last = Math.max(today, daysOf(b).at(-1)!);
  return Array.from({ length: Math.min(LINK_DAYS, last - first + 1) }, (_, i) => last - i).reverse();
}

export const BOOKS_KEY = 'tool:kao-hanbun:books';
const BOOKS_MOST = 8;
/** The books of this browser, the one used last in front. */
export function parseBooks(raw: string | null | undefined): Book[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.flatMap((x: Partial<Book> | null): Book[] => {
      if (!x || typeof x.id !== 'string' || !ID.test(x.id) || (x.me !== 'a' && x.me !== 'b') || typeof x.days !== 'object' || !x.days) return [];
      const days: Record<number, Pair> = {};
      for (const [k, p] of Object.entries(x.days).slice(-KEEP_DAYS)) {
        const [a, b] = [letter(p?.a), letter(p?.b)];
        if (/^\d{5}$/.test(k) && (a || b)) days[Number(k)] = { ...(a && { a }), ...(b && { b }) };
      }
      return [{ id: x.id, me: x.me, days }];
    }).slice(0, BOOKS_MOST);
  } catch {
    return [];
  }
}
export const putBook = (list: readonly Book[], b: Book): Book[] => [b, ...list.filter((x) => x.id !== b.id)].slice(0, BOOKS_MOST);

/** The words that go with the link: a question at the end, and never what the other half would have to know. */
export function sendWords(b: Book, n: number, today: number): string {
  const p = b.days[n];
  const mine = kindOf(p?.[b.me])?.say ?? KINDS[0]!.say;
  const when = n === today ? 'きょう' : dayWords(n);
  return isWhole(p) ? `こっちは「${mine}」。${when}の顔、そろったけど見る？` : `${when}は「${mine}」。わたしの顔を半分だけ送ります。残りの半分は、そっちの番でいい？`;
}

/** For 「おかえりなさい」: half a face of the last three days that waits for this browser, or today's not yet begun by either. */
export function waiting(raw: string | null | undefined, now: number): { id: string; line: string; more: string } | undefined {
  const today = dayNo(now);
  for (const b of parseBooks(raw)) {
    const last = daysOf(b).at(-1);
    if (last === undefined || last < today - 7) continue;
    const n = dayToPress(b, today);
    if (b.days[n]?.[b.me]) continue;
    const half = !!b.days[n]?.[other(b.me)];
    return { id: b.id, line: half ? '相手の半分が待っています' : 'きょうの顔はまだ空いています', more: half ? `${dayWords(n)}の顔` : wholeDays(b) ? `そろった顔は${wholeDays(b)}つ` : '半分を押して送る' };
  }
  return undefined;
}
