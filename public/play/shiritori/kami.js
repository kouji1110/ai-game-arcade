/*
 * 「紙を書く」: 紙を5枚、自分で書く。運転している人が何を言うかは、書くときには分からない。
 * 書いた紙はリンクで友だちに渡せる。友だちは、自分の言葉を「ん」で終わらせるたびに、この紙を1枚ずつはられる。
 * 紙はブラウザの中とリンクの # のあとだけにある（サーバーには送られない）。
 */
import { WORDS, headOf, tailOf } from './words.js';
import { kanaOnly, wrong } from './logic.js';

export const SHEETS = 5;
export const LONGEST = 9;
const PLAIN = Object.fromEntries([...'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'].map((c, i) => [c, [...'かきくけこさしすせそたちつてとはひふへほはひふへほ'][i]]));
/** 点や丸のつく字は、とった字で受けてよい。「を」は「お」 */
export const plain = (c) => PLAIN[c] ?? { を: 'お', ぢ: 'ち', ゔ: 'う' }[c] ?? c;
export const plainTail = (s) => plain(tailOf(s));

/** 紙として使えるか。よければ null、だめなら、子どもの言うわけ */
export function badPaper(text, others = []) {
  const s = kanaOnly(text);
  if (!text.trim()) return 'まだ、なにも書いてない。';
  if (!s || /^ー/.test(s)) return 'ひらがなか、カタカナだけ。';
  if (s.length < 2) return 'もう1文字、ほしい。';
  if (s.length > LONGEST) return `紙に入らない。${LONGEST}文字まで。`;
  if (plainTail(s) === 'ん') return '「ん」で終わったら、まけちゃうよ。';
  if (others.includes(s)) return 'おなじ紙が、もうあるよ。';
  return null;
}

/** 「まかせる」で入る紙 */
export const IDEAS = 'のくつした だいすき のなみだ をさがせ ばくはつ のおひるね かもしれない におこられた のひみつ をかぶる ですけど のゆうれい はどこだ のおとうと をわすれた のひげ とけっこう のうらがわ がひかる せんせい のおつり みっつ をなでる のけっこんしき がにげた じゃだめ のにおい はもうない'.split(' ');
/** 空いている所を、うまる言葉で。random は 0以上1未満を返す */
export function fill(papers, random = Math.random) {
  const rest = IDEAS.filter((p) => !papers.some((q) => kanaOnly(q) === p));
  return papers.map((p) => (p.trim() ? p : rest.splice(Math.floor(random() * rest.length), 1)[0]));
}

/** 運転している人の、つぎの言葉。もう言っていない、その字から始まるもの（なければ undefined） */
export function driversWord(letter, used, random = Math.random) {
  const can = WORDS.map((w) => w.s).filter((s) => (!letter || headOf(s) === letter) && !used.includes(s));
  return can[Math.floor(random() * can.length)];
}

/* ---- リンク。1文字を2桁に（ぁ が 00）。紙と紙のあいだは - ---- */
export const LINK = '#tomodachi-no-kami=';
const code = (c) => (c === 'ー' ? 90 : c.charCodeAt(0) - 0x3041);
const char = (n) => (n === 90 ? 'ー' : String.fromCharCode(n + 0x3041));
export const pack = (papers) => LINK + papers.map((p) => [...p].map((c) => String(code(c)).padStart(2, '0')).join('')).join('-');
export function unpack(hash) {
  const m = /^#tomodachi-no-kami=((?:\d\d){2,9}(?:-(?:\d\d){2,9}){4})$/.exec(String(hash ?? ''));
  if (!m) return null;
  const papers = m[1].split('-').map((p) => p.match(/../g).map((n) => char(Number(n))).join(''));
  return papers.every((p, i) => kanaOnly(p) === p && badPaper(p, papers.slice(0, i)) === null) ? papers : null;
}

/* ---- 答え。友だちの言葉（1〜5つ）を、紙のあとに _ でつなぐ。しりとりになっていないものは受けない ---- */
export const BACK = '#tomodachi-no-kotae=';
const digits = (p) => [...p].map((c) => String(code(c)).padStart(2, '0')).join('');
export const packBack = (papers, words) => `${BACK}${papers.map(digits).join('-')}_${words.map(digits).join('-')}`;
export function unpackBack(hash) {
  const m = /^#tomodachi-no-kotae=([\d-]{24,94})_((?:\d\d){2,16}(?:-(?:\d\d){2,16}){0,4})$/.exec(String(hash ?? ''));
  const papers = m && unpack(LINK + m[1]);
  if (!papers) return null;
  const words = m[2].split('-').map((w) => w.match(/../g).map((n) => char(Number(n))).join(''));
  const fits = words.every((w, i) => kanaOnly(w) === w && wrong(w, i ? plainTail(papers[i - 1]) : 'り', words.slice(0, i), plain) === null);
  return fits ? { papers, words } : null;
}
