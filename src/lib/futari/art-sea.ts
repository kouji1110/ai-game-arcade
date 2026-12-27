import { flat } from './art-rooms';
import { dot, group, head, holding, line, path, pointing, rect, rnd, text, times, W, H, type Ink } from './kit';

/** 2028: a fishing lamp where a lighthouse was, and the working light of a ship (「ふたりの目で」). Each is the other's one yellow light. */
const bg = (c: Ink) => rect(0, 0, W, H, c);
const stars = (seed: number, count: number, low: number) => times(count, (i) => dot(rnd(i + seed) * W, rnd(i * 3 + seed) * low, 1.6 + rnd(i + 9) * 1.8, 'a3'));
/** A light with its shine, and the broken line of it on the water. */
const lamp = (x: number, y: number, r: number) => dot(x, y, r * 4.2, 'y', r * 4.2, 'opacity=".16"') + dot(x, y, r * 2.3, 'y', r * 2.3, 'opacity=".3"') + dot(x, y, r, 'y');
const wake = (x: number, y: number, rows: number, c: Ink, w: number) => times(rows, (i) => line(`M${x - (w - i * 3) / 2 + (rnd(i + x) - 0.5) * 16} ${y + i * 15}h${w - i * 3}`, c, 5, `opacity="${(0.85 - i * 0.08).toFixed(2)}"`));

/** The freighter in the lee of the island, 520 long: some twenty lights, and the brightest one on deck. */
const freighter = () =>
  path('M-262 -44L258 -62L226 0L-228 0Z', 'a2') + rect(-236, -150, 104, 104, 'a2', 4) + rect(-214, -176, 58, 30, 'a2', 3) + rect(-196, -206, 26, 34, 'a1', 2) +
  times(3, (i) => line(`M${-60 + i * 98} -52V-156M${-60 + i * 98} -148l52 74M${-60 + i * 98} -148l-46 72`, 'a2', 7)) +
  times(12, (i) => rect(-226 + (i % 4) * 23, -138 + Math.floor(i / 4) * 27, 11, 9, 'w', 1)) + times(6, (i) => dot(-104 + i * 62, -66 - i * 1.4, 4, 'w')) + dot(-186, -212, 4, 'w') + dot(240, -72, 4, 'w');

const lampTeruyo = () =>
  bg('a0') + stars(3, 46, 200) +
  // The sea, still: the storm is on the other side of the island.
  rect(0, 262, W, 170, 'a1') + times(16, (i) => line(`M${rnd(i) * 760} ${280 + rnd(i + 20) * 110}h${26 + rnd(i + 5) * 44}`, 'a2', 3.5, 'opacity=".6"')) +
  group(freighter(), 486, 266, 0, 0.94) + wake(452, 284, 7, 'y', 62) + times(5, (i) => wake(274 + i * 22, 282, 3, 'a3', 14)) +
  lamp(452, 186, 13) +
  // The point, black, with grass on its edge.
  path('M0 398Q190 366 400 380T800 392V600H0Z', 'a1') + times(26, (i) => line(`M${i * 32 + rnd(i) * 14} ${390 - Math.sin(i / 8) * 12}q-5 -14 ${-8 + rnd(i + 2) * 16} -${20 + rnd(i + 4) * 12}`, 'a1', 4)) +
  // What is left of the lighthouse: a round of concrete in the light of her own lamp, and broken shells.
  path('M400 300L-60 640H860Z', 'a4', 'opacity=".12"') + dot(400, 516, 330, 'a2', 104) + dot(400, 504, 330, 'a4', 100) + dot(400, 504, 300, 'none', 86, 'stroke="var(--a3)" stroke-width="5"') +
  line('M250 440L300 478L280 520M520 556L590 528L640 540', 'a2', 4) +
  times(13, (i) => group(path('M-13 0Q-10 -15 2 -14Q14 -12 13 1Q2 7 -13 0Z', i % 3 ? 'w' : 'a3') + line('M-7 -2L1 -11M1 0V-11M8 -1L3 -10', 'a2', 2), 214 + rnd(i + 2) * 420, 466 + rnd(i + 30) * 84, rnd(i) * 300, 0.9 + rnd(i + 7) * 0.5)) +
  // Masaru sits on its edge; his right hand lies in his lap, the left one says what the light means.
  path('M54 620Q48 398 122 366L226 364Q288 394 286 620Z', 'a1') + path('M150 366L176 408L204 365Z', 'w') + line('M250 420L262 610M100 430L90 610', 'a0', 4) +
  head({ x: 176, y: 282, s: 0.92, skin: 's2', hair: 'w', style: 'short', look: [1, -0.3], mouth: 'open', nose: 'round', lines: true, stubble: true, turn: 5 }) +
  line('M262 420L326 402L362 344', 'a0', 58) + line('M262 420L326 402L362 344', 'a1', 52) + pointing({ x: 374, y: 322, turn: 22, scale: 0.6, skin: 's2', sleeve: 'a1', bare: true }) +
  // Her two hands go up to the lamp on her own forehead.
  line('M-20 250Q20 120 70 64', 'a2', 74) + line('M820 250Q780 120 730 64', 'a2', 74) +
  flat({ x: 104, y: 34, turn: 52, scale: 0.86, flip: -1, skin: 's1', sleeve: 'a2', bare: true }) + flat({ x: 696, y: 34, turn: -52, scale: 0.86, skin: 's1', sleeve: 'a2', bare: true }) +
  path('M0 0H800V16Q400 44 0 16Z', 'a2');

