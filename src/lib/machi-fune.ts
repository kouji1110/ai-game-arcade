/**
 * 動かない客船 on 町の地図, between 沖の小島 and くじらのおなか: a liner so large that nobody has got its anchor up again (the chain goes on
 * down behind the whale and the arcade to 海の底). Works live on its two decks. No road and no bus (`sea: true` in machi.ts).
 *
 * The ship is `liner`, called from machi-ground.ts: one long ship on the wide map, two ships of one half each on a phone.
 * Full since 2026-12-25. A house here is drawn after `at(...)` (feet at y, inside x ± 92; upper deck y 196, at most
 * 150 high; lower deck y 456, at most 130 high) and add the place in machi.ts.
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, SNOW, at, circ, land, light, lights, line, pane, path, put, rect, words } from './machi-pen';

/** Every place has somebody living in it since 2026-12-25. */
export const FREE: readonly (readonly [number, number])[] = [];

const UP = 196;
const LOW = 456;
const SEA = '#6fa9c6';
const HULL = '#22365a';
const WALL = '#f3eddf';
const TRIM = '#c9bfa8';
const DECK = '#d9b07a';
const SKIN = '#f0c8a0';
const FLAGS = ['#d8322b', '#ffd21e', '#ffffff', '#2f6fde', '#3f8a4f'] as const;
const FUNNEL = { red: '#c8402f', green: '#2f7a6d' } as const;

/** One ship from x0 (stern) to x1 (bow), in the units of a district's picture; `top` is where that picture begins. */
function ship(x0: number, x1: number, top: number, funnels: readonly number[], colour: string): string {
  const y = (v: number) => top + v;
  const out: string[] = [];
  // Funnels and masts stand behind everything.
  const [mast, bow] = [x0 + 34, x1 - 40];
  for (const x of funnels) {
    out.push(path(`M${x - 26} ${y(190)}L${x - 21} ${y(52)}h50l5 138Z`, colour) + path(`M${x - 21} ${y(52)}h50l1 24h-52Z`, INK) + path(`M${x - 23} ${y(98)}h54l1 20h-56Z`, '#ffffff'));
    out.push(`<g fill="#ffffff" opacity=".75">${`<circle cx="${x - 8}" cy="${y(36)}" r="13"/><circle cx="${x - 30}" cy="${y(26)}" r="17"/><circle cx="${x - 60}" cy="${y(20)}" r="12"/>`}</g>`);
  }
  for (const x of [mast, bow]) out.push(line(`M${x} ${y(400)}V${y(62)}`, '#8a5a3c', 6));
  // Flags from mast to mast, over the funnels.
  const posts = [mast, ...funnels.map((x) => x + 4), bow];
  for (let i = 0; i < posts.length - 1; i++) {
    const [a, b] = [posts[i], posts[i + 1]];
    const [ya, yb] = [i ? 52 : 62, i < posts.length - 2 ? 52 : 62];
    const n = Math.round((b - a) / 34);
    const spot = (t: number) => [a + (b - a) * t, y(ya + (yb - ya) * t + Math.sin(t * Math.PI) * 26)] as const;
    out.push(line(`M${a} ${y(ya)}Q${(a + b) / 2} ${y((ya + yb) / 2 + 52)} ${b} ${y(yb)}`, '#5d6470', 2));
    for (let k = 1; k < n; k++) {
      const [px, py] = spot(k / n);
      out.push(path(`M${(px - 8).toFixed(1)} ${py.toFixed(1)}h16l-8 17Z`, FLAGS[(k + i) % FLAGS.length]));
    }
  }
  // Upper works: a wall with the windows of the cabins, the upper deck on top of it.
  out.push(rect(x0 + 42, y(UP - 2), x1 - x0 - 118, 268, WALL) + path(`M${x1 - 78} ${y(UP - 2)}h26q24 120 34 268h-60Z`, WALL));
  out.push(rect(x0 + 42, y(UP + 18), x1 - x0 - 106, 5, TRIM) + rect(x0 + 24, y(UP - 10), x1 - x0 - 62, 20, DECK, 4) + rect(x0 + 24, y(UP + 6), x1 - x0 - 62, 6, '#a98660', 3));
  out.push(`<rect class="yuki" x="${x0 + 30}" y="${y(UP - 12)}" width="${x1 - x0 - 74}" height="8" rx="4" fill="${SNOW}"/>`);
  let rail = `M${x0 + 28} ${y(UP - 32)}H${x1 - 42}M${x0 + 28} ${y(UP - 21)}H${x1 - 42}`;
  for (let x = x0 + 28; x <= x1 - 42; x += 23) rail += `M${x} ${y(UP - 32)}v22`;
  out.push(line(rail, '#ffffff', 2.5));
  for (let x = x0 + 62; x < x1 - 70; x += 30) out.push(circ(x + 9, y(275), 10, TRIM) + circ(x + 9, y(275), 8, '#7f9db0') + path(`M${x + 1} ${y(275)}a8 8 0 0 1 16 0Z`, '#a9c4d2'));
  // Lifeboats hang in the gaps between the houses.
  for (let x = x0 + 228; x < x1 - 120; x += 240)
    out.push(line(`M${x - 22} ${y(214)}v20M${x + 22} ${y(214)}v20`, '#5d6470', 3) + path(`M${x - 32} ${y(232)}h64q-3 18-14 18h-36q-11 0-14-18Z`, '#f08a2c') + rect(x - 32, y(230), 64, 5, '#ffffff', 2));
  // The hull, with the raised bow, and the lower deck on it.
  out.push(path(`M${x0} ${y(LOW - 8)}H${x1 - 34}L${x1} ${y(LOW - 34)}Q${x1 - 14} ${y(500)} ${x1 - 44} ${y(552)}H${x0 + 26}Q${x0 + 4} ${y(520)} ${x0} ${y(LOW - 8)}Z`, HULL));
  out.push(path(`M${x0 + 16} ${y(530)}H${x1 - 31}L${x1 - 44} ${y(552)}H${x0 + 26}Z`, '#b8372a') + rect(x0 + 4, y(LOW - 10), x1 - x0 - 38, 14, DECK, 4) + line(`M${x0 + 3} ${y(LOW + 7)}H${x1 - 26}L${x1 - 7} ${y(LOW - 14)}`, '#ffffff', 4));
  out.push(`<rect class="yuki" x="${x0 + 10}" y="${y(LOW - 12)}" width="${x1 - x0 - 52}" height="7" rx="3.5" fill="${SNOW}"/>`);
  for (let x = x0 + 34; x < x1 - 60; x += 42) out.push(circ(x, y(514), 6.5, '#8fb0c4'));
  // Water against the hull.
  const waves = Math.ceil((x1 - x0 + 40) / 36);
  out.push(path(`M${x0 - 20} ${y(545)}q9-10 18 0${'t18 0'.repeat(waves * 2 - 1)}V${y(560)}H${x0 - 20}Z`, SEA) + line(`M${x0 - 20} ${y(545)}q9-10 18 0${'t18 0'.repeat(waves * 2 - 1)}`, '#ffffff', 4));
  return out.join('');
}

