/* こどもの えにっき（/kodomo/）に、書いた絵を1文で書く。絵が動いてすることは、alive.js と同じ。 */
const SAID = {
  kao: 'そらの かおがおおきな くしゃみを した。',
  hitsuji: 'そらに ひつじを かいた。めえと ないた。',
  kujira: 'そらに くじらを かいた。しおを ふいた。',
  tsukushi: 'つくしを かいたら、にょきっと はえた。',
  shishi: 'ししを かいたら、がおー、にゃと いった。',
};
export const said = (id) => SAID[id] ?? 'たこでそらに えを かいた。';
/** その日の、はじめの絵（日本の日付で、1日ずつ次へ）。 */
export const firstOf = (ms, count) => Math.floor((ms + 9 * 3600e3) / 864e5) % count;
