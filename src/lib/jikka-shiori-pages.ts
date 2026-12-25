/**
 * The eight pages of 「実家のしおり」 as plain marks (letters and paths), so that one drawing serves the screen (SVG),
 * the saved picture and the printed sheet (canvas: src/scripts/jikka-shiori.ts). One page is 370 × 524, as A7 is.
 */
import {
  DAYS, KIND_NAME, PAPERS, bringWords, clock, dayName, dutyWords, nameOf, planWords, ruleWords, sortedPlan, type Kind, type State,
} from './jikka-shiori.ts';
import { phrasesOf } from './phrase-break.ts';

export const W = 370;
export const H = 524;
export const INK = '#2a2a66';
export const WARA = '#ece2ca';
export const PAGE_NAMES = ['表紙', '人', '予定', '部屋', '係', '荷物', '注意', '裏'] as const;

type M = [number, number, number, number, number, number];
export type Mark =
  | { k: 't'; x: number; y: number; s: number; v: string; a?: 'm' | 'e'; head?: boolean; f?: string; most?: number }
  | { k: 'p'; d: string; f?: string; s?: string; w?: number; m?: M };

/** Width in letters: half for Latin and figures. */
export const widthOf = (t: string): number => [...t].reduce((n, c) => n + (/[\x20-\x7e]/.test(c) ? 0.56 : 1), 0);

/** Lines no wider than `most` letters, turned between phrases. */
export function wrap(text: string, most: number): string[] {
  const lines = [''];
  for (const piece of phrasesOf(text)) {
    if (lines.at(-1) && widthOf(lines.at(-1)! + piece) > most + 0.4) lines.push('');
    for (const c of piece) {
      if (widthOf(lines.at(-1)! + c) > most + (/[、。」）！？]/.test(c) ? 1 : 0.4)) lines.push('');
      lines[lines.length - 1] += c;
    }
  }
  return lines;
}

const t = (x: number, y: number, s: number, v: string, more: Partial<Extract<Mark, { k: 't' }>> = {}): Mark => ({ k: 't', x, y, s, v, ...more });
const line = (d: string, w = 2, m?: M): Mark => ({ k: 'p', d, s: INK, w, ...(m ? { m } : {}) });
const solid = (d: string, f = INK, m?: M): Mark => ({ k: 'p', d, f, ...(m ? { m } : {}) });
const both = (d: string, f: string, w = 2, m?: M): Mark => ({ k: 'p', d, f, s: INK, w, ...(m ? { m } : {}) });
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
/** A ruler line drawn by hand. */
const rule = (x1: number, x2: number, y: number) => line(`M${x1} ${y}Q${(x1 + x2) / 2} ${y + 1.6} ${x2} ${y - 0.6}`, 1.6);

/* ---------- people, seen from behind ---------- */
const HATS: ((p: string) => Mark[])[] = [
  // knitted hat with a bobble
  (p: string) => [both('M-17 -64a17 18 0 0 1 34 0z', p), line('M-10 -66v-12M-3 -65v-16M4 -65v-16M11 -66v-11'), solid(disc(0, -86, 5.5))],
  // hair down to the neck
  () => [solid('M-17 -48C-22 -86 22 -86 17 -48Q0 -44 -17 -48z')],
  // a cap: from behind one sees the strap
  (p: string) => [solid('M-17 -60C-18 -86 18 -86 17 -60z'), { k: 'p', d: 'M-15 -64Q0 -59 15 -64M0 -79V-68', s: p, w: 2 }],
  // hair in two bunches
  () => [solid('M-17 -66q-13 3 -11 18q9 -2 13 -11zM17 -66q13 3 11 18q-9 -2 -13 -11z')],
  // hair round the back only
  (p: string) => [both('M-15.5 -62C-15 -86 15 -86 15.5 -62Q0 -57 -15.5 -62z', p)],
  // a hood
  (p: string) => [both('M-19 -46C-24 -92 24 -92 19 -46Q0 -42 -19 -46z', p), line('M0 -80V-48', 1.6)],
];