export function liner(shape: Shape, top: number, th: number): string {
  if (shape === 'tall') return ship(12, 708, top, [478], FUNNEL.red) + ship(12, 708, top + th, [478], FUNNEL.green);
  // The chain: its lower end is drawn with the bottom of the sea.
  let links = '';
  for (let y = 500; y < 560; y += 22) links += `M965 ${top + y}a7 11 0 1 0 .1 0Z`;
  return ship(12, 1428, top, [480, 720, 961], FUNNEL.red) + circ(965, top + 494, 13, '#141f38') + line(links, '#a8583a', 5);
}

/** What is under the water: the keel and the screw, over the water of くじらのおなか. */
export function keel(shape: Shape, top: number): string {
  const [x0, x1] = [40, shape === 'tall' ? 660 : 1380];
  const edge = shape === 'tall' ? 660 : 1380;
  return path(`M${x0 - 4} ${top - 4}H${edge + 6}Q${x1 - 20} ${top + 30} ${x1 - 80} ${top + 30}H${x0 + 40}Q${x0 + 10} ${top + 28} ${x0 - 4} ${top - 4}Z`, '#7d3b3f') + path(`M${x0 - 4} ${top - 4}H${edge + 6}l-5 9H${x0 + 1}Z`, '#a24a42') +
    line(`M${x0 + 16} ${top + 18}h-22`, '#8b94a0', 5) + `<ellipse cx="${x0 - 8}" cy="${top + 6}" rx="5" ry="13" fill="#d9a441"/><ellipse cx="${x0 - 8}" cy="${top + 30}" rx="5" ry="13" fill="#c08c30"/>`;
}

