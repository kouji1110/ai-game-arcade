/** What stands still in the picture of the radio's town: ridges, the slope of houses, the street along the river. */
import { mulberry } from './rng';
import type { Pen, Scene } from './draw';

const WALLS = ['#f1e6d2', '#e7cfb4', '#dfe3e6', '#f4efe6', '#d9bfa6', '#cfd8d2', '#e8d9c0'];
const ROOFS = ['#43506b', '#9a5140', '#5b6070', '#35544f', '#6f4c60', '#3d4356'];
const LAMPS = ['#ffd27a', '#ffe0a0', '#ffbf66', '#fff0cc', '#ffd27a'];

/** Lit in the evening until its own bedtime, and again from its own getting-up time. */
function isLit(hour: number, bed: number, up: number): boolean {
  const late = hour < 4 ? hour + 24 : hour;
  return (late >= 16.3 && late < bed) || (hour >= up && hour < 7.2);
}

/** A soft lump of snow along the top edge of something. */
function snowOn({ ctx }: Pen, x0: number, y0: number, x1: number, y1: number, deep: number, fill: string) {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 16));
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - deep * 0.6);
  ctx.lineTo(x1, y1 - deep * 0.6);
  for (let i = n; i >= 0; i--) {
    const k = i / n;
    const x = x0 + (x1 - x0) * k;
    const y = y0 + (y1 - y0) * k;
    ctx.quadraticCurveTo(x + ((x1 - x0) / n) * 0.5, y + deep * (i % 2 ? 1 : 0.55), x, y + deep * 0.3);
  }
  ctx.closePath();
  ctx.fill();
}

interface Row {
  seed: number;
  from: number;
  to: number;
  size: number;
  haze: number;
  base: (x: number) => number;
}

