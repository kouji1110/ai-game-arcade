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
/** くっついた石けん: 大きい1つに、ちびたのが貼りついている */
export const stuck = () => soap(true).replace(/<\/g>$/, `<g transform="translate(5 -9) rotate(-9) scale(1.06)">${soap(false)}</g></g>`);
/** 1日ぶんのかけら。色は曜日 */
export const kakera = (hue) => soap(false).replace(IVORY, hue).replace('#dcc59a', '#101b3a').replace('#e6d0a6', '#fff');
/** かけらの働きの絵。月〜土 */
const MARKS = [
  '<path d="M-10 13V-5H10M2-13 11-5 2 3"/>',
  '<path d="M5-14H14V-5M-5 14H-14V5M14-14 4-4M-14 14-4 4"/>',
  '<path d="M0-15C7-5 10 0 10 5A10 10 0 0 1-10 5C-10 0-7-5 0-15Z"/>',
  '<circle cx="5" cy="-4" r="9"/><path d="M-14 13-5 6M-14 3-8 0M-4 15 0 10"/>',
  '<circle r="13"/><circle r="6"/>',
  '<path d="M12-13V13M-12 0h.1M-1 0h.1"/>',
];
const mark = (k) => `<g fill="none" stroke="${INK}" stroke-width="${k === 5 ? 6 : 4.5}" stroke-linecap="round" stroke-linejoin="round">${MARKS[k]}</g>`;
/** かけら k を貼った石けん。火だけは、ふくらんで大きい */
export const dressed = (k, hue) => (k === 1 ? soap(true).replace(IVORY, hue).replace('#e6d0a6', '#fff') : `<g transform="scale(1.32)">${kakera(hue)}</g>`) + `<g class="num"><g transform="translate(0 -3) scale(${k === 1 ? 1.35 : 0.95})">${mark(k)}</g></g>`;
let cut = 0;
/** かけらをくっつけた、日曜の石けん。hues: 残っているかけらの色 */
export function striped(hues, n = 0) {
  const id = `kk${cut++}`;
  const k = 78 / hues.length;
  return `<g class="bar"><rect x="-48" y="-34" width="96" height="78" rx="30" fill="${INK}" opacity=".35"/><clipPath id="${id}"><rect x="-48" y="-39" width="96" height="78" rx="30"/></clipPath><g clip-path="url(#${id})">${hues.map((h, i) => `<rect x="-50" y="${-39 + i * k}" width="100" height="${k + 0.5}" fill="${h}"/>${i ? `<path d="M-50 ${-39 + i * k}q12-6 25 0t25 0 25 0 25 0" fill="none" stroke="#fff" stroke-width="4"/>` : ''}`).join('')}</g><rect x="-46" y="-37" width="92" height="74" rx="28" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="4"/></g>${n ? `<text class="num" x="0" y="13" text-anchor="middle" font-size="40" fill="${INK}" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${n}</text>` : ''}`;
}
const at = (x, y, s) => `<g transform="translate(${x * 100 + 50} ${y * 100 + 50})">${s}</g>`;
const c = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${more}/>`;

/** 重い桶: 木、水がいっぱい */
export const oke = c(0, 6, 44, INK, ' opacity=".35"') + c(0, 0, 44, '#c9863f') + c(0, 0, 44, 'none', ` stroke="${INK}" stroke-width="4"`) + c(0, 0, 33, '#7cc6dd') + `<path d="M-18-8q9-7 18 0t18 0M-12 9q8-6 16 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` + `<path d="M-38-14 -30-10M38-14 30-10M-40 12-31 9M40 12 31 9M-14-40-11-31M14-40 11-31M-14 40-11 31M14 40 11 31" stroke="#8d5524" stroke-width="4"/>`;
/** 軽い桶: 黄色い湯おけ、からっぽ */
export const karui = c(0, 5, 40, INK, ' opacity=".35"') + c(0, 0, 40, '#ffcf2e') + c(0, 0, 40, 'none', ` stroke="${INK}" stroke-width="4"`) + c(0, 0, 28, '#e0a90d') + c(0, 3, 24, '#f4bd1c');
export const drain = (plug) => c(0, 0, 33, INK) + (plug ? '' : c(0, 0, 25, '#33415f') + `<path d="M-19-8H19M-19 8H19M-8-19V19M8-19V19" stroke="${INK}" stroke-width="7"/>`);
export const mat = `<rect x="-42" y="-34" width="84" height="68" rx="8" fill="#ee6a55" stroke="${INK}" stroke-width="4"/><path d="M-42-14H42M-42 14H42" stroke="#ffd9c9" stroke-width="8"/>`;
/** すきま: 四すみの柱のあいだが、小さい石けんの幅 */
export const gap = `<rect x="-50" y="-50" width="100" height="100" fill="${INK}"/><path d="M-22-50H22V-22H50V22H22V50H-22V22H-50V-22H-22Z" fill="#7f9fe2"/><path d="M0-44V44M-44 0H44" stroke="#c9d8fb" stroke-width="5" stroke-dasharray="7 9" stroke-linecap="round"/>` + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<rect x="${a < 0 ? -49 : 22}" y="${b < 0 ? -49 : 22}" width="27" height="27" rx="5" fill="#e9eef7"/>`).join('');
export const foam = c(-12, 8, 17, '#fff') + c(13, 11, 13, '#fff') + c(5, -12, 15, '#fff') + c(-16, -14, 8, '#fff') + c(0, -16, 4, '#bfe0f2') + c(-17, 3, 5, '#bfe0f2');
/** 石けん置き。泡がのこっているあいだは、ふたがしてある */
export const dish = (open, two = false) => `<rect x="-46" y="-34" width="92" height="74" rx="24" fill="${INK}" opacity=".35"/><rect x="-46" y="-40" width="92" height="76" rx="24" fill="${open ? '#58d3b0' : '#6f86bd'}" stroke="${INK}" stroke-width="4"/>${open ? `<rect x="-34" y="-28" width="68" height="52" rx="18" fill="#2c9c80"/><rect x="-24" y="-18" width="48" height="32" rx="13" fill="none" stroke="#fff3dc" stroke-width="5"/>` : `<g transform="scale(.72) translate(0 -2)" opacity=".95">${two ? '<rect x="-52" y="-30" width="104" height="66" rx="24" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="16 12"/>' : foam}</g>`}`;
/** 盤の上の壁: 蛇口と、富士山のペンキ絵。画面が縦に長いときだけ、あいた所に見える。w は盤の幅、high は見える高さ。下のはしが y=0 */
export function wall(w, high) {
  const m = w / 2;
  const k = Math.min(1, Math.max(0.4, (high - 150) / 240)); // 山のてっぺんまで見える大きさ
  let s = `<rect x="-60" y="-1600" width="${w + 120}" height="1600" fill="#9ad7ea"/>`;
  s += `<g transform="translate(${m * (1 - k)} ${-96 * (1 - k)}) scale(${k})"><path d="M${m - 330} -96L${m - 62} -318Q${m} -350 ${m + 62} -318L${m + 330} -96Z" fill="#3f6fc0"/><path d="M${m - 128} -263L${m - 62} -318Q${m} -350 ${m + 62} -318L${m + 128} -263L${m + 84} -274 ${m + 52} -238 ${m + 14} -270 ${m - 26} -232 ${m - 62} -270Z" fill="#fff"/></g>`;
  s += `<path d="M${m - 420} -372q20-34 58-22 26-30 60-6 34-6 40 28ZM${m + 190} -420q16-28 48-18 24-26 50-4 30-4 34 22Z" fill="#fff"/>`;
  s += `<rect x="-60" y="-128" width="${w + 120}" height="60" fill="#2f86b8"/><path d="M${m - 250} -108h70m60 16h90m70-14h60m50 16h70" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>`;
  s += `<path d="M-60 -128V-196q50-30 78 2 40-10 50 24 34 0 38 42ZM${w + 60} -128V-176q-60-26-84 14-36-4-40 34Z" fill="#2c7a5c"/>`;
  s += `<rect x="-60" y="-76" width="${w + 120}" height="100" fill="#e9eef7"/><path d="M-60 -76H${w + 60}" stroke="${INK}" stroke-width="5"/>`;
  const n = Math.max(2, Math.round(w / 210));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    s += `<path d="M${x - 24} -48v18M${x + 24} -48v18" stroke="#8fa0bf" stroke-width="13" stroke-linecap="round"/><circle cx="${x - 24}" cy="-50" r="13" fill="#ee6a55" stroke="${INK}" stroke-width="4"/><circle cx="${x + 24}" cy="-50" r="13" fill="#4b8fe0" stroke="${INK}" stroke-width="4"/>`;
  }
  return s;
}

/** 盤の物の名前。はじめて見る人に、物のそばへ付ける。1手に1枚だけ（4枚いっぺんに出すと、盤が見えなかった） */
const TAGS = { G: 'ゴール。通るだけでよい', o: '桶。ぶつかる', x: '排水口。大きいと平気', m: 'マット。止まる', '*': '泡。ぜんぶ集める', '=': 'すきま。小さいと通れる', b: '軽い桶。すべる' };
/** まだ見ていない物の字を、教える順に。石けん、ゴール、あとは盤にある物 */
export function unseen(L, seen) {
  const here = new Set([...L.grid.flat(), 'G', ...(L.big ? ['S'] : []), ...(L.twin ? ['s'] : []), ...(L.crates.length ? ['b'] : [])]);
  return [...'SsG=xmob*'].filter((k) => here.has(k) && (!seen.includes(k) || (k === 'G' && L.twin && !seen.includes('s'))));
}
export function tags(L, only, s) {
  const say = { ...TAGS };
  if (L.big) say.S = `${L.big}回で小さくなる`;
  if (L.twin) Object.assign(say, { G: 'くっついてから', s: '2つともすべる' });
  const all = [];
  for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) {
    const p = y * L.w + x;
    const k = s.crates.includes(p) ? 'b' : L.grid[y][x];
    if (k !== '.' && !(k === '*' && s.mask & (1 << L.foam.indexOf(p)))) all.push([k, x, y]);
  }
  all.push(['S', s.x, s.y]);
  if (s.twin) all.push(['s', ...s.twin]);
  const boxes = all.map(([, x, y]) => [x * 100 + 8, y * 100 + 8, x * 100 + 92, y * 100 + 92]);
  const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const w = say[only].length * 31 + 26;
  let best = null;
  // 同じ物がいくつもあれば、ほかの物にいちばんかぶらない所へ
  for (const [, x, y] of all.filter((a) => a[0] === only)) for (const [dy, tip] of [[96, -1], [-44, 1]]) for (const lean of [0, w / 2 - 34, 34 - w / 2]) {
    const left = Math.min(Math.max(x * 100 + 50 - w / 2 + lean, 104), (L.w - 1) * 100 - w - 4);
    const top = y * 100 + dy;
    const box = [left, top, left + w, top + 48];
    const bad = boxes.reduce((a, b) => a + hit(box, b), 0) + (top < 60 || top + 48 > (L.h - 1) * 100 + 40 ? 1e6 : 0);
    if (!best || bad < best.bad) best = { bad, box, x: x * 100 + 50, tip };
  }
  if (!best) return '';
  const [l, t, , b] = best.box;
  const e = best.tip < 0 ? t : b;
  return `<path d="M${best.x - 11} ${e}L${best.x} ${e + best.tip * 13}L${best.x + 11} ${e}Z" fill="#fff"/><rect x="${l}" y="${t}" width="${w}" height="48" rx="24" fill="#fff"/><text x="${l + w / 2}" y="${t + 35}" text-anchor="middle" font-size="30" font-weight="700" fill="${INK}">${say[only]}</text>`;
}

/** 動かない物ぜんぶ。plugs: ふさがった排水口 */
export function board(L, plugs = [], gone = []) {
  const W = (L.w - 2) * 100;
  const H = (L.h - 2) * 100;
  let s = `<rect x="78" y="78" width="${W + 44}" height="${H + 52}" rx="30" fill="${INK}"/><rect x="78" y="78" width="${W + 44}" height="${H + 44}" rx="30" fill="#e9eef7"/>`;
  for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) s += `<rect x="${x * 100}" y="${y * 100}" width="100.5" height="100.5" fill="${FLOOR[(x + y) % 2]}"/><path d="M${x * 100} ${y * 100 + 50}h100M${x * 100 + 50} ${y * 100}v100" stroke="#304c8c" stroke-width="2"/><path d="M${x * 100} ${y * 100}h100M${x * 100} ${y * 100}v100" stroke="#22396f" stroke-width="5"/><path d="M${x * 100 + 8} ${y * 100 + 20}v-11h12M${x * 100 + 58} ${y * 100 + 70}v-11h12" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="4" stroke-linecap="round"/>`;
  for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) {
    const k = L.grid[y][x];
    if (k === 'o' && !gone.includes(y * L.w + x)) s += `<g data-oke="${y * L.w + x}">${at(x, y, oke)}</g>`;
    if (k === 'm') s += at(x, y, mat);
    if (k === '=') s += at(x, y, gap);
    if (k === 'x') s += at(x, y, drain(plugs.includes(y * L.w + x)));
  }
  return s;
}
export { at };
