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

/** 同じ事件でも、送るたびにちがう6文字になる。リンクを見ただけでは、やったかどうかは分からない。 */
export function toCode({ no, did, vote = null, salt }) {
  const v = no * 8 + (did ? 4 : 0) + VOTES.indexOf(vote);
  return two(salt) + two((v + mask(salt)) % N) + two(check(salt, v));
}
/** とどいたリンク。{ no, did, vote, salt } か、{ turn: true } か、null */
export function fromHash(hash, count) {
  if (!String(hash ?? '').startsWith(KEY)) return null;
  const code = hash.slice(KEY.length);
  if (code === TURN) return { turn: true };
  if (!/^[0-9a-z]{6}$/.test(code)) return null;
  const [salt, body, sum] = [0, 2, 4].map((i) => parseInt(code.slice(i, i + 2), 36));
  const v = (body - mask(salt) + N) % N;
  const no = v >> 3;
  if (sum !== check(salt, v) || no >= count || (v & 3) === 3) return null;
  return { no, did: (v & 4) > 0, vote: VOTES[v & 3], salt };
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