/** Somebody with a rucksack, feet at (x, y), `size` 1 for a grown-up (88 high). */
export function walker(x: number, y: number, size: number, look: number, paper: string, baby = false): Mark[] {
  const lean = look % 2 ? 1 : -1;
  const m: M = [size * lean, 0, 0, size, x, y];
  const marks: Mark[] = [
    line('M-7 -20L-10 -3M8 -20L11 -7', 6), solid('M-17 0q0 -7 9 -6l4 6zM6 -3q1 -7 9 -5l4 6z'),
    both('M-19 -46C-22 -32 -21 -20 -19 -16H19C21 -20 22 -32 19 -46Q0 -56 -19 -46z', paper),
    line('M-20 -42Q-30 -34 -26 -24M20 -42Q30 -36 27 -25', 3),
    solid(disc(0, -63, 16)),
    ...HATS[look % HATS.length]!(paper),
    both('M-14 -47Q-15 -18 -13 -16H13Q15 -18 14 -47Q0 -54 -14 -47z', look % 3 ? INK : paper),
  ];
  const light = look % 3 ? paper : INK;
  marks.push({ k: 'p', d: 'M-9 -33H9V-21H-9zM-9 -28.5H9', s: light, w: 1.8 });
  if (baby) marks.push(both(disc(0, -54, 10), paper), both('M-10.5 -56a10.5 11 0 0 1 21 0z', paper), line('M-4 -57v-8M4 -57v-8', 1.4), both(disc(0, -69, 4), paper));
  return marks.map((k) => (k.k === 'p' ? { ...k, m } : k));
}

/** Somebody who lives there, waving at the door. */
function waving(x: number, y: number, size: number, look: number, paper: string): Mark[] {
  const m: M = [size * (look % 2 ? 1 : -1), 0, 0, size, x, y];
  return [
    both('M-15 0C-18 -28 -14 -46 0 -46S18 -28 15 0z', look % 2 ? INK : paper),
    line('M-13 -34Q-20 -24 -15 -16M13 -36Q24 -44 23 -60', 4), both(disc(0, -58, 13), paper),
    ...(look % 2 ? [solid('M-13 -60C-13 -76 13 -76 13 -60Q0 -68 -13 -60z'), solid(disc(0, -73, 5))] : [line('M-13 -60q-2 4 0 8M13 -60q2 4 0 8', 3)]),
    line('M29 -66l4 -4M31 -58l6 -1', 2),
  ].map((k) => (k.k === 'p' ? { ...k, m } : k));
}

function house(x: number, y: number, paper: string): Mark[] {
  const m: M = [1, 0, 0, 1, x, y];
  return [
    line('M44 -96C36 -108 54 -114 46 -128S58 -146 52 -158', 2.4), both('M36 -92V-74H52V-86z', paper),
    both('M-62 0V-46H62V0z', paper), solid('M-80 -42L-46 -84Q0 -88 46 -84L80 -42Q0 -50 -80 -42z'),
    { k: 'p', d: 'M-58 -54L-38 -78M-34 -56L-22 -80M-10 -57L-6 -82M14 -57L10 -82M38 -56L26 -80M60 -53L42 -78', s: paper, w: 1.4 },
    both('M-14 0V-34H16V0zM1 -34V0', paper), line('M-52 -34H-24V-14H-52zM-38 -34V-14M-52 -24H-24M28 -34H54V-14H28zM41 -34V-14M28 -24H54', 1.8),
    solid('M-24 0v-10l3 -5v15zM-19 0v-16l3 -5v21zM20 0v-16l3 -5v21zM25 0v-10l3 -5v15z'),
  ].map((k) => ({ ...k, m })) as Mark[];
}

const sizeOf: Record<Kind, number> = { a: 1, k: 0.72, b: 0.5 };

