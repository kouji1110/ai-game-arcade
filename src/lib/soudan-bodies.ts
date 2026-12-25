/**
 * People of the works who do not ride 3番バス, drawn like the riders (bus/bodies.ts): on (0, 0), about 66 high,
 * looking to the left. Told apart by shape first.
 */
import { INK, at, bodyOf, circ, hand, line, path, person, rect } from './bus/bodies';

const cat = (fur: string, dark: string) =>
  `<path d="M11 -6q16 2 14-14" fill="none" stroke="${fur}" stroke-width="5" stroke-linecap="round"/>` +
  path('M-13 0q-3-26 9-28 15 0 17 28Z', fur) + circ(-5, -33, 10.5, fur) + path('M-14 -37l0-12 8 6ZM-3 -43l8-6 1 12Z', fur) +
  circ(-9, -34, 1.5, INK) + circ(-2, -34, 1.5, INK) + path('M-7 -31h3l-1.5 2Z', '#d98a8a') + line('M-7 -2v-8M2 -2v-8', dark, 1.6) + line('M6 -22l6-2M7 -16l6-1', dark, 2.4);
/** Asleep and flat: one of a pile. */
const loaf = (fur: string, dark: string) =>
  path('M-20 0q-3-17 14-17h14q14 1 13 17Z', fur) + circ(-13, -14, 8.5, fur) + path('M-20 -17l-1-9 7 4ZM-11 -22l6-5 2 8Z', fur) +
  line('M-18 -14q2 2 4 0M-11 -14q2 2 4 0', INK, 1.3) + line('M6 -16l2 5M12 -15l2 5', dark, 2.4);