/** The sheet of the chart that has the island on it: the mark says that there is a light. */
const chart = () =>
  rect(-150, -110, 300, 220, 'w', 3) + rect(-138, -98, 276, 196, 'a4') + path('M-20 -66Q34 -84 70 -44T84 40Q40 72 -8 48T-46 -10Q-48 -48 -20 -66Z', 'a3') + line('M-20 -66Q34 -84 70 -44T84 40Q40 72 -8 48T-46 -10Q-48 -48 -20 -66Z', 'a0', 4) +
  times(6, (i) => text(String(18 + ((i * 17) % 53)), -128 + (i % 2) * 32, -58 + Math.floor(i / 2) * 56, 17, 'a1')) +
  path('M-20 -92L-14 -74L4 -74L-10 -63L-5 -45L-20 -56L-35 -45L-30 -63L-44 -74L-26 -74Z', 'a0') + `<circle cx="-20" cy="-67" r="34" style="fill:none;stroke:var(--a0);stroke-width:3" stroke-dasharray="7 6"/>`;

const lampRavi = () =>
  bg('a0') + stars(17, 54, 170) +
  // The island: a mountain, and on its point one light where none should be.
  path('M96 296Q190 262 262 214Q300 196 372 206Q420 208 470 158Q556 66 640 132Q716 194 800 226V300H96Z', 'a1') + path('M430 194Q452 180 470 158Q556 66 640 132V178Q560 118 502 172Q472 196 430 194Z', 'a2', 'opacity=".5"') +
  ([[412, 272], [442, 258], [466, 278], [498, 264], [530, 280], [560, 262], [594, 274]] as const).map(([x, y]) => rect(x, y, 9, 8, 'w', 1)).join('') +
  rect(0, 294, W, 150, 'a1') + rect(0, 294, W, 5, 'a2') + times(18, (i) => line(`M${rnd(i + 40) * 760} ${312 + rnd(i + 60) * 110}h${26 + rnd(i + 5) * 44}`, 'a2', 3.5, 'opacity=".55"')) + times(4, (i) => wake(418 + i * 58, 306, 2, 'a3', 12)) +
  lamp(312, 190, 9) + wake(312, 306, 5, 'y', 34) +
  // The deck by night: the working light over it falls on the rail and the plates.
  path('M0 420H800V600H0Z', 'a2') + times(7, (i) => line(`M${i * 134} 420L${400 + (i - 3) * 210} 600`, 'a1', 4)) + path('M640 -20L210 600H980Z', 'a4', 'opacity=".16"') +
  times(4, (i) => rect(34 + i * 176, 330, 13, 98, 'w', 3)) + line('M0 336H600M0 382H600', 'w', 11) + times(4, (i) => dot(40 + i * 176, 432, 17, 'a1', 7)) +
  // The pillar with the switch he has no business to touch.
  rect(626, -10, 116, 620, 'a3') + rect(626, -10, 22, 620, 'a4') + rect(640, 176, 128, 186, 'a1', 12) + rect(652, 188, 104, 162, 'w', 7) + text('DECK', 704, 214, 25, 'a0', 'text-anchor="middle"') + text('LIGHT', 704, 238, 25, 'a0', 'text-anchor="middle"') +
  rect(684, 250, 40, 84, 'a0', 8) + rect(690, 256, 28, 38, 'a4', 5) + line('M704 0V176', 'a0', 9) +
  pointing({ x: 744, y: 392, turn: -20, scale: 0.86, skin: 's3', sleeve: 'w', cuff: 'a2' }) +
  // The chart in his other hand.
  holding({ x: 118, y: 582, turn: 24, scale: 0.96, flip: -1, skin: 's3', sleeve: 'w', cuff: 'a2' }).under +
  group(chart(), 236, 478, -7, 1.06) +
  holding({ x: 118, y: 582, turn: 24, scale: 0.96, flip: -1, skin: 's3', sleeve: 'w', cuff: 'a2' }).over;

export const toudaiArt = [lampTeruyo, lampRavi] as const;
