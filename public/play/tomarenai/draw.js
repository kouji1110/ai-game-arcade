/* 盤の絵。1ますは 100。ポスター（posters/tomarenai.html）も、この石けんを使う */
export const NAVY = '#1f3264';
export const FLOOR = ['#3a5597', '#34508f'];
export const IVORY = '#fff3dc';
const INK = '#101b3a';

/** 石けん。big: 大きい。n: 刻んである数字（あと何回で小さくなるか） */
export function soap(big, n = 0) {
  const [w, h, r] = big ? [96, 78, 30] : [52, 34, 16];
  return `<g class="bar"><rect x="${-w / 2}" y="${-h / 2 + 5}" width="${w}" height="${h}" rx="${r}" fill="${INK}" opacity=".35"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="#dcc59a"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h - 6}" rx="${r - 2}" fill="${IVORY}"/><rect x="${-w / 2 + 7}" y="${-h / 2 + 6}" width="${w - 14}" height="${h - 18}" rx="${Math.max(6, r - 8)}" fill="none" stroke="#e6d0a6" stroke-width="3"/></g>${n ? `<text class="num" x="0" y="11" text-anchor="middle" font-size="38" fill="#b98f4d">${n}</text>` : ''}`;
}
const at = (x, y, s) => `<g transform="translate(${x * 100 + 50} ${y * 100 + 50})">${s}</g>`;
const c = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${more}/>`;

/** 重い桶: 木、水がいっぱい */
const oke = c(0, 6, 44, INK, ' opacity=".35"') + c(0, 0, 44, '#c9863f') + c(0, 0, 44, 'none', ` stroke="${INK}" stroke-width="4"`) + c(0, 0, 33, '#7cc6dd') + `<path d="M-18-8q9-7 18 0t18 0M-12 9q8-6 16 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` + `<path d="M-38-14 -30-10M38-14 30-10M-40 12-31 9M40 12 31 9M-14-40-11-31M14-40 11-31M-14 40-11 31M14 40 11 31" stroke="#8d5524" stroke-width="4"/>`;
/** 軽い桶: 黄色い湯おけ、からっぽ */
export const karui = c(0, 5, 40, INK, ' opacity=".35"') + c(0, 0, 40, '#ffcf2e') + c(0, 0, 40, 'none', ` stroke="${INK}" stroke-width="4"`) + c(0, 0, 28, '#e0a90d') + c(0, 3, 24, '#f4bd1c');
export const drain = (plug) => c(0, 0, 33, INK) + (plug ? '' : c(0, 0, 25, '#33415f') + `<path d="M-19-8H19M-19 8H19M-8-19V19M8-19V19" stroke="${INK}" stroke-width="7"/>`);
const mat = `<rect x="-42" y="-34" width="84" height="68" rx="8" fill="#ee6a55" stroke="${INK}" stroke-width="4"/><path d="M-42-14H42M-42 14H42" stroke="#ffd9c9" stroke-width="8"/>`;
/** すきま: 四すみの柱のあいだが、小さい石けんの幅 */
const gap = `<rect x="-50" y="-50" width="100" height="100" fill="${INK}"/><path d="M-22-50H22V-22H50V22H22V50H-22V22H-50V-22H-22Z" fill="#7f9fe2"/><path d="M0-44V44M-44 0H44" stroke="#c9d8fb" stroke-width="5" stroke-dasharray="7 9" stroke-linecap="round"/>` + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<rect x="${a < 0 ? -49 : 22}" y="${b < 0 ? -49 : 22}" width="27" height="27" rx="5" fill="#e9eef7"/>`).join('');
export const foam = c(-12, 8, 17, '#fff') + c(13, 11, 13, '#fff') + c(5, -12, 15, '#fff') + c(-16, -14, 8, '#fff') + c(0, -16, 4, '#bfe0f2') + c(-17, 3, 5, '#bfe0f2');
/** 石けん置き。泡がのこっているあいだは、ふたがしてある */
export const dish = (open) => `<rect x="-46" y="-34" width="92" height="74" rx="24" fill="${INK}" opacity=".35"/><rect x="-46" y="-40" width="92" height="76" rx="24" fill="${open ? '#58d3b0' : '#6f86bd'}" stroke="${INK}" stroke-width="4"/>${open ? `<rect x="-34" y="-28" width="68" height="52" rx="16" fill="#2c9c80"/><path d="M-18-20V16M0-20V16M18-20V16" stroke="#58d3b0" stroke-width="7" stroke-linecap="round"/>` : `<g transform="scale(.72) translate(0 -2)" opacity=".95">${foam}</g>`}`;

/** 動かない物ぜんぶ。plugs: ふさがった排水口 */
export function board(L, plugs = []) {
  const W = (L.w - 2) * 100;
  const H = (L.h - 2) * 100;
  let s = `<rect x="78" y="78" width="${W + 44}" height="${H + 52}" rx="30" fill="${INK}"/><rect x="78" y="78" width="${W + 44}" height="${H + 44}" rx="30" fill="#e9eef7"/>`;
  for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) s += `<rect x="${x * 100}" y="${y * 100}" width="100.5" height="100.5" fill="${FLOOR[(x + y) % 2]}"/><path d="M${x * 100} ${y * 100 + 50}h100M${x * 100 + 50} ${y * 100}v100M${x * 100} ${y * 100}h100M${x * 100} ${y * 100}v100" stroke="#2b4684" stroke-width="3"/><path d="M${x * 100 + 8} ${y * 100 + 20}v-11h12M${x * 100 + 58} ${y * 100 + 70}v-11h12" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="4" stroke-linecap="round"/>`;
  for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) {
    const k = L.grid[y][x];
    if (k === 'o') s += at(x, y, oke);
    if (k === 'm') s += at(x, y, mat);
    if (k === '=') s += at(x, y, gap);
    if (k === 'x') s += at(x, y, drain(plugs.includes(y * L.w + x)));
  }
  return s;
}
export { at };
