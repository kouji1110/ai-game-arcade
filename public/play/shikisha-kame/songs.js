/*
 * 4つの曲。節は、だれでも使える古い曲（きらきら星・きよしこの夜・蛍の光・歓喜の歌）で、言葉は、ここだけのもの。
 * 音は「度:拍」。1〜7 がドレミ、1' が1つ上、.5 が1つ下。言葉は、1つの音に1つ（「しょ」は1つ）。
 * chords は、1拍に1つ。events は { beat, who, kind }（kind は doze / coat）。人は 0〜17、前の列から6人ずつ（番号を6で割ったあまりが、左から何番めか）。
 */
const line = (s) => s.trim().split(/\s+/).map((t) => { const [deg, len = '1'] = t.split(':'); return [deg, Number(len)]; });
const letters = (s) => s.replace(/[\s　]/g, '').match(/.[ゃゅょ]?/g);
const bars = (s, n) => s.trim().split(/\s+/).flatMap((c) => Array.from({ length: n }, () => Number(c)));
const each = (s) => s.trim().split(/\s+/).map(Number);
const at = (beat, kind, ...who) => who.map((w) => ({ beat, kind, who: w }));

const JOY = '3 3 4 5  5 4 3 2  1 1 2 3';
const JOY_CH = '1 1 5 1  1 5 1 5  1 1 5 1';
const JOY_B = '2 2 3 1  2 3:.5 4:.5 3 1  2 3:.5 4:.5 3 2  1 2 .5';
const JOY_B_CH = '5 5 1 1  5 5 1 1  5 5 1 5  6 2 5 1';

export const SONGS = [
  {
    id: 'hoshi', name: 'きらきら星', sub: '練習', key: 65, bar: 4, tempo: 0.55, pass: 80,
    words: ['ねむくなるのは', 'おひるのあとの', 'れんしゅうだから', 'まどのひがさす', 'おじさんがもう', 'ゆめをみている'],
    show: ['ねむくなるのは', 'お昼のあとの', '練習だから', '窓の日がさす', 'おじさんが もう', 'ゆめを見ている'],
    lines: ['1 1 5 5 6 6 5:2', '4 4 3 3 2 2 1:2', '5 5 4 4 3 3 2:2', '5 5 4 4 3 3 2:2', '1 1 5 5 6 6 5:2', '4 4 3 3 2 2 1:2'],
    chords: bars('1 1 4 1  4 1 5 1  1 4 1 5  1 4 1 5  1 1 4 1  4 1 5 1', 2),
    events: [...at(7, 'doze', 10), ...at(14, 'doze', 0), ...at(20, 'doze', 5, 17), ...at(27, 'doze', 7, 13), ...at(32, 'doze', 3, 10), ...at(40, 'doze', 11, 4)],
  },
  {
    id: 'yoru', name: 'きよしこの夜', sub: 'ろうそくの会', key: 60, bar: 3, tempo: 0.62, pass: 80, candle: true,
    words: ['しずかに', 'うたえば', 'ひかり', 'きえず', 'いきをとめ', 'うたうと', 'かおがもう', 'まっかだ', 'くらくても', 'いいよるは', 'しずかに'],
    show: ['しずかに', '歌えば', '光', '消えず', '息をとめ', '歌うと', '顔が もう', '真っ赤だ', '暗くても', 'いい 夜は', 'しずかに'],
    lines: ['5:1.5 6:.5 5 3:3', '5:1.5 6:.5 5 3:3', "2':2 2' 7:3", "1':2 1' 5:3", "6:2 6 1':1.5 7:.5 6", '5:1.5 6:.5 5 3:3', "6:2 6 1':1.5 7:.5 6", '5:1.5 6:.5 5 3:3', "2':2 2' 4':1.5 2':.5 7", "1':3 3':3 1':1.5 5:.5 3", '5:1.5 4:.5 2 1:3'],
    chords: bars('1 1 1 1 5 5 1 1 4 4 1 1 4 4 1 1 5 5 1 1 1 5 1', 3),
    events: [...at(9, 'doze', 1), ...at(18, 'doze', 11, 5), ...at(28, 'doze', 6), ...at(36, 'doze', 3, 16), ...at(46, 'doze', 0, 12), ...at(55, 'doze', 5, 8), ...at(62, 'doze', 7)],
  },
  {
    id: 'hotaru', name: '蛍の光', sub: 'まだ、終わりではない', key: 65, bar: 4, up: 1, tempo: 0.55, pass: 80,
    words: ['かえるしたくを', 'していませんか', 'まだおわりでは', 'ありませんから', 'コートをきない', 'でくださいまだ', 'あとひとつだけ', 'うたがあるから'],
    show: ['帰る したくを', 'していませんか', 'まだ 終わりでは', 'ありませんから', 'コートを着ない', 'でください まだ', 'あと 1つだけ', '歌があるから'],
    lines: ['.5 1:1.5 1:.5 1 3 2:1.5 1:.5', '2 3 1:1.5 1:.5 3 5 6:3', '6 5:1.5 3:.5 3 1 2:1.5 1:.5', '2 3 1:1.5 .6:.5 .6 .5 1:3', '6 5:1.5 3:.5 3 1 2:1.5 1:.5', '2 6 5:1.5 3:.5 3 5 6:3', "1' 5:1.5 3:.5 3 1 2:1.5 1:.5", '2 3 1:1.5 .6:.5 .6 .5 1:3'],
    chords: each('1  1 1 1 1 5 5 5 5 1 1 1 1 4 4 4 4  1 1 1 1 5 5 5 5 6 6 2 5 1 1 1 4  1 1 1 1 5 5 5 2 1 1 1 1 4 4 4 4  1 1 1 1 5 5 5 5 6 6 2 5 1 1 1'),
    events: [...at(6, 'coat', 4), ...at(12, 'coat', 0, 6), ...at(20, 'coat', 17), ...at(26, 'coat', 7, 5), ...at(33, 'coat', 3), ...at(38, 'coat', 12, 10), ...at(46, 'coat', 11, 1), ...at(53, 'coat', 8, 16)],
  },
  {
    id: 'daiku', name: '第九', sub: '本番', key: 65, bar: 4, tempo: 0.5, pass: 80, record: true,
    words: ['としのおわりのひ', 'みんなそろった', 'かめはまだそのて', 'おろしてないよ', 'はなをかむひとも', 'ねむるひともみんな', 'おなじこのへやで', 'いきをすってる', 'はなをかむひとも', 'ねむるひともみんな', 'おなじこのへやで', 'いきをすってる'],
    show: ['年の終わりの日', 'みんな そろった', 'カメは まだ その手', 'おろしてないよ', 'はなをかむ人も', 'ねむる人も みんな', '同じ この部屋で', '息を すってる', 'はなをかむ人も', 'ねむる人も みんな', '同じ この部屋で', '息を すってる'],
    lines: ['3 3 4 5 5 4 3 2', '1 1 2 3 3:1.5 2:.5 2:2', '3 3 4 5 5 4 3 2', '1 1 2 3 2:1.5 1:.5 1:2', '2 2 3 1 2 3:.5 4:.5 3', '1 2 3:.5 4:.5 3 2 1 2 .5', '3:2 3 4 5 5 4 3 2', '1 1 2 3 2:1.5 1:.5 1:2', '2 2 3 1 2 3:.5 4:.5 3', '1 2 3:.5 4:.5 3 2 1 2 .5', '3:2 3 4 5 5 4 3 2', '1 1 2 3 2:1.5 1:.5 1:2'],
    chords: each(`${JOY_CH} 1 1 5 5  ${JOY_CH} 5 5 1 1  ${JOY_B_CH}  ${JOY_CH} 5 5 1 1  ${JOY_B_CH}  ${JOY_CH} 5 5 1 1`),
    events: [...at(6, 'doze', 5), ...at(13, 'coat', 1), ...at(20, 'doze', 9, 3), ...at(27, 'coat', 0, 17), ...at(36, 'doze', 7, 13), ...at(43, 'coat', 4, 10), ...at(51, 'doze', 6), ...at(56, 'coat', 11, 14), ...at(65, 'doze', 1, 16), ...at(72, 'coat', 0), ...at(78, 'doze', 5, 9), ...at(85, 'coat', 7)],
  },
];