function rowOf(pen: Pen, s: Scene, row: Row) {
  const { c, rect, shape, line, disc, glow } = pen;
  const r = mulberry(row.seed);
  const z = row.size;
  const snow = c('#ffffff', row.haze * 0.8);
  const night = s.dark > 0.3;
  for (let x = row.from; x < row.to; ) {
    const w = (74 + r() * 62) * z;
    const h = (74 + r() * 62) * z;
    const y = row.base(x + w / 2);
    const kind = r();
    const wall = WALLS[Math.floor(r() * WALLS.length)];
    const roof = ROOFS[Math.floor(r() * ROOFS.length)];
    const eave = 8 * z;
    const rise = (30 + r() * 20) * z;
    const chimney = r() < 0.3;
    // Down to well below its floor, so that it stands on the slope.
    rect(x, y - h, w, h + 40 * z, c(wall, row.haze));
    rect(x + w * 0.76, y - h, w * 0.24, h + 40 * z, c(shade(wall, 0.84), row.haze));
    if (chimney && kind < 0.8) {
      rect(x + w * 0.7, y - h - rise * 0.95, 10 * z, rise, c('#7c5a4e', row.haze));
      if (s.cover) rect(x + w * 0.7 - 1, y - h - rise * 0.95 - 3, 10 * z + 2, 4, snow);
    }
    if (kind < 0.42) {
      // The gable towards us
      shape(c(wall, row.haze), [[x, y - h + 1], [x + w / 2, y - h - rise + 3], [x + w, y - h + 1]]);
      line([[x - eave, y - h + 3 * z], [x + w / 2, y - h - rise]], c(roof, row.haze), 9 * z);
      line([[x + w / 2, y - h - rise], [x + w + eave, y - h + 3 * z]], c(shade(roof, 0.8), row.haze), 9 * z);
      disc(x + w / 2, y - h - rise * 0.32, 5 * z, night && r() < 0.4 ? '#ffd27a' : c('#5f6d7c', row.haze));
      if (s.cover) {
        const d = 7 * z * s.cover;
        line([[x - eave, y - h - 1.5 * z], [x + w / 2, y - h - rise - 4 * z]], snow, d);
        line([[x + w / 2, y - h - rise - 4 * z], [x + w + eave, y - h - 1.5 * z]], snow, d);
      }
    } else if (kind < 0.84) {
      // The long side towards us
      shape(c(roof, row.haze), [[x - eave, y - h + 3 * z], [x + 9 * z, y - h - rise], [x + w - 9 * z, y - h - rise], [x + w + eave, y - h + 3 * z]]);
      for (let i = 1; i < 4; i++) {
        const k = i / 4;
        line([[x - eave + (eave + 9 * z) * (1 - k), y - h + 3 * z - rise * (1 - k)], [x + w + eave - (eave + 9 * z) * (1 - k), y - h + 3 * z - rise * (1 - k)]], c(shade(roof, 0.82), row.haze), 1.6 * z);
      }
      rect(x, y - h + 3 * z, w, 5 * z, c(shade(wall, 0.72), row.haze));
      if (s.cover) {
        if (s.cover > 0.7) shape(snow, [[x - eave * 0.6, y - h - 2 * z], [x + 9 * z, y - h - rise - 4 * z], [x + w - 9 * z, y - h - rise - 4 * z], [x + w + eave * 0.6, y - h - 2 * z]]);
        snowOn(pen, x + 7 * z, y - h - rise, x + w - 7 * z, y - h - rise, 8 * z * s.cover, snow);
        if (s.cover > 0.7) snowOn(pen, x - eave, y - h, x + w + eave, y - h, 7 * z, snow);
      }
    } else {
      // Flats: a flat roof, balconies, a tank
      const tall = h * 0.5;
      rect(x, y - h - tall, w, tall + 1, c(wall, row.haze));
      rect(x + w * 0.76, y - h - tall, w * 0.24, tall + 1, c(shade(wall, 0.84), row.haze));
      rect(x - 3 * z, y - h - tall - 5 * z, w + 6 * z, 7 * z, c(shade(wall, 0.66), row.haze));
      rect(x + w * 0.2, y - h - tall - 20 * z, 20 * z, 15 * z, c('#8f99a3', row.haze));
      if (s.cover) snowOn(pen, x - 3 * z, y - h - tall - 5 * z, x + w + 3 * z, y - h - tall - 5 * z, 6 * z * s.cover, snow);
    }
    const topOf = kind >= 0.84 ? y - h * 1.5 : y - h;
    for (let wy = y - 34 * z; wy > topOf + 26 * z; wy -= 36 * z)
      for (let wx = x + 11 * z; wx < x + w - 24 * z; wx += 31 * z) {
        const on = isLit(s.hour, 19.6 + r() * 6.6, 4.4 + r() * 3) && r() < 0.8;
        const lamp = LAMPS[Math.floor(r() * LAMPS.length)];
        const [ww, wh] = [17 * z, 19 * z];
        rect(wx - 1.6 * z, wy - wh - 1.6 * z, ww + 3.2 * z, wh + 3.2 * z, c(shade(wall, 0.66), row.haze));
        rect(wx, wy - wh, ww, wh, on ? lamp : c('#6d8596', row.haze));
        if (on && r() < 0.5) rect(wx, wy - wh, ww * (0.25 + r() * 0.3), wh, shade(lamp, 0.84));
        rect(wx + ww / 2 - 0.8 * z, wy - wh, 1.6 * z, wh, c(shade(wall, 0.62), row.haze));
        if (on) glow(wx + ww / 2, wy - wh / 2, 34 * z, '#ffb84d', 0.22 * s.dark);
        if (s.cover) rect(wx - 2 * z, wy + 1.4 * z, ww + 4 * z, 2.6 * z, snow);
      }
    x += w + (2 + r() * 13) * z;
    // A tree in some of the gaps
    if (r() < 0.36) {
      const th = (44 + r() * 40) * z;
      const ty = row.base(x) + 6;
      const green = c(['#466b52', '#5b7a4d', '#3d5f58'][Math.floor(r() * 3)], row.haze);
      for (let i = 0; i < 3; i++) {
        const k = i / 3;
        const half = (19 - i * 5) * z;
        shape(green, [[x + 8 * z - half, ty - th * k], [x + 8 * z, ty - th * (k + 0.55)], [x + 8 * z + half, ty - th * k]]);
        if (s.cover) line([[x + 8 * z - half * 0.8, ty - th * k - 3 * z], [x + 8 * z, ty - th * (k + 0.5)]], snow, 3.4 * z * s.cover);
      }
      x += 20 * z;
    }
  }
}

