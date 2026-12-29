/**
 * 「半分ずつの顔」 (/tools/kao-hanbun/): people who live apart each press a piece of one face once a day: two a half each, three to five an eye or a mouth.
 * The whole notebook travels in the link they send each other, so it needs no server and survives another browser.
 */
export const SEATS = ['a', 'b', 'c', 'd', 'e'] as const;
/** Whose piece of the face it is. Two people have the halves a and b; three to five share it by `PARTS`. */
export type Seat = (typeof SEATS)[number];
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

/** Three: an eye each and the mouth. Four: the mouth in two. Five: somebody has to be the eye on the forehead. */
export const PARTS: Record<number, readonly string[]> = {
  2: ['左半分', '右半分'],
  3: ['左目', '右目', '口'],
  4: ['左目', '右目', '口の左', '口の右'],
  5: ['左目', '右目', '口の左', '口の右', 'おでこの目'],
};
export const MOST = 5;
/** Where a face shared by three or more is cut: under the eyes, and under the eye on the forehead. */
const [CUT, BROW] = [111, 56];
type Box = readonly [x: number, y: number, w: number, h: number];
function boxOf(seat: Seat, n: number): Box {
  const top = n === 5 ? BROW + 1.5 : -40;
  if (seat === 'e') return [-40, -40, 280, BROW + 38.5];
  if (seat === 'a') return [-40, top, 139, CUT - 1.5 - top];
  if (seat === 'b') return [101, top, 139, CUT - 1.5 - top];
  const low = CUT + 1.5;
  if (n === 3) return [-40, low, 280, 210 - low];
  return [seat === 'c' ? -40 : 101, low, 139, 210 - low];
}
const FLIP = 'matrix(-1 0 0 1 200 0)';
/** One piece of a face, inside the same `viewBox` as a half. Without a kind it is the open place. */
export function pieceSvg(kind: Kind | undefined, seat: Seat, n: number, name: string): string {
  if (n === 2) return kind ? halfSvg(kind, seat as Side, name) : `<path d="${EMPTY_HALF[seat as Side]}"/>`;
  const [x, y, w, h] = boxOf(seat, n);
  const low = seat === 'c' || seat === 'd';
  // The receiver at the ear goes past the cut, and belongs to the eye alone.
  const held = kind?.id === 'j' && seat !== 'e';
  const clip = `<clipPath id="${name}c"><rect x="${x}" y="${y}" width="${w}" height="${h}"/>${held && !low ? `<rect x="${seat === 'a' ? -40 : 199}" y="${CUT - 3}" width="41" height="99"/>` : ''}</clipPath>`;
  if (!kind) return `${clip}<g clip-path="url(#${name}c)"><circle cx="100" cy="100" r="97"/></g>`;
  const both = (inner: string) => `${inner}<g transform="${FLIP}">${inner}</g>`;
  // The eye on the forehead is the left eye of its kind, moved up between the other two.
  const gap = seat === 'e' ? `<clipPath id="${name}e"><rect x="34" y="62" width="58" height="50"/></clipPath><g transform="translate(37 -56)"><g clip-path="url(#${name}e)">${kind.gap}</g></g>` : both(kind.gap);
  return `${clip}<mask id="${name}" maskUnits="userSpaceOnUse" x="-40" y="-40" width="280" height="260"><rect x="-40" y="-40" width="280" height="260" fill="#fff"/><g fill="#000" color="#000">${gap}</g></mask>`
    + `<g clip-path="url(#${name}c)"><g mask="url(#${name})" fill="currentColor">${held && low ? '' : both(kind.ink)}<circle cx="100" cy="100" r="100"/></g></g>`;
}
/** The part of the drawing a button shows. */
export function viewOf(seat: Seat, n: number): string {
  if (n === 2) return seat === 'a' ? '-24 -26 128 234' : '96 -26 128 234';
  if (seat === 'e') return '20 -26 160 88';
  if (seat === 'a' || seat === 'b') return `${seat === 'a' ? -24 : 96} ${n === 5 ? 44 : -26} 128 ${n === 5 ? 72 : 142}`;
  return n === 3 ? '-24 106 248 106' : `${seat === 'c' ? -24 : 96} 106 128 106`;
}

