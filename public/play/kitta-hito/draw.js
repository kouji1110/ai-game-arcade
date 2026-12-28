/** ケーキと、食べる人たちの絵。 */
import { BERRY, CAKES, outline, seatOf } from './logic.js';

const f = (n) => Math.round(n * 10) / 10;
export const path = (p) => `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
const DEEP = 34; // ケーキの高さ
const SHADE = 9; // その下にずれて見える、皿の上の影（ポスターの字と同じ、ふちのはっきりした青）

/** 1切れの横がわ。包丁で切った面には、スポンジといちごの層が見える。 */
function sides(p) {
  let out = '';
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    if (b[0] - a[0] > -0.01) continue; // 手前を向いている面だけ（右まわりなので、右から左へ進む辺）
    const band = (from, to, fill) => `<path d="M${f(a[0])} ${f(a[1] + from)}L${f(b[0])} ${f(b[1] + from)}V${f(b[1] + to)}L${f(a[0])} ${f(a[1] + to)}Z" fill="${fill}" stroke="${fill}" stroke-width=".7"/>`;
    out += band(DEEP, DEEP + SHADE, '#3f9fd8') + (a[2] ? band(0, 6, '#ffffff') + band(6, 17, '#ffcf73') + band(17, 23, '#e8273f') + band(23, DEEP, '#ffcf73') : band(0, DEEP, '#dcebf6'));
  }
  return out;
}
const berry = ([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${(i * 67) % 360})"><path d="M0 -15.5C9 -16 16 -9 15.5 -1C15 8 6 15 0 16.5C-6 15 -15 8 -15.5 -1C-16 -9 -9 -16 0 -15.5Z" fill="#e8273f"/><path d="M-7 -5v2M0 -8v2M7 -5v2M-4 3v2M4 3v2M0 9v2" stroke="#ffcf73" stroke-width="2.6" stroke-linecap="round"/></g>`;
const board = ([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-42" y="-17" width="84" height="34" rx="6" fill="#5a3220"/><path d="M-29 2c4 -9 8 -9 8 -1s6 6 9 -2s8 -4 7 2s8 3 11 -3s8 -2 7 3s8 2 13 -4" fill="none" stroke="#fff3df" stroke-width="3.4" stroke-linecap="round"/></g>`;

function rim(shape) {
  const o = outline(shape);
  let len = 0;
  const dots = [];
  const total = o.reduce((s, a, i) => s + Math.hypot(a[0] - o[(i + 1) % o.length][0], a[1] - o[(i + 1) % o.length][1]), 0);
  const step = total / Math.round(total / 19);
  let next = step / 2;
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (next < len + l) {
      const t = (next - len) / l;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      dots.push(`<circle cx="${f(a[0] + t * (b[0] - a[0]) + nx * 8)}" cy="${f(a[1] + t * (b[1] - a[1]) + ny * 8)}" r="7.4"/>`);
      next += step;
    }
    len += l;
  });
  return `<g fill="#ffffff" stroke="#cfe3f2" stroke-width="2">${dots.join('')}</g>`;
}
const rims = {};

