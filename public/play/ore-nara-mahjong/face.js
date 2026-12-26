/* 牌の絵。ぜんぶ、ここで描く。 */
import { nameOf, suitOf } from './tiles.js';
const G = '#0f7a55', R = '#c22c1a', B = '#24407a', K = '#17202e';
const ring = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.52}" fill="#fff8e6"/><circle cx="${x}" cy="${y}" r="${r * 0.24}" fill="${c}"/>`;
const PIN = [
  () => `<circle cx="15" cy="20" r="10.5" fill="${B}"/><circle cx="15" cy="20" r="8" fill="#fff8e6"/><circle cx="15" cy="20" r="6" fill="${R}"/><circle cx="15" cy="20" r="2.4" fill="#fff8e6"/>`,
  () => ring(15, 11, 6, G) + ring(15, 29, 6, B),
  () => ring(8, 9, 5, B) + ring(15, 20, 5, R) + ring(22, 31, 5, G),
  () => ring(8.5, 11, 5.4, B) + ring(21.5, 11, 5.4, G) + ring(8.5, 29, 5.4, G) + ring(21.5, 29, 5.4, B),
  () => ring(7.5, 9.5, 4.7, B) + ring(22.5, 9.5, 4.7, G) + ring(15, 20, 4.7, R) + ring(7.5, 30.5, 4.7, G) + ring(22.5, 30.5, 4.7, B),
  () => [9, 20.5, 32].map((y, i) => ring(9, y, 4.7, i ? R : G) + ring(21, y, 4.7, i ? R : G)).join(''),
  () => ring(6.5, 6.5, 3.7, G) + ring(15, 10, 3.7, G) + ring(23.5, 13.5, 3.7, G) + [23.5, 33].map((y) => ring(9.5, y, 4.2, R) + ring(20.5, y, 4.2, R)).join(''),
  () => [6, 15.3, 24.6, 34].map((y) => ring(9.5, y, 4.1, B) + ring(20.5, y, 4.1, B)).join(''),
  () => [7.5, 20, 32.5].map((y, i) => [6, 15, 24].map((x) => ring(x, y, 4.1, [G, R, B][i])).join('')).join(''),
];
const bar = (x, y, c = G, h = 12, turn = 0) => `<g transform="rotate(${turn} ${x} ${y})"><rect x="${x - 2}" y="${y - h / 2}" width="4" height="${h}" rx="2" fill="${c}"/><path d="M${x - 2.7} ${y}h5.4" stroke="#fff8e6" stroke-width="1"/></g>`;
const row = (y, xs, c, h) => xs.map((x) => bar(x, y, c, h)).join('');
const SOU = [
  () => `<path d="M8 33Q15 27 15 33M22 33Q15 27 15 33" stroke="${R}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M15 32Q4 29 6 18 8 8 17 9L24 13 18 15Q26 23 15 32Z" fill="${G}"/><path d="M10 20Q15 21 16 28" stroke="#fff8e6" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="15.5" cy="12.5" r="1.5" fill="#fff8e6"/>`,
  () => bar(15, 12, G, 13) + bar(15, 28, B, 13),
  () => bar(15, 11, R, 13) + row(28, [8.5, 21.5], G, 13),
  () => row(12, [8.5, 21.5], G, 13) + row(28, [8.5, 21.5], B, 13),
  () => row(11, [7, 23], G, 12) + bar(15, 20, R, 12) + row(29, [7, 23], B, 12),
  () => row(12, [7, 15, 23], G, 13) + row(28, [7, 15, 23], B, 13),
  () => bar(15, 7, R, 9) + row(19.5, [7, 15, 23], G, 10) + row(32.5, [7, 15, 23], B, 10),
  () => bar(6, 11.5, G, 13) + bar(24, 11.5, G, 13) + bar(12, 11, G, 11, 28) + bar(18, 11, G, 11, -28) + bar(6, 28.5, B, 13) + bar(24, 28.5, B, 13) + bar(12, 29, B, 11, -28) + bar(18, 29, B, 11, 28),
  () => [[7, R], [15, B], [23, G]].map(([x, c]) => [8, 20, 32].map((y) => bar(x, y, c, 10)).join('')).join(''),
];
const word = (t, y, s, c) => `<text x="15" y="${y}" text-anchor="middle" font-size="${s}" fill="${c}">${t}</text>`;
function inside(t) {
  const s = suitOf(t), k = t % 9;
  if (s === 0) return word('一二三四五六七八九'[k], 19, 17, K) + word('萬', 36, 17, R);
  if (s === 1) return PIN[k]();
  if (s === 2) return SOU[k]();
  if (t === 31) return `<rect x="6" y="7" width="18" height="26" rx="2" fill="none" stroke="${B}" stroke-width="2.2"/>`;
  return word(nameOf(t), 29.5, 26, t === 32 ? G : t === 33 ? R : K);
}
const cache = [];
/** 牌の表の絵（読み上げは、まわりの要素で） */
export const face = (t) => (cache[t] ??= `<svg viewBox="0 0 30 40" aria-hidden="true">${inside(t)}</svg>`);
