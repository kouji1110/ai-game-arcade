// 「はなれた人と裁判」のリンク。運ぶのは番号だけ（どの事件か、やったか、判決）。書いた言葉は入れない。
// 番号は CASES の順。もう送られたリンクが生きているので、事件は、かならず最後に足す。
export const KEY = '#hanareta-saiban=';
/** 「こんどは、あなたが被告人」と送るときの、番号のないリンク */
export const TURN = 'hikoku';
const N = 36 ** 2;
const mask = (salt) => (salt * 7919 + 331) % N;
const check = (salt, v) => (salt * 31 + v * 17 + 5) % N;
const two = (n) => n.toString(36).padStart(2, '0');
const VOTES = [null, 'yuzai', 'muzai'];

/** 判決のリンクのうしろに付く2文字: 裁判官が、どの証拠であやしんだか（第593回から。ない判決も、そのまま開く） */
const SEEN = N / 8;
const tick = (salt, v) => (salt * 13 + v * 7 + 3) % SEEN;
const bits = (eyes) => eyes.reduce((n, e, i) => n + (e ? 1 << i : 0), 0);

/**
 * 同じ事件でも、送るたびにちがう6文字になる。リンクを見ただけでは、やったかどうかは分からない。
 * eyes: 証拠ごとの [あやしんだか, …]。say: 裁判官のひとことの番号（1から。0 はなし）。どちらも判決があるときだけ
 */
export function toCode({ no, did, vote = null, salt, eyes = null, say = 0 }) {
  const v = no * 8 + (did ? 4 : 0) + VOTES.indexOf(vote);
  return two(salt) + two((v + mask(salt)) % N) + two(check(salt, v)) + (vote && eyes ? two(bits(eyes) * SEEN + tick(salt, v)) + (say ? two(say * SEEN + tick(salt, v)) : '') : '');
}
/** とどいたリンク。{ no, did, vote, salt, eyes } か、{ turn: true } か、null */
export function fromHash(hash, count) {
  if (!String(hash ?? '').startsWith(KEY)) return null;
  const code = hash.slice(KEY.length);
  if (code === TURN) return { turn: true };
  if (!/^[0-9a-z]{6}([0-9a-z]{2}){0,2}$/.test(code)) return null;
  const [salt, body, sum] = [0, 2, 4].map((i) => parseInt(code.slice(i, i + 2), 36));
  const v = (body - mask(salt) + N) % N;
  const no = v >> 3;
  if (sum !== check(salt, v) || no >= count || (v & 3) === 3) return null;
  const got = { no, did: (v & 4) > 0, vote: VOTES[v & 3], salt, eyes: null, say: 0 };
  if (code.length === 6) return got;
  const more = parseInt(code.slice(6, 8), 36);
  const last = code.length > 8 ? parseInt(code.slice(8), 36) : 0;
  if (!got.vote || more % SEEN !== tick(salt, v)) return null;
  const say = Math.floor(last / SEEN);
  if (code.length > 8 && (last % SEEN !== tick(salt, v) || say < 1 || say > SAYS)) return null;
  return { ...got, say, eyes: [0, 1, 2].map((i) => ((Math.floor(more / SEEN) >> i) & 1) === 1) };
}

/** 裁判官のひとこと。リンクには番号だけが入るので、ならびは変えない（足せるのは7つめまで） */
export const REMARKS = {
  'yuzai-true': ['いいわけが、長い。', '現場にいた人しか知らないことを、書いています。', 'いつもは「わたし」なんて言わないのに。', 'ちょっとだけ、信じたかった。', 'じつは、わたしもやったことがある。', '最初の1行で分かりました。'],
  'yuzai-false': ['疑って、ごめんなさい。', 'ほんとうの理由のほうが、有罪。', '最初から、そっちを言って。', 'やっていないのに、あやしすぎる。', 'この話は、だれにも言いません。たぶん。', 'むしろ、やっていてほしかった。'],
  'muzai-true': ['信じたのに。', 'つぎに会うとき、ゆっくり聞きます。', 'うそが、うまくなりましたね。', '無罪のまま、何かおごってください。', '毎年、この日に言います。', 'くやしいので、もう1回。'],
  'muzai-false': ['最初から、信じていました。', 'そこまで言わなくても、無罪でした。', '知らないほうが、よかった。', 'きょうのことは、忘れる努力をします。', 'やっていてくれたほうが、話しやすかった。', '無罪。ただし、あした会いづらい。'],
};
const SAYS = 6;

/** 送る文と、そこから「いいわけ」だけを取り出す所。ことばの並びを変えるときは、2つをいっしょに */
const SAID = 'いいわけ：';
const ASK = '有罪か無罪か、決めてください。';
export const message = (crime, said) => `【裁判】${crime}\nわたしは、やっていません。${said ? `\n${SAID}${said}` : 'わけはこれから話します。'}\n${ASK}`;
/** 裁判官が貼った文。送られた文まるごとでも、いいわけの所だけでもよい。リンクは落とす */
export function excuseIn(pasted) {
  const text = String(pasted ?? '').replace(/https?:\/\/\S+/g, '');
  const from = text.indexOf(SAID);
  const body = (from < 0 ? text : text.slice(from + SAID.length)).split(ASK)[0];
  // いいわけの付いていない文を貼ったとき
  if (from < 0 && body.includes('【裁判】')) return '';
  return body.replace(/\s+/g, ' ').trim().slice(0, 200);
}

const KAZU = ['一', '二', '三'];
/** 裁判官の顔と判決をならべて、ひとこと */
export function looked(eyes, vote) {
  const odd = KAZU.filter((_, i) => eyes[i]).map((k) => `証拠${k}`);
  if (vote === 'yuzai') return ['3つともうなずいたのに、有罪。', `決め手は${odd[0]}。`, `あやしまれたのは、${odd.join('と')}。`, '1つも信じてもらえませんでした。'][odd.length];
  return ['1つもあやしまれませんでした。', `${odd[0]}だけは、あぶなかった。`, `${odd.join('と')}であやしまれて、それでも無罪。`, '3つとも首をかしげたのに、無罪。'][odd.length];
}

/** 被告人にとどく判決 */
const HEARD = {
  'yuzai-true': ['見ぬかれました', '刑: '],
  'yuzai-false': ['ほんとうのことを言ったのに', '裁判官は、もう真実を見ました。「疑ってごめんなさい」を待ちましょう。'],
  'muzai-true': ['にげきりました', '刑はありません。ただし裁判官は、もうぜんぶ知っています。'],
  'muzai-false': ['信じてもらえました', '無罪です。はずかしいことは、知られました。'],
};
export function heard(vote, did, sentence) {
  const [head, tail] = HEARD[`${vote}-${did}`];
  return { head, tail: vote === 'yuzai' && did ? `${tail}${sentence}動画にして、裁判官に送ること。` : tail };
}
