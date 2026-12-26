/**
 * 「カメが消える場所」: 右目だけで＋を見ていると、右へおよそ15.5度の所に、なにも見えない穴（盲点）がある。
 * 左目の穴は反対側の左にある。ここの座標と計算はみんな右目の形で持ち、左目は描くときに左右を裏返す（`mirror`）。
 * 橋の切れ目に、カメがぴったりはまっている。カメが穴に入ると、目は橋をつないで見せる。
 * 同じ紙の上で、その穴の形をはかる: 点を中から外へ、つぎに外から中へ動かし、見えた所と消えた所の平均を取る
 * （押すまでの遅れは、行きと帰りで逆向きに出るので、消える）。
 */
export const PLUS = { x: 90, y: 340 } as const;
export const HOLE = { x: 690, y: 385 } as const;
/** From the edge of the gap to its middle; the tortoise is a little smaller. */
export const GAP = 86;
export const BAND = 32;
/** Where the hole of a right eye is, and from that how far away the eye must be, in the units of the sheet. */
export const ANGLE = 15.5;
const rad = Math.PI / 180;
export const EYE = (HOLE.x - PLUS.x) / Math.tan(ANGLE * rad);

export const RAYS = 8;
export const SPEED = 85;
export const FAR = 300;
/** Out, then the same rays inwards; never a neighbour after its neighbour. */
export const ORDER: readonly { ray: number; way: 'out' | 'in' }[] = (['out', 'in'] as const).flatMap((way) => [0, 3, 6, 1, 4, 7, 2, 5].map((ray) => ({ ray, way })));
export const reach = (way: 'out' | 'in', t: number): number => (way === 'out' ? t * SPEED : FAR - t * SPEED);
/** The dot has gone its whole way. */
export const over = (way: 'out' | 'in', t: number): boolean => (way === 'out' ? reach(way, t) > FAR : reach(way, t) < 0);
export const place = (ray: number, r: number): [number, number] => [HOLE.x + Math.cos((ray / RAYS) * Math.PI * 2) * r, HOLE.y + Math.sin((ray / RAYS) * Math.PI * 2) * r];
/** Pressed before anything could be seen or gone: once more. */
export const tooSoon = (way: 'out' | 'in', r: number): boolean => (way === 'out' ? r < 22 : r > FAR - 22);

/** The edge on each ray: halfway between where the dot came out and where it went in. */
export const edges = (out: readonly number[], back: readonly number[]): number[] => out.map((r, i) => (r + back[i]!) / 2);
/**
 * Whether the presses tell of a hole at all. A finger is late by up to three quarters of a second, so the dot is always farther
 * out on its way out than on its way in; pressing without looking, or a head that moved, breaks that on several rays.
 */
export function believable(out: readonly number[], back: readonly number[]): boolean {
  const wrong = out.filter((r, i) => r - back[i]! < -30 || r - back[i]! > 1.5 * SPEED).length;
  const { wide, tall } = sizeOf(outline(edges(out, back)));
  // No hole is a perfect circle, and no finger is a clock.
  const even = Math.max(...out) - Math.min(...out) < 12;
  return !even && wrong <= 1 && wide > 2.5 && wide < 8.5 && tall > 3 && tall < 11;
}
/** A soft closed line through the eight places. */
export function outline(edge: readonly number[], fine = 12): [number, number][] {
  const n = edge.length;
  return Array.from({ length: n * fine }, (_, i) => {
    const at = i / fine;
    const [a, b, c, d] = [-1, 0, 1, 2].map((q) => edge[(Math.floor(at) + q + n) % n]!) as [number, number, number, number];
    const u = at % 1;
    const r = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
    return place((at / n) * RAYS, Math.max(4, r));
  });
}
export interface Size {
  /** Degrees. */
  wide: number;
  tall: number;
  /** Full moons side by side. */
  moons: number;
  /** Centimetres across, ten metres away. */
  at10m: number;
}
const MOON = 0.52;
export function sizeOf(line: readonly (readonly [number, number])[]): Size {
  const deg = (v: number) => Math.atan(v / EYE) / rad;
  const [xs, ys] = [line.map((p) => p[0] - PLUS.x), line.map((p) => p[1] - PLUS.y)];
  const wide = deg(Math.max(...xs)) - deg(Math.min(...xs));
  const tall = deg(Math.max(...ys)) - deg(Math.min(...ys));
  return { wide, tall, moons: Math.round(wide / MOON), at10m: Math.round(2 * 1000 * Math.tan((wide / 2) * rad)) };
}
/** One full moon on the sheet, at the hole. */
export const MOON_R = (Math.tan((ANGLE + MOON / 2) * rad) - Math.tan((ANGLE - MOON / 2) * rad)) * EYE / 2;

