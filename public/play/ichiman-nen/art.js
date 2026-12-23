/*
 * 歩きながら、1万年ぶん姿が変わっていく1ぴき。はじめの画面と、サイトのトップで使う。
 * 作り話ではない: sample.js の家系は、島を本当に1万年まわして出てきた、ある子の先祖たち。
 */
import { creature } from './draw.js';
import { bodyOf } from './genome.js';
import { SAMPLE } from './sample.js';
import { createSim } from './sim.js';

const AIR = new Set(['tani']);
/** 描く関数を返す。(steps 計算を進める回数, dt 秒, time 秒)。onYear には、いまの年の言葉が渡る。 */
export function createArt(canvas, { calm = false, ground = '#7dbb57', at: middle = 0.5, wideAt = middle, floorAt = 0.82, onYear = null } = {}) {
  let family = 0;
  let line = SAMPLE[0];
  const last = SAMPLE[0].length - 1;
  let [i, t, x, off, cx] = [0, 0, 0, 0, 0];
  let [sim, rig, air, midY, lifted] = [null, null, false, 0, 0];
  function set(n) {
    [i, t, off, cx] = [n, 0, x, 0];
    rig = bodyOf(line[n].strokes, false);
    sim = createSim(rig, line[n].gait, AIR.has(line[n].home) ? { y: () => 330, wind: 560, lift: 0, mu: 1 } : { y: () => 0, mu: 1 }, { warm: sim ? sim.t : 0 });
    air = AIR.has(line[n].home);
    midY = air ? sim.middle() : 0;
    onYear?.(yearOf(line[n].gen));
  }
  const yearOf = (gen) => (gen >= 100 ? '1万年後' : gen ? `${(gen * 100).toLocaleString('ja-JP')}年後` : 'はじめ');
  set(calm ? last : 0);
  return (steps, dt, time) => {
    const r = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) Object.assign(canvas, { width: Math.round(w * r), height: Math.round(h * r) });
    const at = w > h && w > 560 ? wideAt : middle;
    const c = canvas.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0);
    if (!calm) {
      t += dt;
      if (t > (i === last ? 3 : i === 0 ? 1.8 : 0.85)) {
        if (i === last) line = SAMPLE[(family = (family + 1) % SAMPLE.length)];
        set(i === last ? 0 : i + 1);
      }
      for (let n = 0; n < steps; n++) sim.step();
    }
    cx += (sim.center() - cx) * 0.22;
    if (air) midY += (sim.middle() - midY) * 0.1;
    lifted += ((air ? 1 : 0) - lifted) * Math.min(1, dt * 5);
    x = off + cx;
    c.clearRect(0, 0, w, h);
    const floor = h * floorAt;
    const k = Math.min((floor - 24) / 310, w / 420);
    c.fillStyle = ground;
    c.fillRect(0, floor, w, h);
    c.fillStyle = 'rgb(29 36 48 / 16%)';
    const gap = 130 * k;
    const shift = (((x * k) % gap) + gap) % gap;
    for (let n = -1; n < w / gap + 1; n++) c.fillRect(n * gap - shift, floor + 12, gap * 0.4, 7);
    c.save();
    if (lifted > 0.02) {
      // 谷の子は、下からの風にのっている
      c.strokeStyle = `rgb(255 255 255 / ${0.8 * lifted})`;
      c.lineWidth = 5;
      c.lineCap = 'round';
      for (let n = 0; n < 9; n++) {
        const sy = floor - 20 - ((time * 170 + n * 97) % (floor + 20));
        const sx = w * at + (((n * 73) % 11) / 11 - 0.45) * 380 * k;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx + 2, sy - 26);
        c.stroke();
      }
    }
    c.translate(w * at, floor - 165 * k * lifted);
    c.scale(k, k);
    c.translate(-cx, air ? -midY : 0);
    creature(c, { rig, strokes: line[i].strokes, fang: line[i].fang }, sim, { blink: (time * 0.9) % 4.2 < 0.13 });
    c.restore();
    if (onYear) return;
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = "900 22px 'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
    c.fillText(yearOf(line[i].gen), w * at, floor + Math.min(38, (h - floor) * 0.62));
  };
}