const person = (x: number, y: number, coat: string, hat: string) =>
  line(`M${x - 3.5} ${y - 11}v10M${x + 3.5} ${y - 11}v10`, INK, 4) + rect(x - 8, y - 30, 16, 21, coat, 5) + circ(x, y - 37, 7.5, SKIN) + path(`M${x - 8} ${y - 38}a8 8 0 0 1 16 0Z`, hat);
const snowOn = (d: string) => `<path class="yuki" d="${d}" fill="${SNOW}"/>`;

/** 似顔絵かき: 5つに折った大きな紙。段ごとに、かいた人がちがう */
function nigaoe() {
  at('page:machi/nigaoe/');
  put(line(`M86 ${UP}L118 60L150 ${UP}M118 60V${UP}`, '#8a5a3c', 7) + rect(80, 62, 84, 118, '#fffdf4', 2));
  put(path('M100 84q22-24 44 0Z', '#2a2c36') + circ(113, 95, 4.5, INK) + rect(127, 91, 12, 7, '#d8322b', 1) + path('M122 107l-8 12h16Z', '#f08a2c') + line('M106 134q16 10 32-2', '#2f6fde', 4) + rect(100, 156, 44, 24, '#3f8a4f', 5));
  put(line('M80 85H164M80 104H164M80 125H164M80 150H164', '#c3cad4', 1.6));
  put(rect(74, 178, 96, 6, '#8a5a3c', 2) + person(186, UP, '#8a56c2', '#d8322b') + line('M179 172l-12-12', '#8a56c2', 5) + line('M168 161l-7-9', '#ffd21e', 4) + person(48, UP, '#2f7a6d', '#5d3a2a'));
  lights.push(rect(80, 62, 84, 118, '#ffe9a577', 2) + circ(118, 54, 6, GLOW));
}

/** 食堂: 建物が、5つに切ったケーキ。1きれ、ずれている */
function cake() {
  at('page:tools/cake/');
  put(rect(296, 178, 132, 18, '#ffffff', 5) + rect(304, 104, 86, 76, '#fff4e2') + rect(304, 134, 86, 10, '#e4574f') + path('M300 104h92v12q-8 12-15 0-8 14-16 0-7 12-15 0-8 14-16 0-7 12-15 0-7 12-15 0Z', '#f7b9c4'));
  put(`<g transform="translate(8 0)">${rect(394, 104, 28, 76, '#fff4e2')}${rect(394, 134, 28, 10, '#e4574f')}${path('M392 104h32v12q-7 12-14 0-9 12-18 0Z', '#f7b9c4')}</g>`);
  for (const x of [318, 342, 366, 388, 416]) put(circ(x, 97, 8, '#e4323a') + path(`M${x - 5} 90q5-6 10 0l-5 3Z`, '#3f8a4f'));
  put(rect(336, 150, 24, 30, '#8a4a3a', 12) + line('M434 176L446 84', '#cfd6de', 7) + line('M434 178l3-22', '#5b3a2a', 9) + snowOn('M302 104q4-8 14-7h64q10 0 12 7-22 6-44 2t-46-2Z'));
  pane(311, 150, 18, 18);
  pane(367, 150, 18, 18);
  light(340, 156, 16, 24, 8);
}

/** 荷物: 100の箱。1つだけ、開いている */
function hako() {
  at('page:lab/hako/');
  const cols = ['#d9a05a', '#c98d47', '#e3b271'];
  let s = rect(774, 68, 136, 128, '#7a5230', 3);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) if (r > 1 || (c > 1 && c < 7)) s += rect(777 + c * 14.6, 71 + r * 15.4, 13.2, 14, cols[(r * 5 + c * 3 + ((r * c) % 4)) % 3], 1.5) + rect(781.4 + c * 14.6, 77 + r * 15.4, 4.4, 2.4, '#5b3a22', 1);
  // The upper corners are air: the boxes are piled, not a wall.
  put(path('M774 196V101h30V68h75v33h31v95Z', '#7a5230') + s.slice(s.indexOf('/>') + 2));
  put(rect(850.6, 132, 13.2, 14, '#2a2c36', 1) + path('M850 146l-5 9h15l4-9Z', '#e3b271') + words(842, 62, '100', 24, INK));
  lights.push(rect(850.6, 132, 13.2, 14, GLOW, 1));
  put(person(932, UP, '#3f7fb5', '#ffd21e') + line('M925 174l-12-6', '#3f7fb5', 5) + snowOn('M802 68q3-8 12-7h54q10 0 12 7-20 5-40 1t-38-1Z'));
}

