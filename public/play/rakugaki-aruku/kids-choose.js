/* どこへ いく？ の、大きな2枚の絵。 */
import { daruma, flakes, mountain, sky, tree } from './kids-snow.js';
import { line, put, sea } from './kids-town.js';

/** 絵の中の 1 が 1cm。(0,0) が、まん中の地面 */
const SCENE = {
  umi(g, v, t) {
    g.fillStyle = '#cfeaf6';
    g.fillRect(v.x0, v.top, v.x1 - v.x0, v.foot - v.top);
    put(g, 'hi', v.x0 + (v.x1 - v.x0) * 0.82, v.top + 90, 0.7);
    put(g, 'kumo', 60, v.top + 80, 0.6);
    g.save();
    g.translate(-2000, -26);
    sea(g, { ...v, x0: v.x0 + 2000, x1: v.x1 + 2000, foot: v.foot + 26 }, t);
    g.restore();
    put(g, 'kujira', -10, 38, 1.05);
    g.save();
    g.translate(-2000, 46);
    sea(g, { ...v, x0: v.x0 + 2000, x1: v.x1 + 2000, foot: v.foot - 46 }, -t);
    g.restore();
  },
  yuki(g, v, t) {
    sky(g, { ...v, x0: v.x0, x1: v.x1 }, t);
    mountain(g, 30, 40, 0.62);
    g.fillStyle = '#fdfeff';
    g.fillRect(v.x0, 30, v.x1 - v.x0, v.foot - 30);
    line(g, `M${v.x0} 30Q0 10 ${v.x1} 36`, '#9dbcdc', 6);
    tree(g, -235, 46, 0.8);
    tree(g, 245, 56, 0.65);
    daruma(g, -105, 68, 0.75, 0.5);
    g.save();
    g.translate(75, 62);
    g.rotate(0.12);
    line(g, 'M-92 0h160q34 0 30 -34', '#1d1b22', 12);
    line(g, 'M-90 -30H72', '#1d1b22', 30);
    line(g, 'M-90 -30H72', '#e5482f', 20);
    line(g, 'M-60 -4v-20M40 -4v-20', '#1d1b22', 10);
    g.restore();
    flakes(g, v, t, 26);
  },
};
export function card(cv, to, t) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [cv.clientWidth, cv.clientHeight];
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const g = cv.getContext('2d');
  // 高さ 340 ぶん、または幅 520 ぶんが入る大きさ
  const u = Math.min(h / 340, w / 440);
  const gy = h * 0.72;
  g.setTransform(dpr * u, 0, 0, dpr * u, (w / 2) * dpr, gy * dpr);
  SCENE[to](g, { x0: -w / 2 / u, x1: w / 2 / u, top: -gy / u, foot: (h - gy) / u }, t);
}
