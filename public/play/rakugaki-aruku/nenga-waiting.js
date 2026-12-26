/*
 * 大みそかの 23:50 から、雪の道のはしで年が変わるのを待っている町の人たち。0時に、それぞれの間で跳ぶ。
 * うしろの町と同じく、黒い線は使わず、色の面だけでかく。長さは 100 で 1m、地面が y=0、下向き。
 */
import { luck, mix } from './nenga-road.js';

const oval = (c, x, y, rx, ry, fill, turn = 0) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fill();
};
const poly = (c, pts, fill) => {
  c.fillStyle = fill;
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.fill();
};
const stroke = (c, pts, w, colour) => {
  c.strokeStyle = colour;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.stroke();
};
/** 立っている人。h は背、up は 0〜1（跳んでいるあいだ、手が上がり、ひざが曲がる）。 */
function folk(c, h, up, { coat, scarf, skin, hair, legs, long }, dim) {
  const k = h / 200;
  const q = (hex) => dim(hex);
  c.save();
  c.scale(k, k);
  for (const s of [-1, 1]) {
    stroke(c, [[s * 11, -70], [s * (13 + up * 11), -36 + up * 4], [s * 12 - up * 14, -5 - up * 14]], 17, q(legs));
    oval(c, s * 12 - up * 14 + 4, -4 - up * 14, 15, 8, q('#33303a'));
  }
  for (const s of [-1, 1]) stroke(c, [[s * 23, -132], [s * (36 + up * 12), -108 - up * 34], [s * (28 + up * 26), -84 - up * 104]], 17, q(coat));
  for (const s of [-1, 1]) oval(c, s * (28 + up * 26), -80 - up * 112, 9, 9, q(scarf));
  poly(c, [[-25, -146], [25, -146], [long ? 38 : 31, long ? -40 : -62], [long ? -38 : -31, long ? -40 : -62]], q(coat));
  oval(c, 0, -174, 23, 26, q(skin));
  c.fillStyle = q(hair);
  c.beginPath();
  c.arc(0, -178, 26, Math.PI * 0.96, Math.PI * 2.04);
  c.fill();
  oval(c, 0, -146, 27, 10, q(scarf));
  for (const s of [-1, 1]) oval(c, s * 9, -172 - up * 3, 2.6, 3.6, '#2a2430');
  if (up > 0.15) oval(c, 0, -160, 6, 3 + up * 6, '#5a2430');
  else stroke(c, [[-5, -160], [5, -160]], 2.6, '#5a2430');
  c.restore();
}
const CAST = [
  // 背の高い人
  (c, up, dim) => folk(c, 214, up, { coat: '#3e6a8c', scarf: '#e9b04a', skin: '#e8b995', hair: '#3a2c2c', legs: '#4b4a58', long: true }, dim),
  // 犬。耳が、おくれて上がる
  (c, up, dim, t) => {
    const fur = dim('#c98b52');
    for (const x of [-34, -20, 22, 36]) stroke(c, [[x, -38], [x + (x < 0 ? -14 : 14) * up, -5]], 11, fur);
    oval(c, 0, -52, 50, 24, fur);
    stroke(c, [[-46, -60], [-66, -84 + Math.sin(t * 14) * 9]], 10, fur);
    oval(c, 52, -84, 25, 22, fur);
    oval(c, 72, -78, 14, 10, dim('#f0d2a4'));
    oval(c, 84, -82, 5, 4, '#2a2430');
    oval(c, 57, -90, 3.2, 4, '#2a2430');
    oval(c, 38, -84 - up * 22, 9, 19, dim('#8d5c36'), 0.2 + up * 1.2);
    stroke(c, [[34, -64], [62, -60]], 9, dim('#e0432b'));
  },
  // おばあさんと、手をつないだ子
  (c, up, dim) => {
    c.save();
    c.translate(-30, 0);
    folk(c, 172, up, { coat: '#a5486a', scarf: '#f3e3c3', skin: '#e6b893', hair: '#d9d4d0', legs: '#5a4a5c', long: true }, dim);
    c.restore();
    c.save();
    c.translate(48, -up * 34);
    folk(c, 122, up, { coat: '#e9b43c', scarf: '#d8493f', skin: '#eec3a0', hair: '#4a322a', legs: '#47618a' }, dim);
    c.restore();
  },
  // 雪だるま。体が先に上がり、頭とバケツは、あとからもどる
  (c, up, dim, _, late) => {
    const snow = dim('#f3f6fb');
    const side = dim('#c4d0e4');
    oval(c, 0, -44, 54, 48, side);
    oval(c, 6, -48, 48, 43, snow);
    for (const [s, g] of [[-1, 0.3], [1, 0.2]]) stroke(c, [[s * 46, -62], [s * 88, -78 - up * 54 - g * 20]], 6, dim('#7a5140'));
    c.translate(0, -late * 46);
    oval(c, 0, -116, 36, 34, side);
    oval(c, 4, -119, 32, 30, snow);
    for (const s of [-1, 1]) oval(c, 5 + s * 11, -124, 4, 4.6, '#2a2430');
    poly(c, [[8, -116], [40, -109], [8, -107]], dim('#ea7a33'));
    c.translate(0, -late * 30);
    poly(c, [[-22, -146], [28, -150], [20, -190], [-14, -187]], dim('#d8493f'));
  },
  // ねこ。跳ばない。町が下りてくるまで、上を見ている
  (c, up, dim, t) => {
    const fur = dim('#4a4654');
    stroke(c, [[-24, -8], [-48, -8], [-54, -26 - Math.sin(t * 2) * 5]], 10, fur);
    poly(c, [[-30, 0], [-22, -48], [0, -64], [22, -48], [28, 0]], fur);
    oval(c, 0, -76 - up * 4, 25, 22, fur);
    for (const s of [-1, 1]) poly(c, [[s * 23, -80], [s * 21, -112], [s * 3, -94]], fur);
    for (const s of [-1, 1]) {
      oval(c, s * 10, -78 - up * 5, 5.4, 6.4, '#ffe08a');
      oval(c, s * 10, -78 - up * 8, 2, 4.6, '#2a2430');
    }
    oval(c, 0, -20, 12, 15, dim('#e8e4e6'));
  },
];
const SPAN = 330;
/** 0 が地面、1 がいちばん上。s は跳びはじめてからの秒。 */
const hop = (s, long) => (s <= 0 || s >= long ? 0 : 4 * (s / long) * (1 - s / long));
/** その場所に立っているのはだれか。となりどうしは、いつもちがう。 */
export const standing = (i) => ((((i * 3) % CAST.length) + CAST.length) % CAST.length);
export const STAYS = CAST.length - 1;
/** since は、町が跳びはじめてからの秒。i 番目の人が、いま地面からどれだけ上か（0〜1）。ねこは、いつも0。 */
export const hopOf = (i, since) => (standing(i) === STAYS ? 0 : hop(since - 0.02 - luck(i, 71) * 0.3, 0.95 + luck(i, 72) * 0.2));

/** 道のはしに並んだ人たち。at と half は paintRoad と同じ。 */
export function paintWaiting(c, { at, half, light: L, since, t }) {
  const dim = (hex) => mix(hex, L.sky[0], L.lamp * 0.24);
  for (let i = Math.floor((at - half) / SPAN) - 1; i <= Math.ceil((at + half) / SPAN) + 1; i++) {
    const x = (i + 0.2 + luck(i, 70) * 0.4) * SPAN - at;
    const up = hopOf(i, since);
    c.save();
    c.translate(x, -30);
    c.fillStyle = 'rgba(40,50,90,0.2)';
    c.beginPath();
    c.ellipse(0, 2, 46 - 16 * up, 8 - 3 * up, 0, 0, 7);
    c.fill();
    c.translate(0, -up * (70 + luck(i, 73) * 60));
    // 待っているあいだは、寒いので足ぶみをする
    if (!up && standing(i) !== STAYS && standing(i) !== 3) c.translate(0, -Math.abs(Math.sin(t * 3 + i * 2)) * 3);
    CAST[standing(i)](c, up, dim, t + i, hop(since - 0.2 - luck(i, 71) * 0.3, 1.1));
    c.restore();
  }
}