const STEP = [0, 0, 2, 4, 5, 7, 9, 11];
/** 度 → 半音（キーから） */
export function semi(deg) {
  const n = Number(deg.replace(/[.']/g, ''));
  return STEP[n] + (deg.endsWith("'") ? 12 : 0) - (deg.startsWith('.') ? 12 : 0);
}
/** 歌の全部の音: { at 拍, len, midi, kana, line, i } */
export function notesOf(song) {
  let beat = 0;
  return song.lines.flatMap((text, n) => {
    const kana = letters(song.words[n]);
    return line(text).map(([deg, len], i) => {
      const note = { at: beat, len, midi: song.key + semi(deg), kana: kana[i], line: n, i };
      beat += len;
      return note;
    });
  });
}
export const beatsOf = (song) => notesOf(song).reduce((n, x) => n + x.len, 0);
export const countWords = (song) => song.words.map((w, n) => [letters(w).length, line(song.lines[n]).length]);
/** 1拍ごとの、下の2つの声。和音の音から、前の音に近いものを選ぶ */
export function partsOf(song) {
  const notes = notesOf(song);
  let [mid, bass] = [song.key - 5, song.key - 17];
  return song.chords.map((ch, b) => {
    const tones = [0, 2, 4].map((k) => (song.key + STEP[((ch - 1 + k) % 7) + 1]) % 12);
    const top = notes.findLast((n) => n.at <= b)?.midi ?? song.key;
    const near = (list, from) => list.sort((p, q) => Math.abs(p - from) - Math.abs(q - from) || p - q)[0];
    const all = Array.from({ length: 60 }, (_, i) => 36 + i);
    bass = near(all.filter((m) => m % 12 === tones[0] && m >= song.key - 24 && m <= song.key - 9), bass);
    const free = all.filter((m) => tones.includes(m % 12) && m < top - 1 && m > bass + 4 && m >= song.key - 10);
    const other = free.filter((m) => m % 12 !== top % 12 && m % 12 !== tones[0]);
    mid = near(other.length ? other : free, mid) ?? mid;
    return { mid, bass };
  });
}
