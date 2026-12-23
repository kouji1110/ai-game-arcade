/**
 * Where the rope passes by: a ground of one colour and one flat thing on it, drawn in thicknesses of the rope (16 wide), so that
 * the only thing with a body is the rope. `front` lies over the rope.
 */
export interface Scene {
  ground: string;
  svg: string;
  front?: string;
}
const d = 'rgb(0 0 0 / 0.2)';
const l = 'rgb(255 255 255 / 0.11)';
const ll = 'rgb(255 255 255 / 0.2)';
const circle = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const ring = (x: number, y: number, r: number, stroke: string, w: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
const path = (p: string, fill: string) => `<path d="${p}" fill="${fill}"/>`;
const line = (p: string, stroke: string, w: number) => `<path d="${p}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wave = (y: number, fill: string, shift = 0) => {
  let p = `M${-60 - shift} ${y}`;
  for (let i = 0; i < 80; i++) p += 'q1-.9 2 0';
  return path(`${p} V40 H${-60 - shift}Z`, fill);
};

export const SCENES: Record<string, Scene> = {
  chou: {
    // A shoe from above, the toe towards you
    ground: '#c33b2c',
    svg: path('M8 4.6 C3.4 4.6 3 8.6 3.3 11.2 C3.6 13.6 3.2 14.6 3.5 16 H12.5 C12.8 14.6 12.4 13.6 12.7 11.2 C13 8.6 12.6 4.6 8 4.6Z', d) + path('M8 5.8 C5.4 5.8 5 7.6 5.2 9 H10.8 C11 7.6 10.6 5.8 8 5.8Z', d) + line('M5.6 11.6 L10.4 13 M10.4 11.6 L5.6 13', ll, 0.4),
    front: path('M3.42 13.5 C3.3 14.6 3.2 15.4 3.6 16.2 C4.3 17.4 11.7 17.4 12.4 16.2 C12.8 15.4 12.7 14.6 12.58 13.5 C10.4 12.8 5.6 12.8 3.42 13.5Z', '#a32e21') + line('M4.1 15.4 C6 14.4 10 14.4 11.9 15.4', 'rgb(0 0 0 / 0.28)', 0.16),
  },
  hon: {
    // The lid of a jar
    ground: '#23407e',
    svg: circle(8, 9.4, 4.4, d) + ring(8, 9.4, 3.7, l, 0.18) + circle(8, 9.4, 1.5, '#1a3165') + ring(8, 9.4, 1.05, ll, 0.16),
  },
  moyai: {
    // A bollard on the quay, the water beyond
    ground: '#0b6b70',
    svg: path('M-60 -4 H 60 V 6.2 H -60Z', d) + wave(6.4, '#0b6b70') + circle(8, 11, 1.5, '#06474b') + ring(8, 11, 1.02, ll, 0.16) + [45, 135, 225, 315].map((a) => circle(8 + 0.62 * Math.cos((a * Math.PI) / 180), 11 + 0.62 * Math.sin((a * Math.PI) / 180), 0.14, ll)).join(''),
  },
  awaji: {
    // The envelope, and the folded paper at its corner
    ground: '#9e1b3c',
    svg: `<rect x="2.6" y="-3" width="10.8" height="18.4" rx="0.2" fill="${l}"/>` + path('M6.9 -3 H9.1 V15.4 H6.9Z', d) + path('M11.1 -1.9 L12.4 -2.5 L12.9 -1.2 L12.2 1.2 L11.3 1.2 Z', ll),
  },
  kanou: {
    // The pouch of a charm
    ground: '#5a3385',
    svg: path('M4.6 9.4 L5.5 7 H10.5 L11.4 9.4 V16.1 a0.7 0.7 0 0 1 -0.7 0.7 H5.3 a0.7 0.7 0 0 1 -0.7 -0.7Z', d) + `<rect x="6.6" y="12" width="2.8" height="3.7" rx="0.2" fill="${ll}"/>`,
  },
  kusari: {
    // The mouth of a paper bag of rice
    ground: '#8a5a33',
    svg: path('M1.9 2.8 H14.1 V60 H1.9Z', l) + line('M1.9 6.6 H14.1', d, 0.09) + line('M5.9 8.1 L6.8 9.2 M10.1 8.1 L9.2 9.2 M4.9 10.2 H11.1 M8 7.7 V13 M7.5 10.5 L5.2 12.7 M8.5 10.5 L10.8 12.7', 'rgb(0 0 0 / 0.24)', 0.62),
  },
  kiipu: {
    // Terraces in the mountains
    ground: '#b4432d',
    svg: path('M-60 7 H-1 V5.4 H1.6 V3.8 H4.2 V2.2 H11.8 V3.8 H14.4 V5.4 H17 V7 H76 V40 H-60Z', 'rgb(0 0 0 / 0.1)') + path('M-60 13.4 H1.4 V11.8 H4 V10.2 H12 V11.8 H14.6 V13.4 H76 V40 H-60Z', 'rgb(0 0 0 / 0.12)'),
  },
  fune: {
    // The stern on the left, the open sea on the right
    ground: '#1c56b0',
    svg: path('M-60 -4 H2.2 L3.6 3.2 C3.6 5.6 2.6 6.6 0 6.8 H-60Z', d) + wave(6.6, 'rgb(0 0 0 / 0.13)') + wave(7.6, 'rgb(0 0 0 / 0.12)', 1),
    front: [2.35, 13.65].map((x) => `<rect x="${x - 0.42}" y="3.5" width="0.84" height="1.8" rx="0.42" fill="#0e3470"/><rect x="${x - 0.2}" y="3.72" width="0.2" height="1.36" rx="0.1" fill="${ll}"/>`).join('') + line('M8 2.1 V2.9 M8 5.9 V6.7', '#ffe500', 0.34),
  },
  mitsuba: {
    // Squared paper
    ground: '#175c48',
    svg: line(Array.from({ length: 40 }, (_, i) => `M${-60 + i * 4} -2 V40`).join(' ') + Array.from({ length: 8 }, (_, i) => ` M-60 ${i * 4 - 2} H100`).join(''), 'rgb(255 255 255 / 0.09)', 0.07) + ring(8, 5, 4.6, 'rgb(255 255 255 / 0.13)', 0.1),
  },
  nuta: {
    // The animal itself
    ground: '#4b4562',
    svg: path('M2 7.9 C1.2 7.7 1 7 1.6 6.7 C4 5.5 6 7.6 8.6 6.7 C11.4 5.8 12.6 6.6 15.6 6 C16.4 5.9 16.4 6.8 15.6 7.2 C12.8 8.6 11.4 7.8 8.8 8.9 C6.2 9.9 4.4 8.4 2 7.9Z', d) + [4.2, 5, 5.8, 6.6, 7.4, 8.2].map((x, i) => circle(x, [7.9, 8.15, 8.35, 8.4, 8.3, 8.05][i]!, 0.11, ll)).join('') + line('M1.4 7 L0.5 6.5 M1.3 7.4 L0.4 7.5', d, 0.18),
  },
  karada: {
    // A cell and its nucleus
    ground: '#c04a63',
    svg: path('M8 -3 C16 -3 19.5 2 18.5 7.4 C17.5 13 13 16 7 15.4 C0.6 14.8 -3.4 11 -2.6 5 C-2 0 2 -3 8 -3Z', d) + circle(8, 5.6, 5.4, d),
  },
  iyahon: {
    // The box
    ground: '#3b4f66',
    svg: `<rect x="2.3" y="1.7" width="11.4" height="10.9" rx="0.5" fill="${d}"/><rect x="2.9" y="2.3" width="10.2" height="9.7" rx="0.3" fill="${d}"/>`,
  },
  gorudiasu: {
    // The wheel of the cart
    ground: '#6d5a1f',
    svg: ring(8, 6.9, 5.9, d, 1) + Array.from({ length: 8 }, (_, i) => line(`M8 6.9 L${(8 + 5.6 * Math.cos((i * Math.PI) / 4 + 0.39)).toFixed(2)} ${(6.9 + 5.6 * Math.sin((i * Math.PI) / 4 + 0.39)).toFixed(2)}`, d, 0.62)).join('') + circle(8, 6.9, 1.25, 'rgb(0 0 0 / 0.36)'),
  },
  hashi: { ground: '#16181d', svg: '' },
};
export const HEAD_GROUND = '#0f5b46';
/** A nail the rope goes round, seen from the front. */
export const nail = (x: number, y: number) => circle(x, y, 0.68, 'rgb(0 0 0 / 0.34)') + circle(x - 0.1, y - 0.13, 0.44, 'rgb(255 255 255 / 0.2)');
