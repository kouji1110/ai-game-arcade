/* 庭を描く。使うのは字だけ。地面は、大きな「一」。 */
import { PAIRS, hueOf, recipeOf } from './kanji.js';

export const FACE = '"Kaisei Garden", "Hiragino Mincho ProN", "Yu Mincho", serif';
const mix = (a, b, t) => {
  const [p, q] = [a, b].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
const SKY = { day: '#c4e6e8', low: '#ffb38a', night: '#1b2350' };
const LAND = { day: '#8fc07a', low: '#c98a5a', night: '#131a3a' };
const INKS = {
  day: { ink: '#17151c', red: '#d4301c', green: '#17683f', blue: '#1b56b0', gold: '#a5620a' },
  night: { ink: '#f4ecd8', red: '#ff8463', green: '#7fdca0', blue: '#8fc2ff', gold: '#ffd65c' },
};
/** 空の色。light は 0（夜）〜1（昼）、そのあいだは、赤くなる。 */
export function sky(light) {
  const t = light < 0.5 ? light * 2 : 0;
  const pick = (c) => (light < 0.5 ? mix(c.night, c.low, t) : mix(c.low, c.day, (light - 0.5) * 2));
  return { sky: pick(SKY), land: pick(LAND), inks: light < 0.32 ? INKS.night : INKS.day };
}

/** 字のまわりに、空の色のふち。前とうしろの字が重なっても、1つずつ読める。 */
let rim = null;
function glyph(c, ch, u, color, sx = 1, sy = 1) {
  c.save();
  c.scale(sx, sy);
  c.fillStyle = color;
  c.font = `800 ${u}px ${FACE}`;
  if (rim) {
    c.strokeStyle = rim;
    c.lineWidth = u * 0.09;
    c.lineJoin = 'round';
    c.strokeText(ch, 0, u * 0.035);
  }
  c.fillText(ch, 0, u * 0.035);
  c.restore();
}
/** 部品の入る場所: [x, y, 横の縮み, 縦の縮み]。 */
const SLOTS = {
  L: [[-0.26, 0, 0.5, 1], [0.24, 0, 0.55, 1]],
  T: [[0, -0.26, 1, 0.5], [0, 0.25, 1, 0.52]],
  O: [[0, 0, 1, 1], [0, 0.1, 0.5, 0.5]],
  X: [[0, 0, 1, 1], [0, 0, 0.6, 0.6]],
  3: [[0, 0.25, 1, 0.5], [0, -0.25, 0.5, 0.5]],
};
const ease = (t) => 1 - (1 - t) ** 3;

function face(c, o, u, inks) {
  const s = u * o.size;
  if (o.fake) {
    // 字にならない組。いちど、字のふりをしてみる
    const k = Math.min(1, o.age / 0.18, Math.max(0, o.until) / 0.18);
    const shiver = Math.sin(o.age * 46) * s * 0.03;
    o.parts.forEach((p, i) => {
      const [x, y, sx, sy] = SLOTS[o.fake][i];
      c.save();
      c.translate(x * s * (2 - k) + shiver, y * s * (2 - k));
      glyph(c, p.ch[0], s, inks[hueOf(p.ch)], 1 + (sx - 1) * k, 1 + (sy - 1) * k);
      c.restore();
    });
    return;
  }
  if (PAIRS.has(o.ch)) {
    glyph(c, o.ch[0], s, inks[hueOf(o.ch)], 0.5, 0.8);
    c.translate(s * 0.5, 0);
    glyph(c, o.ch[0], s, inks[hueOf(o.ch)], 0.5, 0.8);
    return;
  }
  const r = recipeOf(o.ch);
  const t = Math.min(1, o.age / 0.42);
  if (r && o.parts && t < 1) {
    // 2つの字が、せまい所へ入って、1つになる
    const k = ease(t);
    r.how in SLOTS && [r.a, r.b].forEach((ch, i) => {
      const [x, y, sx, sy] = SLOTS[r.how][i];
      const side = r.how === 'T' || r.how === '3' ? 0 : i ? 1 : -1;
      c.save();
      c.globalAlpha *= 1 - Math.max(0, (t - 0.72) / 0.28);
      c.translate((x * k + side * 0.7 * (1 - k)) * s, (y * k + (side ? 0 : (i ? 0.7 : -0.7) * (1 - k))) * s);
      const small = ch.length > 1 ? 0.5 : 1;
      for (let n = 0; n < ch.length; n++) {
        c.save();
        c.translate(ch.length > 1 ? (n - 0.5) * s * 0.5 * (1 + (sx - 1) * k) : 0, 0);
        glyph(c, ch[n], s, inks[hueOf(ch)], (1 + (sx - 1) * k) * small, 1 + (sy - 1) * k);
        c.restore();
      }
      c.restore();
    });
    if (t < 0.72) return;
    c.globalAlpha *= (t - 0.72) / 0.28;
  }
  const pop = o.age < 0.62 && o.parts ? 1 + 0.16 * Math.sin(((o.age - 0.42) / 0.2) * Math.PI) * (o.age > 0.42 ? 1 : 0) : 1;
  glyph(c, o.ch, s, inks[hueOf(o.ch)], pop, pop);
}

/** 字ごとの、しぐさ。 */
function pose(c, o, g, u, calm) {
  if (o.held) return;
  if (Math.abs(o.lean) + Math.abs(o.reach) > 0.02) {
    // 組になる相手がそばにいる: 足もとはそのまま、そちらへ身をのりだす。上にいれば、のびあがる
    const eager = calm ? 1 : 1 + 0.28 * Math.sin(g.t * 6.5);
    const foot = o.size * u * 0.5;
    if (o.y < g.foot(o) - o.size) c.rotate(o.lean * 0.3 * eager);
    else {
      c.translate(o.lean * u * 0.1, foot);
      c.transform(1, 0, -o.lean * 0.36 * eager, 1 + o.reach * 0.16 * eager, 0, 0);
      c.translate(0, -foot);
    }
  }
  if (calm) return;
  if (o.blown != null) return c.rotate(Math.sin(g.t * 3.4) * 0.6); // 風にのって、ひらひら
  const t = g.t + o.seed;
  const { ch, way } = o;
  if (way === 'walk' && !o.rest) {
    const fast = 8 + Math.min(10, o.size * 2);
    c.translate(0, -Math.abs(Math.sin(t * fast * 0.5)) * u * 0.06);
    c.rotate(Math.sin(t * fast * 0.5) * 0.07 + o.dir * 0.04);
  } else if (way === 'fly') {
    c.rotate(o.vx * 0.12);
    c.scale(1, 0.86 + 0.14 * Math.sin(t * 16));
  } else if (way === 'hop') c.rotate(o.vy ? o.dir * 0.22 : Math.sin(t * 3) * 0.05);
  else if (way === 'wind' || ch === '凩' || ch === '嵐') c.transform(1, 0, -Math.max(-0.5, Math.min(0.5, (way === 'wind' ? o.vx : g.wind) * 0.14)), 1, 0, 0);
  else if ('火炎焱焚'.includes(ch)) {
    c.translate(0, o.size * u * 0.5);
    c.transform(1, 0, Math.sin(t * 9) * 0.09, 1 + Math.sin(t * 13) * 0.07, 0, 0);
    c.translate(0, -o.size * u * 0.5);
  } else if ('水泉淼泊'.includes(ch)) c.transform(1 + Math.sin(t * 2.4) * 0.04, 0, Math.sin(t * 1.9) * 0.07, 1 - Math.sin(t * 2.4) * 0.04, 0, 0);
  else if (ch === '休') {
    c.translate(0, o.size * u * 0.5);
    c.scale(1, 1 + Math.sin(t * 1.8) * 0.02);
    c.translate(0, -o.size * u * 0.5);
  } else if ('木林森杏李杜楓椿榎楸柊桂相杣竹'.includes(ch)) {
    c.translate(0, o.size * u * 0.5);
    c.transform(1, 0, -g.wind * 0.03 - Math.sin(t * 0.9) * 0.012, 1, 0, 0);
    c.translate(0, -o.size * u * 0.5);
  } else if (ch === '回') c.rotate(t * 1.4);
  else if ('轟驫犇'.includes(ch)) c.translate(Math.sin(t * 40) * u * 0.02, Math.cos(t * 37) * u * 0.02);
  else if (way === 'sky' || way === 'float' || way === 'rain') c.rotate(Math.sin(t * 0.8) * 0.03);
}

/** u は、1文字ぶんの画素。 */
export function paint(c, g, u, { calm = false, picked = null, pointer = null, wide = 0 } = {}) {
  const light = g.light();
  const { sky: air, land, inks } = sky(light);
  const [w, h] = [g.w * u, g.h * u];
  // wide: 庭より広い紙に描くとき（写真）、左右に足す幅
  c.fillStyle = air;
  c.fillRect(-wide, 0, w + wide * 2, h);
  if (g.flash) {
    c.fillStyle = `rgba(255,255,220,${g.flash * 0.8})`;
    c.fillRect(-wide, 0, w + wide * 2, h);
  }
  c.save();
  if (g.shake && !calm) c.translate(Math.sin(g.t * 60) * g.shake * u * 0.06, Math.cos(g.t * 53) * g.shake * u * 0.06);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const behind = g.things.filter((o) => ['sun', 'sky'].includes(o.way) && !o.held);
  const front = g.things.filter((o) => !behind.includes(o));
  const one = (o) => {
    c.save();
    c.translate(o.x * u, o.y * u);
    if (o === picked) {
      c.fillStyle = '#ffe500';
      c.beginPath();
      c.arc(0, 0, (o.size * 0.5 + 0.22) * u, 0, 7);
      c.fill();
    }
    if (o.held) c.scale(1.12, 1.12);
    pose(c, o, g, u, calm);
    face(c, o, u, o === picked ? INKS.day : inks);
    c.restore();
  };
  behind.forEach(one);
  // 地面: 色の面と、大きな「一」
  c.fillStyle = land;
  c.fillRect(-20 - wide, g.ground * u, w + 40 + wide * 2, h - g.ground * u + 40);
  c.save();
  c.translate(w / 2, g.ground * u + u * 0.03);
  glyph(c, '一', u * 0.62, inks.ink, ((w + wide * 2) / (u * 0.62)) * 1.04, 1);
  c.restore();
  // 上の段: うすい土と「一」
  for (const y of g.floors.slice(1)) {
    c.fillStyle = land;
    c.fillRect(-20 - wide, y * u, w + 40 + wide * 2, u * 0.2);
    c.save();
    c.translate(w / 2, y * u + u * 0.02);
    glyph(c, '一', u * 0.4, inks.ink, ((w + wide * 2) / (u * 0.4)) * 1.04, 1);
    c.restore();
  }
  rim = air;
  front.forEach((o) => {
    rim = o === picked ? '#ffe500' : air;
    one(o);
  });
  rim = null;
  c.fillStyle = inks.blue;
  c.font = `800 ${u * 0.3}px ${FACE}`;
  for (const d of g.drops) c.fillText('、', d.x * u, d.y * u);
  for (const n of g.notes) {
    c.globalAlpha = Math.min(1, n.life / (n.all * 0.4));
    c.fillStyle = inks.ink;
    c.font = `800 ${Math.max(14, n.size * u)}px ${FACE}`;
    c.fillText(n.text, Math.min(Math.max(n.x * u, u * 0.5), w - u * 0.5), n.y * u);
  }
  c.globalAlpha = 1;
  if (pointer) {
    // 持っている字の下に、くっつく相手
    c.strokeStyle = '#ffe500';
    c.lineWidth = u * 0.09;
    c.beginPath();
    c.arc(pointer.x * u, pointer.y * u, (pointer.size * 0.5 + 0.2) * u, 0, 7);
    c.stroke();
  }
  c.restore();
}

/** 手本: a の字のうすい写しを、指が b まで引っぱっていく。t は 0〜1 のくり返し。 */
export function teach(c, g, u, a, b, t) {
  const { inks } = sky(g.light());
  const ease2 = (v) => (v < 0.5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2);
  const k = ease2(Math.min(1, Math.max(0, (t - 0.12) / 0.6)));
  const fade = Math.min(1, t / 0.12, (1 - t) / 0.14);
  const s = u * a.size;
  const x = (a.x + (b.x - a.x) * k) * u;
  const y = (a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 0.7) * u;
  c.save();
  c.globalAlpha = 0.55 * fade;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.translate(x, y);
  glyph(c, a.ch, s, inks[hueOf(a.ch)]);
  c.globalAlpha = fade;
  // 指さす手: 下から、ひとさし指が字にふれている
  c.translate(u * 0.1, u * 0.16);
  c.rotate(-0.3);
  c.lineWidth = u * 0.06;
  c.lineJoin = 'round';
  c.strokeStyle = '#17151c';
  c.fillStyle = '#fffdf6';
  c.beginPath();
  c.moveTo(-u * 0.14, u * 0.62);
  c.lineTo(-u * 0.14, u * 0.14);
  c.arc(0, u * 0.14, u * 0.14, Math.PI, 0);
  c.lineTo(u * 0.14, u * 0.44);
  c.quadraticCurveTo(u * 0.62, u * 0.42, u * 0.62, u * 0.72);
  c.quadraticCurveTo(u * 0.62, u * 1.08, u * 0.44, u * 1.18);
  c.lineTo(-u * 0.12, u * 1.18);
  c.quadraticCurveTo(-u * 0.26, u * 0.98, -u * 0.46, u * 0.72);
  c.quadraticCurveTo(-u * 0.36, u * 0.52, -u * 0.14, u * 0.72);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}
