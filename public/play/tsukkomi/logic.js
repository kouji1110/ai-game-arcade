/* つっこみは1回だけ: 考えるところ。画面のことは知らない */
import { HALL, NETA } from './neta.js';
export const PRE = 0; // 話が始まる前
export const NEVER = 99;
export const TOTAL = NETA.reduce((n, x) => n + x.beats.length, 0);
/** 画面に出す1行と、つっこめるようになる所（何字めか） */
export function line(neta, k) {
  const raw = neta.beats[k][0];
  const at = raw.indexOf('|');
  return { text: raw.replace('|', ''), at: at < 0 ? 0 : at };
}
/** k 行めを shown 字まで言ったところで押すと、何行めにつっこんだことになるか（1 から。0 は話の前） */
export function beatAt(neta, k, shown) {
  if (k < 0) return PRE;
  const { at } = line(neta, k);
  return shown > at ? k + 1 : k;
}
/** つっこんだ結果。b は beatAt の数 */
export function hit(neta, b) {
  const [t, r, n] = b === PRE ? neta.pre : neta.beats[b - 1].slice(1);
  return { t, r, n };
}
/** こっちを向いている鼻の数。押したら笑う人の数と、いつも同じ */
export const noses = (neta, b) => hit(neta, b).n;
export const best = (neta) => Math.max(...neta.beats.map((x) => x[3]));

const LETTERS = 'abcdefghjkmnpqrstuvwxyz';
const sum = (d) => LETTERS[[...d].reduce((a, c, i) => a + (Number(c) + 3) * (i * 7 + 5), 0) % LETTERS.length];
/** 友だちに送るのは数だけ: ネタの番号（10本めは 0）・何行めか・たしかめの1字 */
export function toCode(k, b) {
  const d = `${(k + 1) % 10}${String(b).padStart(2, '0')}`;
  return d + sum(d);
}
export function fromCode(hash) {
  const m = /[#&]pashin=(\d)(\d\d)([a-z])(?:$|&)/.exec(hash ?? '');
  if (!m || sum(m[1] + m[2]) !== m[3]) return null;
  const k = (Number(m[1]) + 9) % 10;
  const b = Number(m[2]);
  if (!NETA[k] || (b !== NEVER && b > NETA[k].beats.length)) return null;
  return { k, b };
}
/** found: { ネタの id: [つっこんだ行] }。ネタは1本聞くと、次が1本あく */
export const heard = (log, id) => (log[id]?.length ?? 0) > 0;
export const open = (log, k) => k === 0 || heard(log, NETA[k].id) || heard(log, NETA[k - 1].id);
export const foundIn = (log, neta) => (log[neta.id] ?? []).filter((b) => b > 0 && b <= neta.beats.length).length;
export const found = (log) => NETA.reduce((n, x) => n + foundIn(log, x), 0);
/** 送る文。つっこみの言葉は書かない */
export function letter(k, b) {
  const x = NETA[k];
  const q = 'あなたなら、どこでつっこむ？';
  if (b === NEVER) return `漫才「${x.title}」に、さいごまでつっこめませんでした。\n${q}`;
  const { n } = hit(x, b);
  const where = b === PRE ? '話が始まる前に' : b === 1 ? '1行めで、もう' : `${b}行めまで待って`;
  return `漫才「${x.title}」に、${where}つっこみました。\n40人のうち${n}人が笑いました。\n${q}`;
}
export { HALL, NETA };
