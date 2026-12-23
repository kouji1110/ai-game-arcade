/**
 * Drawing pieces for 「ふたりの目で」: every picture is what one person sees, printed in that person's
 * own colour. Only the thing the two of them share is yellow. 800×600, plain SVG strings.
 */
export const W = 800;
export const H = 600;

/** Inks: a0 (nearly black) … a4 (nearly white) of the viewer's hue, w paper, y the shared thing, s1–s3 skins. */
export type Ink = 'a0' | 'a1' | 'a2' | 'a3' | 'a4' | 'w' | 'y' | 'y2' | 's1' | 's2' | 's3' | 'none';
const v = (c: Ink) => (c === 'none' ? 'none' : `var(--${c})`);
const n = (x: number) => Math.round(x * 10) / 10;

export const path = (d: string, c: Ink, more = '') => `<path d="${d}" style="fill:${v(c)}" ${more}/>`;
export const line = (d: string, c: Ink, w = 4, more = '') =>
  `<path d="${d}" style="fill:none;stroke:${v(c)};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round" ${more}/>`;
export const rect = (x: number, y: number, w: number, h: number, c: Ink, r = 0, more = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" style="fill:${v(c)}" ${more}/>`;
export const dot = (x: number, y: number, r: number, c: Ink, ry = r, more = '') =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(ry)}" style="fill:${v(c)}" ${more}/>`;
export const group = (body: string, x = 0, y = 0, turn = 0, scale = 1, flip = 1) =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${n(scale * flip * 100) / 100} ${n(scale * 100) / 100})">${body}</g>`;
export const text = (s: string, x: number, y: number, size: number, c: Ink, more = '') =>
  `<text x="${x}" y="${y}" style="fill:${v(c)};font-size:${size}px;font-weight:700" ${more}>${s}</text>`;
export const times = (count: number, f: (i: number) => string) => Array.from({ length: count }, (_, i) => f(i)).join('');
/** The same numbers every build. */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

type Skin = 's1' | 's2' | 's3';
const EDGE: Record<Skin, Ink> = { s1: 'a2', s2: 'a1', s3: 'a0' };
const finger = (d: string, w: number, skin: Skin) => line(d, EDGE[skin], w + 5) + line(d, skin, w);

export interface Arm {
  x: number;
  y: number;
  turn?: number;
  scale?: number;
  flip?: 1 | -1;
  skin: Skin;
  sleeve: Ink;
  /** A second band at the cuff. */
  cuff?: Ink;
  /** Only the hand and wrist: the sleeve is drawn apart, bent at the elbow. */
  bare?: boolean;
}
export const forearm = (a: Arm) =>
  a.bare ? rect(-31, 40, 62, 82, a.skin, 26) : rect(-33, 40, 66, 460, a.skin, 30) + path('M-50 128Q0 112 50 128L74 640L-74 640Z', a.sleeve) + path('M-52 126Q0 108 52 126L54 152Q0 134 -54 152Z', a.cuff ?? a.sleeve);
export const place = (a: Arm, body: string) => group(body, a.x, a.y, a.turn ?? 0, a.scale ?? 1, a.flip ?? 1);

/** The viewer's own hand, pointing: the tip of the finger is at (0,-128) before turning. */
export const pointing = (a: Arm) =>
  place(
    a,
    forearm(a) +
      path('M-40 60Q-52 6 -40 -26L38 -30Q50 10 38 66Z', a.skin) +
      finger('M-24 -20L-20 -124', 23, a.skin) +
      finger('M2 -24Q8 -50 6 -44L4 -8', 22, a.skin) +
      finger('M24 -18Q30 -38 28 -32L24 4', 20, a.skin) +
      finger('M-38 30Q-30 6 0 6', 22, a.skin),
  );

/** A hand holding a thing from below or the side: `under` goes before the thing, `over` after it. */
export const holding = (a: Arm) => ({
  under: place(a, forearm(a) + path('M-42 70Q-58 0 -34 -40L30 -44Q54 0 42 70Z', a.skin) + times(4, (i) => finger(`M${-24 + i * 17} -30L${-20 + i * 18} ${-66 + Math.abs(i - 1.4) * 7}`, 17, a.skin))),
  over: place(a, finger('M-36 40Q-52 0 -22 -34', 25, a.skin) + line('M-22 -44Q-16 -42 -14 -36', 'w', 5, 'opacity=".55"')),
});