export type Eye = 'right' | 'left';
export const EYES = { right: { name: '右目', shut: '左目', other: 'left' }, left: { name: '左目', shut: '右目', other: 'right' } } as const;
/** A place across the sheet, as the eye in question has it. */
export const mirror = (eye: Eye, x: number): number => (eye === 'left' ? 1000 - x : x);
/** The room a closed line takes up on the sheet. */
export const areaOf = (line: readonly (readonly [number, number])[]): number =>
  Math.abs(line.reduce((s, [x, y], i) => s + x * line[(i + 1) % line.length]![1] - line[(i + 1) % line.length]![0] * y, 0)) / 2;
/** What the two measurements say side by side. A finger is no ruler: a small difference is called none. */
export function compare(right: readonly (readonly [number, number])[], left: readonly (readonly [number, number])[]): string {
  const [r, l] = [areaOf(right), areaOf(left)];
  const times = Math.max(r, l) / Math.min(r, l);
  if (times < 1.15) return '右目の穴と左目の穴は、ほとんど同じ広さに出ました。';
  const [big, small] = r > l ? ['右目', '左目'] : ['左目', '右目'];
  return `${big}の穴は、${small}の穴の約${times.toFixed(1)}倍の広さに出ました。`;
}

/** What fits into it, ten metres away. */
export const fits = (cm: number): string => (cm >= 170 ? 'ねころんだ大人が1人' : cm >= 95 ? 'ならんだ2人の顔' : cm >= 45 ? '人の顔と肩' : cm >= 22 ? '人の顔が1つ' : 'みかんが2つ');

type C = CanvasRenderingContext2D;
export const WATER = '#cfe7ec';
const INK = '#17211f';
export function plus(c: C) {
  c.fillStyle = INK;
  c.fillRect(PLUS.x - 24, PLUS.y - 5, 48, 10);
  c.fillRect(PLUS.x - 5, PLUS.y - 24, 10, 48);
}
/** 部長、真上から。頭は右 */
export function kame(c: C, x: number, y: number, t = 0) {
  c.save();
  c.translate(x, y);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = '#2a2118';
  c.lineWidth = 6;
  const blob = (px: number, py: number, a: number, b: number, turn: number, color: string) => {
    c.beginPath();
    c.ellipse(px, py, a, b, turn, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.stroke();
  };
  const swim = Math.sin(t * 3) * 0.25;
  for (const [px, py, a] of [[34, -56, -0.9], [34, 56, 0.9], [-40, -52, -2.2], [-40, 52, 2.2]] as const) blob(px, py, 24, 13, a + swim * Math.sign(py), '#a9b665');
  blob(-68, 0, 13, 6, 0, '#a9b665');
  blob(62, 0, 18, 17, 0, '#a9b665');
  blob(-6, 0, 58, 60, 0, '#8a5a34');
  c.lineWidth = 4;
  // The plates of the shell
  const six = (r: number) => Array.from({ length: 6 }, (_, i) => [-6 + Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r] as const);
  c.beginPath();
  for (const [px, py] of six(27)) c.lineTo(px, py);
  c.closePath();
  c.fillStyle = '#b8813f';
  c.fill();
  c.stroke();
  const [inner, outer] = [six(27), six(55)];
  c.beginPath();
  inner.forEach(([px, py], i) => {
    c.moveTo(px, py);
    c.lineTo(...outer[i]!);
  });
  c.stroke();
  c.fillStyle = '#2a2118';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(68, s * 8, 3.4, 0, 7);
    c.fill();
  }
  c.restore();
}
/** The bridge, cut in two. The knob never touches it. */
export function bridge(c: C) {
  for (const [from, to] of [[250, HOLE.x - GAP], [HOLE.x + GAP, 1000]] as const) {
    c.fillStyle = '#d6452f';
    c.fillRect(from, HOLE.y - BAND, to - from, BAND * 2);
    c.fillStyle = '#5c1710';
    for (const s of [-1, 1]) c.fillRect(from, HOLE.y + s * (BAND - 4) - 4, to - from, 8);
  }
}
/** 0: the tortoise fills the gap. 1: he has swum away, and the gap is there. */
export function ana(c: C, k: number, t: number) {
  c.fillStyle = WATER;
  c.fillRect(0, 0, 1000, 750);
  bridge(c);
  plus(c);
  const e = k * k * (3 - 2 * k);
  kame(c, HOLE.x + e * 40, HOLE.y - e * 235, k > 0.02 && k < 0.98 ? t : 0);
}
