/*
 * 今日の家。人の組み合わせと、くすぐれる回数。first は、はじめに何足くすぐると、かならず見分けられるか（scripts/kono-ashi-days.mjs で確かめた）。
 * 記号: 小文字は足1本、大文字は足2本（べつの所にある）。f ふつう / o おくれる / n 1回めは気づかない / i 1回だけ / u 動かない / g 止まる / t つられる（前の人に）
 * 日づけの順に使うので、足すのは終わりにだけ。
 */
export const HOUSES = [
  ['FOf', 3, 2],
  ['ffonn', 3, 3],
  ['FFf', 3, 2],
  ['Fffn', 3, 2],
  ['FFi', 3, 2],
  ['FNg', 3, 2],
  ['FOfg', 4, 1],
  ['fonng', 3, 3],
  ['FFg', 3, 2],
  ['Ffoi', 3, 2],
  ['FNf', 3, 2],
  ['FFfu', 4, 2],
  ['fnnig', 3, 3],
  ['Fnfg', 3, 2],
  ['Ffti', 3, 2],
  ['FFfo', 4, 2],
  ['ffnug', 3, 3],
  ['FGf', 3, 2],
  ['FFig', 4, 1],
  ['fffnn', 3, 3],
  ['FOfi', 4, 2],
  ['FFF', 4, 1],
  ['FOfn', 4, 2],
];
const WAY = { f: 'futsu', o: 'okure', n: 'nibui', i: 'ichido', u: 'ugokanai', g: 'gyaku', t: 'tsurare' };
const CAST = {
  f: [['お父さん', 'otou'], ['みどり', 'otona'], ['けんた', 'wakamono'], ['たかしさん', 'takashi']],
  o: [['じいじ', 'jii'], ['ばあば', 'gibo']],
  n: [['ひなた', 'juudai'], ['おじさん', 'gifu']],
  i: [['赤ちゃん', 'akan'], ['まご', 'onna']],
  u: [['カメ', 'kame']],
  g: [['ねこ', 'neko']],
  t: [['ゆうた', 'otoko']],
};
const COLORS = ['aka', 'ai', 'momo', 'kara', 'mido'];
/** 記号から、寝ている人たちを作る */
export function family(code) {
  const used = {};
  const all = [...code].map((c, i) => {
    const k = c.toLowerCase();
    const [name, look] = CAST[k][used[k] ?? 0];
    used[k] = (used[k] ?? 0) + 1;
    return { id: `p${i}`, name, look, color: COLORS[i], way: WAY[k], apart: c !== k, ...(k === 't' ? { with: `p${i - 1}` } : {}) };
  });
  return all;
}
