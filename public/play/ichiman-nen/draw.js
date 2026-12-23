/* 生きものを描く。体の計算（sim.js）の節の場所から、かいた線そのものを曲げて描く。 */
export const INK = '#1d2430';
const LINE = 11;

/** hsl から rgb。 */
const rgb = ({ h, s, l }) => {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return [f(0), f(8), f(4)];
};
/** 遠くにいる子は、まわりの色（to: [r, g, b]）に、amount だけ近づける。 */
const fade = (from, { to, amount }) => `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * amount)).join(' ')})`;
const INK_RGB = [29, 36, 48];
export const css = ({ h, s, l }) => `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
/** 紙で使う10色。たまごや前の島が番号で持っているので、足すのは後ろだけ。 */
export const CRAYONS = [{ h: 215, s: 0.2, l: 0.2 }, { h: 8, s: 0.78, l: 0.54 }, { h: 212, s: 0.72, l: 0.52 }, { h: 44, s: 0.92, l: 0.52 }, { h: 146, s: 0.5, l: 0.42 }, { h: 26, s: 0.9, l: 0.56 }, { h: 190, s: 0.6, l: 0.62 }, { h: 268, s: 0.48, l: 0.56 }, { h: 340, s: 0.72, l: 0.72 }, { h: 24, s: 0.42, l: 0.36 }];

function place(k, sim) {
  const one = (q) => {
    const [ax, ay] = [sim.x[q.a], sim.y[q.a]];
    const [dx, dy] = [sim.x[q.b] - ax, sim.y[q.b] - ay];
    return [ax + dx * q.u - dy * q.v, ay + dy * q.u + dx * q.v];
  };
  const p = one(k);
  if (!k.o) return p;
  const r = one(k.o);
  return [p[0] + (r[0] - p[0]) * k.w, p[1] + (r[1] - p[1]) * k.w];
}
const onBody = (p, b) => {
  const [dx, dy] = [p[0] - b.x0, p[1] - b.y0];
  return [b.cx + dx * b.cos - dy * b.sin, b.cy + dx * b.sin + dy * b.cos];
};
export function smooth(c, pts, closed) {
  c.beginPath();
  if (closed) {
    const n = pts.length - (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 2 ? 1 : 0);
    c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2);
    c.closePath();
    return;
  }
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}
export function stroke(c, pts, color, closed, deco, wide = 1, ink = INK) {
  c.lineCap = c.lineJoin = 'round';
  smooth(c, pts, closed);
  if (closed) {
    c.fillStyle = color;
    c.fill();
    c.lineWidth = (deco ? 4 : 6) * wide;
    c.strokeStyle = ink;
  } else {
    c.lineWidth = (deco ? 7 : LINE) * wide;
    c.strokeStyle = color;
  }
  c.stroke();
}
function eyes(c, x, y, r, turn, blink, fang, ink = INK, white = '#fff') {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  if (fang) {
    // 口と、きば
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(r * 0.9, r * 2.5, r * 1.7, r * 0.8, 0, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    for (const dx of [-0.2, 1, 2.1]) {
      c.beginPath();
      c.moveTo((dx - 0.5) * r, r * 1.95);
      c.lineTo((dx + 0.45) * r, r * 1.95);
      c.lineTo(dx * r, r * 3.2);
      c.fill();
    }
  }
  for (const dx of [-r * 1.05, r * 1.05]) {
    c.beginPath();
    c.ellipse(dx, 0, r, blink ? r * 0.16 : r * 1.12, 0, 0, 7);
    c.fillStyle = blink ? ink : white;
    c.fill();
    c.lineWidth = Math.max(1.8, r * 0.26);
    c.strokeStyle = ink;
    c.stroke();
    if (blink) continue;
    c.beginPath();
    c.arc(dx + r * 0.3, r * 0.1, r * 0.48, 0, 7);
    c.fillStyle = ink;
    c.fill();
  }
  if (fang) {
    c.lineWidth = r * 0.55;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-r * 2, -r * 1.7);
    c.lineTo(-r * 0.2, -r * 0.95);
    c.moveTo(r * 2, -r * 1.7);
    c.lineTo(r * 0.2, -r * 0.95);
    c.stroke();
  }
  c.restore();
}
/** one: { strokes, rig, fang }。far: { to, amount } なら、遠くにいるように、うすく描く。halo の色で、まわりをふちどる（まわりと同じ色の子も見えるように）。 */
export function creature(c, one, sim, { blink = false, far = null, halo = '' } = {}) {
  const { rig, strokes } = one;
  const ink = far ? fade(INK_RGB, far) : INK;
  const pose = (s) => (s.skin ? s.skin.map((k) => place(k, sim)) : s.pts.map((p) => onBody(p, sim.bodies[s.group])));
  if (halo) for (const s of rig.ink) {
    c.lineCap = c.lineJoin = 'round';
    smooth(c, pose(s), s.closed);
    c.lineWidth = (s.closed ? 6 : LINE) * (strokes[s.c].w ?? 1) + 13;
    c.strokeStyle = halo;
    c.stroke();
  }
  const paint = (s) => stroke(c, pose(s), far ? fade(rgb(strokes[s.c]), far) : css(strokes[s.c]), s.closed, s.deco, strokes[s.c].w, ink);
  rig.ink.filter((s) => !s.closed && !s.deco).forEach(paint);
  rig.ink.filter((s) => s.closed && !s.deco).forEach(paint);
  rig.ink.filter((s) => s.deco).forEach(paint);
  if (!rig.eye) return;
  const e = rig.eye;
  const inBody = e.group !== undefined;
  const p = inBody ? onBody([e.x, e.y], sim.bodies[e.group]) : place(e, sim);
  eyes(c, p[0], p[1], Math.max(6, e.r), inBody ? Math.atan2(sim.bodies[e.group].sin, sim.bodies[e.group].cos) : 0, blink, one.fang > 0.35, ink, far ? fade([255, 255, 255], far) : '#fff');
}
