/* 家の断面と、家族。ぜんぶ、その場で描く SVG の部品 */
export const ROOM_W = 172;
export const ROOM_H = 112;
export const VIEW = [360, 372];
export const roomX = (r) => 6 + (r % 2) * 176;
export const roomY = (r) => 24 + Math.floor(r / 2) * 116;
const INK = '#3d1a0b';
const CREAM = '#fff1cf';
const rect = (x, y, w, h, f, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${r ? ` rx="${r}"` : ''} ${more}/>`;
const circ = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const path = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const line = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

/* ---- 部屋の中。原点は部屋の左上。人は y=112 の床に立つ ---- */
const INSIDE = [
  // 部屋: 2段ベッドと、つくえ
  () => rect(0, 0, 172, 112, '#e8b75a') + rect(62, 14, 46, 38, '#1c4650', 3) + line('M85 14v38M62 33h46', CREAM, 3) + circ(98, 24, 5, '#ffe9a8') +
    rect(6, 22, 5, 90, '#7a3a17') + rect(50, 22, 5, 90, '#7a3a17') + rect(6, 44, 49, 7, '#7a3a17') + rect(6, 86, 49, 7, '#7a3a17') + rect(11, 34, 39, 10, '#cf4a33', 4) + rect(11, 76, 39, 10, '#2f7f83', 4) + rect(12, 29, 15, 8, CREAM, 4) + rect(12, 71, 15, 8, CREAM, 4) +
    rect(116, 70, 50, 6, '#7a3a17') + rect(146, 76, 18, 36, '#8f4a20') + line('M120 76v36', '#7a3a17', 4) + circ(155, 86, 2, CREAM) + circ(155, 99, 2, CREAM) + line('M126 70v-14l12-8', INK, 3) + path('M132 44l14 2-6 10-10-4Z', '#cf4a33') + rect(150, 56, 5, 14, '#2f7f83') + rect(155, 53, 5, 17, CREAM) + rect(160, 58, 5, 12, '#cf4a33'),
  // 物干し台: 雪と月
  () => rect(0, 0, 172, 112, '#17404b') + circ(140, 26, 12, '#ffe9a8') + circ(134, 22, 11, '#17404b') + [[20, 18], [52, 34], [90, 14], [112, 44], [160, 60], [70, 56]].map(([x, y]) => circ(x, y, 1.6, CREAM)).join('') +
    line('M12 112V34M112 112V34', '#8f4a20', 5) + line('M4 42h118', '#c98a45', 4) + path('M24 43h26l-3 32H27Z', '#cf4a33') + path('M24 43l-8 14 8 6M50 43l8 14-8 6', '#cf4a33') + path('M72 43h9v24l9 3v6H72Z', CREAM) + path('M92 43h9v24l9 3v6H92Z', CREAM) +
    line('M0 92h172', '#c98a45', 4) + [8, 30, 52, 74, 96, 118, 140, 162].map((x) => line(`M${x} 92v20`, '#c98a45', 4)).join('') + path('M0 112v-10q14-9 30-4t34-1 36 1 34-2 38 4v12Z', '#ffffff') + path('M0 91q10-6 22-3t26-1 28 1 30-2 32 2 34 1v3H0Z', '#ffffff'),
  // 居間: こたつとテレビ
  () => rect(0, 0, 172, 112, '#f0c56a') + rect(0, 78, 172, 34, '#d9a548') + rect(8, 48, 38, 28, INK, 4) + rect(12, 52, 30, 19, '#8fd0c8', 2) + rect(6, 76, 44, 12, '#7a3a17', 2) + line('M22 48l-7-12M31 48l8-12', INK, 2.5) +
    circ(86, 24, 13, CREAM) + line('M86 24v-8M86 24l6 3', INK, 2.5) + `<circle cx="86" cy="24" r="13" fill="none" stroke="${INK}" stroke-width="3"/>` + rect(126, 12, 34, 40, CREAM, 2) + circ(143, 28, 9, '#cf4a33') + line('M132 45h22', INK, 2.5) +
    path('M56 112l7-24h64l7 24Z', '#2f7f83') + line('M68 90l-5 20M82 90l-2 20M95 90v20M108 90l2 20M121 90l5 20', '#5fb0a8', 3) + rect(58, 82, 74, 7, '#7a3a17', 3) + path('M78 82q0-9 12-9t12 9Z', '#c98a45') + circ(85, 75, 4.5, '#f2832a') + circ(94, 74, 4.5, '#f2832a'),
  // 台所: 冷蔵庫と流し
  () => rect(0, 0, 172, 112, '#f7dfa2') + [0, 1, 2].map((j) => [0, 1, 2, 3, 4, 5].map((i) => rect(52 + i * 20, 34 + j * 13, 18, 11, '#fff1cf', 1)).join('')).join('') + rect(6, 24, 40, 88, '#fffaf0', 6) + line('M6 56h40', '#c9a56a', 3) + line('M39 38v11M39 64v14', INK, 3.5) + rect(12, 32, 12, 11, '#cf4a33', 1) +
    rect(52, 76, 114, 36, '#8f4a20') + rect(50, 72, 118, 7, '#d8dcd2', 2) + line('M88 79v33M128 79v33', '#5d2a10', 2.5) + line('M108 72v-14q0-7 8-7t8 7', '#7d8a86', 4) + rect(52, 6, 82, 22, '#8f4a20', 2) + line('M93 6v22', '#5d2a10', 2.5) + path('M136 72v-14h24v14Z', '#cf4a33') + line('M133 60h30', INK, 3) + line('M144 50q-4-5 0-9t0-9M153 50q-4-5 0-9t0-9', '#ffffff', 2.5) + rect(60, 60, 5, 12, '#2f7f83', 2) + rect(68, 56, 6, 16, '#f2832a', 2),
  // 風呂場
  () => rect(0, 0, 172, 112, '#9fd3cb') + [18, 38, 58, 78, 98].map((y) => line(`M0 ${y}h172`, '#c6e8e0', 2)).join('') + [20, 46, 72, 98, 124, 150].map((x) => line(`M${x} 0v112`, '#c6e8e0', 2)).join('') + rect(12, 14, 34, 24, '#17404b', 3) + line('M29 14v24', CREAM, 3) +
    path('M70 74h96v26q0 12-12 12H82q-12 0-12-12Z', '#fffaf0') + rect(66, 70, 104, 8, '#fffaf0', 4) + path('M74 71q8-6 16 0t16 0 16 0 16 0 16 0 8 0v4H74Z', '#5fb0a8') + path('M128 68q-1-8 7-8 2-7 8-5 5 2 3 7l4 2-4 2q0 5-8 5t-10-3Z', '#ffc72e') + line('M92 60q-6-7 0-13t0-13M110 58q-6-7 0-13t0-13', '#ffffff', 3.5, 'opacity=".9"') +
    line('M160 60V26q0-8-8-8h-6', '#7d8a86', 3.5) + path('M138 14h12l4 10h-20Z', '#7d8a86') + path('M20 112l3-14h24l3 14Z', '#f2832a') + line('M22 103h26', '#b75a12', 2.5),
  // 玄関
  () => rect(0, 0, 172, 112, '#d79a52') + rect(0, 100, 172, 12, '#7d6a5c') + rect(104, 20, 58, 82, '#5d2a10', 2) + rect(109, 25, 23, 72, '#f7dfa2') + rect(134, 25, 23, 72, '#f7dfa2') + [40, 55, 70, 85].map((y) => line(`M109 ${y}h23M134 ${y}h23`, '#5d2a10', 2)).join('') + circ(133, 10, 6, '#ffe9a8') +
    rect(6, 62, 48, 40, '#8f4a20', 2) + line('M10 82h40', '#5d2a10', 2.5) + path('M12 81v-9h8l8 5v4ZM32 81v-9h8l8 5v4Z', INK) + path('M12 101v-9h8l8 5v4ZM32 101v-9h8l8 5v4Z', '#cf4a33') + rect(14, 36, 11, 26, '#2f7f83', 3) + path('M19 38q-15-12-2-23 14 9 2 23', '#6aa34a') + line('M72 100l6-50M72 100l5-46', '#cf4a33', 5) + line('M78 50q2-9 8-5', INK, 3),
];
/** 家の外がわと、部屋と、階段。戸口は、壁のない所 */
export function house() {
  let s = path('M0 24h360v348H0Z', INK);
  s += path('M-6 27L22 4h138l24 20Z', '#8f3a1c') + path('M2 21L24 3h134l20 17q-20-7-42-2t-46-3-40 4-48 2Z', '#ffffff');
  INSIDE.forEach((f, r) => {
    s += `<svg x="${roomX(r)}" y="${roomY(r)}" width="${ROOM_W}" height="${ROOM_H}" viewBox="0 0 172 112" overflow="hidden">${f()}</svg>`;
  });
  // 横の戸口
  for (const y of [0, 1, 2]) s += rect(176, 24 + y * 116 + 52, 9, 60, ['#d8e4e4', '#d9a548', '#7d6a5c'][y]) + line(`M176 ${24 + y * 116 + 50}h8`, '#c98a45', 4);
  // 階段（たての戸口）
  for (const [x, y] of [[150, 1], [150, 2], [330, 2]]) {
    const top = 24 + y * 116 - 8;
    s += rect(x - 15, top, 31, 10, '#c98a45') + line(`M${x - 11} ${top}v78M${x + 12} ${top}v78`, '#5d2a10', 4) + [12, 26, 40, 54, 68].map((d) => line(`M${x - 11} ${top + d}h23`, '#c98a45', 5)).join('');
  }
  return s;
}

/* ---- 家族。原点は足もとのまん中。上半身だけの、切り絵 ---- */
const SKIN = '#ffdcae';
const eyes = (y, w = 6) => circ(-w, y, 1.9, INK) + circ(w, y, 1.9, INK);
const body = (c, w = 17) => path(`M${-w} 0q-1-22 ${w} -22t${w} 22Z`, c);
const FACE = {
  haha: () => circ(0, -51, 7.5, INK) + circ(0, -33, 15.5, INK) + body('#6a9a3c') + path('M-8 0v-13h16v13Z', CREAM) + path('M-12-33q0-9 9-10 8 5 15 3v7q0 13-12 13t-12-13Z', SKIN) + eyes(-31) + line('M-3-24.5q3 2 6 0', INK, 1.8),
  chichi: () => body('#2f6f9f', 20) + path('M-5-21l5 7 5-7Z', CREAM) + path('M-14-35q0-15 14-15t14 15v5q0 13-14 13t-14-13Z', SKIN) + path('M-15-34q-2-19 15-19t15 19l-4-7q-10 1-14-4-3 5-9 5Z', INK) + `<g fill="none" stroke="${INK}" stroke-width="2"><circle cx="-6" cy="-32" r="4.8"/><circle cx="6" cy="-32" r="4.8"/><path d="M-1.2-32h2.4"/></g>` + circ(-6, -32, 1.6, INK) + circ(6, -32, 1.6, INK) + line('M-4-22.5h8', INK, 1.8),
  imo: () => `<g transform="scale(.86)">` + path('M-14-38q-14-4-14 8 0 9 7 11 0-7 8-10ZM14-38q14-4 14 8 0 9-7 11 0-7-8-10Z', INK) + body('#d9402b', 16) + circ(0, -33, 15.5, INK) + path('M-13-31q0-6 3-9h20q3 3 3 9 0 13-13 13t-13-13Z', SKIN) + eyes(-30) + path('M-3-24h6q0 5-3 5t-3-5Z', '#b3271a') + circ(-14, -38, 3.4, '#ffc72e') + circ(14, -38, 3.4, '#ffc72e') + '</g>',
  baa: () => circ(0, -50, 8, '#e9e6df') + circ(0, -32, 15.5, '#e9e6df') + body('#7d5a94', 18) + path('M-9-21l9 11 9-11Z', CREAM) + path('M-12-31q0-11 12-11t12 11q0 13-12 13t-12-13Z', SKIN) + line('M-9-30.5q3-3 6 0M3-30.5q3-3 6 0', INK, 1.9) + line('M-4-23q4 3 8 0', INK, 1.8) + line('M-6-50h12', '#d9402b', 2.5),
  me: () => body('#ffc72e', 18) + path('M-6-21q6 7 12 0l-1 8h-10Z', '#e39b12') + path('M-13-33q0-14 13-14t13 14v3q0 12-13 12t-13-12Z', SKIN) + path('M-15-31q-3-20 14-20 18 0 16 20l-4-9-5 4-3-5-6 6-4-5Z', '#8f3a1c') + eyes(-31) + line('M-4-23.5q5 1.5 8-1.5', INK, 1.8),
};
export const face = (w) => FACE[w]();
/** 話している人の顔 */
export const portrait = (w) => `<svg viewBox="-26 -60 52 52" aria-hidden="true">${face(w)}</svg>`;
export const cat = () => path('M-16 0q-3-16 8-17 2-9 1-14l6 4h6l6-4q4 15-3 19 5 6 3 12Z', INK) + circ(-1, -20, 1.6, '#ffc72e') + circ(6, -20, 1.6, '#ffc72e') + line('M-15-3q-12-2-9-14', INK, 4.5);

/* ---- 食べたもの。60×50 の中 ---- */
export const FOODS = {
  purin: () => path('M4 44h52v5q-26 5-52 0Z', '#ffffff') + path('M17 12h26l8 32q-21 6-42 0Z', '#ffc72e') + path('M17 12h26l3 11q-6 6-9 0-5 7-10 0-6 6-13 0Z', '#6b2d0e'),
  karaage: () => path('M9 34q-6-15 9-18 6-13 21-7 16-1 14 14 5 14-11 17-24 9-33-6Z', '#b9651f') + path('M17 29q-1-9 9-9M32 17q10-2 12 7M26 36q9 3 16-3', 'none', 'stroke="#e39b42" stroke-width="4" stroke-linecap="round"'),
  ichigo: () => path('M30 47Q6 34 11 18q19-11 38 0 5 16-19 29Z', '#d9402b') + path('M12 17q10-9 18-3 8-6 18 3-9 5-18 1-9 4-18-1Z', '#6a9a3c') + [[22, 26], [30, 30], [38, 26], [26, 37], [35, 37]].map(([x, y]) => circ(x, y, 1.7, '#ffe9a8')).join(''),
  kasutera: () => path('M6 14h44l5 6v22H11l-5-6Z', '#ffd35a') + path('M6 14h44l5 6H11Z', '#6b2d0e') + path('M11 38h44v4H11Z', '#a4581f'),
  senbei: () => circ(30, 27, 21, '#c98a45') + circ(30, 27, 16, '#dba258') + path('M22 17h16v19H22Z', '#23382c'),
  milk: () => path('M22 6h16v9l5 8v23q-13 5-26 0V23l5-8Z', '#c79a70') + path('M22 6h16v8H22Z', '#ffffff') + rect(17, 27, 26, 11, '#fff1cf') + rect(20, 2, 20, 6, '#d9402b', 2),
  imo: () => path('M7 34q3-22 26-25 18-2 20 8 1 11-19 14T12 42q-6 0-5-8Z', '#d99a34') + path('M17 32q6-12 20-14M27 33q8-4 16-12', 'none', 'stroke="#f0c56a" stroke-width="3.5" stroke-linecap="round"'),
  choco: () => rect(10, 6, 40, 40, '#5d2a10', 3) + [14, 27, 39].map((x) => [10, 22, 34].map((y) => rect(x, y, 9, 9, '#8f4a20', 1)).join('')).join('') + path('M10 26l8 4 8-5 8 5 8-5 8 4v17H10Z', '#d9402b'),
  kinton: () => path('M5 30h50q-2 18-25 18T5 30Z', '#17404b') + path('M9 30q3-18 21-18t21 18Z', '#f0b42a') + path('M22 20q1-13 9-13 9 0 9 13-9 6-18 0Z', '#ffd35a') + path('M24 18q7 4 14 0', 'none', 'stroke="#a4581f" stroke-width="3"'),
  manju: () => path('M2 41h56q-4 8-28 8T2 41Z', '#17404b') + path('M6 40Q6 12 30 12t24 28q-24 6-48 0Z', '#d9a066') + path('M12 30q3-13 16-14', 'none', 'stroke="#f0c79a" stroke-width="4" stroke-linecap="round"') + path('M19 19q11-6 22 0 3 3 0 6-11-5-22 0-3-3 0-6Z', '#a4581f'),
};
export const food = (id) => `<svg viewBox="0 0 60 52" aria-hidden="true">${FOODS[id]()}</svg>`;
