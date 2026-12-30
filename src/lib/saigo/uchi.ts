/**
 * 「うちの数字」 in さいごの1分: up to five numbers of somebody's own (five people, 23 years since we met), each with a picture that
 * holds as many things as it says. A link carries only the letter of the kind and the number, never words. Pure; tests/saigo-uchi.test.ts.
 */
import type { Second } from './index';
import { INK, PAPER, circ, line, move, num, oval, path, rect, times, turn } from './pen';

export interface Kind {
  /** One letter in a link: it never changes and is never given to another kind. */
  id: string;
  /** On the button that adds it. */
  ask: string;
  /** What stands in the box when it is added. */
  first: number;
  unit: string;
  wall: string;
  say: (n: number) => string;
  art: (n: number) => string;
}
export interface Mine { id: string; n: number }
export const MOST = 5;
/** Two may stand in the same second; a third could not be read. */
export const AT_ONCE = 2;

/** `n` things in rows inside a box, as large as they go: `draw` makes one in a square of 100 round its middle. */
export function pack(n: number, [x, y, w, h]: readonly [number, number, number, number], draw: (i: number) => string, most = 1.5): string {
  let best = { cols: 1, cell: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const cell = Math.min(w / cols, h / Math.ceil(n / cols));
    if (cell > best.cell) best = { cols, cell };
  }
  const cell = Math.min(best.cell, most * 100);
  const rows = Math.ceil(n / best.cols);
  return times(n, (i) => {
    const row = Math.floor(i / best.cols);
    const inRow = row === rows - 1 ? n - row * best.cols : best.cols;
    const px = x + w / 2 + ((i % best.cols) - (inRow - 1) / 2) * cell;
    const py = y + h / 2 + (row - (rows - 1) / 2) * cell;
    return `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${(cell / 100).toFixed(3)})">${draw(i)}</g>`;
  }).join('');
}
const BOX = [14, 172, 372, 218] as const;
/** The number above, the things below. */
const over = (n: number, ink: string, things: string) => num(200, 150, 168, ink, n) + things;

const SHOES = ['#f0c04c', '#7fb2c4', '#e98b6d', '#fffdf6', '#8fbf7f'];
const slippers = (i: number) => {
  const c = SHOES[i % SHOES.length]!;
  const one = (x: number) => rect(x - 17, -40, 34, 80, c, 17) + path(`M${x - 17}-6V-23a17 17 0 0 1 34 0V-6Q${x} 6 ${x - 17}-6Z`, INK);
  return one(-21) + one(21);
};
const FUR = ['#f3efe3', '#e59a4b', '#4b4d57', '#c9b79c'];
const cat = (i: number) => {
  const c = FUR[i % FUR.length]!;
  const eye = c === '#4b4d57' ? '#ffd45c' : INK;
  return path('M-40-40-22-26H22L40-40V6Q40 40 0 40T-40 6Z', c) + circ(-17, 0, 5, eye) + circ(17, 0, 5, eye) + path('M-6 13H6L0 20Z', '#d9786a') + line('M-30 16-46 13M-30 23-45 26M30 16 46 13M30 23 45 26', eye, 2.5);
};
const mochi = (i: number) => oval(0, 14, 43, 25, '#d8cfbd') + oval(0, 6, 43, 27, PAPER) + path(`M-12-14Q0-${22 + (i % 3) * 3} 14-13`, '#ece5d6');
const mugs = () => {
  const one = (side: number) => {
    const c = side < 0 ? '#f0b429' : '#8fc0cf';
    return turn(side * 5, 0, 0, line(`M${side * 41}-10h${side * 9}v26h${side * -9}`, c, 6) + rect(side * 24 - 18, -24, 36, 62, c, 7) + oval(side * 24, -24, 18, 7, PAPER) + oval(side * 24, -23, 14, 4.5, '#5a3423') + line(`M${side * 24}-36q5-6 0-12`, PAPER, 3));
  };
  return one(-1) + one(1);
};
const bow = () => circ(-20, -6, 15, '#f3efe3') + path('M-34-10a15 15 0 0 1 26-7l-6 9Z', INK) + line('M-8 2Q22-16 24 10V42', '#2f4a6d', 22) + line('M-4 6-10 30', '#2f4a6d', 9);
const box = (i: number) => rect(-42, -26, 84, 66, i % 2 ? '#c99a5f' : '#d8ab70') + path('M-42-26-30-42H54L42-26Z', '#e8c491') + path('M42-26 54-42V24L42 40Z', '#a67a44') + rect(-7, -26, 14, 66, '#efe0c4');
const pot = (i: number) => {
  const side = i % 2 ? -1 : 1;
  return line(`M0 6Q${side * 2}-34 ${side * 20}-30T${side * 36} 0`, '#7b7a4a', 5) + oval(side * 36, 6, 7, 13, '#a08c4c') + oval(side * 14, -20, 6, 12, '#a08c4c') + path('M-26 4H26L18 42H-18Z', '#b8593a') + rect(-30, -2, 60, 12, '#cf6d4b', 3);
};
const clock = (i: number) => circ(-24, -28, 13, '#f0b429') + circ(24, -28, 13, '#f0b429') + circ(0, 4, 38, '#e2503f') + circ(0, 4, 29, PAPER) + turn((i * 37) % 60, 0, 4, line('M0 4V-16M0 4H15', INK, 5)) + line('M-24 34-32 44M24 34 32 44', '#f0b429', 6);
/** What comes flying onto the wall to be counted (mon.ts): each in a square of 100 round its middle. */
export const THINGS = {
  cat: { name: 'ねこ', unit: '匹', wall: '#8a6bb0', draw: cat },
  mochi: { name: 'もち', unit: '個', wall: '#c8503a', draw: mochi },
  clock: { name: '時計', unit: '個', wall: '#23345c', draw: clock },
  box: { name: '段ボール', unit: '箱', wall: '#4f7a5b', draw: box },
} as const;
const card = (i: number) => turn(((i * 7) % 9) - 4, 0, 0, rect(-30, -42, 60, 84, PAPER) + rect(12, -36, 13, 17, '#d8402f') + line('M0-26V22', INK, 5) + line('M-17-4V30', '#9b9484', 3));

