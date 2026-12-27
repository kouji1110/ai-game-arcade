/* 部屋の絵。上から見た昼さがりの和室を、2色刷りのように、線と色を少しずらして描く。計算はしない。 */
import { ARM, caught, H, KINDS, LAP, LEAN, SEAT, W, catOf, find, reach, stirNow } from './logic.js';

export const INK = '#2b2230';
const SKIN = '#f6c9a4';
const KNIT = '#e4572e';
const CAT = '#3a3645';
const CAT_LIGHT = '#8d879b';
const TAU = Math.PI * 2;

/** Colour first, a little beside its line. */
function shape(c, path, fill, line = INK, w = 2.2, off = 1.6) {
  if (fill) {
    c.save();
    c.translate(off, off);
    c.fillStyle = fill;
    c.fill(path);
    c.restore();
  }
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = w;
    c.lineJoin = c.lineCap = 'round';
    c.stroke(path);
  }
}
const P = (d) => new Path2D(d);
const round = (x, y, w, h, r) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
const disc = (x, y, r, ry = r) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, 0, 0, TAU);
  return p;
};
const stroke = (c, d, col, w) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(typeof d === 'string' ? P(d) : d);
};
const luck = (seed) => {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
};

/** Boards of the corridor all round, then the mats. Painted once for a window. */
export function floor(c, x0, y0, x1, y1) {
  const r = luck(77);
  c.fillStyle = '#b9794a';
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let x = Math.floor(x0 / 46) * 46; x < x1; x += 46) {
    c.fillStyle = ['#bf8050', '#b57445', '#c48957'][Math.floor(r() * 3)];
    c.fillRect(x, y0, 45, y1 - y0);
    c.fillStyle = '#8c5432';
    c.fillRect(x + 44.4, y0, 1.6, y1 - y0);
    for (let i = 0; i < 4; i++) stroke(c, `M${x + 6 + r() * 32} ${y0 + r() * (y1 - y0)}q3 40 0 ${70 + r() * 60}`, 'rgba(110,62,34,.35)', 1.2);
  }
  c.fillStyle = 'rgba(43,34,48,.3)';
  c.fillRect(-4, -4, W + 16, H + 18);
  // Four mats and a half one's worth, laid round.
  const mats = [[0, 0, W / 2, H / 2, 1], [W / 2, 0, W / 2, H / 2, 0], [0, H / 2, W / 2, H / 2 + 6, 0], [W / 2, H / 2, W / 2, H / 2 + 6, 1]];
  for (const [x, y, w, h, way] of mats) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = way ? '#d9cc92' : '#d2c487';
    c.fillRect(x, y, w, h);
    c.strokeStyle = way ? 'rgba(148,134,72,.3)' : 'rgba(148,134,72,.36)';
    c.lineWidth = 0.9;
    c.beginPath();
    for (let k = 0; k < h; k += 3.4) {
      c.moveTo(x, y + k);
      c.lineTo(x + w, y + k + (r() - 0.5) * 0.8);
    }
    c.stroke();
    for (let i = 0; i < 26; i++) stroke(c, `M${x + r() * w} ${y + r() * h}h${8 + r() * 22}`, 'rgba(120,104,50,.35)', 1.1);
    c.fillStyle = '#35564e';
    c.fillRect(x, y, 7, h);
    c.fillRect(x + w - 7, y, 7, h);
    c.fillStyle = '#d7b45a';
    for (let k = 6; k < h; k += 15) {
      c.fillRect(x + 2.4, y + k, 2.4, 5);
      c.fillRect(x + w - 4.8, y + k, 2.4, 5);
    }
    c.restore();
  }
  stroke(c, round(0, 0, W, H + 6, 1), INK, 3);
}
/** The light of the window, lower and redder as the afternoon goes. */
export function sun(c, sky) {
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H + 6);
  c.clip();
  if (sky < 0.95) {
    c.globalAlpha = 0.26 * (1 - sky * 0.6);
    c.fillStyle = sky < 0.4 ? '#fff3b8' : '#ffb45e';
    const d = 40 + sky * 190;
    for (const k of [0, 1]) {
      const y = 60 + k * 128 + sky * 60;
      c.fill(P(`M${W} ${y}L${W} ${y + 104}L${W - 110 - d} ${y + 104 + d * 0.5}L${W - 110 - d} ${y + d * 0.5}Z`));
    }
  }
  c.restore();
}
export function dusk(c, sky, x0, y0, x1, y1) {
  if (sky <= 0.3) return;
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = sky > 0.9 ? '#c6b6d8' : `rgba(255,${Math.round(214 - sky * 40)},${Math.round(178 - sky * 60)},${((sky - 0.3) * 0.75).toFixed(2)})`;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.restore();
}

