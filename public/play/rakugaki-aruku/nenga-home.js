/*
 * トップページのいちばん上: いまの時刻の雪の道を、はがきをせおった子が歩いていく。
 * この端末の小屋（らくがきが、歩きだす）に、広場で練習した子がいれば、その子が歩く。
 */
import { creature } from './draw.js';
import { slim } from './nenga-code.js';
import { HERD } from './nenga-herd.js';
import { NEW_YEAR, lightAt, luck, paintRoad, parcel } from './nenga-road.js';
import { paintWaiting } from './nenga-waiting.js';
import { createWalker, paceOf } from './nenga-walk.js';
import { buildRig } from './rig.js';
import { FPS, geneLength } from './sim.js';

/** 小屋の子のうち、いちばん新しく、ちゃんと前へ歩く子。 */
export function ownPet(raw) {
  try {
    for (const p of (JSON.parse(raw ?? 'null')?.pets ?? []).toReversed()) {
      const strokes = slim(p.strokes);
      const rig = buildRig(strokes);
      const genes = ['stand:hiroba', 'far+stand:hiroba', 'far:hiroba'].map((k) => p.learned?.[k]?.g).find((g) => Array.isArray(g) && rig && g.length === geneLength(rig));
      if (genes && paceOf(rig, genes) > 15) return { name: String(p.name || '').slice(0, 10), strokes, genes };
    }
  } catch {
    /* 記録がなければ、羊が歩く */
  }
  return null;
}
/** up と town は、本人と町が地面からどれだけ離れているか（0〜1）。stuck は、足が雪にうまっている。since は、町が跳びはじめてからの秒で、年越しを待つ人がいるときだけ。 */
const FLAT = { up: 0, town: 0, stuck: 0, fire: 0, since: null };
const LEAP = 118;
const SPARKS = ['#ffe08a', '#ff8f7a', '#ffffff', '#9fd8ff'];
/** 年が変わった空の花火。t は、変わってからの秒。 */
function fireworks(c, w, low, t) {
  for (let i = 0; i < 80; i++) {
    const u = (t - 0.05 - i * 0.45 - luck(i, 90) * 0.4) / 2;
    if (u <= 0 || u >= 1) continue;
    const [x, y, r] = [w * (0.12 + 0.8 * luck(i, 91)), low * (0.1 + 0.3 * luck(i, 92)), Math.min(150, low * 0.42) * (0.6 + 0.5 * luck(i, 93)) * (1 - (1 - u) ** 5)];
    c.fillStyle = SPARKS[i % SPARKS.length];
    for (let k = 0; k < 44; k++) {
      const ring = k < 26 ? 1 : 0.55;
      const a = (k / (k < 26 ? 26 : 18)) * Math.PI * 2 + i;
      c.globalAlpha = (1 - u) ** 0.7;
      c.beginPath();
      c.arc(x + Math.cos(a) * r * ring, y + Math.sin(a) * r * ring + u * u * 26, 1.6 + 2.8 * (1 - u), 0, 7);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}
export function createRoadArt(canvas, { pet = null, day = 0, snow = false, sunrise = false, card = true, calm = false, room = () => Infinity, dense = 0, photo = false, now = Date.now, pose = () => FLAT } = {}) {
  const c = canvas.getContext('2d');
  const who = pet || HERD[day % HERD.length];
  const rig = buildRig(who.strokes);
  const walker = createWalker(rig, who.genes);
  // 昼も夜も、同じ所から始まる。家のならぶ所
  const from = 44500;
  let prints = [];
  let cam = null;
  let late = 0;
  for (let i = 0; i < 90; i++) step();
  function step() {
    walker.step();
    const s = walker.sim;
    s.touching.forEach((on, i) => {
      const x = from + walker.base - s.start + s.x[i];
      if (on && !prints.some((p) => Math.abs(p - x) < 16)) prints.push(x);
    });
    prints = prints.slice(-90);
  }
  /** dt 秒ぶん進めて、1まい描く。t は秒。room は、字のはじまる高さ（足をその上に置く）。 */
  return function frame(dt, t) {
    const { up, town, stuck, fire, since = null } = pose();
    late = stuck ? 0 : Math.min(4 / FPS, late + dt);
    while (!calm && late >= 1 / FPS) {
      step();
      late -= 1 / FPS;
    }
    const r = dense || Math.min(2, devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    const [pw, ph] = [Math.round(w * r), Math.round(h * r)];
    if (canvas.width !== pw || canvas.height !== ph) Object.assign(canvas, { width: pw, height: ph });
    const wide = w >= 900;
    const low = photo ? h * 0.8 : wide ? h * 0.52 : Math.min(h * 0.56, room() - 16);
    const scale = photo ? w / 760 : Math.min(w / (wide ? 1300 : 640), low / 400);
    const mid = w * (photo ? 0.6 : wide ? 0.74 : 0.5);
    const x = from + walker.at;
    cam = cam === null ? x : cam + (x - cam) * (1 - Math.exp(-dt * 5));
    c.setTransform(r, 0, 0, r, 0, 0);
    const hour = ((now() / 3600e3 + 9) % 24);
    const dawn = sunrise && hour > 5.8 && hour < 16.5;
    paintRoad(c, { at: cam, w, h, scale, low, mid, light: dawn ? NEW_YEAR : lightAt(now()), sun: dawn ? { x: wide ? 0.5 : 0.68, y: wide ? 0.72 : 0.5, r: 0.26, color: '#e0432b' } : null, marks: false, prints, t, lift: town * 74, peaks: wide ? 0.95 : 1, flakes: snow && !calm ? Math.min(1, w / 1100 + 0.15) : 0 });
    if (since !== null) {
      c.save();
      c.translate(mid, low);
      c.scale(scale, scale);
      paintWaiting(c, { at: cam, half: Math.max(mid, w - mid) / scale, light: lightAt(now()), since, t });
      c.restore();
    }
    if (fire) fireworks(c, w, low, fire);
    c.save();
    c.translate(mid, low);
    c.scale(scale, scale);
    // 足もとのかげ
    c.beginPath();
    c.ellipse(x - cam, 6, 92 - 34 * up, 11 - 4 * up, 0, 0, 7);
    c.fillStyle = 'rgba(40,50,90,0.2)';
    c.fill();
    c.translate(from + walker.base - walker.sim.start - cam, stuck * 20 - LEAP * up);
    creature(c, rig, walker.sim, { blink: t % 3.7 < 0.13 });
    // 1月8日からは、くばり終えて手ぶら
    if (card) parcel(c, rig, walker.sim);
    c.restore();
    if (!stuck) return;
    // 着地した所の雪が、足をかくす
    c.save();
    c.translate(mid + (x - cam) * scale, low);
    c.scale(scale, scale);
    c.fillStyle = (dawn ? NEW_YEAR : lightAt(now())).snow;
    c.beginPath();
    c.moveTo(-124, 34);
    for (let i = 0; i < 7; i++) c.quadraticCurveTo(-116 + i * 34, i % 2 ? -22 : -10, -90 + i * 34, 2 + (i % 2) * 5);
    c.lineTo(126, 34);
    c.fill();
    c.restore();
  };
}
/** 町ごと空中にいる1まい。ページにはらない紙にかく。 */
export function roadPhoto(w, h, options) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: w, height: h });
  const flat = { getContext: (kind) => canvas.getContext(kind), clientWidth: w, clientHeight: h, width: w, height: h };
  createRoadArt(flat, { ...options, calm: true, dense: 1, photo: true, now: () => Date.parse('2027-01-01T00:00+09:00'), pose: () => ({ up: 1, town: 1, stuck: 0, fire: 0, since: 0.6 }) })(0, 1);
  return canvas;
}
