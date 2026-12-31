/* つっこみは1回だけ: 考えるところ。画面のことは知らない */
import { HALL, NETA } from './neta.js';
export const PRE = 0; // 話が始まる前
export const NEVER = 99;
export const TOTAL = NETA.reduce((n, x) => n + x.ends.length + 1, 0);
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
  const [t, r, much] = b === PRE ? neta.pre : neta.beats[b - 1].slice(1);
  // 全員が笑うのは、山の1か所だけ。となりの行では、よくて27人
  return { t, r, much, n: much === HALL ? HALL : Math.round(much * 0.7) };
}
/** 笑った人の数。つっこめなかったら 0 */
export const laughs = (neta, b) => (b === NEVER ? 0 : hit(neta, b).n);
/** 「3行めでつっこんで、12人」 */
export const pressed = (neta, b) => (b === NEVER ? 'さいごまでつっこめませんでした' : `${b === PRE ? '話の前に' : `${b}行めで`}つっこんで、${laughs(neta, b)}人でした`);
export const versus = (me, friend) => (me === friend ? '引き分けです。' : me > friend ? `あなたの勝ち、${me - friend}人ちがいです。` : `${friend - me}人、負けました。`);
/** その終わり。押した行がちがえば、起きることもちがう */
export const ending = (neta, b) => (b === NEVER ? neta.nobody : [...neta.ends].reverse().find(([from]) => b >= from)[1]);
/**
 * こっちを向いている鼻の数。おかしくなるほどふえ、FULL より上のところからは全員が向く。
 * そこから先は「いまが山か、まだ上があるか」を、話を読んで自分で決める（数を見せると、読まなくても当たる）
 */
export const FULL = 27;
export const noses = (neta, b) => {
  const { much } = hit(neta, b);
  return much >= FULL ? HALL : much;
};
export const best = (neta) => Math.max(...neta.beats.map((x) => x[3]));

const LETTERS = 'abcdefghjkmnpqrstuvwxyz';
const sum = (d) => LETTERS[[...d].reduce((a, c, i) => a + (Number(c) + 3) * (i * 7 + 5), 0) % LETTERS.length];
/** 友だちに送るのは数だけ: ネタの番号・何行めか・たしかめの1字 */
export function toCode(k, b) {
  const d = `${k + 1}${String(b).padStart(2, '0')}`;
  return d + sum(d);
}
export function fromCode(hash) {
  const m = /[#&]pashin=(\d)(\d\d)([a-z])(?:$|&)/.exec(hash ?? '');
  if (!m || sum(m[1] + m[2]) !== m[3]) return null;
  const k = Number(m[1]) - 1;
  const b = Number(m[2]);
  if (!NETA[k] || (b !== NEVER && b > NETA[k].beats.length)) return null;
  return { k, b };
}
/** found: { ネタの id: [つっこんだ行] }。ネタは1本聞くと、次が1本あく */
export const heard = (log, id) => (log[id]?.length ?? 0) > 0;
export const open = (log, k) => k === 0 || heard(log, NETA[k].id) || heard(log, NETA[k - 1].id);
/** 集めるのは「終わり」。押した行が近ければ同じ終わりなので、全部の行を押さなくてよい */
export const endsOf = (neta) => neta.ends.length + 1;
export const foundIn = (log, neta) => new Set((log[neta.id] ?? []).filter((b) => b === NEVER || b <= neta.beats.length).map((b) => ending(neta, b))).size;
export const found = (log) => NETA.reduce((n, x) => n + foundIn(log, x), 0);
/** 送る文。点ではなく、話の終わりを送る。つっこみの言葉は書かない */
export function letter(k, b) {
  const x = NETA[k];
  if (b === NEVER) return `漫才「${x.title}」。つっこみそこねて、さいごまで聞いた。\n${ending(x, b)}`;
  const n = `${laughs(x, b)}人が笑った。`;
  // 何につっこんだのかが書いてないと、受けとった人には何の話か分からない。自分の言葉は書かない（ひらいた画面で見る）
  if (b === PRE) return `漫才「${x.title}」。相方が話しだす前に、つっこんだ。${n}\n${ending(x, b)}`;
  return `相方「${line(x, b - 1).text}」\nここで、1回だけのつっこみを使った。${n}\n${ending(x, b)}`;
}
/** 箱がからになったあとの言い方 */
export const softly = (t) => `${t.replace(/[！？!?]+/g, '……').replace(/……\s+/g, '……').replace(/(……)?$/, '')}……`;
export { HALL, NETA };