/* ---------- the pages ---------- */
/** The head of an inner page: its number and its name with a line under it. */
const head = (n: number, name: string): Mark[] => [
  t(30, 62, 30, name, { head: true }), rule(28, W - 28, 76), t(W - 30, 60, 13, `${n}`, { a: 'e' }),
];

function cover(s: State, me: number): Mark[] {
  const paper = PAPERS[s.paper]!.color;
  const [a, b] = [DAYS[s.from]!, DAYS[s.to]!];
  const name = s.house.trim();
  const out: Mark[] = [
    t(W / 2, 48, 14, `${a.year}年 ${dayName(s.from)}${s.to > s.from ? ` → ${b.year > a.year ? `${b.year}年 ` : ''}${dayName(s.to)}` : ''}`, { a: 'm', most: W - 50 }),
    t(W / 2, 124, 66, '実家の', { a: 'm', head: true }), t(W / 2, 194, 72, 'しおり', { a: 'm', head: true }),
  ];
  if (name) {
    const half = Math.max(38, widthOf(name) * 10 + 16);
    out.push(line(`M${W / 2 - half} 211Q${W / 2} 208 ${W / 2 + half} 211L${W / 2 + half + 1} 241Q${W / 2} 244 ${W / 2 - half - 1} 241z`), t(W / 2, 233, 20, name, { a: 'm' }));
  }
  // the hill, the house on it and the ones who wait there
  out.push(line('M0 402C60 388 110 352 190 346S320 350 370 340', 2.2), line('M196 362C160 380 90 396 40 452M236 362C240 390 190 420 150 456', 1.6));
  out.push(...house(258, 346, paper));
  const homes = s.people.filter((p) => p.home).slice(0, 4);
  homes.forEach((p, i) => out.push(...waving(166 - i * 30, 354 + i * 7, 0.62 * (p.kind === 'a' ? 1 : 0.75), i, paper)));
  // everybody else on the way
  const babies = s.people.filter((p) => !p.home && p.kind === 'b').length;
  const feet = s.people.map((p, i) => ({ p, i })).filter(({ p }) => !p.home && p.kind !== 'b');
  const rows = feet.length > 7 ? [feet.slice(0, Math.floor(feet.length / 2)), feet.slice(Math.floor(feet.length / 2))] : [feet];
  let carried = 0;
  rows.forEach((row, r) => {
    const size = row.length > 6 ? 0.68 : row.length > 4 ? 0.8 : 0.9;
    const step = Math.min(66, 320 / Math.max(1, row.length));
    const y = rows.length > 1 ? 424 + r * 46 : 462;
    row.forEach(({ p, i }, n) => {
      const x = W / 2 + (n - (row.length - 1) / 2) * step + (rows.length > 1 && r === 0 ? 8 : 0);
      const baby = p.kind === 'a' && carried < babies;
      if (baby) carried++;
      out.push(...walker(x, y + (n % 2 ? 4 : 0), size * sizeOf[p.kind], i, paper, baby));
    });
  });
  for (let n = carried; n < babies; n++) out.push(...walker(40 + n * 30, 466, 0.42, n, paper));
  out.push(t(110, 502, 14, 'なまえ', { a: 'e' }), rule(118, 290, 506));
  if (s.people[me]) out.push(t(204, 500, 19, nameOf(s.people[me]!, me), { a: 'm' }));
  return out;
}

