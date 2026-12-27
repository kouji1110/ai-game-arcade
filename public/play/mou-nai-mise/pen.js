/* 絵の道具。高さは地面から上へ数える。いまは昼の灰色、むかしは夕方のあかりの色 */
export const H = 440;
const n = (v) => Math.round(v * 10) / 10;
export const box = (x, e, w, h, c, x2 = '') => `<rect x="${n(x)}" y="${n(-e - h)}" width="${n(w)}" height="${n(h)}" fill="${c}"${x2 ? ` ${x2}` : ''}/>`;
export const poly = (c, ...p) => `<path fill="${c}" d="M${p.map((v, i) => (i % 2 ? n(-v) : `${i ? 'L' : ''}${n(v)} `)).join('')}Z"/>`;
export const line = (c, w, ...p) => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="M${p.map((v, i) => (i % 2 ? n(-v) : `${i ? 'L' : ''}${n(v)} `)).join('')}"/>`;
export const circ = (x, e, r, c, r2 = r) => `<ellipse cx="${n(x)}" cy="${n(-e)}" rx="${n(r)}" ry="${n(r2)}" fill="${c}"/>`;
export const ring = (x, e, r, c, w) => `<circle cx="${n(x)}" cy="${n(-e)}" r="${n(r)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
/** 横書きの看板の字。x はまん中 */
export const word = (s, x, e, z, c, more = '') => `<text x="${n(x)}" y="${n(-e)}" font-size="${z}" fill="${c}" text-anchor="middle" ${more}>${s}</text>`;
/** 縦書きの看板。上から1字ずつ */
export const down = (s, x, e, z, c) => [...s].map((ch, i) => word(ch === 'ー' ? '｜' : ch, x, e - i * z * 1.12, z, c)).join('');
export const at = (x, e, body, more = '') => `<g transform="translate(${n(x)} ${n(-e)})${more ? ` ${more}` : ''}">${body}</g>`;
export const cls = (c, body) => `<g class="${c}">${body}</g>`;
/** 同じ物をならべる */
export const row = (count, f) => Array.from({ length: count }, (_, i) => f(i)).join('');
/** 瓦屋根。左右に b だけ出る */
export const kawara = (x, e, w, h, c, d, b = 14) => poly(c, x - b, e, x + 16, e + h, x + w - 16, e + h, x + w + b, e) + row(Math.floor(w / 22), (i) => line(d, 2.5, x + 14 + i * 22, e + 4, x + 24 + i * 22 * ((w - 40) / w), e + h - 4)) + box(x - b, e - 5, w + 2 * b, 7, d);
/** 格子の窓 */
export const mado = (x, e, w, h, g, f, a = 2, b = 1) => box(x, e, w, h, g) + row(a - 1, (i) => box(x + ((i + 1) * w) / a - 1.5, e, 3, h, f)) + row(b, (i) => box(x, e + ((i + 1) * h) / (b + 1) - 1.5, w, 3, f)) + `<rect x="${n(x)}" y="${n(-e - h)}" width="${n(w)}" height="${n(h)}" fill="none" stroke="${f}" stroke-width="4"/>`;
/** のれん */
export const noren = (x, e, w, h, c, s, z, ink = '#fff4dc') => {
  const k = [...s].length;
  return row(k, (i) => box(x + (i * w) / k + 1, e - h, w / k - 2, h, c) + word([...s][i], x + ((i + 0.5) * w) / k, e - h / 2 - z * 0.36, z, ink)) + line('#4a2f22', 4, x - 6, e, x + w + 6, e);
};
/** しま模様のひさし */
export const hisashi = (x, e, w, h, a, b) => row(Math.round(w / 20), (i) => {
  const s = w / Math.round(w / 20);
  return poly(i % 2 ? a : b, x + i * s, e, x + i * s + (w / 2 - i * s) * 0.08, e + h, x + (i + 1) * s + (w / 2 - (i + 1) * s) * 0.08, e + h, x + (i + 1) * s, e) + circ(x + (i + 0.5) * s, e, s / 2, i % 2 ? a : b, 6);
});
/** むかしの人。顔はかかない。t=ふくの形 hair=髪の形 */
export const hito = (x, { c = '#c8452f', skin = '#f0b98a', hair = '#2a1d24', h = 92, kind = 'man', hat = '', arm = 0 } = {}) => {
  const r = h * 0.12;
  const top = h - r;
  const leg = h * 0.4;
  let s = '';
  if (kind === 'skirt') s += poly(c, x - h * 0.2, leg * 0.55, x + h * 0.2, leg * 0.55, x + h * 0.09, h * 0.76, x - h * 0.09, h * 0.76) + line(skin, h * 0.055, x - h * 0.06, leg * 0.55, x - h * 0.06, 3) + line(skin, h * 0.055, x + h * 0.06, leg * 0.55, x + h * 0.06, 3);
  else if (kind === 'kimono') s += poly(c, x - h * 0.13, 4, x + h * 0.13, 4, x + h * 0.12, h * 0.76, x - h * 0.12, h * 0.76) + box(x - h * 0.125, h * 0.44, h * 0.25, h * 0.1, '#f3c65a');
  else s += line('#33405e', h * 0.085, x - h * 0.05, leg, x - h * 0.07, 3) + line('#33405e', h * 0.085, x + h * 0.05, leg, x + h * 0.07, 3) + poly(c, x - h * 0.13, leg * 0.92, x + h * 0.13, leg * 0.92, x + h * 0.12, h * 0.76, x - h * 0.12, h * 0.76);
  s += line(c, h * 0.07, x - h * 0.11, h * 0.7, x - h * 0.17, h * 0.52, x - h * 0.14, h * 0.42);
  s += arm ? line(c, h * 0.07, x + h * 0.11, h * 0.7, x + h * 0.24, h * (0.6 + arm * 0.3)) + circ(x + h * 0.26, h * (0.62 + arm * 0.32), h * 0.04, skin) : line(c, h * 0.07, x + h * 0.11, h * 0.7, x + h * 0.17, h * 0.52, x + h * 0.14, h * 0.42);
  s += box(x - h * 0.03, h * 0.73, h * 0.06, h * 0.07, skin) + circ(x, top, r, skin);
  s += kind === 'skirt' || kind === 'kimono' ? `<path fill="${hair}" d="M${n(x - r * 1.15)} ${n(-top + r * 0.6)}Q${n(x - r * 1.4)} ${n(-top - r * 1.3)} ${n(x)} ${n(-top - r * 1.2)}Q${n(x + r * 1.4)} ${n(-top - r * 1.3)} ${n(x + r * 1.15)} ${n(-top + r * 0.6)}Q${n(x + r * 0.7)} ${n(-top - r * 0.5)} ${n(x)} ${n(-top - r * 0.45)}Q${n(x - r * 0.7)} ${n(-top - r * 0.5)} ${n(x - r * 1.15)} ${n(-top + r * 0.6)}Z"/>${kind === 'kimono' ? circ(x, top + r * 1.25, r * 0.6, hair) : ''}` : `<path fill="${hair}" d="M${n(x - r * 1.05)} ${n(-top)}A${n(r * 1.05)} ${n(r * 1.05)} 0 0 1 ${n(x + r * 1.05)} ${n(-top)}Q${n(x)} ${n(-top - r * 0.75)} ${n(x - r * 1.05)} ${n(-top)}Z"/>`;
  if (hat) s += box(x - r * 1.5, top + r * 0.35, r * 3, r * 0.28, hat) + box(x - r * 0.95, top + r * 0.5, r * 1.9, r * 0.75, hat);
  return s;
};
