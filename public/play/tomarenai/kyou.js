/*
 * 日がわりの面と、1週間の石けん。画面のことは何も知らない。
 * 月〜土の面を解くと、かけら（ちびた石けん）が1つ残る。日曜は、かけらを何個くっつけるかを自分で決めて、さいごの面へ。
 * くっつけた数だけ大きいまますべれるが、多いほど良いわけではない（いちばん短い道は、ちょうどの数のときだけ）。
 */
import { FROM, WEEKS } from './daily.js';
import { begin, parse, slide } from './rules.js';

export { FROM };
export const DOW = ['月', '火', '水', '木', '金', '土', '日'];
/** かけらの色。月〜土 */
export const HUES = ['#f7b0bd', '#f5ad66', '#8fd2ea', '#a5d88b', '#ffd95c', '#c7b1ee'];
/** その日の面に出る物 */
export const THEME = ['せまいすきま', 'マット', '泡', '排水口とすきま', '黄色い桶', '2つの石けん', 'かけらを使う面'];
const DAY = 86400e3;
const ms = (ymd) => Date.parse(`${ymd}T00:00:00Z`);
export const shift = (ymd, n) => new Date(ms(ymd) + n * DAY).toISOString().slice(0, 10);
/** 日本の、いまの日 */
export const today = (now = Date.now()) => new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
/** 0 が月曜 */
export const dow = (ymd) => (new Date(ms(ymd)).getUTCDay() + 6) % 7;
export const monday = (ymd) => shift(ymd, -dow(ymd));
export const label = (ymd) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8))}`;

/** その日の面。日曜の pars[k] は、かけらを k 個くっつけたときの、いちばん短い手数 */
export function levelOf(ymd) {
  const weeks = Math.round((ms(monday(ymd)) - ms(FROM)) / DAY / 7);
  const d = dow(ymd);
  const [flat, par, big] = WEEKS[((weeks % WEEKS.length) + WEEKS.length) % WEEKS.length][d].split(' ');
  const mid = flat.split('/');
  const edge = '#'.repeat(mid[0].length + 2);
  const lv = { rows: [edge, ...mid.map((r) => `#${r}#`), edge], id: ymd, day: ymd, d, i: d };
  if (d < 6) return { ...lv, par: Number(par), big: Number(big ?? 0) };
  return { ...lv, sunday: true, pars: par.split(',').map(Number), big: 0, par: 0 };
}
/** 手もちのかけらで、いちばん短い手数と、そのときの数 */
export function bestWith(pars, have) {
  const can = pars.slice(0, have + 1);
  const par = Math.min(...can);
  return { par, k: can.indexOf(par) };
}
/** その週に残っているかけら（0〜5 の曜日） */
export const pieces = (days, mon) => [0, 1, 2, 3, 4, 5].filter((i) => days[shift(mon, i)]);

/** 前に解いた手順 p（向きの番号をならべた字）から、石けんの通った道。解けない手順なら null */
export function retrace(lv, p, k = 0) {
  const L = parse(lv.rows, lv.sunday ? k : lv.big);
  let s = begin(L);
  const ways = [[[s.x, s.y]], s.twin ? [s.twin] : []];
  for (const ch of p) {
    const r = slide(L, s, Number(ch));
    if (!r || r.res === 'fall') return null;
    if (r.paths) {
      ways[0].push(...r.paths[0]);
      ways[1].push(...r.paths[1]);
      if (r.joined) for (const w of ways) w.push([r.next.x, r.next.y]);
    } else ways[0].push(...r.path);
    s = r.next;
    if (r.res === 'win') return ways;
  }
  return null;
}
/** 覚えていた日ごとの記録を、使える形だけにする。{ n 手数, k くっつけた数, p 手順, hint } */
export function readDays(raw) {
  const out = {};
  for (const [ymd, v] of Object.entries(raw ?? {}).sort().slice(-60)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd) || !Number.isInteger(v?.n) || typeof v.p !== 'string' || !/^[0-3]{1,200}$/.test(v.p)) continue;
    out[ymd] = { n: v.n, p: v.p, ...(Number.isInteger(v.k) && v.k >= 0 && v.k <= 6 ? { k: v.k } : {}), ...(v.hint === true ? { hint: true } : {}) };
  }
  return out;
}