/** ケーキの上の面。1切れの形に切りぬいて使う。 */
export function top(cake) {
  return `<path d="${path(outline(cake.shape))}" fill="#fdfbf6"/>${(rims[cake.shape] ??= rim(cake.shape))}${cake.plate ? board(cake.plate) : ''}${cake.berries.map(berry).join('')}`;
}
/** ケーキの下の、レースの紙。 */
export const lace = (r = 176, y = 10) => {
  const n = 28;
  const at = (i, q) => [q * Math.cos((i * 2 * Math.PI) / n), y + q * Math.sin((i * 2 * Math.PI) / n)].map(f);
  const ring = Array.from({ length: n }, (_, i) => i);
  return `<g><g fill="#95d5f8"><circle cy="${y}" r="${r - 9}"/>${ring.map((i) => { const [x, z] = at(i, r - 12); return `<circle cx="${x}" cy="${z}" r="17"/>`; }).join('')}</g><g fill="#63bdf0">${ring.map((i) => { const [x, z] = at(i, r - 11); return `<circle cx="${x}" cy="${z}" r="4.600"/>`; }).join('')}</g></g>`;
};
/** 自分の分をのせる、白い皿。 */
export const dish = (r = 176, y = 14) => `<ellipse cy="${y + 9}" rx="${r}" ry="${r * 0.9}" fill="#3f9fd8"/><ellipse cy="${y}" rx="${r}" ry="${r * 0.9}" fill="#ffffff"/><ellipse cy="${y}" rx="${r - 18}" ry="${r * 0.9 - 17}" fill="#cfeafb"/>`;
let count = 0;
/** 1切れ。cx を付けると、その分だけ外へ動かして描く。 */
export function slice(piece, cake) {
  const id = `c${++count}`;
  return `<clipPath id="${id}"><path d="${path(piece.poly)}"/></clipPath>${sides(piece.poly)}<g clip-path="url(#${id})">${top(cake)}</g>`;
}
/** 切ったけれど、まだはなしていないあいだの、包丁のあと。 */
export const seam = (piece) => {
  const d = piece.poly.map((a, i) => { const b = piece.poly[(i + 1) % piece.poly.length]; return a[2] ? `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}` : ''; }).join('');
  return `<path d="${d}" fill="none" stroke="#14507f" stroke-width="3.6" stroke-linecap="round"/>`;
};
export const middle = (poly) => {
  let s = 0;
  let x = 0;
  let y = 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const k = a[0] * b[1] - b[0] * a[1];
    s += k;
    x += (a[0] + b[0]) * k;
    y += (a[1] + b[1]) * k;
  });
  return [x / (3 * s), y / (3 * s)];
};
export const cakeName = (cake) => CAKES[cake.shape].name;
/** 1切れだけの絵。k は、みんなの皿でそろえた縮尺（1あたりの px）。 */
export function onPlate(piece, cake, k) {
  const xs = piece.poly.map((p) => p[0]);
  const ys = piece.poly.map((p) => p[1]);
  const [x, y] = [Math.min(...xs) - 1, Math.min(...ys) - 1];
  const [w, h] = [Math.max(...xs) - x + 1, Math.max(...ys) - y + DEEP + SHADE + 1];
  return `<svg class="bit" viewBox="${f(x)} ${f(y)} ${f(w)} ${f(h)}" width="${f(w * k)}" height="${f(h * k)}" aria-hidden="true">${slice(piece, cake)}</svg>`;
}
export const sizeOf = (piece) => [0, 1].map((k) => Math.max(...piece.poly.map((p) => p[k])) - Math.min(...piece.poly.map((p) => p[k])) + (k ? DEEP + SHADE : 0));
export const table = (cake) => {
  if (cake.seat === undefined) return '';
  const [x, y] = seatOf(cake);
  return `<g transform="translate(${f(x)} ${f(y)})"><svg x="-22" y="-22" width="44" height="44" viewBox="0 0 100 100">${FACES.bucho}</svg></g>`;
};