/** The house whose floors are lit one by one up to one's own. */
const tower = (n: number) => {
  const floors = Math.max(n + (n > 9 ? 1 : 2), 5);
  const h = 380 / floors;
  return rect(222, 20, 150, 400, '#16243d') + times(floors, (i) => {
    const mine = floors - i === n;
    const y = 24 + i * h;
    return rect(236, y, 122, Math.max(h - Math.min(8, h * 0.3), 2), mine ? '#ffd45c' : '#3f5c8a');
  }).join('');
};
const steps = (n: number) => times(n, (i) => {
  const t = n === 1 ? 0.5 : i / (n - 1);
  const x = 40 + t * 320;
  const y = 330 - Math.sin(t * Math.PI * 1.5) * 90 - t * 60 + (i % 2 ? 16 : -16);
  const s = Math.max(0.32, Math.min(1, 9 / n));
  return move(+x.toFixed(1), +y.toFixed(1), turn(62, 0, 0, oval(0, -8, 11, 17, '#5b6f86') + oval(0, 19, 8, 9, '#5b6f86')), +s.toFixed(2));
}).join('');
/** As many rings as years, drawn wider and closer like the ones of a tree. */
const rings = (n: number) => circ(200, 200, 196, '#5d3a22') + circ(200, 200, 182, '#e9c58d') + times(n, (i) => {
  const r = 172 * ((i + 1) / n) ** 0.86;
  return `<circle cx="${200 + (i % 3) - 1}" cy="${200 + (i % 2)}" r="${r.toFixed(1)}" fill="none" stroke="#a9713d" stroke-width="${n > 30 ? 1.6 : 3}"/>`;
}).join('') + circ(200, 200, 78, '#e9c58d') + num(200, 248, n > 9 ? 136 : 150, '#3b2314', n);
const cake = (n: number) => {
  const rows = n > 30 ? 3 : n > 12 ? 2 : 1;
  const each = Math.ceil(n / rows);
  const s = Math.max(0.45, Math.min(1, 13 / each));
  const candles = times(n, (i) => {
    const row = Math.floor(i / each);
    const many = row === rows - 1 ? n - row * each : each;
    const x = 200 + ((i % each) - (many - 1) / 2) * Math.min(44, 316 / each);
    return move(+x.toFixed(1), 160 + row * 17, rect(-5, -52, 10, 58, SHOES[i % 5]!, 3) + path('M0-84Q15-64 0-54-15-64 0-84Z', '#ff9d2e'), +s.toFixed(2));
  }).join('');
  return oval(200, 380, 196, 22, '#c65a63') + rect(26, 190, 348, 186, '#8a4b2e', 14) + oval(200, 186, 174, 34, PAPER) + candles + path('M26 190Q50 262 78 214T132 220 186 216 240 224 296 214 346 220 374 190Q300 222 200 222T26 190Z', PAPER) + num(200, 358, 128, '#ffe3b0', n);
};
const ring = (n: number) => `<circle cx="200" cy="216" r="146" fill="none" stroke="#c99a3a" stroke-width="30"/><circle cx="200" cy="216" r="146" fill="none" stroke="#f2cf72" stroke-width="16"/>` + times(n, (i) => {
  const a = -Math.PI / 2 + ((i - (n - 1) / 2) / Math.max(n, 14)) * Math.PI * 2;
  const s = Math.max(0.55, Math.min(1.5, 20 / n));
  return move(+(200 + Math.cos(a) * 158).toFixed(1), +(216 + Math.sin(a) * 158).toFixed(1), turn(+((a * 180) / Math.PI + 90).toFixed(1), 0, 0, path('M-13-6-7-14H7L13-6 0 12Z', '#e8fbff') + path('M-13-6H13L0 12Z', '#8ed3e6')), +s.toFixed(2));
}).join('') + num(200, 268, 150, PAPER, n);
const calendar = (n: number) => rect(22, 28, 356, 356, PAPER, 10) + rect(22, 28, 356, 44, '#d8402f', 10) + circ(110, 28, 13, INK) + circ(290, 28, 13, INK) + num(200, 196, 126, INK, n) + pack(n, [36, 214, 328, 160], () => line('M-28-28 28 28M28-28-28 28', '#d8402f', 15), 0.62);