export type Pair = Partial<Record<Seat, string>>;
export interface Book {
  id: string;
  /** How many share the face, when more than two. */
  n?: number;
  /** Which piece is pressed in this browser. */
  me: Seat;
  /** By day, counted from 1 January 1970 in Japan. */
  days: Record<number, Pair>;
}
export const sizeOf = (b: Pick<Book, 'n'>): number => b.n ?? 2;
export const seatsOf = (n: number): readonly Seat[] => SEATS.slice(0, n);
export const partOf = (seat: Seat, n: number): string => PARTS[n]![SEATS.indexOf(seat)]!;
export const other = (s: Seat): Side => (s === 'a' ? 'b' : 'a');
export const dayNo = (now: number): number => Math.floor((now + 9 * 3_600_000) / 86_400_000);
export const dayWords = (n: number): string => {
  const d = new Date(n * 86_400_000);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
};
/** The first day this could be used, 1 December 2026. */
const FIRST = 20_788;
/** So many days go into a link; the browser keeps more. */
export const LINK_DAYS = 62;
/** The more people, the fewer days: the link stays as long as it was. */
export const linkDays = (n: number): number => Math.floor((LINK_DAYS * 2) / n);
const KEEP_DAYS = 400;
const ID = /^[a-z0-9]{4}$/;
const letter = (v: unknown): string | undefined => (typeof v === 'string' ? kindOf(v)?.id : undefined);
const daysOf = (b: Pick<Book, 'days'>): number[] => Object.keys(b.days).map(Number).filter((n) => SEATS.some((s) => b.days[n]![s])).sort((x, y) => x - y);

export const newId = (rand: () => number = Math.random): string => Array.from({ length: 4 }, () => Math.floor(rand() * 36).toString(36)).join('');

/** What is known letters, seat by seat; nothing else comes in. */
function pairOf(get: (s: Seat) => unknown, n: number): Pair | undefined {
  const p: Pair = {};
  for (const s of seatsOf(n)) {
    const v = letter(get(s));
    if (v) p[s] = v;
  }
  return Object.keys(p).length ? p : undefined;
}

/**
 * `#k=<id>.<who sends>.<first day>.<two letters a day>` for two, `#g=<id>.<how many>.<who sends>.<first day>.<letters>` for more:
 * a day and a letter, never a word or a name.
 */
export function hashOf(b: Book): string {
  const all = daysOf(b);
  const last = all.at(-1);
  if (last === undefined) return '';
  const n = sizeOf(b);
  const first = Math.max(all[0]!, last - linkDays(n) + 1);
  let s = '';
  for (let d = first; d <= last; d++) for (const seat of seatsOf(n)) s += b.days[d]?.[seat] ?? '-';
  return n === 2 ? `#k=${b.id}.${b.me}.${first.toString(36)}.${s}` : `#g=${b.id}.${n}.${b.me}.${first.toString(36)}.${s}`;
}
/** What came by a link: the book as whoever opens it has it, and who sent it. */
export interface Came { book: Book; from: Seat }
export function readLink(hash: string, today: number): Came | undefined {
  const m = /^#(?:k=([a-z0-9]{4})|g=([a-z0-9]{4})\.([3-5]))\.([a-e])\.([a-z0-9]{3,4})\.([a-z-]+)$/.exec(hash);
  if (!m) return undefined;
  const n = m[3] ? Number(m[3]) : 2;
  const from = m[4] as Seat;
  const text = m[6]!;
  if (!seatsOf(n).includes(from) || text.length % n || text.length > linkDays(n) * n) return undefined;
  const first = parseInt(m[5]!, 36);
  const days: Record<number, Pair> = {};
  for (let i = 0; i < text.length; i += n) {
    const d = first + i / n;
    const p = pairOf((s) => text[i + SEATS.indexOf(s)], n);
    // A clock that runs a little ahead may already be in tomorrow.
    if (d < FIRST || d > today + 1 || !p) continue;
    days[d] = p;
  }
  if (!Object.keys(days).length) return undefined;
  const base = { id: m[1] ?? m[2]!, ...(n > 2 && { n }), days };
  return { from, book: { ...base, me: n === 2 ? other(from) : (openSeats(base)[0] ?? 'a') } };
}
/** Seats nobody has pressed on any day yet. */
export function openSeats(b: Pick<Book, 'n' | 'days'>): Seat[] {
  return seatsOf(sizeOf(b)).filter((s) => !Object.values(b.days).some((p) => p[s]));
}
/** What came joins what is here: one's own piece stays as this browser has it, the sender's as it came, and what others pressed fills what is open. */
export function merge(here: Book | undefined, came: Came): Book {
  if (!here) return came.book;
  const days: Record<number, Pair> = {};
  for (const d of new Set([...daysOf(here), ...daysOf(came.book)])) {
    const [h, c] = [here.days[d], came.book.days[d]];
    const p = pairOf((s) => (s === came.from && s !== here.me ? c?.[s] ?? h?.[s] : h?.[s] ?? c?.[s]), sizeOf(here));
    if (p) days[d] = p;
  }
  return { ...here, days };
}
/** In a group two may have taken the same piece at the same time: the link was sent from my place and says something else. */
export function clash(here: Book | undefined, came: Came): boolean {
  if (!here || sizeOf(here) === 2 || came.from !== here.me) return false;
  return Object.entries(came.book.days).some(([d, p]) => p[here.me] && here.days[Number(d)]?.[here.me] !== p[here.me]);
}
/** I go to another piece with all I pressed; the old one belongs to whoever sent the link. */
export function moveTo(b: Book, seat: Seat, came?: Came): Book {
  const days: Record<number, Pair> = {};
  for (const d of new Set([...daysOf(b), ...(came ? daysOf(came.book) : [])])) {
    const p = pairOf((s) => (s === seat ? b.days[d]?.[b.me] : s === b.me ? came?.book.days[d]?.[s] : b.days[d]?.[s]), sizeOf(b));
    if (p) days[d] = p;
  }
  return { ...b, me: seat, days };
}
/** The day whose piece is to be pressed: the newest of the last three on which only others have pressed, else today. */
export function dayToPress(b: Book, today: number): number {
  for (let d = today + 1; d > today - 3; d--) if (seatsOf(sizeOf(b)).some((s) => s !== b.me && b.days[d]?.[s]) && !b.days[d]?.[b.me]) return d;
  return today;
}
export const press = (b: Book, n: number, id: string): Book => ({ ...b, days: { ...b.days, [n]: { ...b.days[n], [b.me]: id } } });
export const isWhole = (p: Pair | undefined, n = 2): boolean => seatsOf(n).every((s) => p?.[s]);
export const wholeDays = (b: Book): number => daysOf(b).filter((n) => isWhole(b.days[n], sizeOf(b))).length;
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
      if (!x || typeof x.id !== 'string' || !ID.test(x.id) || typeof x.days !== 'object' || !x.days) return [];
      const n = x.n === undefined ? 2 : x.n;
      if (!Number.isInteger(n) || n < 2 || n > MOST || !x.me || !seatsOf(n).includes(x.me)) return [];
      const days: Record<number, Pair> = {};
      for (const [k, v] of Object.entries(x.days).slice(-KEEP_DAYS)) {
        const p = pairOf((s) => (v as Pair | null)?.[s], n);
        if (/^\d{5}$/.test(k) && p) days[Number(k)] = p;
      }
      return [{ id: x.id, ...(n > 2 && { n }), me: x.me, days }];
    }).slice(0, BOOKS_MOST);
  } catch {
    return [];
  }
}
export const putBook = (list: readonly Book[], b: Book): Book[] => [b, ...list.filter((x) => x.id !== b.id)].slice(0, BOOKS_MOST);