function peoplePage(s: State): Mark[] {
  const out = head(1, '参加する人');
  const n = s.people.length;
  const two = n > 8;
  const rows = two ? Math.ceil(n / 2) : n;
  const step = Math.min(52, 372 / Math.max(1, rows));
  s.people.forEach((p, i) => {
    const x = two && i >= rows ? 200 : 30;
    const y = 88 + ((i % rows) + 1) * step;
    out.push(...walker(x + 16, y - 6, Math.min(0.44, step / 104) * (p.kind === 'a' ? 1 : p.kind === 'k' ? 0.8 : 0.6), i, WARA));
    out.push(t(x + 38, y - step / 2 + 9, two ? 15 : 19, nameOf(p, i), { most: two ? 82 : 150 }));
    if (!two) out.push(t(W - 62, y - step / 2 + 8, 12, p.home ? 'うちにいる' : KIND_NAME[p.kind], { a: 'e' }));
    out.push(line(disc(two ? x + 138 : W - 42, y - step / 2 + 3, 7), 1.4));
  });
  const sum = (['a', 'k', 'b'] as Kind[]).flatMap((k) => {
    const c = s.people.filter((p) => p.kind === k).length;
    return c ? [`${KIND_NAME[k]}${c}`] : [];
  });
  out.push(t(W / 2, 494, 13, n ? `${sum.join('・')}　着いたら○をぬる` : 'だれが来ますか', { a: 'm' }));
  return out;
}

function planPage(s: State): Mark[] {
  const out = head(2, 'よてい');
  const plan = sortedPlan(s);
  const days = new Set(plan.map((l) => l.day)).size;
  const step = Math.min(30, 400 / Math.max(1, plan.length + days * 1.35));
  let y = 84;
  let day = -1;
  for (const l of plan) {
    if (l.day !== day) {
      day = l.day;
      y += step * 1.35;
      out.push(solid(`M28 ${y - step * 0.82}H122V${y + step * 0.1}H28z`), t(75, y - step * 0.18, Math.min(15, step * 0.6), dayName(day), { a: 'm', f: WARA }));
    }
    y += step;
    out.push(t(82, y - 5, Math.min(15, step * 0.58), clock(l.at), { a: 'e' }), t(98, y - 5, Math.min(17, step * 0.64), planWords(l.what), { most: W - 130 }));
    out.push(solid(disc(90, y - 10, 1.6)));
  }
  if (!plan.length) out.push(t(W / 2, 250, 15, '（きめないのも、いい）', { a: 'm' }));
  return out;
}

function roomPage(s: State, me: number): Mark[] {
  const out = head(3, 'ねる部屋');
  const n = Math.max(1, s.rooms.length);
  const high = Math.min(136, 366 / n);
  const top = 118;
  out.push(solid(`M16 ${top}L48 88Q185 82 322 88L354 ${top}Q185 ${top - 5} 16 ${top}z`));
  s.rooms.forEach((r, i) => {
    const y = top + i * high;
    out.push(line(`M28 ${y}V${y + high}H342V${y}`, 2.2));
    const who = s.people.map((p, j) => ({ p, j })).filter(({ p }) => p.room === i);
    out.push(t(38, y + 18, 14, `${r.name.trim() || `部屋${i + 1}`}${r.jo ? `（${r.jo}畳）` : ''}`, { most: 220 }), t(332, y + 18, 12, `${who.length}人`, { a: 'e' }));
    const wide = Math.min(44, 300 / Math.max(1, who.length));
    who.forEach(({ p, j }, k) => {
      const x = 36 + k * wide;
      const foot = y + high - 7;
      const tall = (high - 34) * (p.kind === 'a' ? 1 : p.kind === 'k' ? 0.88 : 0.72);
      const headTop = foot - tall;
      const w = wide - 6;
      const mine = j === me;
      out.push(both(`M${x + 2} ${headTop}h${w - 4}q3 6 0 13h${-(w - 4)}q-3 -7 0 -13z`, WARA, 1.5));
      out.push(solid(`M${x + w / 2 - 8} ${headTop + 13}C${x + w / 2 - 10} ${headTop - 1} ${x + w / 2 + 10} ${headTop - 1} ${x + w / 2 + 8} ${headTop + 13}z`));
      out.push(both(`M${x} ${headTop + 11}Q${x + w / 2} ${headTop + 7} ${x + w} ${headTop + 11}V${foot}H${x}z`, mine ? INK : WARA, 1.8));
      const name = [...nameOf(p, j)];
      const room = foot - headTop - 17;
      const cols = name.length > 4 && room / name.length < 10 ? 2 : 1;
      const per = Math.ceil(name.length / cols);
      const size = Math.min(13, (w * (cols > 1 ? 0.78 : 0.56)) / cols, room / Math.max(1, per));
      name.forEach((c, q) => {
        const col = Math.floor(q / per);
        out.push(...upright(x + w / 2 + (cols > 1 ? (0.5 - col) * size * 1.12 : 0), headTop + 15 + size * ((q % per) + 0.86), size, c, mine ? WARA : INK));
      });
    });
  });
  const none = s.people.flatMap((p, j) => (p.room < 0 ? [nameOf(p, j)] : []));
  if (none.length) out.push(t(W / 2, 506, 11, `とまらない人: ${none.join('・')}`, { a: 'm', most: W - 50 }));
  return out;
}
/** One letter of a line written downwards: ー has to stand. */
function upright(x: number, y: number, size: number, c: string, f: string): Mark[] {
  if (/[ー〜-]/.test(c)) return [{ k: 'p', d: `M${x} ${y - size * 0.72}V${y - size * 0.02}`, s: f, w: Math.max(1, size * 0.1) }];
  return [t(x, y, size, c, { a: 'm', f })];
}

