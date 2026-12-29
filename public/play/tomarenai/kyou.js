/*
 * 日がわりの面と、1週間の石けん。画面のことは何も知らない。
 * 月〜土の面を解くと、かけら（ちびた石けん）が1つ残る。日曜の面では、かけらを1つずつ貼ってすべる。働きは曜日ごとにちがう（rules.js）。
 * 持っていないかけらも借りられて、罰はない（借りた数が出るだけ）。だから、はじめて来た日曜でも遊べる。
 */
import { FROM, WEEKS } from './daily.js';
import { begin, parse, slide, trail } from './rules.js';

export { FROM };
export const DOW = ['月', '火', '水', '木', '金', '土', '日'];
/** かけらの色。月〜土 */
export const HUES = ['#f7b0bd', '#f5ad66', '#8fd2ea', '#a5d88b', '#ffd95c', '#c7b1ee'];
/** かけらを貼った1手に起きること。月〜土 */
export const SHORT = ['曲がる', '大きい', '抜ける', '消す', '置く', '2ます'];
export const POWER = ['1ます進んで、すべる向きの右手へ曲がる', 'ふくらんで大きくなる。排水口に落ちないが、すきまは通れない', '排水口に入ると、もう1つの排水口から出てくる', '通り道の木の桶を、ぜんぶはねとばして消す', 'いた所に黄色い桶を置く。桶は、当たるとすべって、排水口もふさぐ', '2ますで止まる'];
const DAY = 86400e3;
const ms = (ymd) => Date.parse(`${ymd}T00:00:00Z`);
export const shift = (ymd, n) => new Date(ms(ymd) + n * DAY).toISOString().slice(0, 10);
/** 日本の、いまの日 */
export const today = (now = Date.now()) => new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
/** 0 が月曜 */
export const dow = (ymd) => (new Date(ms(ymd)).getUTCDay() + 6) % 7;
export const monday = (ymd) => shift(ymd, -dow(ymd));
export const label = (ymd) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8))}`;

/** その日の面 */
export function levelOf(ymd) {
  const weeks = Math.round((ms(monday(ymd)) - ms(FROM)) / DAY / 7);
  const d = dow(ymd);
  const [flat, par, big] = WEEKS[((weeks % WEEKS.length) + WEEKS.length) % WEEKS.length][d].split(' ');
  const mid = flat.split('/');
  const edge = '#'.repeat(mid[0].length + 2);
  const lv = { rows: [edge, ...mid.map((r) => `#${r}#`), edge], id: ymd, day: ymd, d, i: d };
  if (d < 6) return { ...lv, par: Number(par), big: Number(big ?? 0) };
  return { ...lv, sunday: true, kit: 63, big: 0, par: Number(par) };
}
/** 使ったかけら（ビット）のうち、持っていない数 */
export const lent = (used, have) => [0, 1, 2, 3, 4, 5].filter((i) => used & (1 << i) && !have.includes(i)).length;
/** その週に残っているかけら（0〜5 の曜日） */
export const pieces = (days, mon) => [0, 1, 2, 3, 4, 5].filter((i) => days[shift(mon, i)]);

/** 前に解いた手順 p（向きの番号をならべた字。かけらを貼った手は、前に a〜f）から、石けんの通った道。解けない手順なら null */
export function retrace(lv, p) {
  const L = parse(lv.rows, lv.big, lv.kit ?? null);
  let s = begin(L);
  const ways = [[[s.x, s.y]], s.twin ? [s.twin] : []];
  for (const m of p.match(/[a-f]?[0-3]/g) ?? []) {
    const r = slide(L, s, Number(m.at(-1)), m.length > 1 ? 'abcdef'.indexOf(m[0]) : -1);
    if (!r || r.res === 'fall') return null;
    if (r.paths) {
      ways[0].push(...r.paths[0]);
      ways[1].push(...r.paths[1]);
      if (r.joined) for (const w of ways) w.push([r.next.x, r.next.y]);
    } else ways[0].push(...trail(r));
    s = r.next;
    if (r.res === 'win') return ways;
  }
  return null;
}
/** 覚えていた日ごとの記録を、使える形だけにする。{ n 手数, k 使ったかけらの数, b 借りた数, p 手順, hint } */
export function readDays(raw) {
  const out = {};
  for (const [ymd, v] of Object.entries(raw ?? {}).sort().slice(-60)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd) || !Number.isInteger(v?.n) || typeof v.p !== 'string' || !/^([a-f]?[0-3]){1,200}$/.test(v.p)) continue;
    out[ymd] = { n: v.n, p: v.p, ...(Number.isInteger(v.k) && v.k >= 0 && v.k <= 6 ? { k: v.k } : {}), ...(v.b > 0 && v.b <= 6 ? { b: v.b } : {}), ...(v.hint === true ? { hint: true } : {}) };
  }
  return out;
}
