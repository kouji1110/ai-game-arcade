/**
 * A story in the job book of a builder (「六畳を半分に」): one `## <when>　<what>` a job, one paragraph a line,
 * `<注文|工事|覚え>: <words>`. The plan of the house beside each job is worked out from one list of parts, each with the
 * jobs it stands for; what a job adds is drawn in red. Two people keep the book, one after the other (`SECOND`):
 * their hands differ, and no page says so.
 */
export const HEADS = ['注文', '工事', '覚え'] as const;
export type Head = (typeof HEADS)[number];
export interface Job {
  when: string;
  what: string;
  lines: { head: Head; text: string }[];
}

export function parsePlans(body: string): Job[] {
  const jobs: Job[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^##\s+(\S+?)　(.+)$/.exec(block);
    if (head) {
      jobs.push({ when: head[1]!, what: head[2]!, lines: [] });
      continue;
    }
    const line = /^(注文|工事|覚え): (.+)$/.exec(block);
    if (!line || !jobs.length) throw new Error(`Not in the book: ${block.slice(0, 20)}`);
    jobs.at(-1)!.lines.push({ head: line[1] as Head, text: line[2]! });
  }
  return jobs;
}

/** The first job written by the second hand. */
export const SECOND = 10;
export const handOf = (job: number): 'first' | 'second' => (job < SECOND ? 'first' : 'second');

// ---------------------------------------------------------------- the house, in half ken (91 cm)

const CELL = 40;
const n = (v: number) => Math.round(v * CELL * 10) / 10;
type Hole = [from: number, to: number];
interface Wall {
  /** [x1, y1, x2, y2], upright or level. */
  at: [number, number, number, number];
  since: number;
  until?: number;
}
/** An opening in a wall: it cuts the wall and draws its own sign there. */
interface Opening {
  kind: 'door' | 'slide' | 'window' | 'hatch' | 'open';
  /** Which line of the grid, and from where to where on it. */
  line: ['x' | 'y', number];
  hole: Hole;
  since: number;
  until?: number;
  /** A door: the side its hinge is on, and the way it opens. */
  hinge?: 0 | 1;
  into?: 1 | -1;
}
interface Mark {
  since: number;
  until?: number;
  svg: string;
}

const WALLS: Wall[] = [
  { at: [3, 0, 12, 0], since: 0 }, { at: [12, 0, 12, 8], since: 0 }, { at: [3, 8, 12, 8], since: 0 },
  { at: [3, 0, 3, 2], since: 0, until: 9 }, { at: [3, 2, 3, 8], since: 0 },
  { at: [7, 0, 7, 3], since: 0 }, { at: [9, 0, 9, 3], since: 0 }, { at: [10, 0, 10, 3], since: 0 }, { at: [3, 3, 10, 3], since: 0 },
  { at: [3, 4, 12, 4], since: 0 }, { at: [6, 4, 6, 8], since: 0 }, { at: [10, 4, 10, 8], since: 0 }, { at: [10, 6, 12, 6], since: 0 },
  { at: [0, 0, 3, 0], since: 1 }, { at: [0, 0, 0, 4], since: 1 }, { at: [0, 4, 3, 4], since: 1 },
  { at: [0, 2, 3, 2], since: 2 },
];
const OPENINGS: Opening[] = [
  { kind: 'window', line: ['y', 0], hole: [3.7, 6.3], since: 0 },
  { kind: 'window', line: ['y', 0], hole: [7.4, 8.6], since: 0 }, { kind: 'window', line: ['y', 0], hole: [9.25, 9.75], since: 0 },
  { kind: 'slide', line: ['y', 0], hole: [10.3, 11.7], since: 0 },
  { kind: 'slide', line: ['y', 3], hole: [5.2, 6.7], since: 0 }, { kind: 'door', line: ['y', 3], hole: [7.6, 8.4], since: 0, into: -1, hinge: 0 },
  { kind: 'slide', line: ['y', 3], hole: [9.12, 9.88], since: 0 },
  { kind: 'slide', line: ['y', 4], hole: [3.8, 5.4], since: 0 }, { kind: 'slide', line: ['y', 4], hole: [7.1, 8.9], since: 0 },
  { kind: 'slide', line: ['x', 6], hole: [4.6, 7.4], since: 0 },
  { kind: 'slide', line: ['x', 10], hole: [4.2, 5.8], since: 0 }, { kind: 'slide', line: ['x', 10], hole: [6.4, 7.6], since: 0 },
  { kind: 'window', line: ['x', 12], hole: [6.6, 7.4], since: 0 },
  { kind: 'slide', line: ['y', 8], hole: [3.4, 5.7], since: 0 }, { kind: 'slide', line: ['y', 8], hole: [6.4, 9.6], since: 0 },
  // The children's room.
  { kind: 'door', line: ['x', 3], hole: [3.1, 3.9], since: 1, into: -1, hinge: 0 },
  { kind: 'window', line: ['y', 0], hole: [1.2, 2.4], since: 1 }, { kind: 'window', line: ['x', 0], hole: [2.5, 3.5], since: 1 },
  { kind: 'door', line: ['x', 3], hole: [1.15, 1.95], since: 2, until: 9, into: -1, hinge: 1 },
  { kind: 'door', line: ['y', 0], hole: [0.15, 0.95], since: 4, into: 1, hinge: 0 },
  { kind: 'hatch', line: ['x', 3], hole: [0.35, 0.75], since: 5, until: 6 },
  { kind: 'hatch', line: ['x', 3], hole: [0.08, 1.08], since: 6, until: 9 },
  { kind: 'door', line: ['y', 2], hole: [1.9, 2.7], since: 8, until: 12, into: 1, hinge: 0 },
];