/** A hand with a pen (or a needle: `thin`). The tip is at (-46,-104). */
export const writing = (a: Arm, pen: Ink, thin = false) =>
  place(
    a,
    forearm(a) +
      path('M-40 66Q-54 10 -30 -18L34 -16Q48 20 40 70Z', a.skin) +
      finger('M26 -6Q18 -34 -2 -34', 20, a.skin) +
      finger('M14 -14Q2 -46 -18 -48', 20, a.skin) +
      line('M-46 -104L34 60', pen, thin ? 4 : 11) +
      finger('M0 -20Q-10 -60 -32 -66', 20, a.skin) +
      finger('M-34 34Q-44 -20 -24 -48', 22, a.skin),
  );

export interface Head {
  x: number;
  y: number;
  /** 1 = a head about 200 high. */
  s: number;
  skin: Skin;
  hair: Ink;
  style: 'short' | 'bun' | 'bob' | 'tail' | 'curly' | 'white' | 'scarf' | 'helmet' | 'none';
  turn?: number;
  /** Where they look, -1–1 each way. */
  look?: readonly [number, number];
  eyes?: 'open' | 'shut' | 'smile';
  mouth?: 'smile' | 'open' | 'flat' | 'grin' | 'small';
  brow?: number;
  /** Child 1, adult 0: bigger eyes set lower, no nose bridge. */
  child?: number;
  wide?: number;
  nose?: 'long' | 'round' | 'small';
  glasses?: boolean;
  lines?: boolean;
  stubble?: boolean;
  /** Shoulders in this colour; none without it. */
  coat?: Ink;
  collar?: Ink;
  cap?: Ink;
}