const shade = (hex: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

export function paintHouses(pen: Pen, s: Scene): void {
  const { ctx, c, rect, shape, disc, line, glow } = pen;
  const night = s.dark > 0.3;
  const snow = c('#ffffff');
  const ground = s.cover > 0.7 ? '#eef2f6' : s.cover ? '#c9c4ac' : '#a9b98c';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Two ridges; the nearer one has the pass that people stop to look from
  const ridge = (fill: string, seed: number, base: number, high: number, caps?: string) => {
    const r = mulberry(seed);
    const tops: [number, number][] = [];
    for (let x = -60; x < 1700; x += 110 + r() * 90) tops.push([x, base - r() * high - (tops.length % 2 ? high * 0.55 : 0)]);
    shape(fill, [[-60, 760], ...tops, [1700, base], [1700, 760]]);
    if (caps) for (const [i, [x, y]] of tops.entries()) if (i % 2) shape(caps, [[x, y], [x + 40, y + 24], [x + 22, y + 22], [x + 9, y + 36], [x - 6, y + 21], [x - 22, y + 30], [x - 38, y + 23]]);
  };
  ridge(c('#7f93b4', 0.62), 12, 400, 100, c('#ffffff', 0.45));
  ridge(c('#64877f', 0.4), 35, 440, 66, s.cover ? c('#ffffff', 0.4) : undefined);

  // The slope, four terraces of houses, each a little nearer
  const slope = (b: number, a: number, f: number, p: number) => (x: number) => b - a * Math.sin(x / f + p);
  const rows: Row[] = [
    { seed: 71, from: -30, to: 1640, size: 0.42, haze: 0.5, base: slope(452, 30, 250, 0.4) },
    { seed: 29, from: -40, to: 1640, size: 0.56, haze: 0.34, base: slope(504, 24, 210, 2.1) },
    { seed: 57, from: -50, to: 1640, size: 0.74, haze: 0.19, base: slope(560, 16, 260, 4) },
    { seed: 23, from: 290, to: 905, size: 1.02, haze: 0.05, base: () => 640 },
  ];
  for (const row of rows) {
    const pts: [number, number][] = [];
    for (let x = -60; x <= 1680; x += 40) pts.push([x, row.base(x) - 6]);
    if (row.haze > 0.1) shape(c(ground, row.haze), [[-60, 760], ...pts, [1680, 760]]);
    rowOf(pen, s, row);
  }

  // The street and the walk along the river
  rect(-10, 638, 1620, 60, c(ground));
  rect(-10, 662, 1620, 24, c(s.cover > 0.7 ? '#f8fafc' : '#d9d0bd'));

  // Poles and their wires
  for (const x of [40, 400, 690, 1050, 1340]) {
    rect(x - 3, 470, 6, 172, c('#5d5148'));
    line([[x - 22, 486], [x + 22, 486]], c('#5d5148'), 4);
    line([[x - 16, 500], [x + 16, 500]], c('#5d5148'), 3);
  }
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = c('#3f3a40');
  for (const [a, b] of [[-320, 40], [40, 400], [400, 690], [690, 1050], [1050, 1340], [1340, 1700]] as const)
    for (const [dx, y] of [[-20, 486], [20, 486], [0, 500]] as const) {
      ctx.beginPath();
      ctx.moveTo(a + dx, y);
      ctx.quadraticCurveTo((a + b) / 2 + dx, y + 34, b + dx, y);
      ctx.stroke();
    }

  office(pen, s, snow);
  bakery(pen, s, snow);
  station(pen, s, snow);

  // The field on the right: furrows, and the scarecrow on one boot, a real right one
  shape(c(s.cover > 0.7 ? '#e4eaf0' : '#b59f74'), [[1452, 640], [1610, 640], [1610, 688], [1440, 688]]);
  for (let i = 0; i < 5; i++) line([[1470 + i * 34, 646], [1462 + i * 38, 684]], c(s.cover ? '#c4b590' : '#8d7a54'), 3);
  line([[1532, 672], [1532, 566]], c('#8b6b45'), 8);
  line([[1484, 596], [1580, 596]], c('#8b6b45'), 8);
  shape(c('#4d6fa3'), [[1492, 586], [1572, 586], [1572, 606], [1558, 606], [1556, 642], [1508, 642], [1506, 606], [1492, 606]]);
  rect(1522, 616, 14, 12, c('#e0b32f'));
  disc(1532, 562, 21, c('#ecd9ae'));
  disc(1525, 560, 2.4, c('#4a3a2a'));
  disc(1539, 560, 2.4, c('#4a3a2a'));
  shape(c('#c99a3e'), [[1494, 554], [1532, 520], [1570, 554]]);
  if (s.cover) shape(snow, [[1508, 538], [1532, 515], [1556, 538], [1544, 535], [1532, 541], [1518, 535]]);
  shape(c('#e0b32f'), [[1524, 654], [1540, 654], [1540, 672], [1558, 675], [1558, 685], [1524, 685]]);

  // The pool, on its legs
  for (const x of [470, 520, 570, 620]) rect(x, 676, 7, 12, c('#8b949c'));
  rect(456, 650, 184, 28, c('#dfe6ea'));
  rect(456, 670, 184, 8, c('#a9b6be'));
  shape(c('#63c0dd'), [[466, 652], [630, 652], [624, 664], [472, 664]]);
  if (s.cover) snowOn(pen, 454, 651, 642, 651, 5 * s.cover, snow);

  // The 観測小屋
  rect(1346, 612, 92, 76, c('#efe7d6'));
  rect(1416, 612, 22, 76, c('#cfc5b2'));
  rect(1392, 636, 24, 52, c('#8a4a3a'));
  rect(1356, 632, 26, 24, night ? '#ffd27a' : c('#6d8596'));
  rect(1368, 632, 2.4, 24, c('#8a7a66'));
  shape(c('#8a4a3a'), [[1332, 616], [1392, 576], [1452, 616]]);
  if (s.cover) {
    line([[1334, 611], [1392, 572]], snow, 8 * s.cover);
    line([[1392, 572], [1450, 611]], snow, 8 * s.cover);
  }
  if (night) glow(1369, 644, 70, '#ffb84d', 0.4 * s.dark);

  wall(pen, s, snow);

  // Lamps along the walk, each with its pool of light
  for (const x of [24, 330, 660, 1140, 1306, 1586]) {
    rect(x - 2.5, 598, 5, 92, c('#343a48'));
    line([[x - 10, 598], [x + 10, 598]], c('#343a48'), 4);
    shape(night ? '#fff0c2' : c('#e8ecef'), [[x - 7, 596], [x - 5, 580], [x + 5, 580], [x + 7, 596]]);
    shape(c('#343a48'), [[x - 10, 581], [x, 571], [x + 10, 581]]);
    if (s.cover) shape(snow, [[x - 9, 579], [x, 567], [x + 9, 579]]);
    if (night) {
      glow(x, 588, 100, '#ffd98a', 0.6 * s.dark);
      ctx.save();
      ctx.translate(x, 688);
      ctx.scale(1, 0.18);
      glow(0, 0, 110, '#ffd98a', 0.75 * s.dark);
      ctx.restore();
    }
  }
}

/** The town office: the mast on its roof, the bare pole, the row of left boots. */
function office(pen: Pen, s: Scene, snow: string) {
  const { c, rect, shape, line, glow } = pen;
  const night = s.dark > 0.3;
  line([[214, 516], [240, 276], [266, 516]], c('#7d828e'), 4);
  for (let i = 0; i < 6; i++) {
    const k = i / 6;
    const half = 24 * (1 - k);
    line([[240 - half, 512 - k * 226], [240 + half * 0.84, 512 - (k + 0.12) * 226]], c('#7d828e'), 2);
    line([[240 + half, 512 - k * 226], [240 - half * 0.84, 512 - (k + 0.12) * 226]], c('#7d828e'), 2);
  }
  line([[240, 292], [240, 272]], c('#7d828e'), 5);
  rect(60, 524, 222, 118, c('#cdd3c6'));
  rect(232, 524, 50, 118, c('#aeb5a6'));
  rect(48, 508, 246, 18, c('#77806f'));
  if (s.cover) snowOn(pen, 46, 508, 296, 508, 11 * s.cover, snow);
  for (let i = 0; i < 4; i++) {
    const on = night && (i === 2 || s.hour < 20);
    rect(76 + i * 40, 542, 28, 34, c('#8d9684'));
    rect(78 + i * 40, 544, 24, 30, on ? '#ffe0a0' : c('#6d8596'));
    rect(89 + i * 40, 544, 2, 30, c('#8d9684'));
    if (on) glow(90 + i * 40, 559, 48, '#ffb84d', 0.3 * s.dark);
  }
  rect(140, 588, 58, 54, c('#59614f'));
  rect(146, 594, 21, 48, night ? '#ffd27a' : c('#8fa3b0'));
  rect(171, 594, 21, 48, night ? '#ffd27a' : c('#8fa3b0'));
  rect(130, 580, 78, 9, c('#5f6857'));
  if (s.cover) snowOn(pen, 129, 580, 209, 580, 7 * s.cover, snow);
  line([[306, 642], [306, 356]], c('#a4a8b0'), 6);
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 25;
    const color = ['#e0b32f', '#3f6fae', '#4d8a5b'][i % 3];
    shape(c(color), [[x + 10, 638], [x + 20, 638], [x + 20, 668], [x, 668], [x, 660], [x + 10, 656]]);
    rect(x + 9, 636, 12, 4, c(shade(color, 0.7)));
  }
}