/* ---- things, each round its own middle ---- */
const DRAW = {
  mikan(c) {
    shape(c, disc(0, 0, 11, 10.4), '#ff9a1f');
    stroke(c, 'M-3-3.500l3 2.500 3-3M0-1v-3', '#3f7a3a', 2.4);
    stroke(c, 'M5 4q-2 3-6 3', '#ffd08a', 1.6);
  },
  remote(c) {
    shape(c, round(-7.5, -17, 15, 34, 5), '#4d5a72');
    shape(c, disc(0, -11, 2.6), '#ff5a4a', null, 0, 0);
    c.fillStyle = '#fff4dc';
    for (let i = 0; i < 9; i++) c.fillRect(-4.8 + (i % 3) * 3.8, -5 + Math.floor(i / 3) * 5, 2.4, 2.8);
  },
  switch(c, q, g) {
    shape(c, round(-10, -13, 20, 26, 9), '#ffffff');
    const on = g.things.some((r) => r.k === 'robo' && r.on);
    shape(c, disc(0, -2, 6.4), on ? '#ff5a4a' : '#37a56b', INK, 1.8, 0.6);
    stroke(c, 'M-4 8h8', INK, 1.6);
  },
  phone(c, q, g) {
    const ring = g.stage.id === 'phone' && !g.over;
    if (ring) c.rotate(Math.sin(g.t * 60) * 0.05 * (g.t % 1.6 < 0.9 ? 1 : 0));
    shape(c, round(-9.5, -18, 19, 36, 4), '#23232b');
    shape(c, round(-7, -14, 14, 27, 1.5), ring ? '#7fe0b0' : '#5a6b86', null, 0, 0);
    if (ring) {
      stroke(c, 'M-3-3a6 6 0 0 0 6 6', '#12402c', 2.6);
      if (g.t % 1.6 < 0.9) stroke(c, 'M-17-12q-5 12 0 24M17-12q5 12 0 24', INK, 1.8);
    }
  },
  tea(c, q) {
    shape(c, disc(0, 0, 12.5), '#4a78a8');
    shape(c, disc(0, 0, 9.4), '#e8e2c8', INK, 1.4, 0);
    const k = 3.6 + 5 * (q.water ?? 1);
    shape(c, disc(0, 0, k), '#8fae4a', null, 0, 0);
    stroke(c, `M${-k * 0.45} ${-k * 0.4}q${k * 0.3} ${-k * 0.3} ${k * 0.7} ${-k * 0.1}`, '#d6e59c', 1.5);
  },
  can(c) {
    shape(c, disc(0, 0, 12), '#c9d2d8');
    shape(c, disc(0, 0, 8.8), '#aab6bf', INK, 1.4, 0);
    shape(c, P('M-3.500-5.500q3.500-3 7 0q0 5-3.500 5.500q-3.500-.5-3.500-5.500Z'), INK, null, 0, 0);
    stroke(c, disc(0, 3.4, 2.4, 3), INK, 1.4);
  },
  suzu(c) {
    shape(c, disc(0, 0, 9), '#ffd23a');
    stroke(c, 'M-6 2h12M0 2v4', INK, 1.8);
    stroke(c, 'M0-9c-7-7-12 1-4 2M0-9c7-7 12 1 4 2', '#d3302f', 2.6);
  },
  hon(c, q) {
    const f = { hon: '#d3402f', hon2: '#2f6f9f', hon3: '#e0a92e' }[q.id] ?? '#d3402f';
    shape(c, round(-12, -16, 24, 32, 2), f);
    stroke(c, 'M-8.500-16v32', INK, 1.4);
    shape(c, round(-4, -10, 11, 9, 1), '#fff4dc', INK, 1.2, 0);
    stroke(c, 'M-1-7h5M-1-4.500h5', INK, 1);
  },
  kan(c) {
    shape(c, disc(0, 0, 18), '#2f6aa8');
    stroke(c, disc(0, 0, 14), '#ffe9b0', 2);
    c.fillStyle = '#f1b763';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - 1.57;
      c.beginPath();
      c.arc(Math.cos(a) * 7.4, Math.sin(a) * 7.4, 3.5, 0, TAU);
      c.fill();
    }
    shape(c, disc(0, 0, 3), '#c23a2e', null, 0, 0);
  },
  kabin(c, q, g) {
    if (g.why === 'fall') {
      shape(c, disc(6, 8, 34, 22), 'rgba(120,180,214,.75)', null);
      c.rotate(1.2);
    }
    shape(c, disc(0, 0, 14), '#f7f3ea');
    stroke(c, disc(0, 0, 10.5), '#3d6fae', 2);
    shape(c, disc(0, 0, 6), '#2f4a63', INK, 1.4, 0);
    stroke(c, 'M0 0q-8-10-19-10M0 0q3-12-3-21M0 0q10-6 18-15', '#4b7d44', 2);
    for (const [x, y] of [[-19, -10], [-3, -21], [18, -15]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        shape(c, disc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3), '#ffb3c4', INK, 0.9, 0);
      }
      shape(c, disc(x, y, 2), '#ffd23a', null, 0, 0);
    }
  },
  hako(c) {
    shape(c, round(-22, -20, 44, 40, 3), '#c99254');
    shape(c, round(-18, -16, 36, 32, 2), '#7d5430', INK, 1.4, 0);
    shape(c, disc(-7, -4, 8), '#ffd23a', INK, 1.4, 0);
    shape(c, round(1, -12, 13, 13, 1), '#3f9a8a', INK, 1.4, 0);
    shape(c, P('M-2 13L6 1 14 13Z'), '#e4572e', INK, 1.4, 0);
  },
  robo(c, q, g) {
    shape(c, disc(0, 0, 27), '#eef0f2');
    stroke(c, disc(0, 0, 22), '#b4bcc6', 1.6);
    c.save();
    c.rotate([0, 1.571, 3.1416, 4.712][q.way ?? 0]);
    stroke(c, 'M21-11q8 11 0 22', INK, 3.4);
    shape(c, disc(14, 0, 3.4), q.on ? '#ff5a4a' : '#9aa3ae', INK, 1.2, 0);
    if (q.on) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const a = g.t * 14 * s + (i / 3) * TAU;
      stroke(c, `M20 ${20 * s}l${Math.cos(a) * 9} ${Math.sin(a) * 9}`, INK, 1.6);
    }
    c.restore();
  },
  shinbun(c, q) {
    const { w, h } = q;
    shape(c, P(`M${-w / 2} ${-h / 2}L${w / 2 - 2} ${-h / 2 + 2}L${w / 2} ${h / 2 - 1}L${-w / 2 + 2} ${h / 2}Z`), '#f4efe2', INK, 1.8);
    c.fillStyle = INK;
    c.fillRect(w / 2 - 19, -h / 2 + 8, 11, 44);
    c.fillStyle = '#f4efe2';
    for (let i = 0; i < 4; i++) c.fillRect(w / 2 - 16, -h / 2 + 12 + i * 10, 5, 6);
    c.fillStyle = '#7d8189';
    c.fillRect(-w / 2 + 8, -h / 2 + 8, 40, 32);
    c.fillStyle = '#f4efe2';
    c.beginPath();
    c.arc(-w / 2 + 28, -h / 2 + 29, 9, 0, TAU);
    c.fill();
    c.fill(P(`M${-w / 2 + 20} ${-h / 2 + 24}l1-10 7 6ZM${-w / 2 + 36} ${-h / 2 + 24}l-1-10-7 6Z`));
    c.fillStyle = 'rgba(43,34,48,.55)';
    for (let i = 0; i < 9; i++) c.fillRect(w / 2 - 28 - i * 7.6, i > 1 ? -h / 2 + 47 : -h / 2 + 8, 2.6, i > 1 ? 22 : 60);
    for (let i = 0; i < 11; i++) c.fillRect(w / 2 - 12 - i * 7.2, 12, 2.6, h / 2 - 22 - ((i * 7) % 5) * 3);
    stroke(c, `M${-w / 2 + 6} 6H${w / 2 - 6}`, 'rgba(43,34,48,.35)', 1.4);
  },
  furoshiki(c, q) {
    const s = q.w / 2;
    shape(c, P(`M${-s} ${-s}q${s} 6 ${s * 2} 0q-5 ${s} 0 ${s * 2}q${-s}-6 ${-s * 2} 0q5 ${-s} 0 ${-s * 2}Z`), '#7a4b8f');
    c.save();
    c.clip(P(`M${-s} ${-s}h${s * 2}v${s * 2}h${-s * 2}Z`));
    for (let i = -2; i < 3; i++) for (let k = -2; k < 3; k++) {
      const x = i * 26 + (k % 2 ? 13 : 0);
      stroke(c, `M${x - 6} ${k * 24}h12M${x} ${k * 24 - 6}v12M${x - 4} ${k * 24 - 4}l8 8M${x + 4} ${k * 24 - 4}l-8 8`, '#d9bfe6', 1.5);
    }
    c.restore();
  },
  rag(c, q) {
    const { w, h } = q;
    shape(c, round(-w / 2, -h / 2, w, h, 3), '#b8332f');
    stroke(c, round(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 2), '#ffd98a', 2.4);
    for (let i = 0; i < 3; i++) shape(c, P(`M0 ${-54 + i * 54 - 20}L26 ${-54 + i * 54}L0 ${-54 + i * 54 + 20}L-26 ${-54 + i * 54}Z`), i % 2 ? '#2f5d7c' : '#ffd98a', INK, 1.4, 0);
    let d = '';
    for (let x = -w / 2 + 3; x < w / 2; x += 6) d += `M${x} ${-h / 2}v-7M${x} ${h / 2}v7`;
    stroke(c, d, '#7d2623', 1.6);
  },
  zabuton(c, q) {
    cushion(c, q.w, '#3f7f86', '#9ed0cc');
  },
  hizakake(c, q) {
    const { w, h } = q;
    shape(c, round(-w / 2, -h / 2, w, h, 6), '#f0c24b');
    c.save();
    c.clip(round(-w / 2, -h / 2, w, h, 6));
    c.fillStyle = 'rgba(196,72,46,.55)';
    for (let x = -w / 2 + 10; x < w / 2; x += 28) c.fillRect(x, -h / 2, 11, h);
    c.fillStyle = 'rgba(47,93,124,.5)';
    for (let y = -h / 2 + 8; y < h / 2; y += 28) c.fillRect(-w / 2, y, w, 9);
    c.restore();
    let d = '';
    for (let y = -h / 2 + 4; y < h / 2; y += 7) d += `M${-w / 2} ${y}h-6M${w / 2} ${y}h6`;
    stroke(c, d, '#b0402c', 1.8);
  },
  mago(c) {
    stick(c, KINDS.mago.tool, 'mago');
  },
  houki(c) {
    stick(c, KINDS.houki.tool, 'houki');
  },
  stove(c, q, g) {
    shape(c, disc(0, 0, 30), '#59616e');
    stroke(c, disc(0, 0, 23), INK, 1.8);
    const k = 0.5 + 0.5 * Math.sin(g.t * 5);
    shape(c, disc(0, 0, 19), `rgb(255,${Math.round(118 + k * 26)},52)`, INK, 1.6, 0);
    stroke(c, 'M-13-6h26M-16 0h32M-13 6h26M-7-13h14M-7 13h14', 'rgba(110,26,16,.8)', 1.8);
  },
  hibachi(c) {
    shape(c, disc(0, 0, 28), '#2f5f9a');
    stroke(c, disc(0, 0, 24.500), '#cfe0f0', 1.6);
    shape(c, disc(0, 0, 20), '#cfc8bd', INK, 1.6, 0);
    shape(c, disc(-4, 2, 6), '#e4572e', INK, 1.2, 0);
    shape(c, disc(6, -3, 5), '#3b3036', INK, 1.2, 0);
    stroke(c, 'M8 10l13 13M12 8l14 12', '#8b8f98', 2);
  },
  pot(c) {
    shape(c, disc(0, 0, 24), '#b9592f');
    shape(c, disc(0, 0, 18), '#5a3a2a', INK, 1.4, 0);
    for (let i = 0; i < 7; i++) {
      c.save();
      c.rotate((i / 7) * TAU + 0.3);
      shape(c, P('M2 0Q12-11 31-2Q14 9 2 0Z'), i % 2 ? '#4f9a57' : '#3c8049', INK, 1.4, 0.6);
      stroke(c, 'M5-.5L24-1.500', '#a9d49a', 1.2);
      c.restore();
    }
  },
  daruma(c) {
    shape(c, disc(0, 0, 20), '#d3302f');
    shape(c, disc(0, 4, 12, 10), '#f8dcbc', INK, 1.4, 0);
    shape(c, disc(-5, 3, 3.6), '#ffffff', INK, 1.2, 0);
    shape(c, disc(5, 3, 3.6), '#ffffff', INK, 1.2, 0);
    shape(c, disc(-5, 3, 1.5), INK, null, 0, 0);
    stroke(c, 'M-10-3q4-4 8-1M10-3q-4-4-8-1M-3 10h6', INK, 2);
    stroke(c, 'M-13-11q13-9 26 0', '#ffd23a', 2.2);
  },
};
function cushion(c, w, f, soft) {
  const s = w / 2;
  shape(c, P(`M${-s} ${-s}Q0 ${-s + 7} ${s} ${-s}Q${s - 7} 0 ${s} ${s}Q0 ${s - 7} ${-s} ${s}Q${-s + 7} 0 ${-s} ${-s}Z`), f);
  stroke(c, `M${-s + 12} ${-s + 12}L-5-5M${s - 12} ${-s + 12}L5-5M${-s + 12} ${s - 12}L-5 5M${s - 12} ${s - 12}L5 5`, soft, 1.6);
  stroke(c, 'M-4-4l8 8M4-4l-8 8M0-5v10M-5 0h10', soft, 2.2);
}
/** A long thing: its working end at (0,0), the handle down along +y. */
function stick(c, len, kind) {
  const L = len + 22;
  if (kind === 'mago') {
    shape(c, P(`M-3.200 4L-3 ${L}q3 5 6 0L3.200 4Z`), '#d9a45c', INK, 1.8, 1);
    shape(c, P('M-9 2q-3-11 2-15l3 8 1-10h4l1 10 3-8q5 4 2 15q-7 7-16 0Z'), '#d9a45c', INK, 1.8, 1);
    stroke(c, `M-3 ${L - 14}h6M0 ${L}q8 8 2 14`, '#c23a2e', 2);
  } else {
    shape(c, P(`M-3 26L-3 ${L}q3 5 6 0L3 26Z`), '#8fae6a', INK, 1.8, 1);
    stroke(c, `M-3 ${L * 0.42}h6M-3 ${L * 0.68}h6`, INK, 1.4);
    shape(c, P('M-5 32L-19-6Q0-13 19-6L5 32Z'), '#e0b255', INK, 1.8, 1);
    stroke(c, 'M-3 26L-12-6M0 26V-9M3 26L12-6M-5 20h10M-6 15h12', '#8c6320', 1.4);
  }
}