function dutyPage(s: State, me: number): Mark[] {
  const out = head(4, 'かかり');
  const n = s.people.length;
  const step = Math.min(60, 404 / Math.max(1, n));
  const says = step >= 38;
  s.people.forEach((p, i) => {
    const y = 88 + i * step;
    const d = dutyWords(p.duty);
    if (i === me) out.push(solid(`M24 ${y + 2}H346V${y + step - 2}H24z`));
    const f = i === me ? WARA : INK;
    const mid = says ? y + step * 0.42 : y + step * 0.68;
    out.push(t(34, mid, Math.min(16, step * 0.6), nameOf(p, i), { most: 112, f }), t(154, mid, Math.min(18, step * 0.64), d ? d.name : '（まだ）', { head: !!d && typeof p.duty === 'number', f, most: 186 }));
    if (says && d?.say) out.push(t(34, y + step * 0.8, Math.min(12.5, step * 0.28), d.say, { most: 304, f }));
    if (i < n - 1 && i !== me && i + 1 !== me) out.push(line(`M30 ${y + step}H340`, 0.7));
  });
  return out;
}

function bringPage(s: State): Mark[] {
  const out = head(5, 'もちもの');
  const n = s.bring.length;
  const step = Math.min(44, 392 / Math.max(1, n));
  s.bring.forEach((w, i) => {
    const y = 92 + (i + 0.62) * step;
    const b = Math.min(18, step * 0.55);
    out.push(line(`M34 ${y - b + 2}l${b} -1l1 ${b}l${-b} 1z`, 1.8), t(66, y, Math.min(18, step * 0.58), bringWords(w, s), { most: 264 }));
  });
  if (!n) out.push(t(W / 2, 250, 15, '手ぶらで来てください', { a: 'm' }));
  return out;
}

function rulePage(s: State): Mark[] {
  const out = head(6, 'ちゅうい');
  // the largest letters with which everything still fits
  for (let size = 19; size >= 11; size--) {
    const list = s.rules.map((w) => wrap(ruleWords(w), 276 / size));
    const lines = list.reduce((k, l) => k + l.length, 0);
    const gap = Math.min(18, (404 - lines * size * 1.42) / Math.max(1, list.length));
    if (gap < size * 0.55 && size > 11) continue;
    let y = 92;
    list.forEach((l, i) => {
      out.push(t(46, y + size * 1.2, size, `${i + 1}`, { a: 'e', head: true }));
      for (const v of l) out.push(t(60, (y += size * 1.42) - size * 0.22, size, v));
      y += gap;
    });
    break;
  }
  if (!s.rules.length) out.push(t(W / 2, 250, 15, 'なかよくする', { a: 'm' }));
  return out;
}

