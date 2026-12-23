'use strict';
/* 上から見た動物たち。原点が体のまん中で、右（+x）が前。 */
const ABOVE = {
  dog(g, e) {
    const w = Math.sin(e.walk) * 3;
    disc(g, 2, 5, 19, 10, 'rgba(0,0,0,0.22)');
    stroke(g, e.coat, 5, `M-15 0Q-24 ${-6 + Math.sin(e.age * 14) * 6} -28 ${Math.sin(e.age * 14) * 8}`);
    for (const [x, y, s] of [[-9, -8, 1], [-9, 8, -1], [8, -8, -1], [8, 8, 1]]) disc(g, x + w * s, y, 4, 3, e.coat);
    disc(g, 0, 0, 17, 9, e.coat);
    disc(g, 17, 0, 9, 8, e.coat);
    disc(g, 14, -8, 5, 3.4, '#7b4a20');
    disc(g, 14, 8, 5, 3.4, '#7b4a20');
    disc(g, 25, 0, 5, 4, '#fbe9cf');
    disc(g, 29, 0, 2, 2, '#241c18');
    stroke(g, '#c23b36', 3, 'M8 -7V7');
  },
  cat(g, e) {
    const w = Math.sin(e.walk) * 3;
    disc(g, 2, 5, 16, 8, 'rgba(0,0,0,0.22)');
    stroke(g, '#5b5f6b', 5, `M-13 0Q-24 0 -30 ${Math.sin(e.age * 3) * 9}`);
    for (const [x, y, s] of [[-7, -6, 1], [-7, 6, -1], [8, -6, -1], [8, 6, 1]]) disc(g, x + w * s, y, 4, 2.6, '#f3f0ea');
    disc(g, 0, 0, 15, 7.5, '#5b5f6b');
    shape(g, '#5b5f6b', 'M10 -8L21 -10L18 -2ZM10 8L21 10L18 2Z');
    disc(g, 16, 0, 8.5, 8, '#5b5f6b');
    disc(g, 21, -3.6, 1.9, 1.9, '#f6d743');
    disc(g, 21, 3.6, 1.9, 1.9, '#f6d743');
  },
  // 本物のおばけ: 足も影もない。すそが、うしろへ流れる
  ghost(g, e) {
    const w = Math.sin(e.age * 4) * 4;
    g.globalAlpha *= 0.82;
    shape(g, '#dff1ff', `M6 -14Q-14 -14 -36 ${w}Q-24 ${3 + w} -30 ${9 + w}Q-12 14 6 14Z`);
    disc(g, 6, 0, 15, 14, '#dff1ff');
    disc(g, 15, -5, 2.4, 3, '#2a3550');
    disc(g, 15, 5, 2.4, 3, '#2a3550');
  },
  // 布をかぶったアルバイト: 影があって、赤いくつが見える
  sheet(g, e) {
    const w = Math.sin(e.walk) * 8;
    disc(g, 4, 6, 23, 17, 'rgba(0,0,0,0.3)');
    box(g, 8 + w, -12, 15, 9, 4, '#d8432f');
    box(g, 8 - w, 3, 15, 9, 4, '#d8432f');
    disc(g, 0, 0, 16, 17, '#ffffff');
    stroke(g, '#c9ccd6', 2, 'M-12 -8Q-6 -10 0 -14M-13 6Q-7 9 -2 14');
    disc(g, 2, 0, 10, 10, '#f3f4f8');
    disc(g, 9, -4.5, 2.2, 3, '#17171a');
    disc(g, 9, 4.5, 2.2, 3, '#17171a');
  },
  penguin(g, e) {
    const w = Math.sin(e.walk * 1.4);
    disc(g, 2, 4, 14, 11, 'rgba(0,0,0,0.22)');
    disc(g, 8 + w * 4, -5, 5, 3.4, '#f29a2e');
    disc(g, 8 - w * 4, 5, 5, 3.4, '#f29a2e');
    g.rotate(w * 0.16);
    disc(g, -1, -11, 7, 3.4, '#1f2a44');
    disc(g, -1, 11, 7, 3.4, '#1f2a44');
    disc(g, 0, 0, 11, 10.5, '#1f2a44');
    disc(g, 5, 0, 7, 8, '#ffffff');
    disc(g, 3, 0, 8, 7.4, '#1f2a44');
    if (e.lost) g.rotate(Math.sin(e.age * 2.4) * 1.1);
    shape(g, '#f29a2e', 'M9 -3.4L18 0L9 3.4Z');
  },
  gull(g, e) {
    disc(g, 2, 5, 17, 8, 'rgba(0,0,0,0.22)');
    disc(g, 0, 0, 16, 9, '#ffffff');
    shape(g, '#aeb8c6', 'M8 -9Q-10 -14 -27 -4L-6 -2ZM8 9Q-10 14 -27 4L-6 2Z');
    const peck = e.wait > 0 ? Math.max(0, Math.sin(e.age * 7)) * 4 : 0;
    disc(g, 14 + peck, 0, 7.5, 7, '#ffffff');
    shape(g, '#f2a52e', `M${19 + peck} -3L${30 + peck} 0L${19 + peck} 3Z`);
    disc(g, 16 + peck, -4, 1.5, 1.5, '#17171a');
    disc(g, 16 + peck, 4, 1.5, 1.5, '#17171a');
  },
  // お盆の里帰り。きゅうりの馬（速い）と、なすの牛（おそい）
  obon: (g, e) => ride(g, e, '#4b9a45', '#7cc06a', 31, 11),
  obonin: (g, e) => ride(g, e, '#5a3a78', '#8a68a8', 25, 17),
};
function ride(g, e, skin, shine, long, fat) {
  const w = Math.sin(e.walk) * 5;
  disc(g, 3, 6, long, fat, 'rgba(0,0,0,0.22)');
  for (const [x, y, s] of [[-14, -fat, 1], [-14, fat, -1], [14, -fat, -1], [14, fat, 1]]) stroke(g, '#c79a5b', 4, `M${x} ${y * 0.6}L${x + w * s} ${y * 1.35}`);
  disc(g, 0, 0, long, fat, skin);
  stroke(g, shine, 2.5, `M${-long + 9} ${-fat * 0.45}H${long - 9}M${-long + 9} ${fat * 0.45}H${long - 9}`);
  disc(g, long, 0, 4, 4, shine);
  disc(g, -3, 0, 9, 15, '#6b5aa0');
  disc(g, -1, 0, 9, 9, '#eccbaa');
  disc(g, -4, 0, 7.5, 9, '#d8d4cc');
}
