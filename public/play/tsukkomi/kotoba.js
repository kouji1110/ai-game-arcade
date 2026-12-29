/* 自分の言葉でつっこむ: 言葉の直し方、相方の返し、リンク。画面のことは知らない */
import { HALL, NETA } from './neta.js';
export const LONGEST = 14;
const UNSEEN = 99; // まだ、だれも笑う人数を決めていない

/** 改行や見えない字を取り、14字まで */
export const clean = (s) => [...String(s ?? '').normalize('NFC').replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim()].slice(0, LONGEST).join('');
export const fine = (s) => /[\p{L}\p{N}]/u.test(s) && !/(https?:|www\.|\.(com|net|jp|org)\b)/i.test(s);
const plain = (s) => s.replace(/[^\p{L}\p{N}]/gu, '');

/** 言った言葉が、そのあとどこへ行ったか。W は書いた言葉のまま */
const WENT = [
  'カメが「W」をおぼえた。家の人は、どこでおぼえたのか知らない。',
  '相方は寝る前に、暗い部屋で「W」と言ってみた。何かがちがった。',
  '帰り道、前を歩く知らない人が「W」と小さく練習していた。',
  '次の朝、お客さんの1人が課長に「W」と言ってしまった。',
  '町民会館の人が、赤い箱のうらに「W」と書いた。次に使う人のために。',
  'お客さんの夫婦が、帰りの車で「W」を使ってけんかした。3回めで二人とも笑った。',
];
/** nth: 何度言いなおしたか。言いなおすたびに、ちがう話になる */
export const went = (words, nth) => WENT[nth % WENT.length].replace('W', () => words);
/**
 * 相方の返しは、その行のもとの返し。おかしな行への返しなので、どう言われてもたいてい話が合う
 * （言い方だけを見て返す形は、役の4人が「中身を聞いていない」と書いてやめた）
 */
export function answer(words, k, b) {
  const [, t, r] = NETA[k].beats[b - 1];
  const w = plain(words);
  if (w === plain(t)) return '台本、読んだな？';
  if (/なんでやねん/.test(w)) return 'それは、みんなのやつだろ';
  return r;
}

/** 笑った人数ごとの、そのあと */
export function after(n) {
  if (n === 0) return '40人がだまってこっちを見たまま帰った。';
  if (n < 10) return '笑わなかった人が、笑った人に意味を聞いている。';
  if (n < 27) return 'どこが面白かったかでお客さんが帰り道にもめた。';
  if (n < HALL) return '帰りの電車で相方がその言葉を3回まねした。';
  return '相方が台本のその行にだまって書きたした。';
}

const check = (d) => 'abcdefghjkmnpqrstuvwxyz'[[...d].reduce((a, c, i) => a + (parseInt(c, 36) + 3) * ((i % 11) * 7 + 5), 0) % 23];
/** ネタの番号・行・笑った人数・言葉（1字を4けた）・たしかめの1字。サイトのほかの所を通るので、小文字と数字だけ */
export function pack(k, b, words, n = null) {
  const two = (v) => String(v).padStart(2, '0');
  let d = `${k + 1}${two(b)}${two(n ?? UNSEEN)}`;
  for (let i = 0; i < words.length; i += 1) d += words.charCodeAt(i).toString(36).padStart(4, '0');
  return d + check(d);
}
export function unpack(hash) {
  const m = /[#&]jibun-de=(\d)(\d\d)(\d\d)((?:[0-9a-z]{4})+)([a-z])(?:$|&)/.exec(hash ?? '');
  if (!m || check(m[1] + m[2] + m[3] + m[4]) !== m[5]) return null;
  const [k, b, n] = [Number(m[1]) - 1, Number(m[2]), Number(m[3])];
  if (!NETA[k] || b < 1 || b > NETA[k].beats.length || (n > HALL && n !== UNSEEN)) return null;
  const words = String.fromCharCode(...m[4].match(/.{4}/g).map((x) => parseInt(x, 36)));
  if (words !== clean(words) || !fine(words)) return null;
  return { k, b, words, n: n === UNSEEN ? null : n };
}
/** 送る文。言葉は書かない。舞台で聞いてもらう */
export const dareText = (k, b) => `漫才「${NETA[k].title}」の${b}行めに、自分の言葉でつっこんだ。\n何人笑うかは、そっちで決めて。`;
export const backText = (n) => (n === 0 ? 'あなたのつっこみ、だれも笑わなかった。' : n === HALL ? 'あなたのつっこみで、40人全員が笑った。' : `あなたのつっこみで、${n}人笑った。`);