const L = (x1: number, y1: number, x2: number, y2: number, cls = 'thin') => `<path class="${cls}" d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}"/>`;
const R = (x: number, y: number, w: number, h: number, cls = 'thin', r = 0) => `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}"/>`;
const C = (x: number, y: number, r: number, cls = 'thin') => `<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
/** A word; `tall` puts one letter under the other. */
const T = (x: number, y: number, word: string, size = 20, tall = false): string =>
  tall
    ? [...word].map((ch, i) => T(x, y + (i - (word.length - 1) / 2) * (size / CELL) * 1.15, ch, size)).join('')
    : `<text x="${n(x)}" y="${n(y) + size * 0.36}" font-size="${size}">${word}</text>`;
/** The mats of a room, each two by one: [x, y, lying?]. */
const mats = (list: [number, number, 0 | 1][]) => list.map(([x, y, flat]) => R(x, y, flat ? 2 : 1, flat ? 1 : 2, 'mat')).join('');

const EIGHT_LEFT: [number, number, 0 | 1][] = [[6, 4, 0], [6, 6, 1], [6, 7, 1], [7, 4, 0]];
const EIGHT_RIGHT: [number, number, 0 | 1][] = [[8, 4, 1], [8, 5, 1], [8, 6, 0], [9, 6, 0]];
/** A lamp and what it lights. */
const LAMP = C(0.55, -0.32, 0.13, 'lamp') + [-60, -30, 0, 30, 60].map((a) => {
  const [s, c] = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
  return L(0.55 + s * 0.24, -0.32 - c * 0.24, 0.55 + s * 0.44, -0.32 - c * 0.44);
}).join('');
/** The tree in the garden: nobody mentions it. */
const TREE = [0.16, 0.34, 0.5, 0.58, 0.6, 0.62, 0.7, 0.76, 0.84, 0.9, 0.97, 1.05, 1.15];

/** A handrail along the corridor, on the side of the bath: it stops where somebody has to pass. */
const rail = (y: number) => L(3.25, y, 5.1, y, 'rail') + L(6.8, y, 7.5, y, 'rail') + L(8.5, y, 9.02, y, 'rail');

const MARKS: Mark[] = [
  { since: 0, svg: R(3, 0, 9, 8, 'floor') + R(3, 8, 7, 1, 'floor') + mats([[3, 4, 0], [4, 4, 1], [4, 5, 1], [3, 6, 0], [4, 6, 0], [5, 6, 0]]) + mats(EIGHT_LEFT) },
  { since: 0, until: 8, svg: mats(EIGHT_RIGHT) },
  { since: 8, until: 10, svg: R(8, 4, 2, 4, 'board') },
  { since: 8, until: 10, svg: R(8.55, 4.5, 1.2, 2.5, 'thing', 5) + R(8.7, 4.62, 0.9, 0.5, 'thin', 5) },
  { since: 10, svg: mats(EIGHT_RIGHT) },
  // The kitchen: the sink under the window, the table, and how many sit at it.
  { since: 0, svg: R(3.55, 0.12, 2.9, 0.62, 'thing') + R(4.5, 0.22, 0.95, 0.42, 'thin', 4) + C(6.05, 0.43, 0.17) + R(7.15, 0.3, 1.1, 1.75, 'thing', 6) + C(9.5, 0.95, 0.24) + L(10.05, 2.5, 11.95, 2.5) },
  { since: 0, svg: L(3, 9, 10, 9) + L(3, 8, 3, 9) + L(10, 8, 10, 9) + [4.4, 5.8, 7.2, 8.6].map((x) => L(x, 8.93, x, 9.07)).join('') },
  { since: 0, svg: L(-0.8, -1.45, 12.8, -1.45, 'road') + T(6.2, -1.02, '道', 19) },
  { since: 0, svg: T(5, 2.2, '台所') + T(8.6, 2, 'ふろ', 18, true) + T(9.5, 2.05, '便所', 17, true) + T(11, 1.4, '玄関') + T(6.6, 3.62, '廊下', 16) + T(4.5, 5.9, '六畳') + T(11, 5, '押入', 18) + T(11, 7, '納戸', 18) + T(6.7, 8.5, '縁側', 17) },
  { since: 0, until: 8, svg: T(8, 5.9, '八畳') }, { since: 8, until: 10, svg: T(7.05, 5.9, '八畳') }, { since: 10, svg: T(8, 5.9, '八畳') },
  // The west side.
  { since: 1, svg: R(0, 0, 3, 4, 'floor') },
  { since: 1, until: 2, svg: T(1.5, 1.95, '子ども部屋') },
  { since: 2, until: 9, svg: T(1.3, 1.45, '上の子') }, { since: 2, until: 7, svg: T(1.35, 3, '下の子') },
  { since: 7, until: 12, svg: T(1.35, 3, '物置') + R(0.2, 2.2, 0.55, 0.5) + R(0.85, 2.2, 0.6, 0.42) },
  { since: 3, until: 9, svg: C(2.72, 1.28, 0.1, 'lock') + T(3.5, 1.28, '鍵', 17) },
  { since: 4, svg: LAMP },
  { since: 8, svg: rail(3.18) }, { since: 10, svg: rail(3.31) },
  { since: 9, svg: R(2.89, 0.93, 0.22, 0.22, 'post') },
  { since: 9, svg: R(0.9, 0.85, 1.35, 0.8, 'thing') + C(1.2, 0.62, 0.15) + C(1.95, 0.62, 0.15) },
  { since: 11, svg: L(3.7, -0.16, 6.3, -0.16, 'thick') },
  { since: 12, svg: T(1.5, 3, '三畳') + C(2.72, 3.77, 0.1, 'lock') + T(3.42, 3.66, '鍵', 17) },
  // Pencil. The book speaks of one of them.
  { since: 12, svg: R(1, 1.88, 1, 0.24, 'pencil') + T(1.5, 2.3, '90', 14).replace('<text', '<text class="pencil-word"') + `<path class="pencil" d="M${n(0.7)} ${n(4)}V${n(4.8)}M${n(0.7)} ${n(4.8)}A${n(0.8)} ${n(0.8)} 0 0 0 ${n(1.5)} ${n(4)}"/>` },
];

const alive = (p: { since: number; until?: number }, job: number) => p.since <= job && job < (p.until ?? Infinity);

/** What stands on one wall at a job, cut where something opens in it. */
function pieces(w: Wall, holes: Hole[]): Hole[] {
  const upright = w.at[0] === w.at[2];
  let parts: Hole[] = [upright ? [w.at[1], w.at[3]] : [w.at[0], w.at[2]]];
  for (const [a, b] of holes) parts = parts.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q] as Hole] : [[p, Math.max(p, a)] as Hole, [Math.min(q, b), q] as Hole].filter(([u, v]) => v - u > 0.01)));
  return parts;
}

function sign(o: Opening): string {
  const [axis, at] = o.line;
  const [a, b] = o.hole;
  /** From along and across the wall to x and y. */
  const p = (along: number, across: number): [number, number] => (axis === 'x' ? [at + across, along] : [along, at + across]);
  const l = (u1: number, v1: number, u2: number, v2: number, cls = 'thin') => L(...p(u1, v1), ...p(u2, v2), cls);
  if (o.kind === 'door') {
    const hinge = o.hinge ? b : a;
    const free = o.hinge ? a : b;
    const w = (b - a) * (o.into ?? 1);
    const [hx, hy] = p(hinge, w);
    const [fx, fy] = p(free, 0);
    const [ox, oy] = p(hinge, 0);
    const turn = (hx - ox) * (fy - oy) - (hy - oy) * (fx - ox) > 0 ? 1 : 0;
    return `<path class="thin" d="M${n(ox)} ${n(oy)}L${n(hx)} ${n(hy)}A${n(b - a)} ${n(b - a)} 0 0 ${turn} ${n(fx)} ${n(fy)}"/>`;
  }
  if (o.kind === 'slide') {
    const m = (a + b) / 2;
    return l(a, -0.05, m + 0.08, -0.05) + l(m - 0.08, 0.05, b, 0.05);
  }
  const edge = o.kind === 'hatch' ? 0.13 : 0.09;
  return l(a, -edge, b, -edge) + l(a, edge, b, edge) + l(a, -edge, a, edge) + l(b, -edge, b, edge) + (o.kind === 'window' ? l(a, 0, b, 0) : '');
}

/** The plan of the house when a job is done: the old in black, what the job adds in red. */
export function planAt(job: number): string {
  const layers: Record<'old' | 'new', string[]> = { old: [], new: [] };
  /** Floors and mats lie under every wall, whenever they came. */
  const isGround = (m: Mark) => /^<rect class="(floor|mat|board)"/.test(m.svg);
  const put = (since: number, svg: string) => layers[job > 0 && since === job ? 'new' : 'old'].push(svg);
  const all = OPENINGS.filter((o) => alive(o, job));
  const marks = MARKS.filter((m) => alive(m, job));
  for (const m of marks) if (isGround(m)) put(-1, m.svg);
  put(-1, C(1.35, 6.9, TREE[job] ?? 1, 'tree') + C(1.35, 6.9, 0.06, 'thing'));
  for (const w of WALLS.filter((v) => alive(v, job))) {
    const upright = w.at[0] === w.at[2];
    const on = all.filter((o) => (upright ? o.line[0] === 'x' && o.line[1] === w.at[0] : o.line[0] === 'y' && o.line[1] === w.at[1]));
    for (const [p, q] of pieces(w, on.map((o) => o.hole))) put(w.since, upright ? L(w.at[0], p, w.at[0], q, 'wall') : L(p, w.at[1], q, w.at[1], 'wall'));
  }
  // An opening that was closed again: the wall there is new.
  for (const o of OPENINGS.filter((v) => v.until === job && !all.some((a) => a.line.join() === v.line.join() && a.hole[0] < v.hole[1] && a.hole[1] > v.hole[0]))) {
    if (WALLS.some((w) => alive(w, job) && (o.line[0] === 'y' ? w.at[1] === o.line[1] && w.at[3] === o.line[1] && w.at[0] <= o.hole[0] && w.at[2] >= o.hole[1] : w.at[0] === o.line[1] && w.at[2] === o.line[1] && w.at[1] <= o.hole[0] && w.at[3] >= o.hole[1])))
      put(job, o.line[0] === 'x' ? L(o.line[1], o.hole[0], o.line[1], o.hole[1], 'wall') : L(o.hole[0], o.line[1], o.hole[1], o.line[1], 'wall'));
  }
  for (const o of all) put(o.since, sign(o));
  for (const m of marks) if (!isGround(m)) put(m.since, m.svg);
  // What a job took away stays for one page, crossed out in red.
  if (job === 9) layers.new.push(L(3, 0, 3, 2, 'gone'));
  return `<g>${layers.old.join('')}</g><g class="red">${layers.new.join('')}</g>`;
}
export const PLAN_BOX = `${n(-0.7)} ${n(-1.7)} ${n(13.2)} ${n(11.1)}`;

/** Every letter each hand writes, for scripts/plans-fonts.mjs. */
export const planLetters = (jobs: Job[], hand: 'first' | 'second'): string =>
  [...new Set(jobs.flatMap((j, i) => (handOf(i) === hand ? [...`${j.when}${j.what}`, ...j.lines.flatMap((l) => [...l.text]), ...planAt(i).replace(/<[^>]+>/g, '')] : [])))].sort().join('');