/** 映写室1: 建物がカセットテープ。まどは2つの巻き */
function aminata() {
  at('page:lives/aminata-diallo/movie/');
  put(rect(34, 350, 176, 106, '#2b2f3a', 9) + rect(46, 360, 152, 26, '#ffd9a0', 3) + rect(46, 380, 152, 6, '#e0592c') + rect(62, 394, 120, 38, '#f3eddf', 19));
  for (const x of [84, 160]) put(circ(x, 413, 15, '#5b3a22') + circ(x, 413, 7, '#ffffff') + line(`M${x} 404v18M${x - 8} 409l16 8M${x - 8} 417l16-8`, '#2b2f3a', 2));
  put(rect(104, 402, 36, 54, '#8a2f1c', 3) + rect(108, 406, 28, 50, '#e0592c', 2) + circ(130, 432, 2, GLOW) + line('M52 456q-26-4-22 8t26 4', '#5b3a22', 4));
  put(words(122, 379, 'MOVIE', 17, INK) + snowOn('M38 352q0-8 10-8h148q12 0 11 8-22 6-44 2t-44 1-40 1-41-4Z'));
  lights.push(rect(46, 360, 152, 20, '#ffd45c', 3) + words(122, 379, 'MOVIE', 17, INK) + circ(84, 413, 7, GLOW) + circ(160, 413, 7, GLOW));
  light(108, 406, 28, 12, 2);
}

/** 映写室2: 建物が電話の交換台。線が1本、となりの部屋までのびている */
function lucia() {
  at('page:lives/lucia-berti/movie/');
  put(rect(282, 340, 160, 116, '#6b4a34', 5) + rect(274, 332, 176, 13, '#4f3423', 4) + rect(292, 350, 140, 24, '#f3eddf', 3) + words(362, 369, 'MOVIE', 17, INK));
  let jacks = '';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) jacks += circ(300 + c * 17.6, 386 + r * 15, 4.4, '#1f1712');
  put(jacks + rect(292, 414, 46, 42, '#8b5e40', 2) + rect(388, 414, 46, 42, '#8b5e40', 2) + rect(344, 412, 36, 44, '#2f6f8f', 3) + circ(373, 436, 2, GLOW));
  put(line('M300 386q8 58 34 30t18-15M405 386q-6 50-26 32t-9-17M423 401q26 34 34 50', '#d8322b', 4) + line('M317 401q22 40 53-15', '#ffd21e', 4) + snowOn('M276 334q2-9 12-9h148q10 0 12 9-22 6-43 1t-43 2-42 0-44-3Z'));
  lights.push(rect(292, 350, 140, 24, '#ffd45c', 3) + words(362, 369, 'MOVIE', 17, INK) + circ(300, 386, 5, GLOW) + circ(370, 386, 5, '#ff8a6d') + circ(423, 401, 5, GLOW));
  light(348, 416, 28, 14, 2);
}

/** 双子の船室: まどの明かりが、1つだけちがう */
function life() {
  at('page:lab/life/');
  const on = ['0110100', '1001011', '0111010', '1100101', '0101110'];
  for (const [i, x] of [772, 852].entries()) {
    put(rect(x, 336, 64, 120, i ? '#e8e2d2' : '#dcd6c6', 3) + rect(x - 4, 328, 72, 10, INK, 3) + snowOn(`M${x - 3} 330q2-8 10-8h50q9 0 11 8-18 5-36 1t-35-1Z`));
    on.forEach((row, r) => [...row.slice(0, 5)].forEach((v, c) => {
      const lit = (v === '1') !== (i === 1 && r === 2 && c === 3);
      const [px, py] = [x + 5.5 + c * 11, 344 + r * 13];
      put(rect(px, py, 9, 10, lit ? '#23262f' : '#ffffff', 1));
      if (lit) lights.push(rect(px, py, 9, 10, i === 1 && r === 2 && c === 3 ? '#ff8a6d' : GLOW, 1));
      // The one that differs is there by day as well.
      else if (i === 1 && r === 2 && c === 3) put(rect(px - 1.5, py - 1.5, 12, 13, '#ffd21e', 2));
    }));
    put(rect(x + 21, 414, 22, 42, '#8a5a3c', 2) + circ(x + 38, 436, 1.8, GLOW));
  }
  put(line('M836 384h16', '#5d6470', 3));
}