/** In January one's numbers are still those of the year that is over: on New Year's Day 「今年、会えた回数」 would be none for everybody. */
export const yearWord = (ms: number): '今年' | '去年' => (new Date(ms + 9 * 3_600_000).getUTCMonth() === 0 ? '去年' : '今年');
let year: '今年' | '去年' = '今年';
/** The page says at which moment it is read; what is built says 今年. */
export const readAt = (ms: number): void => void (year = yearWord(ms));
export const KINDS: readonly Kind[] = [
  { id: 'a', ask: '家族の人数', first: 4, unit: '人', wall: '#b8452c', say: (n) => `うちの家族、${n}人`, art: (n) => over(n, PAPER, pack(n, BOX, slippers)) },
  { id: 'b', ask: '知りあって何年', first: 10, unit: '年', wall: '#6f8f5a', say: (n) => `知りあって、${n}年`, art: rings },
  { id: 'c', get ask() { return `${year}、会えた回数`; }, first: 3, unit: '回', wall: '#7a2f2a', say: (n) => `${year}、会えたのは${n}回`, art: (n) => over(n, PAPER, pack(n, BOX, mugs)) },
  { id: 'd', ask: '会わずに何年', first: 4, unit: '年', wall: '#3f7f86', say: (n) => `会わないまま、${n}年`, art: (n) => over(n, PAPER, pack(n, BOX, card)) },
  { id: 'e', ask: '何歳になった', first: 34, unit: '歳', wall: '#f2b6b0', say: (n) => `${year}、${n}歳になった`, art: cake },
  { id: 'f', ask: '結婚して何年', first: 12, unit: '年', wall: '#2c3a63', say: (n) => `結婚して、${n}年`, art: ring },
  { id: 'g', ask: 'ねこの数', first: 1, unit: '匹', wall: '#8a6bb0', say: (n) => `うちのねこ、${n}匹`, art: (n) => over(n, PAPER, pack(n, BOX, cat)) },
  { id: 'h', ask: 'うちは何階', first: 3, unit: '階', wall: '#8db4d6', say: (n) => `うちは${n}階`, art: (n) => tower(n) + num(112, 262, n > 9 ? 176 : 220, '#16243d', n) },
  { id: 'i', ask: '駅から何分', first: 12, unit: '分', wall: '#e6ecf1', say: (n) => `駅から歩いて${n}分`, art: (n) => num(118, 172, 170, '#24384f', n) + steps(n) },
  { id: 'j', ask: 'もちを食べる数', first: 4, unit: '個', wall: '#c8503a', say: (n) => `正月のもち、${n}個`, art: (n) => over(n, PAPER, pack(n, BOX, mochi)) },
  { id: 'k', get ask() { return `${year}、あやまった回数`; }, first: 7, unit: '回', wall: '#d9b44a', say: (n) => `${year}、${n}回あやまった`, art: (n) => over(n, INK, pack(n, BOX, bow)) },
  { id: 'l', ask: '寝ぼうの数', first: 6, unit: '日', wall: '#23345c', say: (n) => `${year}の寝ぼう、${n}日`, art: (n) => over(n, PAPER, pack(n, BOX, clock)) },
  { id: 'm', ask: '引っこした回数', first: 2, unit: '回', wall: '#4f7a5b', say: (n) => `引っこし、${n}回`, art: (n) => over(n, PAPER, pack(n, BOX, box)) },
  { id: 'n', ask: '日記や運動がつづいた日数', first: 21, unit: '日', wall: '#5b6470', say: (n) => `${n}日、つづいた`, art: calendar },
  { id: 'o', ask: '枯らした植木鉢', first: 2, unit: '鉢', wall: '#a9c4a0', say: (n) => `枯らした植木鉢、${n}つ`, art: (n) => over(n, '#2f4a2c', pack(n, BOX, pot)) },
];
const byId = new Map(KINDS.map((k) => [k.id, k]));
export const kindOf = (id: string): Kind | undefined => byId.get(id);

