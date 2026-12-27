/**
 * 「おじぎする煙突」: one picture of a bath-house chimney from below, hung twice. Side by side the right one seems to lean further out
 * (the leaning tower illusion). `street` is called twice with nothing but another left edge; the knob slides the right one over the left.
 */
type C = CanvasRenderingContext2D;
export const TOU = { w: 484, h: 726, gap: 8, x: 12, y: 12 };
/** Where the right picture hangs: beside the left one (0) or on top of it (1). */
export const rightAt = (k: number) => TOU.x + (TOU.w + TOU.gap) * (1 - k * k * (3 - 2 * k));

type P = readonly [number, number, number];
const PITCH = 0.86;
const [CP, SP] = [Math.cos(PITCH), Math.sin(PITCH)];
/** A point of the world (right, up, away; metres from the eye) on the picture. */
export function look([x, y, z]: P): [number, number] {
  const deep = z * CP + y * SP;
  const up = y * CP - z * SP;
  const f = 560;
  return [262 + (x / deep) * f, 520 - (up / deep) * f];
}
const face = (c: C, color: string, pts: P[]) => {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(...look(p)) : c.moveTo(...look(p))));
  c.closePath();
  c.fill();
};

const LETTERS = ['と', 'な', 'り', '湯'];
/** `lean`: how far the chimney really leans to its left, metres for each metre up. */
export function street(c: C, left: number, font: string, lean = 0) {
  c.save();
  c.translate(left, TOU.y);
  c.beginPath();
  c.rect(0, 0, TOU.w, TOU.h);
  c.clip();
  // A winter evening: straight up it is already dark.
  const sky = c.createLinearGradient(0, 0, 0, TOU.h);
  sky.addColorStop(0, '#24466f');
  sky.addColorStop(0.55, '#6f8fa8');
  sky.addColorStop(1, '#f0b27a');
  c.fillStyle = sky;
  c.fillRect(0, 0, TOU.w, TOU.h);

  // The chimney: a tapering pipe, light on its left, a band of brick at every third joint
  const [cx, cz] = [-4.6, 9.5];
  const TOP = 46;
  const r = (y: number) => 1.75 - (y / TOP) * 0.45;
  const N = 22;
  for (let i = 0; i < N; i++) {
    const [y0, y1] = [-1 + ((TOP + 1) * i) / N, -1 + ((TOP + 1) * (i + 1)) / N];
    for (let s = 0; s < 12; s++) {
      const [a, b] = [(Math.PI * s) / 12, (Math.PI * (s + 1.03)) / 12];
      const light = 0.5 + 0.5 * Math.cos((s + 0.5) * (Math.PI / 12) - 2.25);
      const red = i === N - 1 || i === N - 3;
      const base = red ? [186, 58, 40] : [224, 212, 190];
      const shade = 0.42 + 0.6 * light - (i % 2 ? 0.025 : 0);
      const at = (y: number, t: number): P => [cx - lean * y + Math.cos(t) * r(y), y, cz - Math.sin(t) * r(y)];
      face(c, `rgb(${base.map((v) => Math.round(Math.min(255, v * shade))).join(',')})`, [at(y0, a), at(y0, b), at(y1 + 0.04, b), at(y1 + 0.04, a)]);
    }
  }
  // Iron rungs up its right side
  c.strokeStyle = '#2b2622';
  for (let y = 0; y < TOP - 1; y += 1.1) {
    const at = (t: number): P => [cx - lean * y + Math.cos(t) * (r(y) + 0.1), y, cz - Math.sin(t) * (r(y) + 0.1)];
    const [p, q] = [look(at(0.62)), look(at(0.95))];
    c.lineWidth = Math.max(1.2, 60 / (cz * CP + y * SP) / 1.6);
    c.beginPath();
    c.moveTo(...p);
    c.lineTo(...q);
    c.stroke();
  }
  // Its name, one letter above the other, each lying on the pipe
  c.fillStyle = '#1b2a3a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  LETTERS.forEach((ch, i) => {
    const y = 24 - i * 4.4;
    const mid = 1.72;
    const on = (yy: number, dx: number): P => [cx - lean * yy + Math.cos(mid) * r(yy) + dx, yy, cz - Math.sin(mid) * r(yy)];
    const [o, right, up] = [look(on(y, 0)), look(on(y, 1)), look(on(y + 1, 0))];
    c.save();
    c.transform((right[0] - o[0]) / 100, (right[1] - o[1]) / 100, (o[0] - up[0]) / 50, (o[1] - up[1]) / 50, o[0], o[1]);
    c.font = `800 165px ${font}`;
    c.fillText(ch, 0, 0);
    c.restore();
  });
  // Smoke, straight off its mouth
  const mouth = look([cx - lean * TOP, TOP, cz]);
  c.fillStyle = 'rgba(255,240,222,.82)';
  c.beginPath();
  for (let i = 0; i < 9; i++) {
    const [x, y, r1] = [mouth[0] + 4 + i * 23, mouth[1] - 12 - i * 9 + Math.sin(i * 1.9) * 7, 15 + i * 4.4];
    c.moveTo(x + r1, y);
    c.arc(x, y, r1, 0, 7);
  }
  c.fill();

  // The bath-house at its foot: eaves seen from below, and a lit window
  const [bx0, bx1, bz] = [-9, 8, 6.4];
  face(c, '#3a2a24', [[bx0, -2, bz], [bx1, -2, bz], [bx1, 4.6, bz], [bx0, 4.6, bz]]);
  for (let i = 0; i < 4; i++) {
    const x = -4.3 + i * 2.5;
    face(c, '#ffd98a', [[x, 0.6, bz], [x + 1.9, 0.6, bz], [x + 1.9, 3.3, bz], [x, 3.3, bz]]);
    face(c, '#3a2a24', [[x + 0.9, 0.6, bz], [x + 1.02, 0.6, bz], [x + 1.02, 3.3, bz], [x + 0.9, 3.3, bz]]);
    face(c, '#3a2a24', [[x, 1.9, bz], [x + 1.9, 1.9, bz], [x + 1.9, 2.02, bz], [x, 2.02, bz]]);
  }
  face(c, '#1d1513', [[bx0, 4.6, bz], [bx1, 4.6, bz], [bx1, 4.45, bz - 1.5], [bx0, 4.45, bz - 1.5]]);
  for (let x = bx0; x < bx1; x += 0.55) face(c, '#57402f', [[x, 4.59, bz], [x + 0.2, 4.59, bz], [x + 0.2, 4.44, bz - 1.5], [x, 4.44, bz - 1.5]]);
  face(c, '#39485a', [[bx0, 4.45, bz - 1.5], [bx1, 4.45, bz - 1.5], [bx1, 4.85, bz - 1.5], [bx0, 4.85, bz - 1.5]]);
  c.restore();
}