const PEOPLE: Readonly<Record<string, string>> = {
  ai: person({ coat: '#ffd21e', hair: 'short', top: '#3a3c47', skin: '#e9edf2' }) + line('M0 -62v-7', INK, 2) + circ(0, -71, 3, '#ffd21e') + rect(-24, -37, 14, 18, '#ffffff', 1.5) + line('M-21 -32h8M-21 -28h8M-21 -24h5', '#8a8f9a', 1.4) + hand(-11, -27, '#e9edf2'),
  neko: at(0, 0, cat('#e59a4a', '#b36a26'), 1.15),
  hinata: loaf('#3b3a40', '#5b5a62') + at(1, -16, loaf('#e59a4a', '#b36a26'), 0.94) + at(-1, -31, loaf('#f3efe6', '#cfc6b4'), 0.86),
  dachou:
    line('M-2 -26V-2M6 -26V-2', '#e0a58c', 3.4) + line('M-8 -1.5h7M0 -1.5h7', '#e0a58c', 3.6) + `<ellipse cx="4" cy="-32" rx="19" ry="12" fill="#33343d"/>` + path('M18 -40q14-4 12 8-6 6-14 2Z', '#f3efe6') +
    `<path d="M-10 -34q-12-6-8-22t-1-16" fill="none" stroke="#e0a58c" stroke-width="5" stroke-linecap="round"/>` + circ(-20, -75, 6, '#e0a58c') + path('M-24 -77l-11 4 11 2Z', '#d98238') + circ(-21, -77, 1.7, INK) + line('M-19 -81l2-5M-16 -80l4-4', '#33343d', 1.6),
  santa: person({ coat: '#cf3a33', hair: 'grey', wide: 1.35, legs: '#8f2521' }) + rect(-16, -20, 33, 5, INK) + rect(-3, -21, 7, 7, '#ffd21e', 1) + path('M-10 -56q2-16 12-16 12 2 15 18l-4 2-4-7 1 6Z', '#cf3a33') + rect(-12, -59, 23, 6, '#ffffff', 3) + circ(15, -53, 4, '#ffffff') + path('M-11 -49q0 16 9 16t9-15q-9 5-18-1Z', '#ffffff') + circ(-9, -50, 2.2, '#e08a72'),
  hako: person({ coat: '#4f7f9b', hair: 'bun', top: '#6b3f28' }) + rect(-32, -38, 28, 20, '#ffffff', 1.5) + rect(-32, -30, 28, 3, '#d96b7b') + path('M-18 -38q-9-9-10-2 3 4 10 2 7 2 10-2-1-7-10 2Z', '#d96b7b') + hand(-6, -20) + hand(-29, -17),
  mame:
    line('M-9 -14l-6 12M0 -14l-2 12M8 -14l3 12M15 -16l8 13', '#2f6b5c', 4) + `<path d="M-20 -30q2-18 20-16 22 0 22 18-4 16-22 15-20 0-20-17Z" fill="#4f9f86"/>` + path('M-4 -45q-2-12 8-18 0 11 6 20Z', '#2f6b5c') + circ(-12, -32, 4.6, '#ffffff') + circ(-13.4, -32, 2.2, INK) + line('M-17 -23q4 3 8 1', INK, 1.6) + circ(4, -30, 2.4, '#2f6b5c') + circ(11, -24, 2, '#2f6b5c'),
  kinou: at(9, 0, `<g opacity=".38">${person({ coat: '#7d8fb8', hair: 'short', top: '#4a5470', legs: '#5a6684' })}</g>`) + person({ coat: '#c2cbe0', hair: 'short', top: '#7d879e', skin: '#e6e4e8', legs: '#8a94ad' }) + [[-27, -40, '#ffffff'], [-22, -43, '#ffffff'], [-17, -44, '#ffffff']].map(([x, y, c], i) => `<g transform="rotate(${(i - 1) * 14} ${x} ${y})">${rect(x as number, y as number, 9, 14, c as string, 1.2)}${circ((x as number) + 4.5, (y as number) + 7, 2, '#7d8fb8')}</g>`).join('') + hand(-14, -28, '#e6e4e8'),
  josetsu: person({ coat: '#e8762c', hair: 'cap', top: '#ffd21e', legs: '#2f4058', wide: 1.1 }) + rect(-13, -31, 26, 3.4, '#fff6c2') + line('M-20 -62v50', '#8a5a3c', 3) + path('M-30 -16h20l-2 14h-16Z', '#4a7fb5') + path('M-31 -15q4-9 11-5 8-4 10 5Z', '#ffffff') + hand(-18, -34),
  nemaki: person({ coat: '#9fc3e6', hair: 'curly', top: '#5b3a28', legs: '#9fc3e6' }) + [[-6, -34], [4, -30], [-4, -23], [6, -20]].map(([x, y]) => circ(x, y, 1.9, '#ffffff')).join('') + line('M-20 -30v-14', '#c4c9d2', 2.4) + `<ellipse cx="-20" cy="-47" rx="3.6" ry="5" fill="#c4c9d2"/>` + hand(-18, -30) + path('M-9 -46q2 3 5 1l-1 3h-3Z', '#d99a2b'),
  kodomo: rect(-30, -14, 62, 14, '#6d8fc4', 7) + path('M-8 -14q4-15 20-14 18 1 20 14Z', '#8fb0dd') + rect(-33, -18, 22, 9, '#ffffff', 4) + circ(-20, -22, 9, '#eec7a2') + path('M-24 -31q12-2 13 11-4 2-6-1 0-6-7-10Z', '#2c2a2e') + line('M-26 -21q2 2 4 0', INK, 1.5) + line('M-32 -40h7l-7 8h7M-22 -52h5l-5 6h5', '#8a94ad', 1.8),
  fukuwarai: line('M-5 -10V-2M6 -10V-2', '#3a4053', 6) + line('M-9 -1.5h6M2 -1.5h6', INK, 4) + `<ellipse cx="0" cy="-36" rx="24" ry="28" fill="#fbf3e6"/>` + path('M-23 -44q4-24 23-24t23 24q-10-13-23-13t-23 13Z', INK) + `<ellipse cx="-9" cy="-20" rx="5" ry="3" fill="${INK}"/><ellipse cx="12" cy="-42" rx="5" ry="3" fill="${INK}"/>` + line('M-16 -44q5-5 10-1M4 -26q6-3 10 2', INK, 3) + path('M-3 -36q-4 10 6 9Z', '#e8b79a') + path('M-18 -34q4-5 8 0-4 6-8 0Z', '#cf3a33') + circ(14, -31, 4, '#f0a9a0') + circ(-2, -14, 4, '#f0a9a0'),
  ido: person({ coat: '#8f6aa8', hair: 'bun', top: '#8d8a88', wide: 1.2 }) + path('M-9 -36h16l3 20h-22Z', '#ffffff') + line('M-9 -32l-5-13', '#8f6aa8', 6) + hand(-13, -48) + line('M-22 -52l-6-3M-22 -47h-7M-21 -42l-6 3', '#8f6aa8', 2),
  madoguchi: person({ coat: '#2f4d7a', hair: 'bob', top: '#33302f' }) + path('M-6 -41l5 6 5-6-3-2h-4Z', '#ffffff') + path('M-4 -36l3 2 4-2-1 5h-5Z', '#d9483b') + `<path d="M-1 -63a12 12 0 0 1 11 12" fill="none" stroke="#5a6270" stroke-width="2.6"/>` + rect(7, -54, 5, 9, '#5a6270', 2) + line('M9 -46q-4 6-13 4', '#5a6270', 2) + rect(-31, -32, 24, 12, '#ffffff', 2) + line('M-27 -26h16', '#8a8f9a', 2) + hand(-9, -24),
  amimono: person({ coat: '#2c5f56', hair: 'bun', top: '#e9e4da', wide: 1.1 }) + rect(-27, -30, 17, 13, '#c8323a', 2) + line('M-26 -26l3 3 3-3 3 3 3-3M-26 -21l3 3 3-3 3 3 3-3', '#f6e7cf', 1.6) + line('M-34 -40L-14 -28M-8 -42L-26 -28', '#d8b98a', 2.2) + hand(-11, -29) + line('M-20 -17q-10 8 4 12', '#c8323a', 1.8) + circ(-18, -5, 6, '#c8323a') + line('M-22 -7q4-3 8 1M-22 -3q4-3 8 0', '#f6e7cf', 1.2),
  juwaki: person({ coat: '#8a5a86', hair: 'bun', top: '#e3dfe0', legs: '#5c3f5c' }) + line('M-7 -33l-4-14', '#8a5a86', 6) + path('M-19 -61q-5 1-5 6t5 5l1-4v-3Z', '#ff7a4d') + path('M-17 -45q-5 1-5 5t5 4l1-3v-3Z', '#ff7a4d') + line('M-20 -56v14', '#ff7a4d', 4.4) + `<path d="M-18 -37q-7 3 0 6t0 6 0 6 0 6" fill="none" stroke="#ff7a4d" stroke-width="2"/>` + rect(-31, -13, 22, 13, '#ff7a4d', 3) + circ(-20, -6.5, 4, '#ffffff') + hand(-13, -49),
  kissa: person({ coat: '#5b6b6a', hair: 'short', top: '#d9d9d6', legs: '#33383c' }) + rect(-9, -47, 3, 12, '#c4271f', 1) + line('M8 -40l8-10', '#5b6b6a', 6) + hand(17, -52) + rect(12, -66, 17, 13, '#fffaf0', 1) + line('M15 -62h11M15 -58h8', '#c4271f', 1.6),
  tsurikawa: person({ coat: '#2b2a33', hair: 'short', top: '#3a2b26', legs: '#4b4f5b' }) + line('M-12 -84v14', '#5b5a60', 3) + `<circle cx="-12" cy="-65" r="5" fill="none" stroke="#ffd21e" stroke-width="3"/>` + line('M-8 -33l-5-23', '#2b2a33', 6) + hand(-12, -59) + rect(6, -18, 14, 11, '#8a5a3c', 1.5),
  daruma: at(0, 0, person({ coat: '#d9705a', hair: 'cap', top: '#4a7fb5', h: 0.8 })) + line('M-8 -26l-13-9M8 -26l12-11', '#d9705a', 5) + hand(-22, -36) + hand(21, -38),
  uriko: path('M-26 0q-6-62 26-64t26 64Z', '#4c4650') + path('M-12 -36a12 8 0 0 1 24 0a12 8 0 0 1-24 0Z', '#f0b7a4') + circ(0, -40, 4.5, '#d9786a') + line('M-13 -48l7 1M13 -48l-7 1', '#1d2028', 2.6) + path('M-24 -52q2-20 24-20t24 20Z', '#ffd21e') + rect(-28, -55, 56, 6, '#e0a800', 3) + path('M10 -34h26l4 32H6Z', '#e0312b') + path('M10 -34l5-5 5 4 4-5 5 4 4-4 3 6Z', '#ffffff') + line('M17 -25q6 12 12 0', '#ffffff', 3),
  kaerimichi: person({ coat: '#ffcf3f', hair: 'short', top: '#8fa3b8', legs: '#3f6b8f', h: 0.72 }) + rect(-15, -34, 30, 17, '#fff6e2', 1.5) + line('M-10 -28h14M-10 -23h20', '#d3352b', 3) + hand(-15, -25) + hand(15, -25),
  maigo: person({ coat: '#ffe14d', hair: 'short', top: '#1b1d3d', legs: '#1b1d3d' }) + line('M-9 -34L-16 -48', '#ffe14d', 7) + line('M-16 -40V-88', INK, 3) + path('M-16 -88l26 4-1 17-25 2Z', '#ffe14d') + circ(-3, -76, 4, INK) + path('M-9 -41h18v7h-18Z', '#a463d8') + hand(12, -31),
  shashin: person({ coat: '#f2452f', hair: 'short', top: '#2b2330', legs: '#2d3560' }) + line('M-7 -44L8 -24', INK, 2) + line('M-26 -30l-9 30M-26 -30V0M-26 -30l9 30', INK, 2.6) + rect(-37, -47, 22, 17, INK, 2) + circ(-28, -38.5, 5.5, '#8a93a5') + circ(-19, -43, 1.6, '#ff5a4a') + hand(-14, -38),
  janken: person({ coat: '#f2447c', hair: 'short', top: '#2c2a2e', legs: '#2c2a2e' }) + line('M-6 -34L-22 -44', '#f2447c', 7) + circ(-25, -47, 5.5, '#eec7a2') + line('M-27 -50l-5 -11M-24 -51l2 -12', '#eec7a2', 4) + circ(14, -22, 8, INK) + circ(14, -22, 6, '#ffffff') + path('M14 -22v-6a6 6 0 0 1 5.700 4.100Z', '#ffd91f') + hand(12, -31),
  kine: person({ coat: '#4b6a57', hair: 'grey', wide: 1.05 }) + rect(-12, -56, 24, 5, '#ffffff', 1) + line('M-9 -56v5M-3 -56v5M3 -56v5M9 -56v5', '#3b6ea5', 1.8) + line('M14 -34L-22 -62', '#8b5526', 4) + path('M-34 -78l18 8-7 18-18-8Z', '#b97a3a') + path('M-41 -60l18 8-2 5-18-8Z', '#f0c17f') + hand(4, -42) + hand(15, -33),
};
export const drawnOf = (id: string): string => PEOPLE[id] ?? bodyOf(id);