/** 厨房: 9人のお昼。カレー、ラーメン、すしの旗。どれも、1位の台に立っている */
function senkyo() {
  at('page:lab/senkyo/');
  put(rect(1002, 418, 160, 38, '#ffffff', 3) + rect(1002, 418, 160, 7, '#d8322b', 2));
  for (const x of [1030, 1082, 1134]) put(words(x, 449, '1', 24, '#d8322b'));
  // カレー
  put(`<ellipse cx="1030" cy="411" rx="26" ry="8" fill="#e9eef2"/>` + path('M1008 409q4-16 22-14v15Z', '#ffffff') + path('M1030 394q20 0 23 15-10 5-23 3Z', '#a8652a') + circ(1041, 402, 3, '#e0592c'));
  // ラーメン
  put(path('M1057 392h50q-2 26-16 27h-18q-14-1-16-27Z', '#d8322b') + `<ellipse cx="1082" cy="392" rx="25" ry="6" fill="#f3c66b"/>` + circ(1076, 390, 4, '#ffffff') + circ(1076, 390, 1.8, '#f08a2c') + rect(1086, 380, 12, 12, '#23302a', 1) + line('M1066 386L1098 366M1070 389L1104 372', '#8a5a3c', 3));
  // すし
  put(rect(1110, 412, 48, 6, '#8a5a3c', 2) + rect(1113, 402, 19, 10, '#ffffff', 4) + path('M1111 403q11-9 23 0v4h-23Z', '#f0714a') + rect(1137, 402, 19, 10, '#ffffff', 4) + path('M1135 403q11-9 23 0v4h-23Z', '#d8322b'));
  put(line('M1010 418V346M1154 418V346', '#8a5a3c', 5) + path('M998 350l12-26h144l12 26Z', '#2f7a6d') + snowOn('M1003 339l7-15h144l7 15q-20 7-40 1t-40 2-40-1-38-2Z'));
  lights.push(rect(1012, 352, 140, 64, '#ffd45c44') + circ(1046, 362, 6, GLOW) + circ(1118, 362, 6, GLOW));
}

/** 切手屋: 建物が、大きな切手。絵の灯台が、かたむいている。店の人は、虫めがねごしに見ている */
function kitte() {
  at('art:nakunatta-kuni');
  let holes = '';
  for (let i = 0; i < 12; i++) holes += circ(1014 + i * 10.6, 60, 3.4, SEA) + (i < 11 ? circ(1008, 70 + i * 11.6, 3.4, WALL) + circ(1138, 70 + i * 11.6, 3.4, WALL) : '');
  put(rect(1008, 60, 130, 136, '#fffaf0') + holes.replaceAll(SEA, '#8fb9cc') + rect(1019, 71, 108, 88, '#a3262b') + rect(1023, 87, 100, 68, '#f7dcc4'));
  put(words(1073, 84, 'きって', 13, '#fffaf0') + path('M1023 140q30-12 52-6t48-3v24h-100Z', '#d98a72'));
  put(`<g transform="rotate(9 1072 146)">${path('M1062 146l4-42h12l4 42Z', '#ffffff')}${path('M1064.700 118h14.600l1 11h-16.600Z', '#a3262b')}${rect(1063, 100, 18, 5, INK)}${path('M1064 100l8-10 8 10Z', '#a3262b')}</g>`);
  put(rect(1052, 162, 30, 34, '#5d3a2a', 3) + rect(1019, 164, 26, 20, '#22365a', 2) + rect(1089, 164, 36, 20, '#22365a', 2) + words(1107, 180, '200', 14, '#ffd21e') + circ(1077, 180, 2, GLOW));
  put(person(1160, UP, '#8a56c2', '#2a2c36') + line('M1154 172l-7-9', '#8a56c2', 5) + circ(1144, 158, 7, INK) + circ(1144, 158, 5, '#d8eef4'));
  put(snowOn('M1008 60q2-8 12-8h106q10 0 12 8-22 6-44 1t-44 2-42-3Z'));
  lights.push(rect(1019, 164, 26, 20, '#ffd45c', 2) + rect(1089, 164, 36, 20, '#ffd45c', 2) + rect(1023, 87, 100, 68, '#ffd45c33') + circ(1073, 97, 5, GLOW));
}