function thing(c, q, g) {
  c.save();
  c.translate(q.x, q.y);
  if (q.tool) {
    // Lying on the floor: shown round its middle, shorter than in the hand.
    c.rotate(q.a);
    c.translate(0, -34);
    c.scale(0.8, 0.8);
  } else c.rotate(q.k === 'robo' ? 0 : q.a);
  if (q.k !== 'neko') DRAW[q.k](c, q, g);
  c.restore();
}

/* ---- the cat, curled up, from above ---- */
export function cat(c, x, y, g, t, { kitten = false, s = 1, state = g ? stirNow(g) : 0 } = {}) {
  const st = state;
  const pet = g && g.petting > g.t - 0.2;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const br = 1 + Math.sin(t * (st > 1 ? 3.4 : 1.9)) * 0.018;
  c.scale(br, br);
  shape(c, P('M-6-37C22-40 39-20 38 3C37 26 18 38-6 36C-28 34-39 18-37-3C-35-23-24-36-6-37Z'), CAT, INK, 2.4, 1.4);
  stroke(c, 'M-22-23q-9 13-6 28M-9-29q-12 3-19 11M24-20q9 14 4 30', CAT_LIGHT, 1.8);
  // しっぽ: からだを1周。気になると、先がゆれる
  const f = st > 1 ? Math.sin(t * 9) * 8 : st === 1 ? Math.max(0, Math.sin(t * 3)) * 3 : 0;
  c.lineCap = 'round';
  stroke(c, `M30 18Q14 39-13 31Q-25 27 ${-27 - f} ${13 - f}`, INK, 14);
  stroke(c, `M30 18Q14 39-13 31Q-25 27 ${-27 - f} ${13 - f}`, '#575066', 9.5);
  // 顔
  c.translate(6, -2);
  c.rotate(-0.25);
  const ear = (sx) => {
    const flick = st > 0 && Math.sin(t * 2.3 + sx) > 0.72 ? Math.sin(t * 34) * 0.2 : 0;
    c.save();
    c.translate(12 * sx, -11);
    c.rotate((st > 2 ? 0.5 : 0) * sx + flick);
    shape(c, P(`M${-8 * sx} 3L${2 * sx}-15L${8 * sx} 7Z`), CAT, INK, 2, 0);
    shape(c, P(`M${-3 * sx} 1L${2 * sx}-9L${5 * sx} 4Z`), '#c9788a', null, 0, 0);
    c.restore();
  };
  ear(-1);
  ear(1);
  shape(c, disc(0, 0, 19, 16), '#453f52', INK, 2, 0);
  const eye = (sx, open) => {
    if (open) {
      shape(c, disc(8 * sx, -1, 4.6, 4.2), '#ffd23a', INK, 1.2, 0);
      shape(c, disc(8 * sx, -1, 1.5, 3.4), INK, null, 0, 0);
    } else stroke(c, `M${8 * sx - 4.5} -1q4.500 ${pet ? -5 : 4} 9 0`, '#e6e0ee', 1.9);
  };
  eye(-1, st > 2);
  eye(1, false);
  shape(c, P('M-2.500 4h5l-2.500 3Z'), '#e58a9c', null, 0, 0);
  stroke(c, 'M0 7q-3 3-6 1M0 7q3 3 6 1', '#e6e0ee', 1.3);
  stroke(c, 'M-11 4l-12-2M-11 6l-11 3M11 4l12-2M11 6l11 3', '#cfc8da', 0.9);
  c.restore();
  if (kitten) cat(c, x - 24, y + 14, g, t * 1.3, { s: 0.52, state });
}
/** The same head from nearby: what it feels can be read here. */
export function face(c, x, y, s, state, t, { look = 0, pet = false } = {}) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const awake = state > 3;
  const br = Math.sin(t * (state > 1 ? 3.4 : 1.9)) * 1.6;
  c.translate(0, awake ? -10 : br);
  shape(c, P('M-92 70C-96 34-62 22 0 22S96 34 92 70Z'), CAT, INK, 3, 0);
  for (const sx of [-1, 1]) {
    const flick = state > 0 && state < 4 && Math.sin(t * 2.3 + sx) > 0.72 ? Math.sin(t * 34) * 0.16 : 0;
    c.save();
    c.translate(34 * sx, -24);
    c.rotate((state === 3 ? 0.42 : state === 2 ? 0.2 : 0) * sx + flick);
    shape(c, P(`M${-22 * sx} 8C${-20 * sx}-18 ${-4 * sx}-40 ${6 * sx}-46C${18 * sx}-34 ${24 * sx}-8 ${20 * sx} 18Z`), CAT, INK, 3, 0);
    shape(c, P(`M${-10 * sx} 2C${-8 * sx}-14 ${0}-26 ${5 * sx}-30C${13 * sx}-20 ${15 * sx}-6 ${12 * sx} 8Z`), '#c9788a', null, 0, 0);
    c.restore();
  }
  shape(c, P('M-56 4C-58-28-30-42 0-42S58-28 56 4C54 34 28 46 0 46S-54 34-56 4Z'), '#453f52', INK, 3, 0);
  for (const sx of [-1, 1]) {
    const open = awake ? 1 : state === 3 && sx === -1 ? 0.62 : 0;
    if (open) {
      const e = P(`M${25 * sx - 17} 0Q${25 * sx} ${-22 * open} ${25 * sx + 17} 0Q${25 * sx} ${17 * open} ${25 * sx - 17} 0Z`);
      shape(c, e, '#ffd23a', INK, 2.6, 0);
      c.save();
      c.clip(e);
      shape(c, disc(25 * sx + look * 6, -1, awake ? 7 : 3.4, 12), INK, null, 0, 0);
      c.restore();
    } else stroke(c, `M${25 * sx - 14} 0q14 ${pet ? -13 : 10 - state * 2.6} 28 0`, '#efe9f6', 4);
  }
  shape(c, P('M-6 14h12l-6 7Z'), '#e58a9c', INK, 1.6, 0);
  stroke(c, awake ? 'M0 21v5M-6 32q6-7 12 0' : 'M0 21q-7 9-15 3M0 21q7 9 15 3', '#efe9f6', 2.6);
  stroke(c, 'M-34 18l-38-6M-34 24l-36 6M34 18l38-6M34 24l36 6', '#cfc8da', 1.8);
  c.restore();
}