/** The bakery: its light is on before anyone else's. */
function bakery(pen: Pen, s: Scene, snow: string) {
  const { c, rect, shape, line, glow } = pen;
  const open = s.hour > 2.5 && s.hour < 19;
  rect(906, 556, 130, 86, c('#e9b98a'));
  rect(1006, 556, 30, 86, c('#c99a6e'));
  shape(c('#a3402f'), [[894, 560], [912, 526], [1030, 526], [1048, 560]]);
  for (let i = 1; i < 3; i++) line([[912 - i * 6, 526 + i * 11], [1030 + i * 6, 526 + i * 11]], c('#833224'), 2);
  if (s.cover) {
    snowOn(pen, 908, 527, 1034, 527, 12 * s.cover, snow);
    if (s.cover > 0.7) snowOn(pen, 894, 556, 1048, 556, 9, snow);
  }
  line([[944, 526], [944, 508], [996, 508], [996, 526]], c('#5b4030'), 5);
  // Bread in the window
  rect(916, 584, 72, 44, c('#70432f'));
  rect(920, 588, 64, 36, open ? '#ffe9b0' : c('#6d8596'));
  for (const [x, y] of [[930, 616], [950, 616], [970, 616], [940, 602], [962, 602]]) {
    pen.ctx.fillStyle = open ? '#c98a45' : c('#7c6a58');
    pen.ctx.beginPath();
    pen.ctx.ellipse(x, y, 9, 5.5, 0, Math.PI, 0);
    pen.ctx.fill();
  }
  rect(998, 588, 28, 54, c('#70432f'));
  rect(1003, 594, 18, 24, open ? '#ffd27a' : c('#6d8596'));
  for (let i = 0; i < 8; i++) shape(c(i % 2 ? '#ffffff' : '#d2503a'), [[908 + i * 16, 564], [924 + i * 16, 564], [926 + i * 16.4, 582], [909 + i * 16.4, 582]]);
  if (open) glow(952, 606, 130, '#ffc466', 0.18 + 0.4 * s.dark);
}