/** まくらの船室: まどから、まくらが、はみだしている。ドアの前には、高枝切りばさみが3本 */
function kojin() {
  at('story:kojin-no-kansou');
  put(rect(526, 352, 118, 104, '#8fb7a8', 3) + rect(520, 343, 130, 11, '#2f5a4e', 3) + snowOn('M523 345q2-9 12-9h100q10 0 12 9-24 6-46 1t-44 1-34-1Z'));
  put(rect(536, 366, 58, 46, '#5d3a2a', 4));
  // Six pillows in one window.
  for (const [x, y, c] of [[539, 396, '#ffffff'], [565, 397, '#ffe3ea'], [545, 382, '#dcecff'], [568, 383, '#ffffff'], [540, 369, '#ffe3ea'], [564, 369, '#dcecff']] as const) put(rect(x, y, 30, 15, c, 7));
  put(path('M534 398q-22 0-24 12 2 10 26 7Z', '#ffffff') + rect(604, 396, 32, 60, '#8a4a2c', 3) + circ(630, 428, 2.2, GLOW));
  for (const x of [656, 667, 678]) put(line(`M${x} ${LOW}L${x + 4} 366`, '#f08a2c', 4) + path(`M${x + 4} 368q-8-12-2-22l4 12 7-10q4 12-5 20Z`, '#cfd6de'));
  put(rect(600, 364, 40, 20, '#ffdf1b', 2) + words(620, 380, '※', 17, '#d8322b'));
  lights.push(rect(536, 366, 58, 46, '#ffd45c66', 4) + rect(600, 364, 40, 20, '#ffe98a', 2) + words(620, 380, '※', 17, '#d8322b'));
}

/** 銅像: 両手をあげて、ネクタイも上着のすそも上を向いている（町の人が知っている向き。まわしてはいけない）。となりに、料理の人 */
function yowabi() {
  at('story:yowabi-de-suenagaku');
  const [B, D] = ['#a88c58', '#76603a'];
  put(rect(546, 178, 84, 18, '#c9c4b8', 2) + rect(540, 172, 96, 8, '#dedacf', 2));
  put(`<g transform="rotate(180 588 112)">${line('M572 168L579 128M604 168L597 128', B, 9) + circ(588, 146, 11, B) + path('M578 151q10 14 20 0l-3 11-4-6-3 8-4-8-4 5Z', D) + path('M573 134h30l-2-38h-26Z', '#8a7145') + path('M573 104q-14 14-16 32l17-6ZM603 104q14 14 16 32l-17-6Z', D) + line('M581 98L576 58M595 98L601 58', '#6f5a35', 9) + line('M570 55h10M597 55h10', D, 7) + path('M585 100h5l3 26-5 10-4-9Z', '#3f7f72')}</g>`);
  put(person(662, UP, '#ffffff', '#ffffff') + rect(654, 146, 16, 12, '#ffffff', 5) + line('M669 176l14-6', '#ffffff', 5) + `<ellipse cx="690" cy="168" rx="11" ry="4" fill="${INK}"/>`);
  put(line(`M524 ${UP}v-24`, '#5d6470', 4) + circ(524, 168, 5, '#ffd21e') + snowOn('M568 53q14-7 40 0-20 5-40 0Z'));
  lights.push(circ(524, 168, 6, GLOW) + path('M524 168L560 60h56l14 112Z', '#ffe9a533'));
}