const whole = (n: number) => Number.isInteger(n) && n >= 1 && n <= 60;
/** Only what may stand: known kinds, 1 to 60, a kind once, two to a second, five in all. */
export function tidy(list: readonly Mine[]): Mine[] {
  const out: Mine[] = [];
  for (const { id, n } of list) {
    if (out.length < MOST && byId.has(id) && whole(n) && !out.some((m) => m.id === id) && out.filter((m) => m.n === n).length < AT_ONCE) out.push({ id, n });
  }
  return out;
}
/** 「a5b23」. */
export const write = (list: readonly Mine[]): string => tidy(list).map((m) => m.id + m.n).join('');
export const read = (text: string): Mine[] =>
  /^([a-z]\d{1,2}){1,20}$/.test(text) ? tidy([...text.matchAll(/([a-z])(\d{1,2})/g)].map((m) => ({ id: m[1]!, n: Number(m[2]) }))) : [];

/** For the address, where nobody should read the answers by looking: `#m=`. `#u=` with plain numbers was sent until 2026-12-29 and is still read. */
export const hide = (list: readonly Mine[]): string => tidy(list).map((m) => m.id + String((m.n * 23 + m.id.charCodeAt(0)) % 61).padStart(2, '0')).join('');
export const unhide = (text: string): Mine[] =>
  /^([a-z]\d\d){1,20}$/.test(text) ? tidy([...text.matchAll(/([a-z])(\d\d)/g)].map((m) => ({ id: m[1]!, n: ((((Number(m[2]) - m[1]!.charCodeAt(0)) % 61) + 61) * 8) % 61 }))) : [];

/** The number a new kind begins with: the nearest free one, so that adding never fails. */
export function firstFree(list: readonly Mine[], from: number): number {
  const free = (n: number) => whole(n) && list.filter((m) => m.n === n).length < AT_ONCE;
  for (let d = 0; d < 60; d++) for (const n of [from + d, from - d]) if (free(n)) return n;
  return from;
}

/** The seconds that show something of one's own instead of a work. */
export function ownSeconds(list: readonly Mine[]): Map<number, Pick<Second, 'n' | 'wall' | 'say' | 'art'>> {
  const out = new Map<number, Pick<Second, 'n' | 'wall' | 'say' | 'art'>>();
  for (const n of new Set(tidy(list).map((m) => m.n))) {
    const here = tidy(list).filter((m) => m.n === n).map((m) => byId.get(m.id)!);
    const [one, two] = here;
    out.set(n, {
      n,
      wall: one!.wall,
      say: here.map((k) => k.say(n)).join('。'),
      art: two ? half(one!, n, 0) + half(two, n, 1) : one!.art(n),
    });
  }
  return out;
}
/** Two in one second: the second one on a sheet of its own colour, a step lower. */
const half = (k: Kind, n: number, at: 0 | 1) => move(at ? 186 : 0, at ? 186 : 0, (at ? rect(-6, -6, 412, 412, k.wall, 28) : '') + k.art(n), 0.52);