const eyes = (x1, x2, y, r = 4) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="#1d1b22"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#1d1b22"/>`;
const mouth = (d, w = 4) => `<path d="${d}" fill="none" stroke="#1d1b22" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line = (d, c = '#1d1b22', w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

/** 顔。形と持ちもので見分けられるように、1人ずつ輪かくを変えてある。 */
export const FACES = {
  chichi: `<path d="M14 100C16 82 32 78 50 78S84 82 86 100Z" fill="#2f5d50"/><rect x="21" y="20" width="58" height="62" rx="20" fill="#f0c39c"/><path d="M20 42C16 14 34 8 52 10C74 8 86 20 80 42L74 32C60 34 44 30 32 28Z" fill="#26222b"/>${line('M31 41l12 -2M57 39l12 2', '#26222b', 5)}${eyes(37, 63, 50)}<path d="M36 64C42 58 58 58 64 64C60 69 40 69 36 64Z" fill="#26222b"/>${mouth('M44 74q6 3 12 0')}`,
  jii: `<path d="M18 100C20 86 34 82 50 82S80 86 82 100Z" fill="#7a6a4f"/><path d="M26 46C26 20 38 12 50 12S74 20 74 46C74 70 64 86 50 86S26 70 26 46Z" fill="#efc6a4"/><path d="M26 52C16 50 17 34 26 32M74 52C84 50 83 34 74 32" fill="#fff" stroke="#fff" stroke-width="7" stroke-linecap="round"/>${line('M31 40q6 -6 12 -1M57 39q6 -5 12 1', '#ffffff', 6)}${mouth('M33 51q5 -4 10 0M57 51q5 -4 10 0')}${line('M39 22q11 -4 22 0M42 29q8 -3 16 0', '#cf9f7c', 2.6)}<path d="M40 66q10 -7 20 0q-4 22 -10 24q-6 -2 -10 -24Z" fill="#fff"/>`,
  ane: `<path d="M20 100V40C20 16 34 8 50 8S80 16 80 40V100Z" fill="#6b3a26"/><path d="M28 100q4 -14 22 -14t22 14Z" fill="#f4f1ea"/><ellipse cx="50" cy="52" rx="24" ry="28" fill="#f6cfae"/><path d="M25 48C26 28 38 22 50 22S74 28 75 48C66 44 60 38 57 31C50 42 38 46 25 48Z" fill="#6b3a26"/>${eyes(41, 60, 54)}${mouth('M44 67q7 6 13 0')}<circle cx="73" cy="24" r="9" fill="#e8384f"/>`,
  otouto: `<path d="M22 100C24 88 36 84 50 84S76 88 78 100Z" fill="#ff8a3d"/><circle cx="50" cy="54" r="31" fill="#f6c9a2"/><path d="M18 46C18 20 34 12 50 12S82 20 82 46Z" fill="#2453c9"/><path d="M60 40h34q2 9 -6 9H50Z" fill="#17398f"/>${eyes(39, 61, 58, 4.6)}<path d="M38 70h24q-3 11 -12 11t-12 -11Z" fill="#8a2432"/><rect x="45" y="70" width="6" height="5" fill="#fff"/>`,
  baa: `<path d="M16 100C18 84 34 80 50 80S82 84 84 100Z" fill="#8d6bb0"/><circle cx="50" cy="13" r="12" fill="#d9d6dd"/><path d="M20 50C18 26 32 18 50 18S82 26 80 50C80 72 68 84 50 84S20 72 20 50Z" fill="#d9d6dd"/><ellipse cx="50" cy="56" rx="24" ry="25" fill="#f1caa9"/><g fill="#fff" stroke="#1d1b22" stroke-width="3.4"><circle cx="39" cy="54" r="9"/><circle cx="61" cy="54" r="9"/></g>${line('M48 54h4', '#1d1b22', 3.4)}${eyes(39, 61, 55, 3)}${mouth('M43 72q7 3 14 0')}`,
  ren: `<path d="M10 100C12 84 30 80 50 80S88 84 90 100Z" fill="#33363f"/><path d="M42 80l8 12l8 -12Z" fill="#fff"/><path d="M47 88h6l3 12H44Z" fill="#e0b400"/><path d="M27 44C27 24 36 16 50 16S73 24 73 44C73 68 62 82 50 82S27 68 27 44Z" fill="#ddab82"/><path d="M26 44C22 18 36 8 54 9C70 10 78 22 74 44C70 36 70 30 66 26C54 30 42 26 34 26C30 32 30 38 26 44Z" fill="#17161b"/>${line('M34 42l10 3M56 45l10 -3')}${eyes(40, 60, 52, 3.6)}${mouth('M42 68q4 -4 8 0t8 0')}<path d="M80 34q9 13 0 15q-9 -2 0 -15Z" fill="#fff"/>`,
  imouto: `<path d="M26 100C28 90 38 86 50 86S72 90 74 100Z" fill="#ffd23d"/><circle cx="13" cy="42" r="13" fill="#3a2620"/><circle cx="87" cy="42" r="13" fill="#3a2620"/><circle cx="50" cy="54" r="32" fill="#f8d2b2"/><path d="M18 54C16 28 32 18 50 18S84 28 82 54C74 40 62 38 50 38S26 40 18 54Z" fill="#3a2620"/>${eyes(38, 62, 58, 5)}<path d="M43 71h14L50 81Z" fill="#8a2432"/><circle cx="29" cy="68" r="5" fill="#f3a48d"/><circle cx="71" cy="68" r="5" fill="#f3a48d"/>`,
  bucho: `<path d="M8 86C8 56 26 42 46 42S82 56 82 86Z" fill="#3f7a4a"/><path d="M30 86L36 62H56L62 86M36 62L28 48M56 62L64 48" fill="none" stroke="#2b5934" stroke-width="5"/><path d="M4 84h82v7q-4 5 -12 5H16q-9 0 -12 -5Z" fill="#a7c46a"/><path d="M72 88C74 66 66 58 68 44C70 32 82 28 90 34C99 41 97 54 90 58C86 62 88 76 88 88Z" fill="#a7c46a"/><circle cx="85" cy="43" r="4" fill="#1d1b22"/>${mouth('M88 53q5 0 7 -4', 3.4)}`,
  itoko: `<path d="M12 100C14 84 30 78 50 78S86 84 88 100Z" fill="#1f8f8a"/><path d="M50 5C74 12 86 32 84 56C82 76 70 88 50 88S18 76 16 56C14 32 26 12 50 5Z" fill="#1f8f8a"/><path d="M50 19C66 22 75 36 74 54C73 72 63 81 50 81S27 72 26 54C25 36 34 22 50 19Z" fill="#14625f"/><ellipse cx="50" cy="56" rx="22" ry="25" fill="#e9b98f"/><path d="M29 50C28 34 40 26 54 27C66 28 72 38 71 49C64 47 60 43 57 38L52 48L46 39L41 49L37 42Z" fill="#26222b"/>${eyes(41, 59, 57)}${mouth('M42 71q9 6 16 -2')}<path d="M56 70q1 -7 6 -5q7 -1 5 5q2 6 -5 5q-7 1 -6 -5Z" fill="#fff"/><path d="M38 86v12M62 86v12" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  oba: `<path d="M12 100C14 84 32 80 50 80S86 84 88 100Z" fill="#e0567f"/><g fill="#8a4a2b"><circle cx="50" cy="22" r="19"/><circle cx="28" cy="29" r="17"/><circle cx="72" cy="29" r="17"/><circle cx="17" cy="48" r="14"/><circle cx="83" cy="48" r="14"/><circle cx="22" cy="65" r="11"/><circle cx="78" cy="65" r="11"/></g><ellipse cx="50" cy="56" rx="25" ry="27" fill="#f4c8a6"/><path d="M26 48C26 32 36 26 50 26S74 32 74 48C66 46 64 40 58 39C54 44 46 44 42 39C36 40 34 46 26 48Z" fill="#8a4a2b"/>${line('M35 48q6 -5 11 -1M54 47q6 -4 11 1', '#8a4a2b', 3.4)}${eyes(41, 59, 56)}<path d="M41 68q9 4 18 0q-2 10 -9 10t-9 -10Z" fill="#d8334a"/><g fill="#ffd23d"><circle cx="24" cy="71" r="6"/><circle cx="76" cy="71" r="6"/></g><g fill="#fff"><circle cx="38" cy="89" r="4"/><circle cx="50" cy="92" r="4"/><circle cx="62" cy="89" r="4"/></g>`,
  you: `<path d="M12 100C14 82 32 78 50 78S86 82 88 100Z" fill="#4c7fd0"/><circle cx="50" cy="56" r="27" fill="#f3c7a0"/><path d="M21 52C20 24 34 14 50 14S80 24 79 52C68 44 32 44 21 52Z" fill="#d8334a"/><path d="M76 40l16 -8l-3 13l5 10l-17 -5Z" fill="#a82238"/><g fill="#fff"><circle cx="38" cy="30" r="3.4"/><circle cx="52" cy="24" r="3.4"/><circle cx="64" cy="33" r="3.4"/><circle cx="50" cy="38" r="3.4"/></g>${eyes(41, 59, 60)}${mouth('M43 71q7 5 14 0')}`,
};
export const face = (id) => `<svg viewBox="0 0 100 100" aria-hidden="true">${FACES[id]}</svg>`;