/** 迷子センター: ボートの中が待合室。五十二歳のネクタイが、ふうせんのひもになっている */
function maigo() {
  at('story:maigo-gojuunisai');
  const [x, y] = [1320, UP];
  put(line(`M${x - 66} ${y}l10-18M${x + 46} ${y}l-8-18`, '#5d6470', 5) + path(`M${x - 88} ${y - 52}H${x + 74}Q${x + 64} ${y - 14} ${x + 36} ${y - 14}H${x - 56}Q${x - 80} ${y - 14} ${x - 88} ${y - 52}Z`, '#f08a2c') + rect(x - 60, y - 40, 104, 20, '#fffaf0', 4) + words(x - 8, y - 24, 'まいご', 17, INK));
  // Three wait, two of them small, one with his knees beside his ears.
  put(circ(x - 60, y - 62, 9, SKIN) + path(`M${x - 69} ${y - 63}q9-13 18 0Z`, INK) + circ(x - 34, y - 62, 9, SKIN) + path(`M${x - 43} ${y - 62}q9-15 18 0Z`, '#8a3f1f'));
  put(rect(x + 4, y - 72, 32, 20, '#26365e', 7) + circ(x + 20, y - 84, 13, SKIN) + path(`M${x + 7} ${y - 86}q13-17 26 0Z`, '#3a3a40') + circ(x + 2, y - 72, 7, '#26365e') + circ(x + 38, y - 72, 7, '#26365e'));
  put(line(`M${x + 38} ${y - 74}q10-14 5-26t6-22`, '#26365e', 6) + line(`M${x + 38} ${y - 74}q10-14 5-26t6-22`, '#f2c230', 2, ' stroke-dasharray="3 5"') + `<ellipse cx="${x + 50}" cy="${y - 136}" rx="18" ry="21" fill="#ee4530"/>` + circ(x + 44, y - 143, 4, '#ffb3a4'));
  put(line(`M${x - 84} ${y - 50}V${y - 120}`, '#8b94a0', 4) + path(`M${x - 84} ${y - 122}l-9-9v18ZM${x - 84} ${y - 122}l9-9v18Z`, '#c9ced6'));
  lights.push(rect(x - 60, y - 40, 104, 20, '#ffe98a', 4) + words(x - 8, y - 24, 'まいご', 17, INK));
}

/** じゃんけんの舞台: 大きなストップウォッチの前で、チョキとグー */
function janken() {
  at('game:atodashi');
  const [x, y] = [1320, LOW];
  put(rect(x - 86, y - 10, 172, 10, '#8a5a3c', 2) + rect(x - 80, y - 104, 160, 94, '#f2447c') + path(`M${x - 84} ${y - 110}h168v14q-12 12-24 0-12 12-24 0-12 12-24 0-12 12-24 0-12 12-24 0-12 12-24 0-12 12-24 0Z`, '#d8322b'));
  put(circ(x, y - 54, 36, INK) + circ(x, y - 54, 31, '#fffaf0') + path(`M${x} ${y - 54}V${y - 85}A31 31 0 0 1 ${x + 29.5} ${y - 63.6}Z`, '#ffd91f') + line(`M${x} ${y - 54}V${y - 80}M${x} ${y - 54}l24-7`, INK, 5));
  // The one on the left is a little late.
  for (const [s, coat, hair] of [[-1, '#2f6fde', '#8a3f1f'], [1, '#3f8a4f', INK]] as const) {
    const X = x + s * 60;
    put(rect(X - 11, y - 44, 22, 34, coat, 7) + circ(X, y - 54, 10, SKIN) + path(`M${X - 10} ${y - 55}q10-15 20 0Z`, hair) + line(`M${X - s * 6} ${y - 36}l${-s * 17}-5`, coat, 7) + circ(X - s * 26, y - 42, 6, SKIN));
  }
  put(line(`M${x - 31} ${y - 45}l8-9M${x - 32} ${y - 42}l12-3`, SKIN, 4));
  lights.push(circ(x, y - 54, 31, '#ffe9a5') + path(`M${x} ${y - 54}V${y - 85}A31 31 0 0 1 ${x + 29.5} ${y - 63.6}Z`, '#ffd91f') + line(`M${x} ${y - 54}V${y - 80}M${x} ${y - 54}l24-7`, INK, 5));
}

export function drawFune() {
  land(rect(-720, 0, 2880, 560, SEA) + liner('wide', 0, 548));
  // The town's ferry has come alongside, and gulls that think the ship is an island.
  put([[26, 40], [250, 26], [604, 70], [860, 34], [1200, 60], [1402, 120]].map(([x, y]) => line(`M${x - 9} ${y - 4}q5-5 9 2 4-7 9-2`, '#ffffff', 3.5)).join(''));
  // Lamps of the cabins, along the wall between the decks.
  for (let k = 0; k < 43; k++) if ((k * 7) % 11 > 3 && (k < 19 || k > 23)) lights.push(circ(83 + k * 30, 275, 8, GLOW));
  nigaoe();
  cake();
  hako();
  aminata();
  lucia();
  life();
  senkyo();
  kitte();
  kojin();
  yowabi();
  maigo();
  janken();
  at();
}
