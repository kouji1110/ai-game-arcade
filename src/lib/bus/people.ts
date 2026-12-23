/**
 * The bus and the people on it, as SVG text. A body stands on (0, 0) and is about 66 high; the
 * window of the bus shows it from 20 above the ground up, so what somebody carries is held high.
 * Everyone is told apart by shape first (height, hat, load), then by colour.
 */
const INK = '#23262f';
const rect = (x: number, y: number, w: number, h: number, f: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const circ = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const path = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
const line = (d: string, s: string, w: number) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

type Hair = 'short' | 'bob' | 'bun' | 'long' | 'bald' | 'cap' | 'hood' | 'grey' | 'curly' | 'hat';
interface Look {
  coat: string;
  hair: Hair;
  /** Colour of the hair or the hat. */
  top?: string;
  skin?: string;
  legs?: string;
  h?: number;
  wide?: number;
  glasses?: boolean;
}
/** Somebody looking to the left, the way the bus goes. */
function person({ coat, hair, top = '#2c2a2e', skin = '#eec7a2', legs = '#3a4053', h = 1, wide = 1, glasses }: Look): string {
  const y = (v: number) => -v * h;
  const w = 12 * wide;
  const head = y(52);
  const on: Record<Hair, string> = {
    short: path(`M-9 ${head}a9.5 10 0 0 1 19 1q0 5-3 7 1-9-6-10-5 1-10 2Z`, top),
    bob: path(`M-10 ${head + 1}a10 11 0 0 1 21 0v9q-6 3-9 0V${head - 1}q-6 2-12 2Z`, top),
    bun: circ(8, head - 10, 5, top) + path(`M-9 ${head - 1}a9.5 10 0 0 1 19 1q1 4-2 7 0-8-7-9-5 2-10 1Z`, top),
    long: path(`M-10 ${head}a10 11 0 0 1 21 0l2 22h-11V${head - 1}q-6 2-12 1Z`, top),
    bald: path(`M5 ${head - 1}q6 2 4 8l-4-1Z`, top),
    cap: path(`M-9 ${head - 3}a9.5 9 0 0 1 19 0Z`, top) + rect(-16, head - 5, 14, 3.5, top, 1.7) + path(`M6 ${head - 2}q5 3 3 8l-4-1Z`, '#2c2a2e'),
    hood: `<path d="M-6 ${head + 10}q-7-8-3-16 4-8 12-6 11 3 9 21Z" fill="${top}"/>` + circ(-3, head + 1, 7.4, skin),
    grey: path(`M-8 ${head - 3}a9.5 9.5 0 0 1 18 4q0 5-3 7 0-8-5-10-6 0-10-1Z`, '#c9c7c4'),
    curly: [[-6, -7], [0, -10], [6, -8], [9, -2], [9, 4]].map(([a, b]) => circ(a, head + b, 5.2, top)).join(''),
    hat: rect(-15, head - 6, 31, 4, top, 2) + rect(-9, head - 16, 19, 12, top, 4),
  };
  return (
    line(`M-4 ${y(22)}V-3M5 ${y(22)}V-3`, legs, 7) + line('M-8 -1.5h6M1 -1.5h6', INK, 4) +
    path(`M${-w} ${y(16)}q-1 ${-24 * h} ${w} ${-26 * h}q${w + 1} ${2 * h} ${w} ${26 * h}Z`, coat) +
    circ(0, head, 9, skin) + circ(-5.4, head - 0.5, 1.2, INK) + on[hair] +
    (glasses ? `<circle cx="-5.5" cy="${head - 0.5}" r="3.6" fill="none" stroke="${INK}" stroke-width="1.4"/>` + line(`M-2 ${head - 1}h7`, INK, 1.4) : '')
  );
}
const hand = (x: number, y: number, skin = '#eec7a2') => circ(x, y, 3.4, skin);
const at = (x: number, y: number, s: string, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${s}</g>`;

const PEOPLE: Readonly<Record<string, string>> = {
  hitsuji:
    line('M-10 -14V-2M-2 -14V-2M8 -14V-2M15 -14V-2', '#3b3532', 5) + [[-8, -26, 12], [4, -30, 13], [15, -26, 11], [10, -19, 11], [-4, -18, 11]].map(([x, y, r]) => circ(x, y, r, '#f6f1e6')).join('') +
    path('M-26 -44q2-9 11-8 9 2 8 12-1 10-9 10-9-2-10-14Z', '#3b3532') + circ(-20, -42, 1.7, '#ffffff') + path('M-9 -46l9-3-6 9Z', '#3b3532') + circ(-12, -52, 6, '#f6f1e6') + circ(-6, -50, 5, '#f6f1e6'),
  yukidaruma: circ(0, -17, 18, '#ffffff') + circ(0, -44, 13, '#ffffff') + path('M-12 -34h24v5h-24Z', '#d9483b') + rect(5, -33, 6, 15, '#d9483b', 2) + circ(-7, -46, 1.7, INK) + circ(1, -46, 1.7, INK) + path('M-4 -43l-13 3 13 1Z', '#ec8a3a') + rect(-9, -64, 18, 9, '#3f6fa3', 2) + line('M13 -24l13-12M22 -33l1-7', '#7a5b41', 3) + `<path d="M12 -52a13 13 0 0 1-3 19q5-9 3-19Z" fill="#cfe0ea"/>`,
  moufu: circ(0, -50, 9, '#eec7a2') + circ(-5.4, -50, 1.2, INK) + path('M-18 -2q-4-30 6-42 1-20 14-20 16 1 16 24l3 38Z', '#c26a4a') + circ(-3, -50, 7.6, '#eec7a2') + circ(-7, -50, 1.3, INK) + line('M-15 -12h34M-16 -24h35M6 -58l5 52M-4 -38l-2 34', '#f0c9a0', 2.4),
  futari: at(-9, 0, person({ coat: '#3f7fb5', hair: 'short', h: 0.98 })) + at(10, 0, person({ coat: '#e0a02e', hair: 'bob', top: '#6b3f28', h: 0.9 })),
  mikan: person({ coat: '#5b7f4a', hair: 'bun', top: '#8d8a88' }) + rect(-24, -34, 26, 17, '#c99b62', 2) + [[-20, -35], [-13, -37], [-6, -35], [-16, -41], [-9, -42]].map(([x, y]) => circ(x, y, 4.6, '#f28a1e')).join('') + hand(-2, -26),
  kisha: person({ coat: '#8b7a5e', hair: 'hat', top: '#5d5040' }) + rect(-22, -40, 13, 17, '#ffffff', 1.5) + line('M-20 -35h8M-20 -31h8M-20 -27h5', '#8a8f9a', 1.4) + line('M-10 -30l6-9', '#e0a02e', 2.6) + hand(-10, -27),
  kansoku: person({ coat: '#eef0f2', hair: 'curly', top: '#4a3428', legs: '#4f5866', glasses: true, h: 1.05 }) + line('M-13 -20V-44', '#8a5a3c', 2.6) + path('M-13 -48l-14 4 14 5Z', '#e5604a') + hand(-13, -28),
  yakin: person({ coat: '#4b4a68', hair: 'grey', skin: '#e4b48c' }) + rect(-9, -55, 6, 3, '#e4b48c') + line('M-8 -52h5', INK, 1.5) + rect(6, -56, 5, 9, '#d9483b', 2.5) + `<path d="M-6 -62a11 11 0 0 1 14 5" fill="none" stroke="#d9483b" stroke-width="2.4"/>`,
  kane: person({ coat: '#7b3f5c', hair: 'hood', top: '#7b3f5c' }) + line('M-22 -34h26', '#8a5a3c', 6) + circ(-22, -34, 4, '#b98a5a') + hand(-6, -34) + line('M8 -32l8 6', '#f1d9a0', 3),
  sokuryo: person({ coat: '#f2b705', hair: 'cap', top: '#ffffff', legs: '#4f5866' }) + line('M-20 -58v56', '#ffffff', 4) + line('M-20 -58v7M-20 -42v7M-20 -26v7M-20 -10v7', '#d9483b', 4) + hand(-17, -30),
  shougakusei: at(-14, 0, person({ coat: '#5aa7c7', hair: 'cap', top: '#ffd21e', h: 0.74 })) + at(13, 0, person({ coat: '#e58aa0', hair: 'bob', h: 0.7 })) + at(0, 0, person({ coat: '#78a95a', hair: 'short', h: 0.8 })) + rect(-8, -39, 9, 15, '#d9483b', 3) + rect(2, -41, 9, 15, '#2f4d6e', 3) + rect(-3, -31, 10, 14, '#8a5a3c', 3),
  motobuchou: person({ coat: '#40495e', hair: 'bald', top: '#8d8a88', wide: 1.12, glasses: true }) + path('M-7 -41l4 3 4-3v3l-8 0ZM-3 -37l3 14-4 3-3-4Z', '#b0433a'),
  gasshou: person({ coat: '#a34b8e', hair: 'long', top: '#5b4636' }) + `<ellipse cx="-7" cy="-47" rx="2" ry="2.8" fill="#7a2f2a"/>` + line('M-24 -44v-14l8-3v13', INK, 2) + circ(-26, -44, 3, INK) + circ(-18, -47, 3, INK),
  suiri: person({ coat: '#2f5a5c', hair: 'bob', glasses: true }) + rect(-25, -40, 15, 19, '#7a1f2b', 1.5) + rect(-23, -38, 3, 15, '#f3ead6') + hand(-11, -27),
  nimotsu: rect(-19, -46, 38, 42, '#cfa26b', 2) + rect(-4, -46, 8, 42, '#e6c798') + rect(-16, -38, 17, 13, '#ffffff', 1) + line('M-14 -34h12M-14 -30h8', '#4a4f5c', 1.6) + line('M-19 -46l5-8h28l5 8', '#b38750', 3),
  henkan: person({ coat: '#4f8f86', hair: 'short', top: '#7a4a2a' }) + rect(-22, -46, 10, 18, INK, 2) + rect(-20.5, -44, 7, 13, '#bfe6ff', 1) + hand(-13, -30),
  denwa: person({ coat: '#c9553f', hair: 'curly', top: '#2c2a2e' }) + rect(2, -57, 5, 13, INK, 2) + line('M9 -36l-4-10', '#c9553f', 6) + hand(5, -46) + `<ellipse cx="-7" cy="-47" rx="1.8" ry="2.2" fill="#7a2f2a"/>`,
  jikken: [-30, -21, -12].map((x, i) => rect(x, -50 + i * 2, 11, 24, ['#f2c14e', '#ffffff', '#4a7fb5'][i]!, 1) + circ(x + 8.5, -38 + i * 2, 1.2, INK)).join('') + person({ coat: '#f7f8fa', hair: 'curly', top: '#8d8a88', glasses: true, h: 1.04 }) + hand(-15, -30),
  tsuri: line('M10 -20L-16 -74', '#8a5a3c', 2.2) + line('M-16 -74q-9 8-8 22', '#8a8f9a', 1) + person({ coat: '#3f8f86', hair: 'hat', top: '#c9b27a', wide: 1.15 }) + path('M-30 -38h20l-3 17h-14Z', '#5b8fc7') + line('M-30 -38q10-13 20 0', '#8a8f9a', 1.8) + path('M-26 -39q6-6 12 0Z', '#cdbcc4') + hand(-13, -37),
  kakashi: line('M0 -2V-50', '#8a5a3c', 5) + line('M-24 -36H24', '#8a5a3c', 5) + path('M-20 -42h40l-4 13H9l3 14h-24l3-14h-7Z', '#4a6fa5') + circ(0, -51, 9.5, '#f0e2c2') + line('M-7 -53l4 3M-3 -53l-4 3M2 -53l4 3M6 -53l-4 3M-5 -46h8', INK, 1.4) + path('M-20 -57q20-6 40 0l-13-3-6-10h-7l-3 10Z', '#d9ac54') + path('M-4 -14h8v9h2v5h-15v-4h5Z', '#e2c12f'),
  chouchou: person({ coat: '#2d2f3a', hair: 'grey', wide: 1.35, skin: '#f0bf9a' }) + line('M-15 -36L10 -18', '#d9483b', 5) + circ(-9, -32, 4.6, '#ffd21e') + rect(-30, -44, 13, 18, '#ffffff', 1) + rect(-28, -27, 13, 16, '#ffffff', 1) + hand(-16, -32),
  pan: person({ coat: '#e3e0d6', hair: 'bun', top: '#5b4636', legs: '#7a5b41' }) + [[-26, -36, '#d8b27c'], [-14, -42, '#e6c798'], [-20, -24, '#e6c798'], [6, -38, '#d8b27c'], [10, -24, '#e6c798']].map(([x, y, c]) => rect(x as number, y as number, 14, 17, c as string, 1.5)).join('') + line('M-24 -36l3-11M-10 -42l2-9M10 -38l3-10', '#b06a2c', 5),
  hansode: person({ coat: '#ffffff', hair: 'short', top: '#2c2a2e', legs: '#8fb3cf' }) + line('M-9 -34l-3 11 10 3M10 -34l3 11-10 5', '#eec7a2', 5.5) + path('M-4 -38l3 4 3-4-3 12Z', '#3f7fb5') + line('M-22 -44l-4-3M-22 -36h-5M-21 -28l-4 3', '#7aa7d9', 2),
  kanji: person({ coat: '#ffd21e', hair: 'short' }) + path('M-11 -38l7-4 15 24-3 8-5 0Z', '#ffffff') + line('M-9 -30l-9 -9', '#ffd21e', 6) + hand(-19, -42) + line('M-20 -45l-2-6M-18 -46v-6', '#eec7a2', 2.6),
  daiku: person({ coat: '#2f5d8c', hair: 'grey', skin: '#dca27a' }) + path('M-10 -60q10-6 20 0v6q-10-5-20 0Z', '#ffffff') + path('M9 -59l9-4-2 5 6 1-8 4Z', '#ffffff') + line('M-8 -59l3 4M0 -61l3 4', '#3569a8', 2) + line('M-9 -32l-10-8', '#2f5d8c', 6) + hand(-20, -41, '#dca27a') + line('M-23 -66V-20', '#d9a441', 3),
  tofu: person({ coat: '#8f7a35', hair: 'bald', top: '#5d5348', wide: 1.3 }) + rect(-30, -38, 32, 17, '#d6a15f', 3) + rect(-30, -31, 32, 2.5, '#8a5a2f') + rect(-28, -41, 28, 5, '#8fcbe0', 1) + rect(-25, -46, 10, 7, '#ffffff', 1) + rect(-13, -46, 10, 7, '#ffffff', 1) + hand(-16, -24),
  okami: person({ coat: '#4b3a63', hair: 'bun', top: '#2b2028', skin: '#fbdcc2', legs: '#4b3a63' }) + rect(-11, -27, 23, 8, '#d9a441', 1) + path('M-4 -42l5 9 4-10Z', '#ffffff') + line('M-9 -32l-8-7', '#4b3a63', 6) + [[-34, -44, '#5f9c3a'], [-31, -51, '#c9772c'], [-24, -55, '#d2a02d'], [-17, -54, '#b5512b'], [-33, -37, '#5f9c3a']].map(([x, y, c]) => path(`M${x} ${y}q9-7 13 1-5 9-13-1Z`, c as string)).join('') + hand(-19, -42, '#fbdcc2'),
  mofumofu: path('M10 -14q16 4 20-12 3-15-8-20-12 2-12 14Z', '#8d6039') + path('M29 -34q0-10-7-12-9 2-11 9 5 1 8-2 4 4 10 5Z', '#3b2a24') + person({ coat: '#6a7f8c', hair: 'hat', top: '#54452f' }) + path('M2 -70q9-7 13 1-5 9-13-1Z', '#5f9c3a'),
  door: person({ coat: '#9aa0ab', hair: 'long', top: '#33302f', h: 1.02 }) + line('M-9 -32l-9-13', '#9aa0ab', 6) + hand(-19, -48) + line('M-26 -52l-3-3M-27 -46h-4M-25 -56l0-4', '#9aa0ab', 1.8),
  obento: path('M-15 -34q15-24 30 0Z', '#3f7a53') + rect(-17, -36, 34, 16, '#3f7a53', 3) + path('M-5 -48l5 8 5-8 5 3-10 10-10-10Z', '#2f5f40') + [[-12, -30], [-2, -26], [8, -31]].map(([x, y]) => circ(x, y, 2, '#ffffff')).join('') + line('M-8 -56q4-4 0-8M4 -57q4-4 0-8', '#ffffff', 2.4),
  kasa: person({ coat: '#2f4d6e', hair: 'cap', top: '#2f4d6e' }) + [-24, -20, -16, -12, -8, -4].map((x, i) => line(`M${x} ${-54 + (i % 3) * 2}L${x + 7} -16`, i % 2 ? '#1c1d24' : '#3a3c47', 4.4)).join('') + line('M-24 -54q-6-1-5 5M-16 -52q-6-1-5 5M-8 -54q-6-1-5 5', '#8a5a3c', 2.4) + hand(-9, -31),
  shougi: person({ coat: '#5c6b3c', hair: 'grey', glasses: true }) + rect(-31, -32, 30, 6, '#e0b369', 1) + line('M-28 -26v6M-4 -26v6', '#b98a4a', 3) + path('M-24 -32l1-7 3-2 3 2 1 7ZM-12 -32l1-7 3-2 3 2 1 7Z', '#f3d9a4') + hand(-3, -27),
  hayai: person({ coat: '#d97a2b', hair: 'short', h: 1.02 }) + line('M-9 -32l-8 -6', '#d97a2b', 6) + hand(-18, -40) + circ(-19, -46, 5, '#ffffff') + line('M-19 -49v3h3', INK, 1.5) + path('M-14 -60q-3 4 0 5 3-1 0-5Z', '#6fb6de'),
  ayamari: person({ coat: '#3a3a44', hair: 'bob', legs: '#22242c' }) + [[-26, -24, '#b23a48'], [-25, -33, '#4a7fb5'], [-24, -42, '#b23a48']].map(([x, y, c]) => rect(x as number, y as number, 24, 8, c as string, 1) + rect((x as number) + 10, y as number, 3, 8, '#f1d9a0')).join('') + hand(-3, -24),
  oden: person({ coat: '#ffffff', hair: 'hat', top: '#ffffff', skin: '#e4b48c' }) + rect(-9, -60, 19, 4, '#3f6fa3') + rect(-31, -34, 28, 16, '#8f959e', 3) + rect(-34, -36, 34, 4, '#6d737d', 2) + circ(-17, -39, 3, '#6d737d') + line('M-26 -44q4-4 0-9M-14 -46q4-4 0-9', '#ffffff', 2.6) + hand(-6, -37),
  inu: at(9, 0, person({ coat: '#7f5fa8', hair: 'bob', top: '#5b4636' })) + line('M4 -30Q-6 -20-14 -30', '#d9483b', 2) + path('M-30 -34q2-12 13-10l9 8q5 4 4 14v20h-5v-13h-10v13h-5v-20Z', '#c98a4a') + path('M-20 -45l1-9 6 6Z', '#8f5d2c') + circ(-23, -38, 1.5, INK) + circ(-31, -34, 2.2, INK),
  geta: person({ coat: '#e9e4d8', hair: 'bun', top: '#2c2a2e', legs: '#e6bd96' }) + line('M-9 -34L8 -18M8 -34l-8 6', '#3f6fa3', 3) + rect(-14, -4, 13, 3, '#8a5a3c') + rect(-12, -1, 2.5, 4, '#8a5a3c') + rect(-5, -1, 2.5, 4, '#8a5a3c') + path('M-24 -44h11v12h-11Z', '#8fc7dd') + line('M-24 -44q5-7 11 0', '#5f9db8', 2),
  hoshi: person({ coat: '#3d5a8a', hair: 'hat', top: '#2f3a52', glasses: true, h: 1.02 }) + rect(-27, -44, 17, 21, '#fffaf0', 1.5) + path('M-18.5 -42l2.3 4.8 5.2.6-3.9 3.6 1 5.2-4.6-2.6-4.6 2.6 1-5.2-3.9-3.6 5.2-.6Z', '#f2b705') + hand(-12, -26) + line('M-9 -30l-5-6', '#c98a4a', 2.4),
  koori: person({ coat: '#e0a02e', hair: 'hood', top: '#d9483b', legs: '#4a5a7a' }) + circ(-7, -52, 1.2, INK) + circ(-3, -47, 2.2, '#ffffff') + circ(-6.5, -46, 1.5, '#ffffff') + circ(-6, -12, 4.5, '#2f3b55') + circ(4, -12, 4.5, '#2f3b55') + line('M-12 -32l-9 4', '#e0a02e', 6) + hand(-22, -27) + path('M-32 -34h13l-2 11h-9Z', '#cfe9f2'),
  kagiya: person({ coat: '#5a6270', hair: 'cap', top: '#e0a02e', wide: 1.05 }) + `<circle cx="-18" cy="-36" r="7" fill="none" stroke="#c9a227" stroke-width="2.4"/>` + line('M-20 -29v9l3 0M-16 -29l3 9 2-1M-23 -31l-4 7 2 2', '#c9a227', 2.6) + hand(-12, -40),
};
export const DRAWN = new Set(Object.keys(PEOPLE).concat('dare-mo'));
export const bodyOf = (id: string): string => PEOPLE[id] ?? '';

/* ---------- the bus ---------- */

/** Its picture: 344 long, wheels on y 128, the front on the left. */
export const BUS = { w: 344, h: 132, sill: 66, front: 34, back: 178 } as const;
/** Middle of each window seat, from the front. Between 3 and 4 is the door in the middle. */
export const SEAT_X = [82, 122, 224, 256, 288, 318] as const;

const windowAt = (x: number, w: number) => `<rect x="${x}" y="20" width="${w}" height="46" rx="5"/>`;
/** All glass but the front door's. */
export const GLASS = windowAt(64, 78) + windowAt(208, 126);

export function busBody(): string {
  return (
    `<ellipse cx="172" cy="130" rx="176" ry="7" fill="#1c2430" opacity=".22"/>` +
    path('M10 24Q12 6 30 6H330Q342 6 342 18V112Q342 118 336 118H10Q3 118 3 110V72Z', '#ffd21e') +
    path('M3 84H342V112Q342 118 336 118H10Q3 118 3 110Z', '#f4f1e6') + rect(3, 80, 339, 5, INK) +
    rect(40, 1, 60, 8, '#e8b900', 3) + rect(214, 1, 84, 8, '#e8b900', 3) +
    // The glass is painted apart, over the evening: these are only its dark beds.
    `<g fill="${INK}">${windowAt(62, 82)}${windowAt(206, 130)}<rect x="28" y="16" width="30" height="98" rx="4"/><rect x="150" y="16" width="50" height="98" rx="4"/></g>` +
    path('M9 26Q11 16 20 16H25V66H5Z', INK) +
    rect(3, 98, 8, 9, '#fff3b0', 3) + rect(335, 92, 7, 14, '#d9483b', 2) + rect(0, 108, 14, 7, '#8a8f9a', 3) +
    `<path class="yuki" d="M24 7Q28-1 40-1H326Q338-1 340 9q-9 6-18 0t-26 1-30-1-34 2-32-2-38 1-36-1-34 2-38-2-28 2q-8 3-12-4Z" fill="#ffffff"/>`
  );
}
const wheel = (x: number) => circ(x, 114, 16, INK) + circ(x, 114, 7, '#b9bec8') + `<g class="bus-wheel" style="transform-origin:${x}px 114px">${line(`M${x} 109v10M${x - 5} 114h10`, '#6b7080', 2)}</g>`;
export const busWheels = (): string => wheel(108) + wheel(268);

/** What is lit inside: glass, driver, doors, the sign on the side. People go into the slot between. */
export function busInside(): { back: string; front: string } {
  const lamp = (x: number) => rect(x, 23, 18, 3, '#ffffff', 1.5);
  return {
    back:
      `<g class="bus-glass">${GLASS}<rect x="31" y="20" width="24" height="90" rx="2"/><rect x="153" y="20" width="21" height="90" rx="2"/><rect x="176" y="20" width="21" height="90" rx="2"/><path d="M11 27Q13 19 20 19H22V63H8Z"/></g>` +
      lamp(94) + lamp(236) + lamp(290) + line('M66 33H140M210 33H332', '#8a8f9a', 2) +
      [76, 110, 132, 220, 244, 272, 300, 324].map((x) => line(`M${x} 33v6`, '#6b7080', 1.6) + `<circle cx="${x}" cy="42" r="3" fill="none" stroke="#ffffff" stroke-width="2"/>`).join(''),
    front:
      // The driver, at the wheel.
      `<g transform="translate(43 84) scale(.9)">${circ(0, -40, 9, '#e4b48c') + rect(-10, -31, 20, 32, '#2f4d6e', 7) + path('M-9 -44a9.5 8 0 0 1 18 0Z', '#22365a') + rect(-15, -46, 13, 3.4, '#22365a', 1.7) + circ(-5, -40, 1.2, INK) + line('M-9 -20l-9-2M-19 -28v13', INK, 3) + line('M4 -22l-12 0', '#22365a', 5)}</g>` +
      line('M43 18v92M175 18v92', INK, 2.5) + line('M31 66h24', INK, 1.5),
  };
}
/** The tortoise, about as wide as a door. */
export const tortoise = (asleep: boolean): string =>
  (asleep ? '' : path('M-44 -16q-4-15-13-13-7 3-3 11 4 7 14 8Z', '#8d9d48') + circ(-55, -22, 2, INK)) +
  path('M-12 -9h-10v9h10ZM-38 -9h-10v9h10ZM-10 -10l7 5-8 1Z', '#8d9d48') + path('M-8 -8Q-10 -36-29 -36t-21 28Z', '#7a5530') + line('M-19 -10l-5-13h-11l-5 13M-24 -23l6-6M-35 -23l-5-6', '#b98a4a', 2.5);