/** Whose number it is, on a black slip in the corner of its picture. */
const slip = (who: string) => rect(0, 0, who.length * 42 + 26, 62, INK, 10) + `<text x="${who.length * 21 + 13}" y="46" font-size="42" fill="${PAPER}" text-anchor="middle">${who}</text>`;
/** Two people in one minute: what each of them put in, with whose it is; what falls on the same second stands side by side. */
export function pairSeconds(them: readonly Mine[], me: readonly Mine[]): ReturnType<typeof ownSeconds> {
  return together([{ who: '友だち', list: them }, { who: 'わたし', list: me }]);
}
interface Person { who: string; list: readonly Mine[] }
function together(people: readonly Person[]): ReturnType<typeof ownSeconds> {
  const all = people.flatMap(({ who, list }) => tidy(list).map((m) => ({ ...m, who })));
  const out: ReturnType<typeof ownSeconds> = new Map();
  for (const n of new Set(all.map((m) => m.n))) {
    const here = all.filter((m) => m.n === n).map((m) => ({ ...m, k: byId.get(m.id)! }));
    const same = here.length === people.length && here.every((m) => m.id === here[0]!.id);
    const cols = here.length > 4 ? 3 : 2;
    const cell = 408 / cols;
    const [w, dy] = cols > 2 ? [0.32, (400 - Math.ceil(here.length / cols) * cell) / 2] : here.length > 2 ? [0.48, 0] : [0.49, 102];
    out.set(n, {
      n,
      wall: here[0]!.k.wall,
      say: same ? `${people.length === 2 ? 'ふたりとも' : 'みんな'}、${here[0]!.k.say(n)}` : here.length > 2 && people.length > 2 ? `${[...new Set(here.map((m) => m.who))].join('、')}が、${n}` : here.map((m) => `${m.who}「${m.k.say(n)}」`).join(''),
      art: here.length === 1 ? here[0]!.k.art(n) + slip(here[0]!.who) : here.map((m, i) => move((i % cols) * cell, dy + Math.floor(i / cols) * cell, rect(0, 0, 400, 400, m.k.wall, 24) + m.k.art(n) + slip(m.who), w)).join(''),
    });
  }
  return out;
}
/** After the minute of two: what both of them put in, side by side. */
export function pairWords(them: readonly Mine[], me: readonly Mine[]): string {
  const both = tidy(them).flatMap((m) => {
    const mine = tidy(me).find((x) => x.id === m.id);
    const k = byId.get(m.id)!;
    return mine ? [mine.n === m.n ? `${k.ask}は、ふたりとも${m.n}${k.unit}。` : `${k.ask}は、友だち${m.n}${k.unit}、わたし${mine.n}${k.unit}。`] : [];
  });
  return both.join('') || '同じことを入れた数字はありませんでした。';
}

/** A minute that goes from hand to hand (`#g=`): everybody who gets it adds numbers of their own. No names, only the order. */
export const PEOPLE = 5;
/** `me`: which of them is reading, -1 when none is. */
export const named = (round: readonly (readonly Mine[])[], me: number): Person[] => round.map((list, i) => ({ who: i === me ? 'わたし' : `${i + 1}人め`, list }));
export const roundSeconds = (round: readonly (readonly Mine[])[], me: number) => together(named(round, me));
/** What two or more of them put in, the numbers in order; three lines at most. */
export function roundWords(round: readonly (readonly Mine[])[], me: number): string {
  const people = named(round, me);
  const rows = KINDS.map((k) => ({ k, who: people.flatMap(({ who, list }) => list.filter((m) => m.id === k.id).map((m) => ({ who, n: m.n }))) })).filter((r) => r.who.length > 1);
  rows.sort((a, b) => b.who.length - a.who.length);
  return rows.slice(0, 3).map(({ k, who }) => (who.every((w) => w.n === who[0]!.n) ? `${k.ask}は、${who.length === people.length ? '全員' : who.map((w) => w.who).join('と')}${who[0]!.n}${k.unit}。` : `${k.ask}は、${who.map((w) => `${w.who}${w.n}${k.unit}`).join('、')}。`)).join('') || '同じことを入れた人は、いませんでした。';
}