/* ---- the person ---- */
function limb(c, pts, w, f) {
  const p = new Path2D();
  p.moveTo(...pts[0]);
  if (pts.length > 2) p.quadraticCurveTo(...pts[1], ...pts[2]);
  else p.lineTo(...pts[1]);
  stroke(c, p, INK, w + 4);
  stroke(c, p, f, w);
}
function arm(c, sx, to, hand) {
  const from = [SEAT.x + 38 * sx, SEAT.y + 24];
  const d = Math.hypot(to.x - from[0], to.y - from[1]);
  const bend = Math.max(0, 118 - d * 0.55);
  const mx = (from[0] + to.x) / 2 + bend * 0.62 * sx;
  const my = (from[1] + to.y) / 2 + bend * 0.2;
  const a = Math.atan2(to.y - my, to.x - mx);
  const cuff = [to.x - Math.cos(a) * 13, to.y - Math.sin(a) * 13];
  limb(c, [cuff, [to.x - Math.cos(a) * 3, to.y - Math.sin(a) * 3]], 9, SKIN);
  limb(c, [from, [mx, my], cuff], 21, KNIT);
  const n = [Math.cos(a + 1.571) * 10, Math.sin(a + 1.571) * 10];
  stroke(c, `M${cuff[0] - n[0]} ${cuff[1] - n[1]}L${cuff[0] + n[0]} ${cuff[1] + n[1]}`, '#a63717', 3);
  c.save();
  c.translate(to.x, to.y);
  c.rotate(a + 1.571);
  if (hand === 'grip') shape(c, disc(0, 0, 8.6), SKIN, INK, 2, 0);
  else {
    shape(c, P('M-8 4C-10-4-8-10-6-12Q-4-14-3-9Q-2-16 1-15Q3-14 3-9Q6-13 8-10Q9-3 8 4Q0 10-8 4Z'), SKIN, INK, 1.8, 0);
    stroke(c, 'M-9 3q-6-2-7-7', INK, 5.4);
    stroke(c, 'M-9 3q-6-2-7-7', SKIN, 2.8);
  }
  c.restore();
}
function legs(c) {
  shape(c, P('M108 470C92 440 112 414 146 420L180 426 214 420C248 414 268 440 252 470C246 500 214 506 180 502C146 506 114 500 108 470Z'), '#4a5a86');
  stroke(c, 'M116 456q26-22 64-6M244 456q-26-22-64-6', '#2f3a5c', 2);
  shape(c, disc(148, 416, 13, 9), '#fff4dc', INK, 2, 0);
  shape(c, disc(212, 416, 13, 9), '#fff4dc', INK, 2, 0);
}
function body(c, t) {
  shape(c, P('M118 526C120 498 146 488 180 488S240 498 242 526C240 546 214 552 180 552S120 546 118 526Z'), KNIT);
  stroke(c, 'M132 512q48-18 96 0M126 526q54-14 108 0', '#a63717', 2);
  c.save();
  c.translate(180, 524 + Math.sin(t * 1.3) * 0.6);
  shape(c, P('M-27 0C-28-20-14-29 0-29S28-20 27 0C27 18 14 27 0 27S-27 18-27 0Z'), '#5b3524');
  shape(c, disc(0, 19, 10, 8.5), '#5b3524', INK, 2, 0);
  stroke(c, 'M0-28q-3 18-2 32M-14-22q-2 14 2 26M14-22q2 14-2 26M-7 12q7 5 14 0', '#8d5a3e', 1.6);
  c.restore();
}

