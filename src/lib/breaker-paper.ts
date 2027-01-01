/**
 * 冷蔵庫に貼る紙 (/tools/breaker/): what goes over the contract of a house, as one A4 sheet. Only the breaker of the whole house
 * is reckoned: which room hangs on which line differs from house to house. Pure; tested in tests/breaker-paper.test.ts.
 */
import { ampOf, BASE, DEVICES, deviceOf, type House } from './breaker';
import { thing } from './breaker-art';

/** No list that could be found names these (2027-01-02): they go on the sheet only with the number off their own label. */
export const NEEDS_LABEL: readonly string[] = ['moufu', 'plate', 'toaster'];
export const hasNumber = (id: string, h: Pick<House, 'own'>) => !NEEDS_LABEL.includes(id) || h.own?.[id] !== undefined;

export interface Paper {
  amp: number;
  /** What runs all the time, without the refrigerator. */
  stay: string[];
  /** To be switched off before any of it is used. */
  off: string[];
  /** Goes over the contract even with all else off. */
  never: string[];
  /** At most so many at once, of `of`; null when the pairs say it all. */
  most: number | null;
  of: string[];
  /** Two that are too much by themselves. */
  pairs: [string, string][];
}
/** More pairs than this nobody reads from across a kitchen: then it is one at a time. */
const PAIRS = 3;

const subsets = (ids: readonly string[]) => Array.from({ length: 2 ** ids.length }, (_, bits) => ids.filter((_, i) => bits & (1 << i)));

/** The rules for these things, or null when nothing is to be said (fewer than two things, or all of them fit together). */
export function paperOf(use: readonly string[], stay: readonly string[], h: House): Paper | null {
  const amps = (ids: readonly string[]) => ids.reduce((s, id) => s + ampOf(id, h), 0);
  // The refrigerator is never asked to stop, so it is always reckoned with.
  const fits = (ids: readonly string[]) => Math.round((BASE + amps(['reizoko', ...ids])) * 10) / 10 <= h.amp;
  const never = use.filter((id) => !fits([id]));
  const jobs = use.filter((id) => !never.includes(id));
  const off = subsets(stay).toSorted((a, b) => a.length - b.length || amps(a) - amps(b))
    .find((s) => jobs.every((id) => fits([...stay.filter((x) => !s.includes(x)), id])))!;
  const rest = stay.filter((id) => !off.includes(id));
  // Too much together, and no longer so when any one of them is left out.
  const bad = subsets(jobs).filter((s) => s.length > 1 && !fits([...rest, ...s]) && s.every((id) => fits([...rest, ...s.filter((x) => x !== id)])));
  if (bad.length === 0 && off.length === 0 && never.length === 0) return null;
  const two = bad.filter((s) => s.length === 2) as [string, string][];
  const more = bad.filter((s) => s.length > 2);
  const among = (sets: readonly string[][]) => jobs.filter((id) => sets.some((s) => s.includes(id)));
  const paper = { amp: h.amp, stay: [...stay], off, never };
  if (two.length > PAIRS) return { ...paper, most: 1, of: among(bad), pairs: [] };
  if (more.length === 0) return { ...paper, most: null, of: [], pairs: two };
  return { ...paper, most: two.length ? 2 : Math.min(...more.map((s) => s.length)) - 1, of: among(more), pairs: two };
}

const nameOf = (id: string) => deviceOf(id).full ?? deviceOf(id).name;
const list = (ids: readonly string[]) => ids.map(nameOf).join('と');

/** The same in words, for whoever cannot see the sheet. */
export function paperWords(p: Paper): string {
  return [
    `${p.amp}Aの家の目安。`,
    p.off.length ? `先に${list(p.off)}を切る。` : '',
    p.most === null ? '' : `${p.of.map(nameOf).join('、')}は、いっしょに使うのは${p.most}つまで。`,
    ...p.pairs.map((two) => `${list(two)}は、いっしょに使わない。`),
    ...p.never.map((id) => `${nameOf(id)}は、1つだけで${p.amp}Aをこえる。`),
  ].join('');
}

export const SHEET = { width: 840, height: 1170 } as const;
const INK = '#1f1a17';
const ALARM = '#b3271a';
const text = (x: number, y: number, size: number, words: string, more = '') => `<text x="${x}" y="${y}" font-size="${size}" ${more}>${words}</text>`;
/** One thing on a ground of its own (half of them are nearly white), its name and number below, in a field of `w` by `h`. */
function one(id: string, x: number, y: number, w: number, tall: number, h: House): string {
  const size = Math.min(w * 0.62, (tall - 78) * 0.86);
  const ground = tall - 66;
  return `<rect x="${x + 8}" y="${y}" width="${w - 16}" height="${ground}" rx="22" fill="#dbe5e1"/>` +
    thing(id).replace('<svg ', `<svg x="${x + (w - size) / 2}" y="${y + (ground - size * 1.05) / 2}" width="${size}" height="${size * 1.05}" `) +
    text(x + w / 2, y + ground + 40, w < 300 ? 25 : 32, `${nameOf(id)}<tspan font-weight="400" font-size="${w < 300 ? 19 : 24}" dx="10">${ampOf(id, h)}A</tspan>`, 'text-anchor="middle" font-weight="700"');
}
const eyes = (x: number, y: number, r: number) => [0, r * 2.5].map((d) => `<circle cx="${x + d}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + d - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.45}" fill="${INK}"/>`).join('');

