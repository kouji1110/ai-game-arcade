/**
 * Paper, colours and scissors for the pictures of 運営の小屋 (/log/, HutRoom.astro), which are drawn when the site is built.
 * Nothing in that room is for show: there are as many notebooks as runs, as many slips as promises, as many sheets with a
 * red cross as mistakes, as many letters as answered voices and as many houses as works, and each looks like what became
 * of it. All of it has to hold a thousand and more (tests/hut.test.ts).
 */
export type Point = readonly [x: number, y: number];

/** The same number for the same thing, so that notebook 12 looks the same tomorrow. */
export function luck(seed: number): () => number {
  let a = (seed * 2_654_435_761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const n = (v: number) => String(Math.round(v * 10) / 10);
export const poly = (points: readonly Point[]) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}z`;

/** A sheet cut by hand: four corners, each off by up to `by`. */
export function sheet(x: number, y: number, w: number, h: number, by = 0, rnd: () => number = () => 0.5): string {
  const off = () => (rnd() - 0.5) * 2 * by;
  return poly([[x + off(), y + off()], [x + w + off(), y + off()], [x + w + off(), y + h + off()], [x + off(), y + h + off()]]);
}

export const fill = (d: string, colour: string, extra = '') => (d ? `<path d="${d}" fill="${colour}"${extra}/>` : '');

/** Turn points about (cx, cy) by `deg`. */
export function turn(points: readonly Point[], cx: number, cy: number, deg: number): Point[] {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return points.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c] as const);
}

export const C = {
  navy: '#20325c', deep: '#17244a', lit: '#2d4579', red: '#cf3f2b', green: '#2f7a5f', leaf: '#3d9a5b', blue: '#8fbcd6', sea: '#2f62c4',
  sand: '#ecd7ab', clay: '#d98f78', wood: '#a85d47', ink: '#1d1c2a', cream: '#fff3dc', shade: '#dcc9a4', yellow: '#ffe500',
} as const;

/** The first of the sizes that still leaves room for `more`: a shelf that is full by tomorrow is no shelf. */
export const roomFor = (count: number, sizes: readonly number[], more = 0) => sizes.find((s) => s >= count + more) ?? Math.ceil((count + more) / 500) * 500;