/** Everything that moves. `ui`: { t, away, aim, press } */
export function scene(c, g, ui) {
  const { t } = ui;
  const home = g.stage.cat;
  c.save();
  c.translate(SEAT.x, SEAT.y);
  cushion(c, 158, '#6b4a8c', '#c7aee0');
  c.restore();
  const away = ui.away;
  if (!away) legs(c);
  const held = g.tool ? find(g, g.tool) : null;
  const all = [...g.fixed.map((q) => ({ ...q, a: 0, z: 50 })), ...g.things.filter((q) => q !== held)].sort((a, b) => (a.flat ? 0 : 1) - (b.flat ? 0 : 1) || a.z - b.z);
  // どこまでとどくか
  if (!away && !g.over) {
    // その内がわの帯では、体がのびて、ひざがかたむく（失敗するまで分からなかった）
    c.save();
    c.beginPath();
    c.rect(8, 8, W - 16, H - 10);
    c.clip();
    c.beginPath();
    c.arc(SEAT.x, SEAT.y, (ARM + LEAN) / 2 + ui.far, 0, TAU);
    c.lineWidth = LEAN - ARM;
    c.strokeStyle = `rgba(194,42,28,${0.13 + Math.min(1, g.lean * 3) * 0.24})`;
    c.stroke();
    c.restore();
    c.save();
    c.setLineDash([2, 9]);
    c.lineCap = 'round';
    c.lineWidth = 3;
    c.strokeStyle = ui.short > 0 ? '#c22a1c' : 'rgba(43,34,48,.42)';
    c.beginPath();
    c.arc(SEAT.x, SEAT.y, LEAN + ui.far, 0, TAU);
    c.save();
    c.beginPath();
    c.rect(8, 8, W - 16, H - 10);
    c.clip();
    c.beginPath();
    c.arc(SEAT.x, SEAT.y, LEAN + ui.far, 0, TAU);
    c.stroke();
    c.restore();
    c.restore();
  }
  if (home && !g.over) {
    c.save();
    c.setLineDash([7, 7]);
    c.lineWidth = 3;
    c.strokeStyle = '#c22a1c';
    c.stroke(disc(g.stage.spot.x, g.stage.spot.y, 40 + Math.sin(t * 3) * 1.5));
    // どこまで運べばいいか（点線の丸だけでは、だれにも伝わらなかった）
    c.setLineDash([]);
    c.font = '400 17px Omori, sans-serif';
    c.letterSpacing = '1.5px';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 5;
    c.lineJoin = 'round';
    // 部屋を横に倒した画面でも、字は立てたまま
    c.translate(g.stage.spot.x, g.stage.spot.y);
    if (ui.wide) c.rotate(-Math.PI / 2);
    for (const [i, w] of ['ねこを', 'ここへ'].entries()) {
      const y = -13 + i * 22;
      c.strokeStyle = '#fff4d6';
      c.strokeText(w, 5, y);
      c.fillStyle = '#c23a22';
      c.fillText(w, 5, y);
    }
    c.restore();
  }
  const flats = all.filter((q) => q.flat);
  for (const q of flats) thing(c, q, g);
  for (const k of g.cords) {
    const p = new Path2D();
    p.moveTo(k.pts[0].x, k.pts[0].y);
    for (let i = 1; i < k.pts.length - 1; i++) p.quadraticCurveTo(k.pts[i].x, k.pts[i].y, (k.pts[i].x + k.pts[i + 1].x) / 2, (k.pts[i].y + k.pts[i + 1].y) / 2);
    p.lineTo(k.pts[k.pts.length - 1].x, k.pts[k.pts.length - 1].y);
    stroke(c, p, INK, 5.4);
    stroke(c, p, '#ffffff', 2.8);
    const [a, b] = k.pts;
    c.save();
    c.translate(a.x, a.y);
    c.rotate(Math.atan2(a.y - b.y, a.x - b.x));
    shape(c, round(-2, -7, 15, 14, 3), '#ffffff', INK, 2, 0);
    stroke(c, 'M13-3.500h6M13 3.500h6', INK, 2.4);
    c.restore();
  }
  // 引いているコード: 物が進む向きの矢印と、引っかかっている家具
  if (g.hold?.cord !== undefined && !g.over) {
    const pts = g.cords[g.hold.cord].pts;
    for (const f of caught(g)) {
      c.setLineDash([5, 5]);
      stroke(c, disc(f.x, f.y, f.r + 7), '#fff4dc', 6);
      stroke(c, disc(f.x, f.y, f.r + 7), '#c22a1c', 3);
      c.setLineDash([]);
    }
    for (let n = 0; n < 3; n++) {
      const i = pts.length - 5 - n * 4;
      if (i <= g.hold.node) break;
      const [a, b] = [pts[i], pts[i - 1]];
      c.save();
      c.translate(a.x, a.y);
      c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      stroke(c, 'M-5-8L4 0L-5 8', '#fff4dc', 8);
      stroke(c, 'M-5-8L4 0L-5 8', '#c22a1c', 4);
      c.restore();
    }
  }
  for (const m of ui.wet ?? []) shape(c, disc(m.x + m.dx, m.y + m.dy, m.r), 'rgba(143,174,74,.8)', null, 0, 0);
  for (const q of all) if (!q.flat) thing(c, q, g);
  // ほしい物のまわり
  const want = find(g, g.stage.want);
  if (!home && !g.over) {
    c.save();
    c.translate(want.x, want.y);
    if (want.flat) c.rotate(want.a);
    const ring = want.flat ? round(-want.w / 2 - 7, -want.h / 2 - 7, want.w + 14, want.h + 14, 8) : disc(0, 0, want.r + 11 + Math.sin(t * 3.2) * 1.5);
    stroke(c, ring, '#fff4dc', 6);
    c.setLineDash([6, 7]);
    c.lineDashOffset = -t * 9;
    stroke(c, ring, '#c22a1c', 3.2);
    c.restore();
  }
  if (away) {
    // The cushion is warm. Nobody else sits there now.
    if (g.over === 'done') cat(c, SEAT.x, SEAT.y, g, t, { kitten: ui.kitten, state: 0 });
    return;
  }
  body(c, t);
  const gone = g.over === 'awake';
  if (!gone) {
    const k = catOf(g);
    cat(c, k.x, k.y, g, t, { kitten: ui.kitten });
  } else {
    for (let i = 0; i < 9; i++) {
      if (ui.since < i * 0.09) break;
      c.save();
      c.translate(180 + i * 15 + (i % 2 ? 7 : -7), 400 - i * 38);
      c.rotate(0.35);
      c.fillStyle = 'rgba(43,34,48,.55)';
      c.fill(disc(0, 2, 4.6, 4));
      for (const x of [-5, 0, 5]) c.fill(disc(x, -5 + Math.abs(x) * 0.3, 1.9));
      c.restore();
    }
  }
  // 腕
  const pet = g.hold?.pet;
  const tip = g.tip;
  const d = Math.hypot(tip.x - SEAT.x, tip.y - SEAT.y) || 1;
  const long = reach(g);
  const ux = (tip.x - SEAT.x) / d;
  const uy = (tip.y - SEAT.y) / d;
  const rest = { x: SEAT.x + 52, y: SEAT.y - 26 };
  const right = held ? { x: tip.x - ux * long, y: tip.y - uy * long } : tip;
  if (held) {
    // Nearer than the handle is long, the stick is held further up.
    if (d < long + 40) {
      right.x = SEAT.x + ux * 30 + 34;
      right.y = SEAT.y + uy * 30 + 10;
    }
    c.save();
    c.translate(tip.x, tip.y);
    c.rotate(Math.atan2(right.y - tip.y, right.x - tip.x) - 1.571);
    c.beginPath();
    stick(c, long, held.k);
    c.restore();
  }
  arm(c, -1, pet && g.finger ? g.finger : { x: SEAT.x - 50, y: SEAT.y - 22 }, 'open');
  arm(c, 1, gone ? rest : right, held || (g.down && g.hold?.id) ? 'grip' : 'open');
  // あらい引き方は、手もとに出る: 線が多いほど、ねこが起きる
  if (ui.rough > 0.06) {
    c.save();
    c.translate(tip.x, tip.y);
    const n = 2 + Math.round(ui.rough * 6);
    for (let i = 0; i < n; i++) {
      const a = -1.571 + (i - (n - 1) / 2) * 0.42;
      const [r0, r1] = [19, 25 + ui.rough * 12 + Math.sin(t * 40 + i * 2) * 2];
      const d2 = `M${Math.cos(a) * r0} ${Math.sin(a) * r0}L${Math.cos(a) * r1} ${Math.sin(a) * r1}`;
      stroke(c, d2, '#fff4dc', 7);
      stroke(c, d2, '#c22a1c', 3.4);
    }
    c.restore();
  }
  if (g.strain > 0) {
    c.save();
    c.translate(tip.x, tip.y);
    stroke(c, 'M-16-12l-9-7M0-19v-11M16-12l9-7', '#c22a1c', 3);
    c.restore();
  }
}
/** Only while a stage shows how far an arm goes. */
export const NEAR = ARM;
export { LAP };