/** The sheet as one drawing: what hangs on the door, what is printed and what is kept are the same. */
export function paperSvg(p: Paper, h: House, day: string): string {
  const out: string[] = [];
  const left = 50;
  let y = 76;
  const top = `契約が${p.amp}Aの家${p.stay.length ? `　${p.stay.map(nameOf).join('・')}がついているとき` : ''}`;
  out.push(text(left, y, Math.min(28, 740 / top.length), top, 'font-weight="700"'));
  y += 12;
  if (p.off.length) {
    const words = `先に${list(p.off)}を切る`;
    y += 74;
    out.push(text(left, y, Math.min(62, 740 / words.length), words, 'font-weight="800"'));
    y += 8;
  }
  const dark = 880;
  const load = (ids: readonly string[]) => Math.round((BASE + [...p.stay.filter((id) => !p.off.includes(id)), 'reizoko', ...ids].reduce((n, id) => n + ampOf(id, h), 0)) * 10) / 10;
  // What comes below the pictures has its place first; they fill what is left.
  const foot = dark - 24 - p.never.length * 40;
  if (p.most !== null) {
    y += 104;
    out.push(text(left, y, 92, p.most === 1 ? '使うのは1つずつ' : `同時に${p.most}つまで`, `font-weight="800" fill="${ALARM}"`));
    const over = p.of.toSorted((a, b) => ampOf(b, h) - ampOf(a, h)).slice(0, p.most + 1);
    y += 46;
    const such = `下の絵の家電のこと。${list(over)}を使うと、全部で${load(over)}A`;
    out.push(text(left, y, Math.min(26, 740 / such.length), such));
    y += 26;
    const end = foot - p.pairs.length * 52;
    const cols = p.of.length <= 4 ? 2 : 3;
    const lines = Math.ceil(p.of.length / cols);
    p.of.forEach((id, i) => out.push(one(id, left - 8 + (756 / cols) * (i % cols), y + ((end - y) / lines) * Math.floor(i / cols), 756 / cols, (end - y) / lines - 8, h)));
    y = end;
    for (const two of p.pairs) out.push(text(left, (y += 46), 33, `${list(two)}は、2つでもだめ`, `font-weight="800" fill="${ALARM}"`));
  } else if (p.pairs.length) {
    y += 104;
    out.push(text(left, y, 80, 'いっしょに使わない', `font-weight="800" fill="${ALARM}"`));
    y += 30;
    const tall = (foot - y) / p.pairs.length;
    for (const [a, b] of p.pairs) {
      out.push(one(a, left - 8, y, 328, tall - 8, h), one(b, left + 420, y, 328, tall - 8, h));
      out.push(`<path d="M392 ${y + tall / 2 - 62}l56 56m0-56l-56 56" stroke="${ALARM}" stroke-width="16" stroke-linecap="round"/>`);
      y += tall;
    }
  }
  for (const id of p.never) {
    y += 40;
    out.push(text(left, y, 28, `${nameOf(id)}（${ampOf(id, h)}A）は、1つだけで${p.amp}Aをこえます`, 'font-weight="700"'));
  }
  out.push(`<rect y="${dark}" width="840" height="126" fill="${INK}"/>`, eyes(660, dark + 50, 15), eyes(742, dark + 82, 12),
    text(left, dark + 54, 28, 'ブレーカーが落ちたら、1つ切ってから上げる', 'font-weight="800" fill="#fff"'),
    text(left, dark + 96, 22, '上げてもすぐ落ちるなら、上げ直さずに電気の店へ', 'fill="#fff"'));
  const small = [
    `数字は目安です。全部の合計には、冷蔵庫と照明の${Math.round((BASE + ampOf('reizoko', h)) * 10) / 10}Aも入っています。`,
    '台所だけの小さいスイッチが、先に落ちることもあります。',
    '延長コードは、つないだもの全部で15Aまで。こえると熱くなって危険です。',
    `${day}に作りました　ai.degucha.com/tools/breaker/`,
  ];
  small.forEach((line, i) => out.push(text(left, dark + 166 + i * 32, 20, line)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SHEET.width} ${SHEET.height}" width="${SHEET.width}" height="${SHEET.height}" font-family="'Hiragino Sans','Yu Gothic','Noto Sans JP','Noto Sans CJK JP',sans-serif" fill="${INK}"><rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>`;
}

export const USABLE = DEVICES.filter((d) => d.min);
export const STANDING = DEVICES.filter((d) => !d.min && !d.keep);