/** The words that go with the link: never what the other half would have to know. */
export function sendWords(b: Book, n: number, today: number): string {
  const p = b.days[n];
  const mine = kindOf(p?.[b.me])?.say ?? KINDS[0]!.say;
  const when = n === today ? 'きょう' : dayWords(n);
  const size = sizeOf(b);
  if (size > 2) {
    const part = partOf(b.me, size);
    if (isWhole(p, size)) return `こっちの${part}は「${mine}」。${when}の顔、${size}人ぶんそろったよ。`;
    const open = seatsOf(size).filter((s) => !p?.[s]).map((s) => partOf(s, size));
    return `${when}の${part}は「${mine}」。${size}人で1つの顔にするから、${open.join('・')}をだれか押して。`;
  }
  return isWhole(p) ? `こっちは「${mine}」。${when}の顔、そろったよ。` : `${when}は「${mine}」。顔を半分だけ送るから、残りの半分はそっちで。`;
}

/** For 「おかえりなさい」: half a face of the last three days that waits for this browser, or today's not yet begun by either. */
export function waiting(raw: string | null | undefined, now: number): { id: string; line: string; more: string } | undefined {
  const today = dayNo(now);
  for (const b of parseBooks(raw)) {
    const last = daysOf(b).at(-1);
    if (last === undefined || last < today - 7) continue;
    const n = dayToPress(b, today);
    if (b.days[n]?.[b.me]) continue;
    const half = seatsOf(sizeOf(b)).some((s) => b.days[n]?.[s]);
    return { id: b.id, line: half ? (sizeOf(b) > 2 ? `あなたの${partOf(b.me, sizeOf(b))}を待っています` : '相手の半分が待っています') : 'きょうの顔はまだ空いています', more: half ? `${dayWords(n)}の顔` : wholeDays(b) ? `そろった顔は${wholeDays(b)}つ` : sizeOf(b) > 2 ? '押して送る' : '半分を押して送る' };
  }
  return undefined;
}
