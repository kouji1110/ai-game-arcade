/* らくがきと道を描く。体の計算（sim.js）の節の場所から、かいた線そのものを曲げて描く。 */
export const INKS = ['#1d1b22', '#e5482f', '#2f6fde', '#f2b705', '#2f9e5b', '#ef8a2b', '#6cc3d5', '#8a63c9', '#ee93b0', '#80502f', '#fdf8ea']; // 記録が番号で持っているので、足すのは後ろだけ
const LINE = 11;

/** 節の場所から、絵の点の場所を出す。 */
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
    const n = pts.length;
    c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2);
    c.closePath();
    return;
  }
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}
export function stroke(c, pts, color, closed, deco, ghost, wide = 1) {
  c.lineCap = c.lineJoin = 'round';
  smooth(c, pts, closed);
  if (closed) {
    c.fillStyle = ghost || color;
    c.fill();
    c.lineWidth = (deco ? 3 : 6) * wide;
    c.strokeStyle = ghost || (color === INKS[0] ? color : INKS[0]);
  } else {
    c.lineWidth = (deco ? 6 : LINE) * wide;
    c.strokeStyle = ghost || color;
  }
  c.stroke();
}
/** かいたとおりに: 閉じた形も、ぬりつぶさない（こどもの「えが あるくよ」）。 */
export function drawn(c, pts, color, closed) {
  c.lineCap = c.lineJoin = 'round';
  smooth(c, pts, closed);
  if (closed) {
    c.fillStyle = '#fcfbf6';
    c.fill();
  }
  c.lineWidth = LINE;
  c.strokeStyle = color;
  c.stroke();
}
export function eyes(c, x, y, r, turn = 0, blink = false) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  for (const dx of [-r * 1.05, r * 1.05]) {
    c.beginPath();
    c.ellipse(dx, 0, r, blink ? r * 0.16 : r * 1.12, 0, 0, 7);
    c.fillStyle = blink ? INKS[0] : '#fff';
    c.fill();
    c.lineWidth = Math.max(1.6, r * 0.26);
    c.strokeStyle = INKS[0];
    c.stroke();
    if (blink) continue;
    c.beginPath();
    c.arc(dx + r * 0.3, r * 0.1, r * 0.48, 0, 7);
    c.fillStyle = INKS[0];
    c.fill();
  }
  c.restore();
}
/** ghost: 1色のかげで描く（いっしょに練習している、ほかの自分）。 */
export function creature(c, rig, sim, { ghost = '', blink = false, as = stroke } = {}) {
  const paint = (s) => as(c, s.skin ? s.skin.map((k) => place(k, sim)) : s.pts.map((p) => onBody(p, sim.bodies[s.group])), INKS[s.c] || INKS[0], s.closed, s.deco, ghost, s.w);
  // 足がうしろ、体が前、顔はいちばん前
  rig.ink.filter((s) => !s.closed && !s.deco).forEach(paint);
  rig.ink.filter((s) => s.closed && !s.deco).forEach(paint);
  if (ghost) return;
  rig.ink.filter((s) => s.deco).forEach(paint);
  if (rig.eye) {
    const e = rig.eye;
    const p = e.group === undefined ? place(e, sim) : onBody([e.x, e.y], sim.bodies[e.group]);
    const turn = e.group === undefined ? 0 : 0;
    eyes(c, p[0], p[1], e.r, e.group === undefined ? turn : Math.atan2(sim.bodies[e.group].sin, sim.bodies[e.group].cos), blink);
  }
}
/** 道。view: { x0, x1 } の見える範囲（100 で 1m）、bottom は下の端。 */
export function road(c, course, view, bottom, colors, best = 0, { each = 1, size = 22, drop = 34 } = {}) {
  const step = Math.max(4, (view.x1 - view.x0) / 260);
  c.beginPath();
  c.moveTo(view.x0, bottom);
  for (let x = view.x0; x <= view.x1 + step; x += step) c.lineTo(x, course.y(x));
  c.lineTo(view.x1 + step, bottom);
  c.closePath();
  c.fillStyle = colors.ground;
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'top';
  c.font = `800 ${size}px 'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif`;
  for (let m = Math.max(0, Math.ceil(view.x0 / 100)); m * 100 <= view.x1; m++) {
    if (m % each) continue;
    const g = course.y(m * 100);
    c.fillStyle = colors.mark;
    c.fillRect(m * 100 - 2, g + 8, 4, m % 2 && each === 1 ? 12 : 20);
    if (each > 1 || m % 2 === 0) c.fillText(`${m}m`, m * 100, g + drop);
  }
  if (best > 0) flag(c, best * 100, course.y(best * 100), '#ffe500');
}
export function flag(c, x, y, color, label = '') {
  c.strokeStyle = INKS[0];
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - 96);
  c.stroke();
  c.beginPath();
  c.moveTo(x, y - 96);
  c.lineTo(x + 52, y - 78);
  c.lineTo(x, y - 58);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.stroke();
  if (label) {
    c.fillStyle = INKS[0];
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.font = "800 26px 'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
    c.fillText(label, x, y - 104);
  }
}