function backPage(s: State): Mark[] {
  const paper = PAPERS[s.paper]!.color;
  const out: Mark[] = [t(W / 2, 96, 34, '家に帰るまでが', { a: 'm', head: true }), t(W / 2, 142, 34, '帰省です。', { a: 'm', head: true })];
  wrap(s.last.trim(), 18).filter(Boolean).forEach((v, i) => out.push(t(W / 2, 190 + i * 25, 17, v, { a: 'm' })));
  // going home with more than one came with
  out.push(line('M0 420C90 408 260 408 370 422', 2.2), ...walker(200, 430, 1.35, 1, paper));
  const m: M = [1, 0, 0, 1, 118, 428];
  const bag: Mark[] = [
    both('M-40 0C-46 -34 -40 -58 -34 -62H34C40 -58 46 -34 40 0z', paper), line('M-20 -62q20 -34 40 0', 3),
    ...[[-22, -66], [0, -72], [22, -65], [-10, -84], [12, -85]].flatMap(([x, y]) => [both(disc(x!, y!, 12), paper), solid(disc(x! + 2, y! - 7, 1.8))]),
    both('M-40 0C-46 -34 -40 -58 -34 -62H34C40 -58 46 -34 40 0z', paper),
  ];
  out.push(...(bag.map((k) => ({ ...k, m })) as Mark[]), t(118, 404, 15, 'みかん', { a: 'm' }));
  out.push(...[t(W / 2, 478, 11, 'このしおりは、となり町のAIが作った道具で書きました。', { a: 'm', most: W - 50 }), t(W / 2, 495, 11, 'ai.degucha.com', { a: 'm' })]);
  return out;
}

/** Page 0 (the cover) to 7 (the back). `me`: whose copy this is, or -1. */
export function drawPage(s: State, page: number, me = -1): Mark[] {
  return [cover, peoplePage, planPage, roomPage, dutyPage, bringPage, rulePage, backPage][page]!(s, me);
}
export const paperOf = (s: State, page: number): string => (page === 0 || page === 7 ? PAPERS[s.paper]!.color : WARA);

/* ---------- on the screen ---------- */
const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (n: number) => String(Math.round(n * 100) / 100);
export function toSvg(marks: readonly Mark[]): string {
  return marks
    .map((k) => {
      if (k.k === 'p')
        return `<path d="${k.d}" fill="${k.f ?? 'none'}"${k.s ? ` stroke="${k.s}" stroke-width="${num(k.w ?? 2)}"` : ''}${k.m ? ` transform="matrix(${k.m.map(num).join(' ')})"` : ''}/>`;
      const wide = widthOf(k.v) * k.s;
      const squeeze = k.most && wide > k.most ? ` textLength="${num(k.most)}" lengthAdjust="spacingAndGlyphs"` : '';
      return `<text x="${num(k.x)}" y="${num(k.y)}" font-size="${num(k.s)}"${k.head ? ' class="ks-h"' : ''}${k.a ? ` text-anchor="${k.a === 'm' ? 'middle' : 'end'}"` : ''} fill="${k.f ?? INK}"${squeeze}>${esc(k.v)}</text>`;
    })
    .join('');
}
export const speck = 'M22 140h2M341 208h2M60 300l2 1M300 470h2M180 330l1 2M326 96l2 1M44 466h1M250 260h2';

/* ---------- on paper ---------- */
/**
 * Where each page stands on the one A4 sheet (four across, two down; the upper row upside down), so that it folds,
 * with one cut in the middle, into a book: 0 is the cover, 7 the back.
 */
export const SHEET: readonly { page: number; col: number; turned: boolean }[] = [
  { page: 4, col: 0, turned: true }, { page: 3, col: 1, turned: true }, { page: 2, col: 2, turned: true }, { page: 1, col: 3, turned: true },
  { page: 5, col: 0, turned: false }, { page: 6, col: 1, turned: false }, { page: 7, col: 2, turned: false }, { page: 0, col: 3, turned: false },
];