/** Somebody the viewer looks at, from the shoulders up. */
export function head(h: Head): string {
  const c = h.child ?? 0;
  const wide = 78 * (h.wide ?? 1);
  const [lx, ly] = h.look ?? [0, 0];
  const edge = EDGE[h.skin];
  const eyeY = 6 + c * 18 + ly * 6;
  const gap = 33 * (h.wide ?? 1);
  const shift = lx * 13;
  const jaw = 100 - c * 14;
  const out: string[] = [];
  const back: Record<Head['style'], string> = {
    short: '',
    curly: '',
    helmet: '',
    none: '',
    white: dot(0, -8, wide + 20, h.hair, 100),
    bun: dot(0, -118, 34, h.hair, 30) + dot(0, -14, wide + 10, h.hair, 100),
    bob: path(`M${-wide - 20} 78Q${-wide - 34} -112 0 -116Q${wide + 34} -112 ${wide + 20} 78Q0 104 ${-wide - 20} 78Z`, h.hair),
    tail: path(`M${wide - 20} -50Q${wide + 74} -30 ${wide + 40} 100Q${wide + 10} 60 ${wide - 14} 20Z`, h.hair) + dot(0, -14, wide + 9, h.hair, 98),
    scarf: path(`M${-wide - 24} 40Q${-wide - 30} -122 0 -124Q${wide + 30} -122 ${wide + 24} 40Q${wide + 40} 150 0 158Q${-wide - 40} 150 ${-wide - 24} 40Z`, h.hair),
  };
  out.push(back[h.style]);
  if (h.coat) {
    const span = c ? 118 : 178;
    out.push(path(`M${-span - 16} 420Q${-span} 176 -56 148L56 148Q${span} 176 ${span + 16} 420Z`, h.coat));
  }
  out.push(path(`M-30 70L-36 160Q0 190 36 160L30 70Z`, edge, 'opacity=".8"') + path(`M-28 70L-33 152Q0 178 33 152L28 70Z`, h.skin) + path('M-28 88Q0 122 28 88L30 104Q0 134 -30 104Z', edge, 'opacity=".45"'));
  if (h.coat && h.collar) out.push(path('M-58 146L-34 142L0 186L34 142L58 146L30 214L0 186L-30 214Z', h.collar));
  // Ears, then the face.
  out.push(dot(-wide + shift * 0.3, 16 + c * 8, 14, h.skin, 20) + dot(wide + shift * 0.3, 16 + c * 8, 14, h.skin, 20));
  out.push(path(`M${-wide} -14Q${-wide} -96 0 -98Q${wide} -96 ${wide} -14Q${wide + 2} ${jaw - 44} ${wide * 0.5} ${jaw - 10}Q0 ${jaw + 16} ${-wide * 0.5} ${jaw - 10}Q${-wide - 2} ${jaw - 44} ${-wide} -14Z`, h.skin));
  out.push(path(`M${wide} -14Q${wide + 2} ${jaw - 44} ${wide * 0.5} ${jaw - 10}Q20 ${jaw + 12} 0 ${jaw + 3}Q${wide * 0.8} ${jaw - 30} ${wide * 0.72} -40Z`, edge, 'opacity=".22"'));
  if (h.stubble) out.push(path(`M${-wide * 0.86} 30Q${-wide * 0.7} ${jaw + 2} 0 ${jaw + 3}Q${wide * 0.7} ${jaw + 2} ${wide * 0.86} 30Q${wide * 0.4} 44 0 42Q${-wide * 0.4} 44 ${-wide * 0.86} 30Z`, 'a0', 'opacity=".2"'));
  // Eyes and brows.
  for (const side of [-1, 1]) {
    const x = side * gap + shift;
    const r = 6.5 + c * 3;
    if (h.eyes === 'shut') out.push(line(`M${x - 13} ${eyeY}Q${x} ${eyeY + 10} ${x + 13} ${eyeY}`, 'a0', 4.5));
    else if (h.eyes === 'smile') out.push(line(`M${x - 13} ${eyeY + 4}Q${x} ${eyeY - 10} ${x + 13} ${eyeY + 4}`, 'a0', 5));
    else out.push(dot(x, eyeY, 15 + c * 2, 'w', 10 + c * 4) + dot(x + lx * 6, eyeY + ly * 4, r, 'a0', r * 1.15) + line(`M${x - 16} ${eyeY - 4}Q${x} ${eyeY - 17 - c * 3} ${x + 16} ${eyeY - 4}`, 'a0', 3.5));
    const b = h.brow ?? 0;
    out.push(line(`M${x - 17} ${eyeY - 25 - side * b * 5}Q${x} ${eyeY - 34} ${x + 17} ${eyeY - 25 + side * b * 5}`, h.style === 'white' ? 'a2' : 'a0', c ? 4 : 6.5));
    if (h.glasses) out.push(`<circle cx="${n(x)}" cy="${n(eyeY)}" r="24" style="fill:none;stroke:var(--a0);stroke-width:4"/>`);
    if (h.lines) out.push(line(`M${x + side * 22} ${eyeY - 4}l${side * 11} -5M${x + side * 22} ${eyeY + 3}l${side * 12} 3M${x - 11} ${eyeY + 17}q11 6 22 0`, edge, 2.6, 'opacity=".8"'));
  }
  if (h.glasses) out.push(line(`M${-gap + 24 + shift} ${eyeY}h${gap * 2 - 48}`, 'a0', 4));
  const nx = shift * 1.35;
  if (h.nose === 'long') out.push(line(`M${nx - 2} ${eyeY - 2}L${nx + 9} ${eyeY + 34}Q${nx + 2} ${eyeY + 41} ${nx - 7} ${eyeY + 37}`, edge, 4.5));
  else if (h.nose === 'round') out.push(line(`M${nx - 12} ${eyeY + 32}Q${nx} ${eyeY + 44} ${nx + 12} ${eyeY + 32}`, edge, 5));
  else out.push(line(`M${nx - 5} ${eyeY + 27}Q${nx} ${eyeY + 33} ${nx + 6} ${eyeY + 27}`, edge, 4));
  const my = 60 - c * 1;
  const mx = shift * 1.1;
  if (h.mouth === 'open') out.push(dot(mx, my + 2, 13, 'a0', 11) + dot(mx, my + 8, 8, 'a2', 4));
  else if (h.mouth === 'grin') out.push(path(`M${mx - 25} ${my - 5}Q${mx} ${my + 1} ${mx + 25} ${my - 5}Q${mx + 16} ${my + 22} ${mx} ${my + 22}Q${mx - 16} ${my + 22} ${mx - 25} ${my - 5}Z`, 'a0') + path(`M${mx - 20} ${my - 2}Q${mx} ${my + 3} ${mx + 20} ${my - 2}L${mx + 17} ${my + 5}Q${mx} ${my + 9} ${mx - 17} ${my + 5}Z`, 'w'));
  else if (h.mouth === 'flat') out.push(line(`M${mx - 15} ${my}h30`, 'a0', 5));
  else if (h.mouth === 'small') out.push(line(`M${mx - 7} ${my}q7 5 14 0`, 'a0', 5));
  else out.push(line(`M${mx - 20} ${my - 5}Q${mx} ${my + 13} ${mx + 20} ${my - 5}`, 'a0', 5));
  if (h.lines) out.push(line(`M${nx - 25} ${eyeY + 34}Q${nx - 36} ${my - 6} ${nx - 33} ${my + 9}M${nx + 25} ${eyeY + 34}Q${nx + 36} ${my - 6} ${nx + 33} ${my + 9}M${-26 + shift} -56q26 -7 52 0`, edge, 3, 'opacity=".75"'));
  // Front hair.
  const w2 = wide + 5;
  const front: Record<Head['style'], string> = {
    short: path(`M${-w2} 0Q${-w2 - 12} -112 4 -116Q${w2 + 14} -110 ${w2} 0Q${w2 - 8} -46 ${w2 - 26} -56Q10 -46 -30 -66Q${-w2 + 10} -48 ${-w2} 0Z`, h.hair),
    curly: times(13, (i) => {
      const a = Math.PI * (1.04 - i * 0.09);
      return dot(Math.cos(a) * wide * 1.0, -44 - Math.sin(a) * 60, 25, h.hair, 23);
    }) + path(`M${-w2 + 6} -34Q0 -84 ${w2 - 6} -34Q${w2} -104 0 -108Q${-w2} -104 ${-w2 + 6} -34Z`, h.hair),
    white: path(`M${-w2} 2Q${-w2 - 14} -108 0 -112Q${w2 + 14} -108 ${w2} 2Q${w2 - 6} -50 30 -72Q-10 -44 ${-w2 + 12} -42Z`, h.hair),
    bun: path(`M${-w2} 0Q${-w2 - 6} -106 0 -108Q${w2 + 6} -106 ${w2} 0Q${w2 - 12} -58 0 -74Q${-w2 + 12} -58 ${-w2} 0Z`, h.hair),
    bob: path(`M${-w2} 22Q${-w2 - 6} -108 0 -110Q${w2 + 6} -108 ${w2} 22Q${w2 - 4} -26 ${w2 - 16} -40L${-w2 + 16} -40Q${-w2 + 4} -26 ${-w2} 22Z`, h.hair),
    tail: path(`M${-w2} 0Q${-w2 - 6} -106 0 -108Q${w2 + 6} -106 ${w2} 0Q${w2 - 8} -40 ${w2 - 30} -60Q0 -36 ${-w2 + 22} -44Z`, h.hair),
    scarf: path(`M${-w2 - 4} 10Q${-w2 - 8} -112 0 -114Q${w2 + 8} -112 ${w2 + 4} 10Q${w2 - 14} -62 0 -66Q${-w2 + 14} -62 ${-w2 - 4} 10Z`, h.hair) + line(`M${-w2 + 8} -48Q0 -88 ${w2 - 8} -48`, 'a4', 3, 'opacity=".5"'),
    helmet: path(`M${-w2 - 4} -34Q${-w2 - 2} -138 0 -140Q${w2 + 2} -138 ${w2 + 4} -34Z`, h.cap ?? 'w') + path(`M${-w2 - 20} -44Q0 -66 ${w2 + 20} -44Q${w2 + 26} -26 ${w2 + 12} -28Q0 -48 ${-w2 - 12} -28Q${-w2 - 26} -26 ${-w2 - 20} -44Z`, h.cap ?? 'w') + line(`M${-w2 - 12} -30Q0 -48 ${w2 + 12} -30`, 'a2', 5) + line('M-16 -138Q-24 -96 -20 -62M16 -138Q24 -96 20 -62', 'a3', 5),
    none: '',
  };
  out.push(front[h.style]);
  return group(out.join(''), h.x, h.y, h.turn ?? 0, h.s);
}

