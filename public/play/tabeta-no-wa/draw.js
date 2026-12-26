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

/* ---- 家族。原点は足もとのまん中。ポスターのプリンにかじり取られた横顔と同じ、紙を切った横顔。
   みんな右（話の文のほう）を向く。mood: ask＝聞いている、doubt＝うそに気づいた、yes＝信じた ---- */
const SKIN = '#ffdcae';
const SHADE = '#e8b077';
const wear = (c, d = 'M-19 0Q-19-15-8-19L6-19Q17-14 17 0Z') => path(d, c);
/** 口: そのままか、開いているか、への字か。x はくちびるの先 */
const mouth = (m, x, y) => (m === 'doubt' ? line(`M${x - 6} ${y + 1.4}q2.6-2.6 5.6-1.6`, INK, 1.7) : m === 'yes' ? line(`M${x - 6.5} ${y - 1.6}q2 3.4 6 1.4`, INK, 1.7) : m === 'ask' ? path(`M${x} ${y - 1.6}q-6-.6-6.4 1.2 1 3.4 5.6 2.4Z`, '#a5281c') : line(`M${x - 5} ${y}h4.6`, INK, 1.7));
const FACE = {
  // 母: 髪をてっぺんでまとめて、えんぴつが1本ささったまま。まゆが先に上がる
  haha: (m) => line('M-20-59L3-49', '#ffc72e', 2.6) + circ(-9, -54, 7, INK) + wear('#6a9a3c') + path('M-7-18L7-18 8 0H-9Z', CREAM) + path('M-9-27h13v9q-6 6-13 0Z', SHADE) +
    path('M-10-49H6Q9-46 9-40L13.5-33 9.5-31.5 10.5-27.5 8.5-26 9-22.5Q7-19 0-20-10-22-10-34Z', SKIN) + path('M9-46Q4-53-6-52-20-50-18-34-16-23-8-24-4-28-5-36 4-38 9-46Z', INK) + circ(-4.6, -31, 2.4, SKIN) + line('M-4.4-29v3', '#cf4a33', 2) +
    line(m === 'doubt' ? 'M2-42.4l6 2.6' : m === 'yes' ? 'M2-43q3-2 5.6-.4' : 'M2-43.6q3-3.4 6-1.6', INK, 1.6) + (m === 'yes' ? line('M2.6-37q2-2 4.2 0', INK, 1.7) : path('M2-37.6Q5-41 8-38.4 5-35.4 2-37.6Z', '#ffffff') + circ(6, -38, 1.5, INK)) + mouth(m, 10, -27),
  // 父: 四角いあごに青いひげ。大きな鼻の上に、めがね
  chichi: (m) => wear('#2f6f9f', 'M-22 0Q-22-16-10-20L7-20Q20-15 20 0Z') + path('M-8-30H6v12Q-1-11-8-18Z', SHADE) + path('M2-19L9-14 12 0H5Z', CREAM) +
    path('M-13-55H5Q9-52 9-43L10-41 17.5-33Q17-29.5 11-30L11.5-26.5 10-25 11.5-18.5Q10-15 0-16L-11-23Z', SKIN) + path('M-9-24Q0-29 11.5-26.5L10-25 11.5-18.5Q10-15 0-16Z', '#e3b48c') +
    path('M-15-58L-2-60 9-57 8-52-3-51-4-40-9-38-10-27-14-29Q-19-46-15-58Z', INK) + circ(-7, -36, 3.2, SKIN) +
    line(m === 'doubt' ? 'M2-47.4l7 3' : m === 'yes' ? 'M2-49q4-2 7 0' : 'M2-47h7', INK, 2.6) + rect(1.5, -44, 9, 8.4, '#e6f3f0', 2, `stroke="${INK}" stroke-width="1.8"`) + line('M1.5-41H-7', INK, 1.8) + (m === 'yes' ? line('M3.6-39.4q2-2 4.4 0', INK, 1.6) : circ(7.4, -39.8, 1.6, INK)) + mouth(m, 11, -25.4),
  // 妹: おでこと、ほっぺたが同じ高さ。前歯がない。毛先が上がったおさげ
  imo: (m) => path('M-13-36Q-24-36-25-47-19-43-15-45Z', INK) + circ(-14, -38, 3.6, '#ffc72e') + wear('#d9402b', 'M-15 0Q-15-13-7-16H5Q14-12 14 0Z') + line('M-10-5H9', CREAM, 2.4) + path('M-6-22H3v6q-4 4-9 0Z', SHADE) +
    path('M-10-46H8Q12-43 11-36L14.4-34.6Q14.4-31.8 11.4-31.4 14-26 9.6-21.4 7-17.6-2-18.6-12-20-12-33Z', SKIN) + path('M11-41Q9-51-2-51-15-50-15-35-14-27-9-26-9-34-7-40 2-36 11-41Z', INK) + circ(-6.4, -29, 2.6, SKIN) +
    (m === 'yes' ? line('M3-32.6q2.4-2.8 5 0', INK, 1.9) : `<ellipse cx="6" cy="-33" rx="2.3" ry="3.1" fill="${INK}"/>` + circ(6.8, -34.2, 0.8, '#ffffff')) + (m === 'doubt' ? line('M3-39.4l6 2', INK, 1.7) : '') + `<ellipse cx="3.6" cy="-26" rx="3.4" ry="2.2" fill="#f08c6a"/>` +
    (m === 'doubt' ? line('M7-23q2.4-2 5-.8', INK, 1.7) : path('M12.6-26.4Q8-26.6 5.4-25 7-21.6 11.4-22Z', '#a5281c') + path('M11.6-26.3l-2.6.2.3 1.7 2.2-.1Z', '#ffffff')),
  // おばあちゃん: 鼻とあごが近い。めがねは鼻の先で、その上から見る
  baa: (m) => line('M-24-53L-2-41', '#d9402b', 2.4) + circ(-14, -47, 7.5, '#f4efe2') + line('M-18-50q3-2 6 0', '#cfc8b8', 1.3) + wear('#7d5a94', 'M-20 0Q-21-14-12-20L3-20Q16-16 17 0Z') + path('M-7-20L2-9 6-20Z', CREAM) + path('M-9-27H3v9q-5 5-12 0Z', SHADE) +
    path('M-10-48H5Q9-45 8.5-39L9-37 16.5-29.5Q16-26.5 11-27.6L8-25.4 9.6-23.6 13-20Q12-15.6 5-16.4-10-19-12-34Z', SKIN) + path('M8.6-44Q3-54-8-52-20-49-17-33-15-25-9-26-6-32-7-38 3-37 8.6-44Z', '#f4efe2') + line('M-14-44Q-4-46 4-44M-14-38q4-1 6-1', '#cfc8b8', 1.4) + circ(-6.4, -30.6, 2.8, SKIN) +
    line('M0-26q-2 3-.6 5.6M0-38q-1.6.2-2.4 1', '#c98a55', 1.3) + (m === 'yes' ? line('M3-37.4q2-2.2 4.4-.4', INK, 1.7) : line('M2.6-38.4q2.4-2 5-.4', INK, 1.7) + circ(6, -37, 1.4, INK)) +
    `<path d="M7-33.4h6.6l-1 5.4H8Z" fill="#e6f3f0" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + line('M7-33L-5-34.6', INK, 1.4) + (m === 'doubt' ? line('M4-23q2.6-1.8 5.2-.6', INK, 1.6) : m === 'yes' ? line('M2.6-25q2.6 2.8 6.4 1', INK, 1.6) : line('M4-24h4.8', INK, 1.6)),
  // 私: プリンのカラメルの髪。口のはしに、ひとかけ。目だけ、うしろを見ている
  me: (m) => wear('#ffc72e') + path('M-7-19Q0-11 6-19L8-15Q0-6-9-15Z', '#e39b12') + path('M-8-27H4v9q-6 6-12 0Z', SHADE) +
    path('M-10-49H6Q9-46 9-40L13.6-34.4Q13-32 9.8-32L11-28.4 9-27 9.4-23Q7-18.6-1-19.6-11-22-11-35Z', SKIN) + path('M12-47Q12-58-3-57-20-55-18-38-17-28-11-25-8-27-9-33L-5-39-3-42 1-39 4-44 8-41Q12-43 12-47Z', '#6b2d0e') + line('M-11-50Q-7-53.4-2-53.6', '#b9651f', 1.5) + circ(-6, -32, 2.6, SKIN) +
    path('M1.4-37.4Q4.4-41 8-38 5-34.6 1.4-37.4Z', '#ffffff') + circ(3, -37.6, 1.5, INK) + mouth(m, 10.4, -28) + path('M6-24.6q3.6-1.8 4.8.8 0 3-2.8 2.6-2.4-.8-2-3.4Z', '#f29a1c') + path('M6-24.6q3.6-1.8 4.8.8-1.4 1.2-2.4.2-1.2.8-2.4-1Z', '#6b2d0e') + path('M18-53q-3.6 5.2 0 5.8 3.4-.6 0-5.8ZM-23-45q-2.8 4 0 4.6 2.6-.6 0-4.6Z', '#3f8f9d'),
};
export const face = (w, mood = '') => FACE[w](mood);
/** 話している人の顔 */
export const portrait = (w, mood = '') => `<svg viewBox="-27 -62 54 54" aria-hidden="true">${face(w, mood)}</svg>`;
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
