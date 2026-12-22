/* ひとりで大そうじ: how things look. Everything is drawn from shapes. */
export const COLORS = ['#e0452f', '#2473d1', '#1f9354', '#c0820c', '#8a4bc4'];
const FLOORS = {
  tatami: { base: '#b9bd7c', line: '#a7ab6a', edge: '#4d5a3c' },
  wood: { base: '#d9aa72', line: '#c6935a', edge: '#c6935a' },
  tile: { base: '#cfe0e2', line: '#b3cbce', edge: '#b3cbce' },
};
const MARK = { a: '#e8a90a', b: '#148f8c' };

const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};

/** One of me. (x, y) is where the feet are; s is the size of a cell. */
export function drawMe(c, x, y, s, o = {}) {
  const { color = COLORS[0], face = 'D', walk = 0, push = false, sit = false, sweep = 0, num = 0, alpha = 1, happy = false } = o;
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  c.globalAlpha *= alpha;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = 'rgba(20,14,8,.22)';
  c.beginPath();
  c.ellipse(0, 0, 27, 9, 0, 0, 7);
  c.fill();
  const bob = Math.abs(Math.sin(walk * Math.PI)) * 5;
  const lean = push ? { L: -7, R: 7 }[face] || 0 : 0;
  if (!sit) {
    const k = Math.sin(walk * Math.PI * 2) * 6;
    c.strokeStyle = '#3b3f52';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(-8, -14);
    c.lineTo(-8 + (face === 'L' || face === 'R' ? k : 0), -3 - Math.max(0, k));
    c.moveTo(8, -14);
    c.lineTo(8 - (face === 'L' || face === 'R' ? k : 0), -3 - Math.max(0, -k));
    c.stroke();
  }
  c.translate(lean, sit ? 8 : -bob);
  const back = face === 'U';
  const sx = face === 'L' ? -1 : face === 'R' ? 1 : 0;
  // broom, held on the side away from the face
  if (!push && !sit) {
    c.save();
    c.translate(face === 'R' ? -20 : 20, -26);
    c.rotate((face === 'R' ? -0.16 : 0.16) + Math.sin(sweep * 9) * 0.35 * Math.min(1, sweep * 3));
    c.strokeStyle = '#8a5a2c';
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(0, -34);
    c.lineTo(0, 12);
    c.stroke();
    c.fillStyle = '#e7bf62';
    c.beginPath();
    c.moveTo(-4, 10);
    c.lineTo(4, 10);
    c.lineTo(11, 28);
    c.lineTo(-11, 28);
    c.closePath();
    c.fill();
    c.restore();
  }
  // jumper in this take's colour, apron over it
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-15, -48);
  c.lineTo(15, -48);
  c.quadraticCurveTo(24, -28, 22, -12);
  c.lineTo(-22, -12);
  c.quadraticCurveTo(-24, -28, -15, -48);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 10;
  c.beginPath();
  if (push) {
    const up = face === 'U' ? -18 : face === 'D' ? 6 : -4;
    c.moveTo(-14, -40);
    c.lineTo(sx ? sx * 22 : -20, -40 + up);
    c.moveTo(14, -40);
    c.lineTo(sx ? sx * 26 : 20, -38 + up);
  } else if (happy) {
    c.moveTo(-15, -42);
    c.lineTo(-29, -62);
    c.moveTo(15, -42);
    c.lineTo(29, -62);
  } else {
    c.moveTo(-15, -42);
    c.lineTo(-22, -26);
    c.moveTo(15, -42);
    c.lineTo(20, -30);
  }
  c.stroke();
  if (!back) {
    c.fillStyle = '#fffdf6';
    c.beginPath();
    c.moveTo(-9 + sx * 4, -44);
    c.lineTo(9 + sx * 4, -44);
    c.lineTo(15 + sx * 3, -12);
    c.lineTo(-15 + sx * 3, -12);
    c.closePath();
    c.fill();
  } else {
    c.strokeStyle = '#fffdf6';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-18, -26);
    c.lineTo(18, -26);
    c.moveTo(0, -26);
    c.lineTo(-7, -16);
    c.moveTo(0, -26);
    c.lineTo(7, -16);
    c.stroke();
  }
  // head
  c.fillStyle = '#f6cfa8';
  c.beginPath();
  c.arc(0, -66, 21, 0, 7);
  c.fill();
  c.fillStyle = '#2b2320';
  c.beginPath();
  if (back) {
    c.arc(0, -66, 21.5, 0, 7);
  } else {
    c.arc(0, -67, 22, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(sx * 6, -78, -21, -66);
  }
  c.fill();
  // headscarf with a knot
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, -69, 23, Math.PI * 1.04, Math.PI * 1.96);
  c.quadraticCurveTo(0, -86, -22, -72);
  c.fill();
  if (back) {
    c.beginPath();
    c.moveTo(-14, -80);
    c.lineTo(14, -80);
    c.lineTo(0, -54);
    c.closePath();
    c.fill();
  }
  if (!back) {
    // the knot at the side
    c.beginPath();
    c.moveTo(sx < 0 ? 19 : -19, -72);
    c.lineTo(sx < 0 ? 33 : -33, -78);
    c.lineTo(sx < 0 ? 30 : -30, -62);
    c.closePath();
    c.fill();
  }
  if (!back) {
    c.fillStyle = '#2b2320';
    c.strokeStyle = '#2b2320';
    c.lineWidth = 2.6;
    const ex = sx * 7;
    if (push || happy || sit) {
      for (const e of [-8, 8]) {
        c.beginPath();
        c.moveTo(ex + e - 3.5, -62);
        c.quadraticCurveTo(ex + e, push ? -59 : -67, ex + e + 3.5, -62);
        c.stroke();
      }
    } else {
      for (const e of [-8, 8]) {
        c.beginPath();
        c.ellipse(ex + e, -63, 2.6, 3.4, 0, 0, 7);
        c.fill();
      }
    }
    c.beginPath();
    if (push) c.arc(ex, -52, 2.6, 0, 7);
    else c.arc(ex, -57, 5, 0.3, Math.PI - 0.3);
    c.stroke();
    c.fillStyle = 'rgba(226,96,72,.35)';
    for (const e of [-14, 14]) {
      c.beginPath();
      c.arc(ex * 0.6 + e, -56, 4, 0, 7);
      c.fill();
    }
  }
  if (num) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(0, -103, 13, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.font = '900 18px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(num, 0, -102);
  }
  c.restore();
}