/** A dredger or freighter on the water, its waterline at (0,0), about 300 long. */
export const ship = (x: number, y: number, s: number, hull: Ink, top: Ink, kind: 'dredger' | 'freighter' = 'dredger') =>
  group(
    path('M-160 -44L158 -56L134 0L-138 0Z', hull) +
      rect(-128, -104, 70, 62, top, 4) +
      rect(-116, -92, 46, 13, 'a1', 2) +
      rect(-104, -136, 18, 34, hull) +
      (kind === 'dredger'
        ? line('M10 -50L64 -156L124 -52M64 -156L156 -96L186 -6', hull, 8) + line('M64 -156L-40 -52', hull, 3) + rect(172, -14, 26, 24, hull, 4)
        : line('M-10 -50V-128M70 -54V-128M-10 -124L52 -76M70 -124L20 -76', hull, 6) + rect(-34, -64, 150, 14, top)),
    x,
    y,
    0,
    s,
  );

export const waves = (y: number, c: Ink, seed = 1, rows = 4) =>
  times(rows * 5, (i) => {
    const wy = y + 18 + Math.floor(i / 5) * 24;
    const x = (i % 5) * 170 + rnd(i + seed) * 110 - 20;
    return line(`M${n(x)} ${wy}q14 -7 28 0t28 0`, c, 3.5, 'opacity=".7"');
  });
