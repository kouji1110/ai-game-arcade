/* 絵の道具。色の版と線の版が、少しずれて刷られた絵。線は右上へずれる */
export const INK = '#1c2140';
export const RED = '#e8452f';
export const TEAL = '#1d8c8a';
export const GOLD = '#f2b233';
export const PINK = '#f5a99d';
export const PAPER = '#fcf3df';
export const GREEN = '#5fa556';
export const SKY = '#8fd0d6';
export const BROWN = '#a5603a';
const at = 'transform="translate(3 -3)"';
/** 色の面 */
export const f = (d, c) => `<path d="${d}" fill="${c}"/>`;
/** 線だけ */
export const k = (d, w = 5, c = INK) => `<path ${at} d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** 色の面と、ずれた線 */
export const p = (d, c, w = 5) => f(d, c) + k(d, w);
/** 網点のかげ */
export const h = (d) => `<path d="${d}" fill="url(#ami)"/>`;
/** 線の版の黒い面 */
export const b = (d, c = INK) => `<path ${at} d="${d}" fill="${c}"/>`;
export const ring = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${2 * r} 0a${r} ${q} 0 1 0 ${-2 * r} 0Z`;
export const box = (x, y, w, t) => `M${x} ${y}h${w}v${t}h${-w}Z`;
/** 絵の中の物。押せる。extra は中に入れるもう1枚 */
export const o = (id, x, y, body, cls = '') => `<g class="o ${cls}" data-id="${id}" transform="translate(${x} ${y})"><g class="in">${body}</g></g>`;
export const DEFS = `<defs><pattern id="ami" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="4.5" cy="4.5" r="2.4" fill="${INK}" fill-opacity=".34"/></pattern></defs>`;