export function drawDust(c, x, y, s, wob = 0) {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  c.rotate(Math.sin(wob) * 0.08);
  c.fillStyle = '#7f7a78';
  c.beginPath();
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = i % 2 ? 27 : 19;
    c.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.85);
  }
  c.fill();
  c.strokeStyle = '#d8d4d0';
  c.lineWidth = 3.4;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const a = i * 0.55;
    const r = 2 + i * 0.6;
    c.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.85);
  }
  c.stroke();
  c.restore();
}

function furniture(c, x, y, w, h, s, weight, label) {
  const lift = s * 0.3;
  const pal = { 1: ['#dcb583', '#c1935c', '#a67a45'], 2: ['#a9683a', '#8a4f28', '#6d3b1b'], 3: ['#6b4b3e', '#523629', '#3c261c'] }[weight];
  const p = s * 0.05;
  c.fillStyle = 'rgba(20,14,8,.25)';
  rr(c, x + p, y + p * 2, w - p, h - p, s * 0.08);
  c.fill();
  c.fillStyle = pal[1];
  rr(c, x + p, y + h - lift - s * 0.35, w - p * 2, lift + s * 0.32, s * 0.06);
  c.fill();
  c.fillStyle = pal[0];
  rr(c, x + p, y - s * 0.12, w - p * 2, h - lift + s * 0.08, s * 0.06);
  c.fill();
  const fy = y + h - lift - s * 0.03;
  c.strokeStyle = pal[2];
  c.lineWidth = Math.max(1, s * 0.03);
  if (weight === 1) {
    c.strokeStyle = '#efd7ab';
    c.lineWidth = s * 0.12;
    c.beginPath();
    c.moveTo(x + w / 2, y - s * 0.1);
    c.lineTo(x + w / 2, y + h - s * 0.06);
    c.stroke();
  } else {
    const n = Math.max(1, Math.round(w / s));
    for (let i = 0; i < n; i++) {
      const dx = x + p + ((w - p * 2) / n) * i;
      c.strokeRect(dx + s * 0.06, fy + s * 0.02, (w - p * 2) / n - s * 0.12, lift - s * 0.1);
      c.fillStyle = '#e9c65a';
      rr(c, dx + (w - p * 2) / n / 2 - s * 0.1, fy + lift * 0.3, s * 0.2, s * 0.06, s * 0.03);
      c.fill();
    }
  }
  const cx = x + w / 2;
  const cy = y + (h - lift) / 2 - s * 0.08;
  c.fillStyle = '#fffdf6';
  rr(c, cx - s * 0.31, cy - s * 0.17, s * 0.62, s * 0.34, s * 0.17);
  c.fill();
  c.fillStyle = '#0f1014';
  c.font = `900 ${s * 0.25}px 'Hiragino Sans', 'Noto Sans JP', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, cx, cy + s * 0.01);
}

function mark(c, id, x, y, r) {
  c.beginPath();
  if (id === 'a') c.arc(x, y, r, 0, 7);
  else {
    c.moveTo(x, y - r);
    c.lineTo(x + r, y + r * 0.8);
    c.lineTo(x - r, y + r * 0.8);
    c.closePath();
  }
}

/**
 * The room between two states (k = 0..1). `view`: { s, ox, oy }.
 * people: [{ color, act, ghostNext, me }], fx: puffs.
 */
export function drawRoom(c, view, room, from, to, k, info) {
  const { s, ox, oy } = view;
  const { w, h } = room;
  const X = (i) => ox + (i % w) * s;
  const Y = (i) => oy + Math.floor(i / w) * s;
  const f = FLOORS[info.floor] || FLOORS.wood;
  const ease = k * k * (3 - 2 * k);
  const mix = (a, b) => a + (b - a) * ease;

  // floor
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (room.wall[i]) continue;
      const px = X(i);
      const py = Y(i);
      c.fillStyle = f.base;
      c.fillRect(px, py, s + 0.6, s + 0.6);
      c.strokeStyle = f.line;
      c.lineWidth = Math.max(1, s * 0.02);
      c.beginPath();
      if (info.floor === 'tile') {
        c.rect(px, py, s / 2, s / 2);
        c.rect(px + s / 2, py + s / 2, s / 2, s / 2);
      } else if (info.floor === 'wood') {
        for (let j = 0; j < 4; j++) {
          c.moveTo(px, py + (s * j) / 4);
          c.lineTo(px + s, py + (s * j) / 4);
          const sx = px + ((x * 37 + y * 53 + j * 29) % 100) * s * 0.01;
          c.moveTo(sx, py + (s * j) / 4);
          c.lineTo(sx, py + (s * (j + 1)) / 4);
        }
      } else {
        for (let j = 1; j < 10; j++) {
          c.moveTo(px, py + (s * j) / 10);
          c.lineTo(px + s, py + (s * j) / 10);
        }
      }
      c.stroke();
      if (info.floor === 'tatami' && x % 2 === 0) {
        c.fillStyle = f.edge;
        c.fillRect(px - s * 0.03, py, s * 0.07, s);
      }
    }
  }
  // the light that comes in, by the hour
  // mats
  for (const m of room.mats) {
    const px = X(m.cell);
    const py = Y(m.cell);
    const down = to.people.includes(m.cell) || to.pieces.some((p, q) => room.pieces[q].off.some((o) => p + o === m.cell));
    c.fillStyle = MARK[m.id];
    rr(c, px + s * 0.09, py + s * (down ? 0.13 : 0.09), s * 0.82, s * 0.8, s * 0.2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.88)';
    mark(c, m.id, px + s / 2, py + s / 2, s * 0.17);
    c.fill();
  }
  // walls: a dark top, and a pale front where there is a room below
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!room.wall[i]) continue;
      const below = y + 1 < h && !room.wall[i + w];
      c.fillStyle = '#4a382c';
      c.fillRect(X(i), Y(i), s + 0.6, s + 0.6);
      if (below) {
        c.fillStyle = info.floor === 'tile' ? '#f1f6f6' : '#efe3cc';
        c.fillRect(X(i), Y(i) + s * 0.42, s + 0.6, s * 0.58);
        c.fillStyle = '#7a5a40';
        c.fillRect(X(i), Y(i) + s * 0.92, s + 0.6, s * 0.08);
      }
    }
  }
  // doors
  const slide = (id) => info.doorOpen.get(id) ?? 0;
  for (const d of room.doors) {
    const px = X(d.cell);
    const py = Y(d.cell);
    const o = slide(d.cell);
    const side = room.wall[d.cell - 1] && room.wall[d.cell + 1];
    c.fillStyle = f.base;
    c.fillRect(px, py, s + 0.6, s + 0.6);
    c.fillStyle = 'rgba(60,40,26,.35)';
    if (side) c.fillRect(px, py + s * 0.4, s, s * 0.2);
    else c.fillRect(px + s * 0.4, py, s * 0.2, s);
    c.save();
    c.beginPath();
    c.rect(px, py - s * 0.2, s, s * 1.2);
    c.clip();
    if (side) {
      const dx = px + o * s * 0.86;
      c.fillStyle = '#fffaf0';
      c.fillRect(dx, py, s, s * 0.96);
      c.strokeStyle = '#4a382c';
      c.lineWidth = s * 0.07;
      c.strokeRect(dx + s * 0.035, py + s * 0.035, s * 0.93, s * 0.89);
      c.fillStyle = MARK[d.id];
      mark(c, d.id, dx + s * 0.5, py + s * 0.5, s * 0.2);
      c.fill();
    } else {
      const dy = py - o * s * 0.86;
      c.fillStyle = '#4a382c';
      c.fillRect(px + s * 0.3, dy - s * 0.1, s * 0.4, s * 1.1);
      c.fillStyle = '#fffaf0';
      c.fillRect(px + s * 0.36, dy - s * 0.04, s * 0.28, s * 0.98);
      c.fillStyle = MARK[d.id];
      mark(c, d.id, px + s * 0.5, dy + s * 0.5, s * 0.13);
      c.fill();
    }
    c.restore();
  }
  // everything that stands, from the back to the front
  const list = [];
  const covered = new Set();
  room.pieces.forEach((p, q) => p.off.forEach((o) => covered.add(to.pieces[q] + o)));
  for (const d of room.dust) {
    if (k < 0.6 ? !from.dust.has(d) : !to.dust.has(d)) continue;
    const y = Y(d);
    if (!covered.has(d)) list.push({ z: y + s * 0.4, f: () => drawDust(c, X(d) + s / 2, y + s * 0.55, s, info.time * 2 + d) });
    else list.push({ z: y + s * 1.02, f: () => drawDust(c, X(d) + s * 0.24, y + s * 0.94, s * 0.52, info.time * 3 + d) });
  }
  room.pieces.forEach((p, q) => {
    const a = from.pieces[q];
    const b = to.pieces[q];
    const xs = p.cells.map((t) => t[0]);
    const ys = p.cells.map((t) => t[1]);
    const pw = (Math.max(...xs) - Math.min(...xs) + 1) * s;
    const ph = (Math.max(...ys) - Math.min(...ys) + 1) * s;
    const shake = info.strained.includes(q) && k < 1 ? Math.sin(k * 40) * s * 0.03 : 0;
    const px = mix(X(a), X(b)) + shake;
    const py = mix(Y(a), Y(b));
    list.push({ z: py + ph, f: () => furniture(c, px, py, pw, ph, s, p.weight, `${p.weight}人`) });
  });
  const crowd = new Map();
  from.people.forEach((a, i) => {
    const b = to.people[i];
    const who = info.people[i];
    const n = crowd.get(b) || 0;
    crowd.set(b, n + 1);
    const bump = info.bumped.includes(i) ? Math.sin(k * Math.PI) * s * 0.12 : 0;
    const d = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[who.act] || [0, 0];
    const px = mix(X(a), X(b)) + s / 2 + d[0] * bump + n * s * 0.16;
    const py = mix(Y(a), Y(b)) + s * 0.84 + d[1] * bump - n * s * 0.05;
    list.push({
      z: py + (who.me ? 1 : 0),
      f: () => {
        if (who.me) {
          c.strokeStyle = '#ffe500';
          c.lineWidth = s * 0.07;
          c.beginPath();
          c.ellipse(px, py - s * 0.01, s * 0.36, s * 0.15, 0, 0, 7);
          c.stroke();
        }
        drawMe(c, px, py, s * 0.94, { ...who, walk: a !== b ? k : 0 });
        const t = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[who.next];
        if (t && k >= 1) {
          const tx = px + t[0] * s * 0.56;
          const ty = py - s * 0.32 + t[1] * s * (t[1] < 0 ? 0.92 : 0.5);
          c.save();
          c.translate(tx, ty);
          c.rotate(Math.atan2(t[1], t[0]));
          c.fillStyle = who.color;
          c.strokeStyle = '#fffdf6';
          c.lineWidth = s * 0.05;
          c.beginPath();
          c.moveTo(s * 0.16, 0);
          c.lineTo(-s * 0.09, -s * 0.15);
          c.lineTo(-s * 0.09, s * 0.15);
          c.closePath();
          c.stroke();
          c.fill();
          c.restore();
        }
      },
    });
  });
  list.sort((a, b) => a.z - b.z).forEach((e) => e.f());
  // puffs where dust went
  for (const p of info.puffs) {
    const u = (info.time - p.t) / 0.45;
    if (u < 0 || u > 1) continue;
    c.globalAlpha = 1 - u;
    c.fillStyle = '#fffdf6';
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + p.cell;
      c.beginPath();
      c.arc(X(p.cell) + s / 2 + Math.cos(a) * s * 0.5 * u, Y(p.cell) + s * 0.5 + Math.sin(a) * s * 0.35 * u, s * 0.09 * (1 - u * 0.5), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  // said aloud
  for (const b of info.says) {
    const i = to.people[b.i];
    const px = X(i) + s / 2;
    const py = Y(i) - s * 0.3;
    c.font = `900 ${Math.max(12, s * 0.26)}px 'Hiragino Sans', 'Noto Sans JP', sans-serif`;
    const tw = c.measureText(b.text).width + s * 0.3;
    const bx = Math.min(Math.max(px - tw / 2, 4), view.W - tw - 4);
    c.fillStyle = '#fffdf6';
    rr(c, bx, py - s * 0.44, tw, s * 0.42, s * 0.2);
    c.fill();
    c.fillStyle = '#0f1014';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(b.text, bx + tw / 2, py - s * 0.22);
  }
}

/** 茶の間: everyone who has finished, resting round the kotatsu. `n` people, `night` 0..1. */
export function drawRest(c, W, H, n, time, night, all) {
  const tall = H > W;
  const hz = H * 0.46;
  c.fillStyle = '#6d4c39';
  c.fillRect(0, 0, W, hz);
  // window
  const ww = tall ? Math.max(70, Math.min(W * 0.46, (hz - 215) / 0.86)) : Math.min(W * 0.42, H * 0.36);
  const wx = W - ww - (tall ? 18 : W * 0.07);
  const wy = hz - ww * 0.86 - H * 0.03;
  const sky = night > 0.99 ? ['#f2a65a', '#f7d9a0'] : night > 0.5 ? ['#1b2342', '#2b3763'] : ['#8fc4e8', '#cfe6f2'];
  c.fillStyle = sky[0];
  c.fillRect(wx, wy, ww, ww * 0.78);
  c.fillStyle = sky[1];
  c.fillRect(wx, wy + ww * 0.42, ww, ww * 0.36);
  if (night > 0.99) {
    c.fillStyle = '#e2452f';
    c.beginPath();
    c.arc(wx + ww * 0.5, wy + ww * 0.44, ww * 0.16, 0, 7);
    c.fill();
  }
  c.fillStyle = night > 0.99 ? '#5b6d5a' : night > 0.5 ? '#131a30' : '#7fa07a';
  c.beginPath();
  c.moveTo(wx, wy + ww * 0.78);
  c.lineTo(wx, wy + ww * 0.58);
  c.lineTo(wx + ww * 0.3, wy + ww * 0.5);
  c.lineTo(wx + ww * 0.62, wy + ww * 0.62);
  c.lineTo(wx + ww, wy + ww * 0.52);
  c.lineTo(wx + ww, wy + ww * 0.78);
  c.fill();
  c.strokeStyle = '#3a2c22';
  c.lineWidth = Math.max(4, ww * 0.035);
  c.strokeRect(wx, wy, ww, ww * 0.78);
  c.beginPath();
  c.moveTo(wx + ww / 2, wy);
  c.lineTo(wx + ww / 2, wy + ww * 0.78);
  c.stroke();
  // tatami
  c.fillStyle = '#b9bd7c';
  c.fillRect(0, hz, W, H - hz);
  c.strokeStyle = '#4d5a3c';
  c.lineWidth = 5;
  c.beginPath();
  for (let i = -4; i <= 4; i++) {
    c.moveTo(W / 2 + i * W * 0.24, hz);
    c.lineTo(W / 2 + i * W * 0.42, H);
  }
  c.moveTo(0, hz + (H - hz) * 0.36);
  c.lineTo(W, hz + (H - hz) * 0.36);
  c.stroke();
  c.fillStyle = '#3a2c22';
  c.fillRect(0, hz - 5, W, 8);
  // everyone, in rows; the kotatsu in the middle
  const floor = H - hz;
  const rows = 3 + Math.min(4, Math.floor(n / 12));
  const s = Math.min(W / 4.6, floor / 2.6) * (n > 30 ? 0.62 : n > 14 ? 0.76 : 1);
  const seats = [];
  const cx = W / 2;
  const cy = hz + floor * (tall ? 0.36 : 0.42);
  const per = Math.max(3, Math.ceil(n / rows));
  for (let i = 0; i < n; i++) {
    if (n <= 6) {
      const a = [[-1.15, 0.12], [1.15, 0.12], [0, -0.5], [-0.75, 0.85], [0.75, 0.85], [0, 1.0]][i];
      seats.push([cx + a[0] * s * 1.05, cy + a[1] * s * 0.62]);
    } else {
      const r = Math.floor(i / per);
      const q = i % per;
      const x = ((q + (r % 2 ? 0.75 : 0.35)) / (per + 0.1)) * W;
      const y = hz + s * 0.62 + (floor * 0.72 * r) / Math.max(1, rows - 1) + ((i * 37) % 9);
      // nobody sits on the table: those move down to the front row
      const onTable = Math.abs(x - cx) < s * 1.1 && y > cy - s * 0.35 && y < cy + s * 0.5;
      seats.push(onTable ? [x, cy + s * 0.75] : [x, y]);
    }
  }
  const draws = seats.map(([x, y], i) => ({
    z: y,
    f: () => drawMe(c, x, y + Math.sin(time * 1.6 + i * 1.7) * s * 0.012, s, { color: COLORS[(i * 7 + (i >> 2)) % 5], face: x < cx - s * 0.3 ? 'R' : x > cx + s * 0.3 ? 'L' : 'D', sit: true, happy: all && Math.sin(time * 2 + i) > 0.7 }),
  }));
  draws.push({
    z: cy + s * 0.16,
    f: () => {
      const k = s * (n > 6 ? 1.25 : 1);
      c.fillStyle = '#b5402c';
      c.beginPath();
      c.moveTo(cx - k * 0.72, cy - k * 0.24);
      c.lineTo(cx + k * 0.72, cy - k * 0.24);
      c.lineTo(cx + k * 0.95, cy + k * 0.2);
      c.lineTo(cx - k * 0.95, cy + k * 0.2);
      c.fill();
      c.fillStyle = '#c98d55';
      rr(c, cx - k * 0.7, cy - k * 0.42, k * 1.4, k * 0.34, k * 0.06);
      c.fill();
      c.fillStyle = '#f08a1c';
      for (const [a, b] of [[-0.12, -0.3], [0.06, -0.28], [-0.03, -0.38]]) {
        c.beginPath();
        c.ellipse(cx + a * k, cy + b * k, k * 0.085, k * 0.068, 0, 0, 7);
        c.fill();
      }
      c.fillStyle = '#fffdf6';
      for (const a of [-0.5, 0.42]) {
        rr(c, cx + a * k, cy - k * 0.42, k * 0.12, k * 0.14, k * 0.03);
        c.fill();
      }
    },
  });
  draws.sort((a, b) => a.z - b.z).forEach((d) => d.f());
}

/** The picture to send: the clean room on the wall side, everyone who did it lined up in front, all of them me. */
export function drawPhoto(c, W, H, room, state, { floor, used }) {
  c.fillStyle = '#f3ead8';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#c98d55';
  c.fillRect(0, H * 0.74, W, H * 0.26);
  c.fillStyle = '#a56c3b';
  c.fillRect(0, H * 0.74, W, 8);
  // the room, framed like a photograph of itself
  const s = Math.min((W * 0.8) / room.w, (H * 0.62) / room.h);
  const w = s * room.w;
  const h = s * room.h;
  const ox = (W - w) / 2;
  const oy = H * 0.05;
  c.save();
  rr(c, ox, oy, w, h, 18);
  c.clip();
  drawRoom(c, { s, ox, oy, W }, room, state, state, 1, { floor, time: 0, doorOpen: new Map(), strained: [], bumped: [], people: [], puffs: [], says: [] });
  c.restore();
  // sparkle on the clean floor
  c.fillStyle = '#fffdf6';
  for (let i = 0; i < room.wall.length; i++) {
    if (room.wall[i] || (i * 7) % 5 !== 0) continue;
    if (room.pieces.some((p, q) => p.off.some((o) => state.pieces[q] + o === i))) continue;
    const x = ox + ((i % room.w) + 0.5) * s;
    const y = oy + (Math.floor(i / room.w) + 0.5) * s;
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? s * 0.05 : s * 0.2;
      c.lineTo(x + Math.cos((k * Math.PI) / 4) * r, y + Math.sin((k * Math.PI) / 4) * r);
    }
    c.fill();
  }
  const size = 300;
  const gap = Math.min(230, (W - 200) / used);
  const words = ['わたし', 'わたしも', '同じく', 'わたしです', '右に同じ'];
  for (let i = 0; i < used; i++) {
    const x = W / 2 + (i - (used - 1) / 2) * gap;
    const y = H * 0.945;
    drawMe(c, x, y, size, { color: COLORS[i % 5], face: 'D', happy: i % 2 === 0, num: 0 });
    c.font = "900 34px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const t = used === 1 ? 'ぜんぶ、わたし' : words[i % 5];
    const tw = c.measureText(t).width + 40;
    const by = y - size * 0.98 - (i % 2) * 14;
    c.fillStyle = '#0f1014';
    rr(c, x - tw / 2, by - 30, tw, 60, 30);
    c.fill();
    c.beginPath();
    c.moveTo(x - 12, by + 26);
    c.lineTo(x + 12, by + 26);
    c.lineTo(x, by + 46);
    c.fill();
    c.fillStyle = '#fffdf6';
    c.fillText(t, x, by + 2);
  }
}
