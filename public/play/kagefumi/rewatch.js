/* いちばん遠くでふんだ瞬間を、ゆっくり もう一度見せる。絵は draw.js のまま、二人のまわりを大きくうつす */
import { FLAT, at, field, paint } from './draw.js';
import { steppedOn } from './logic.js';
import { metres, momentAt, viewOf } from './replay.js';

const INK = '#221c4c';
const CREAM = '#fff6dc';
const HEAD = 36; // 上の見出しの高さ
const FOOT = 56; // 下の「もう一度見る」の高さ

/** 持ち主の足もと、ふんだ人の走ってくる道、二人の頭が入る見え方。 */
function camera(day, people, W, full) {
  const H = full - HEAD - FOOT; // 見出しとボタンの下に かくれないように
  const xs = people.map((p) => p.x);
  const ys = people.flatMap((p) => [-p.y * FLAT, -p.y * FLAT - p.tall * 1.4] /* 人は、足もとから背の 1.4倍ほど上まで かく */);
  const [l, r, t, b] = [Math.min(...xs) - 1.3, Math.max(...xs) + 1.3, Math.min(...ys) - 1.1, Math.max(...ys) + 1.1];
  const s = Math.min(W / (r - l), H / (b - t), W / 6, H / 4, 80);
  // できるだけ広場の中をうつす（広場より広く見えるときは、まん中のまま）
  const keep = (mid, half, lo, hi) => (hi - lo > half * 2 ? Math.max(lo + half, Math.min(hi - half, mid)) : mid);
  const x = keep((l + r) / 2, W / s / 2, -0.8, day.w + 0.8);
  const y = keep((t + b) / 2, H / s / 2, -(day.h + (day.sky ?? 0)) * FLAT - 1.2, 0.8);
  return { W, H: full, s, ox: W / 2 - x * s, oy: HEAD + H / 2 - y * s };
}

export function rewatcher(root) {
  const cv = root.querySelector('canvas');
  const c = cv.getContext('2d');
  const again = root.querySelector('button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let shot = null; // { g, clip, px, seed, owner, hit, v, ground }
  let sec = 0;
  let drawn = false;

  function frameUp() {
    const W = cv.clientWidth;
    const H = cv.clientHeight;
    if (!W || !H) return false;
    if (shot.v?.W === W && shot.v.H === H) return true;
    cv.width = Math.round(W * shot.px);
    cv.height = Math.round(H * shot.px);
    const { clip, owner, step } = shot;
    const came = clip.frames.slice(0, clip.step).map((q) => ({ ...step.all[0], ...q.all[0] }));
    shot.v = camera(shot.g.day, [owner, step.all[0], ...came], W, H);
    shot.ground = field(shot.g.day, shot.v, shot.px, shot.seed);
    drawn = false;
    return true;
  }
  /** 影にそって、足もとから、ふんだ足まで。 */
  function ruler(k) {
    const { v, owner, hit } = shot;
    const [x0, y0] = at(v, owner.x, owner.y);
    const [x1, y1] = at(v, owner.x + hit.s.dx * hit.along * k, owner.y + hit.s.dy * hit.along * k);
    const long = Math.hypot(x1 - x0, y1 - y0) || 1;
    let [nx, ny] = [(y0 - y1) / long, (x1 - x0) / long];
    if (ny < 0) [nx, ny] = [-nx, -ny]; // 人は足もとより上に立つので、数字は線の下がわに
    c.lineCap = 'round';
    for (const [col, w] of [[INK, 9], [CREAM, 4]]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      for (const [x, y] of [[x0, y0], [x1, y1]]) {
        c.moveTo(x - nx * 9, y - ny * 9);
        c.lineTo(x + nx * 9, y + ny * 9);
      }
      c.stroke();
    }
    if (k < 1) return;
    const size = Math.max(26, Math.min(48, v.H * 0.11));
    const text = `${metres(shot.clip.far)}m`;
    c.font = `400 ${size}px 'Kage', sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const half = c.measureText(text).width / 2;
    const off = size * 0.6 + Math.abs(nx) * half;
    const x = Math.max(half + 8, Math.min(v.W - half - 8, (x0 + x1) / 2 + nx * off));
    const y = Math.max(HEAD + size / 2, Math.min(v.H - FOOT - size / 2, (y0 + y1) / 2 + ny * off));
    c.strokeStyle = INK;
    c.lineWidth = size * 0.28;
    c.strokeText(text, x, y);
    c.fillStyle = '#ffe100';
    c.fillText(text, x, y);
  }
  function draw() {
    const { g, clip, px, v, ground } = shot;
    const m = momentAt(clip, sec);
    const view = viewOf(g, clip.frames[m.a], clip.frames[m.b], m.k);
    c.setTransform(px, 0, 0, px, 0, 0);
    paint(c, view, v, ground, { t: view.t, px, rim: clip.to });
    if (m.line) ruler(m.line);
    again.hidden = calm.matches || !m.done;
    drawn = m.done;
  }
  again.onclick = () => {
    sec = 0;
    drawn = false;
    again.hidden = true;
  };
  return {
    get on() {
      return !!shot;
    },
    start(g, clip, px, seed) {
      const step = viewOf(g, clip.frames[clip.step]);
      const owner = step.all[clip.to];
      const hit = steppedOn(step, step.all[0], owner);
      if (!hit) return;
      shot = { g, clip, px, seed, step, owner, hit };
      sec = calm.matches ? 1e9 : 0;
      drawn = false;
      again.hidden = true;
      root.hidden = false;
      cv.setAttribute('aria-label', `あなたがふんだ影。足もとから${metres(clip.far)}m先`);
    },
    frame(dt) {
      if (!frameUp() || drawn) return;
      sec += dt;
      draw();
    },
    stop() {
      shot = null;
      root.hidden = true;
    },
  };
}