/** The station, with a train waiting behind it. */
function station(pen: Pen, s: Scene, snow: string) {
  const { c, rect, shape, line, glow } = pen;
  const night = s.dark > 0.3;
  if (s.hour > 5 && s.hour < 24) {
    rect(1290, 588, 150, 44, c('#d8dbe0'));
    rect(1290, 610, 150, 9, c('#d2503a'));
    for (let i = 0; i < 5; i++) rect(1300 + i * 28, 594, 20, 13, night ? '#fff0cc' : c('#6d8596'));
    if (s.cover) snowOn(pen, 1290, 588, 1442, 588, 6 * s.cover, snow);
  }
  rect(1181, 470, 8, 60, c('#39404f'));
  rect(1070, 546, 232, 96, c('#e2e0d8'));
  rect(1254, 546, 48, 96, c('#c2c0ba'));
  shape(c('#495a78'), [[1052, 550], [1092, 504], [1280, 504], [1320, 550]]);
  for (let i = 1; i < 4; i++) line([[1092 - i * 10, 504 + i * 11.5], [1280 + i * 10, 504 + i * 11.5]], c('#3b4a64'), 2);
  if (s.cover) {
    if (s.cover > 0.7) shape(snow, [[1062, 540], [1092, 502], [1280, 502], [1310, 540]]);
    snowOn(pen, 1088, 504, 1284, 504, 12 * s.cover, snow);
    if (s.cover > 0.7) snowOn(pen, 1056, 542, 1316, 542, 10, snow);
  }
  for (const x of [1090, 1220]) {
    rect(x, 572, 60, 46, c('#8b7a66'));
    rect(x + 4, 576, 52, 38, night ? '#ffe0a0' : c('#7f98a8'));
    for (const dx of [20, 37]) rect(x + dx, 576, 2.4, 38, c('#8b7a66'));
    if (night) glow(x + 30, 595, 80, '#ffb84d', 0.36 * s.dark);
  }
  rect(1162, 566, 46, 76, c('#5a4a3e'));
  rect(1167, 572, 36, 70, night ? '#ffd27a' : c('#59656e'));
  rect(1152, 552, 66, 12, c('#f4efe6'));
}

