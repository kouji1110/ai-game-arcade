/*
 * 歩きながら、1万年ぶん姿が変わっていく1ぴき。はじめの画面と、サイトのトップで使う。
 * 作り話ではない: sample.js の家系は、島を本当に1万年まわして出てきた、ある子の先祖たち。
 * 自分の島がある人には、その島の先祖たち（game.js が ichiman-nen:mine にしまう）を、先に出す。
 */
import { INK, creature } from './draw.js';
import { bodyOf, gaitLength } from './genome.js';
import { SAMPLE } from './sample.js';
import { createSim } from './sim.js';

const AIR = new Set(['tani']);
/** この端末で、さいごに1万年をこえた島の先祖たち。なければ null。 */
async function myFamily() {
  try {
    const d = JSON.parse(localStorage.getItem('ichiman-nen:mine'));
    if (!Array.isArray(d?.line) || d.line.length < 2) return null;
    const { readEgg } = await import('./egg.js');
    const line = d.line.slice(0, 13).map(([gen, home, fang, code]) => ({ ...readEgg(`tamago=${code}`), gen: Number(gen), home: String(home), fang: Number(fang) || 0 }));
    return line.every((q) => q.strokes && q.gait && Number.isFinite(q.gen)) ? { line, name: String(d.name).slice(0, 10) } : null;
  } catch {
    return null;
  }
}
/** 描く関数を返す。(steps 計算を進める回数, dt 秒, time 秒)。onYear には、いまの年の言葉と、自分の島ならその子の名前が渡る。 */
export function createArt(canvas, { calm = false, ground = '#7dbb57', at: middle = 0.5, wideAt = middle, floorAt = 0.82, onYear = null } = {}) {
  let family = 0;
  let alone = false; // とどいたたまごだけを出しているとき
  let all = SAMPLE.map((list) => ({ line: list, name: '' }));
  let { line, name } = all[0];
  let last = line.length - 1;
  let [i, t, x, off, cx] = [0, 0, 0, 0, 0];
  let [sim, rig, air, midY, lifted] = [null, null, false, 0, 0];
  function set(n) {
    [i, t, off, cx] = [n, 0, x, 0];
    rig = bodyOf(line[n].strokes, !!line[n].face);
    sim = createSim(rig, line[n].gait || Array(gaitLength(rig)).fill(0), AIR.has(line[n].home) ? { y: () => 330, wind: 560, lift: 0, mu: 1 } : { y: () => 0, mu: 1 }, { warm: sim ? sim.t : 0 });
    air = AIR.has(line[n].home);
    midY = air ? sim.middle() : 0;
    onYear?.(yearOf(line[n].gen), name);
  }
  function start(k) {
    family = k % all.length;
    ({ line, name } = all[family]);
    last = line.length - 1;
    set(calm ? last : 0);
  }
  const yearOf = (gen) => (gen && gen % 100 === 0 ? `${gen / 100}万年後` : gen ? `${(gen * 100).toLocaleString('ja-JP')}年後` : 'はじめ');
  start(0);
  /** 自分の島の先祖を読む（島が増えたり、消えたりしたときに、もう一度）。 */
  const mine = async () => {
    const own = await myFamily();
    if (alone) return;
    const had = all.length > SAMPLE.length;
    if (!own && !had) return;
    all = [...(own ? [own] : []), ...SAMPLE.map((list) => ({ line: list, name: '' }))];
    start(0);
  };
  mine();
  const draw = (steps, dt, time) => {
    const r = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) Object.assign(canvas, { width: Math.round(w * r), height: Math.round(h * r) });
    const at = w > h && w > 560 ? wideAt : middle;
    const c = canvas.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0);
    if (!calm) {
      t += dt;
      if (last && t > (i === last ? 3 : i === 0 ? 1.8 : 0.85)) {
        if (i === last) start(family + 1);
        else set(i + 1);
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
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = "900 22px 'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
    const words = yearOf(line[i].gen);
    c.fillText(alone ? name : name ? `「${name}」${line[i].gen ? `の${words}` : ''}` : words, w * at, floor + Math.min(38, (h - floor) * 0.62), w * 0.86);
  };
  draw.mine = mine;
  /** この1ぴきだけを出す（とどいたたまご）。null で、もとにもどる。 */
  draw.only = (one, words) => {
    alone = !!one;
    all = one ? [{ line: [{ ...one, gen: 0, home: 'hara' }], name: words }] : SAMPLE.map((list) => ({ line: list, name: '' }));
    start(0);
    if (!one) mine();
  };
  return draw;
}