/** The stone wall of the river, and in its gap the bridge: the left half green, the right half blue. */
function wall(pen: Pen, s: Scene, snow: string) {
  const { ctx, c, rect, line } = pen;
  rect(-10, 688, 1620, 58, c('#9b978e'));
  const r = mulberry(8);
  for (let y = 0; y < 4; y++)
    for (let x = -10 - r() * 30; x < 1610; ) {
      const w = 26 + r() * 30;
      rect(x + 1, 692 + y * 14, w - 2, 12, c(['#a9a59b', '#918d85', '#b2aea3', '#9d9a92'][Math.floor(r() * 4)]));
      x += w;
    }
  rect(-10, 734, 1620, 10, c('#5f6a5c'));
  // Under the bridge a stream comes in
  rect(700, 690, 400, 56, c('#26303c'));
  ctx.fillStyle = c('#3a5568');
  ctx.fillRect(700, 724, 400, 22);
  for (const x of [700, 890, 1080]) rect(x, 690, 20, 56, c('#8b8f98'));
  const rail = (from: number, to: number, fill: string, dim: string) => {
    ctx.fillStyle = c(dim);
    ctx.fillRect(from, 684, to - from, 18);
    rect(from, 684, to - from, 7, c(fill));
    line([[from + 3, 648], [to - 3, 648]], c(fill), 8);
    line([[from + 3, 666], [to - 3, 666]], c(fill), 4);
    for (let x = from + 6; x < to; x += 28) line([[x, 648], [x, 686]], c(fill), 5);
  };
  rail(690, 900, '#3fae74', '#2a7a50');
  rail(900, 1110, '#3486da', '#235d9c');
  if (s.cover) {
    snowOn(pen, 690, 645, 1110, 645, 5 * s.cover, snow);
    snowOn(pen, -10, 690, 690, 690, 9 * s.cover, snow);
    snowOn(pen, 1110, 690, 1610, 690, 9 * s.cover, snow);
  }
}
