/*
 * ひとりで大そうじ: how things look. Two-colour printing taken at its word, as on the poster: one figure 「大」,
 * printed once for every self, each time with another ink. Where selves overlap, the inks mix; furniture, walls,
 * dust and letters are the black that all inks make together. The paper is one cream.
 */
export const COLORS = ['#00a3dc', '#f04d96', '#ffcb00', '#4dbb6a', '#a07be0'];
export const PAPER = '#f5edd9';
const BLACK = '#17140f';
const FONT = "Kaku, 'Hiragino Sans', 'Noto Sans JP', sans-serif";
// The floors are thin tints of the same inks, light enough to print a self on.
const FLOORS = {
  tatami: { base: '#eee6ae', line: '#ddd48f' },
  wood: { base: '#f8dfc4', line: '#ecc7a2' },
  tile: { base: '#d5ebec', line: '#b7dbe0' },
};
const HEAD = 'M41-97A41 41 0 1 1-41-97 41 41 0 1 1 41-97zM-30-121L-42-95-88-101-70-117-76-141z';
const BODY = 'M-28-72H28V-30H112Q128-32 138-58L166-46Q152 22 112 22H31Q44 118 136 162L104 212Q18 164 0 74-18 164-104 212L-136 162Q-44 118-31 22H-112Q-152 22-166-46L-138-58Q-128-32-112-30H-28z';
const MAN = new Path2D(`${HEAD}${BODY}`);
const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};

/** Puts the pen where this self stands. (x, y) is where the feet are; s is the size of a cell. */
function pose(c, x, y, s, o) {
  const { face = 'D', walk = 0, push = false, sweep = 0, happy = false } = o;
  const step = Math.abs(Math.sin(walk * Math.PI));
  c.translate(x, y - step * s * 0.05 - (happy ? s * 0.05 : 0));
  // Sweeping sways, pushing leans, walking closes and opens the legs.
  if (sweep && !push) c.rotate(Math.sin(sweep * 9) * 0.05);
  if (push) c.transform(1, 0, { L: 0.24, R: -0.24 }[face] || 0, { U: 0.9, D: 0.9 }[face] || 1, 0, 0);
  const k = (s * 0.94) / 350;
  c.scale((face === 'L' ? -1 : 1) * k * (1 - step * 0.34), k);
  c.translate(0, -212);
}
/** One of me, in one ink. */
export function drawMe(c, x, y, s, o = {}) {
  c.save();
  pose(c, x, y, s, o);
  c.fillStyle = o.color || COLORS[0];
  c.fill(MAN);
  c.restore();
  if (o.num) {
    // The number is the face.
    c.save();
    const lean = o.push ? ({ L: -0.24, R: 0.24 }[o.face] || 0) * s * 0.8 : 0;
    c.translate(x + lean, y - s * 0.825 - Math.abs(Math.sin((o.walk || 0) * Math.PI)) * s * 0.05 - (o.happy ? s * 0.05 : 0));
    c.fillStyle = BLACK;
    c.font = `900 ${s * 0.21}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(o.num, 0, s * 0.072);
    c.restore();
  }
}

export function drawDust(c, x, y, s, wob = 0) {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  c.rotate(Math.sin(wob) * 0.08);
  c.fillStyle = BLACK;
  c.beginPath();
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = i % 2 ? 29 : 20;
    c.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.9);
  }
  c.fill();
  c.strokeStyle = PAPER;
  c.lineWidth = 3.6;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const a = i * 0.55;
    const r = 2 + i * 0.6;
    c.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.9);
  }
  c.stroke();
  c.restore();
}

/** A chest as on the poster: solid black, its drawers and its weight left in paper. */
function furniture(c, x, y, w, h, s, weight, label) {
  const p = s * 0.04;
  const [X, Y, W, H] = [x + p, y + p, w - p * 2, h - p * 2];
  // The misprint at the edges is the inks that make the black: as many as people are needed.
  COLORS.slice(0, weight).forEach((ink, i) => {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = ink;
    const d = s * 0.035;
    c.fillRect(X + [-d, d, 0][i], Y + [d, -d * 0.4, d * 1.6][i], W, H);
  });
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = weight === 1 ? '#8a5f34' : BLACK;
  c.fillRect(X, Y, W, H);
  c.strokeStyle = PAPER;
  c.lineWidth = Math.max(1.2, s * 0.035);
  if (weight === 1) {
    c.beginPath();
    c.moveTo(X, Y + H * 0.2);
    c.lineTo(X + W, Y + H * 0.2);
    c.moveTo(X + W / 2, Y);
    c.lineTo(X + W / 2, Y + H * 0.2);
    c.stroke();
  } else {
    const n = Math.max(1, Math.round(w / s));
    const m = Math.max(1, Math.round(h / s));
    const g = s * 0.09;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) c.strokeRect(X + (W / n) * i + g, Y + (H / m) * j + g, W / n - g * 2, H / m - g * 2);
  }
  const size = s * (weight === 1 ? 0.36 : 0.5);
  c.font = `900 ${size}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const tw = c.measureText(label).width;
  const [cx, cy] = [x + w / 2, y + h / 2 + (weight === 1 ? s * 0.06 : h < s * 1.5 ? -s * 0.1 : 0)];
  if (weight > 1) {
    c.fillStyle = BLACK;
    c.fillRect(cx - tw / 2 - s * 0.05, cy - size * 0.52, tw + s * 0.1, size * 1.04);
  }
  c.fillStyle = PAPER;
  c.fillText(label, cx, cy + size * 0.36);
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
  const line = (list, color, width) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (const [a, b, d, e] of list) {
      c.moveTo(a, b);
      c.lineTo(d, e);
    }
    c.stroke();
  };

  // floor: a tint, its grain, and the squares one step wide left in paper
  for (let i = 0; i < w * h; i++) {
    if (room.wall[i]) continue;
    const [px, py] = [X(i), Y(i)];
    c.fillStyle = f.base;
    c.fillRect(px, py, s + 0.6, s + 0.6);
    // one step, one square: tiles take turns in two tints, boards and mats keep their fine grain
    if (info.floor === 'tile' && ((i % w) + Math.floor(i / w)) % 2) {
      c.fillStyle = f.line;
      c.globalAlpha = 0.55;
      c.fillRect(px, py, s + 0.6, s + 0.6);
      c.globalAlpha = 1;
    }
    const n = info.floor === 'tatami' ? 8 : info.floor === 'wood' ? 4 : 1;
    const grain = [];
    for (let j = 1; j < n; j++) grain.push([px, py + (s * j) / n, px + s, py + (s * j) / n]);
    line(grain, f.line, Math.max(1, s * 0.022));
    line([[px, py, px + s, py], [px, py, px, py + s]], PAPER, Math.max(1.5, s * 0.045));
  }
  // mats: the mark, pressed when somebody stands on it
  for (const m of room.mats) {
    const [px, py] = [X(m.cell) + s / 2, Y(m.cell) + s / 2];
    const down = to.people.includes(m.cell) || to.pieces.some((p, q) => room.pieces[q].off.some((o) => p + o === m.cell));
    c.fillStyle = down ? BLACK : PAPER;
    c.strokeStyle = BLACK;
    c.lineWidth = s * 0.06;
    mark(c, m.id, px, py, s * 0.36);
    c.fill();
    c.stroke();
    if (!down) {
      c.fillStyle = BLACK;
      mark(c, m.id, px, py, s * 0.17);
      c.fill();
    }
  }
  // walls, with a paper front where there is a room below
  for (let i = 0; i < w * h; i++) {
    if (!room.wall[i]) continue;
    c.fillStyle = BLACK;
    c.fillRect(X(i), Y(i), s + 0.6, s + 0.6);
  }
  c.fillStyle = PAPER;
  for (let i = 0; i + w < w * h; i++) if (room.wall[i] && !room.wall[i + w]) c.fillRect(X(i) - 0.3, Y(i) + s * 0.46, s + 0.6, s * 0.48);
  // doors: paper in a black frame, with the mark of their mat
  for (const d of room.doors) {
    const [px, py] = [X(d.cell), Y(d.cell)];
    const o = info.doorOpen.get(d.cell) ?? 0;
    const side = room.wall[d.cell - 1] && room.wall[d.cell + 1];
    c.fillStyle = f.base;
    c.fillRect(px, py, s + 0.6, s + 0.6);
    c.save();
    c.beginPath();
    c.rect(px, py, s, s);
    c.clip();
    const dx = side ? px + o * s * 0.84 : px + s * 0.2;
    const dy = side ? py : py - o * s * 0.84;
    const dw = side ? s : s * 0.6;
    c.fillStyle = BLACK;
    c.fillRect(dx, dy, dw, s);
    c.fillStyle = PAPER;
    c.fillRect(dx + s * 0.07, dy + s * 0.07, dw - s * 0.14, s * 0.86);
    c.fillStyle = BLACK;
    mark(c, d.id, dx + dw / 2, dy + s / 2, s * 0.2);
    c.fill();
    c.restore();
  }
  // the way each self has walked, printed on the floor in its own ink; the way it still has to go, as dots
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.lineCap = c.lineJoin = 'round';
  const lane = (i) => (i - ((info.trails?.length || 1) - 1) / 2) * s * 0.13;
  (info.trails || []).forEach((cells, i) => {
    const q = lane(i);
    c.strokeStyle = info.inks ? info.inks[i] : info.people[i].color;
    c.lineWidth = s * 0.3;
    c.beginPath();
    c.moveTo(X(cells[0]) + s / 2 + q, Y(cells[0]) + s / 2 + q);
    for (const p of cells) c.lineTo(X(p) + s / 2 + q, Y(p) + s / 2 + q);
    if (k < 1) c.lineTo(mix(X(from.people[i]), X(to.people[i])) + s / 2 + q, mix(Y(from.people[i]), Y(to.people[i])) + s / 2 + q);
    c.stroke();
  });
  (info.ahead || []).forEach(({ way }, i) => {
    const q = lane(i);
    c.fillStyle = info.people[i].color;
    for (let t = 1; t < way.length; t++) {
      if (way[t] === way[t - 1]) continue;
      for (const u of [0.33, 0.66, 1]) {
        c.beginPath();
        c.arc(X(way[t - 1]) + (X(way[t]) - X(way[t - 1])) * u + s / 2 + q, Y(way[t - 1]) + (Y(way[t]) - Y(way[t - 1])) * u + s / 2 + q, s * (u === 1 ? 0.12 : 0.055), 0, 7);
        c.fill();
      }
    }
  });
  c.restore();
  // everything that stands, from the back to the front
  const list = [];
  const covered = new Set();
  room.pieces.forEach((p, q) => p.off.forEach((o) => covered.add(to.pieces[q] + o)));
  for (const d of room.dust) {
    if (k < 0.6 ? !from.dust.has(d) : !to.dust.has(d)) continue;
    const y = Y(d);
    if (!covered.has(d)) list.push({ z: y + s * 0.4, f: () => drawDust(c, X(d) + s / 2, y + s * 0.52, s, info.time * 2 + d) });
    else {
      const at = covered.has(d + w) ? 0.24 : 0.8; // clear of the 「2人」 in the middle of a tall chest
      list.push({
        z: 1e6 + y, // over every chest, however tall: dust nobody can see is dust nobody can sweep
        f: () => {
          c.fillStyle = PAPER;
          c.beginPath();
          c.arc(X(d) + s * 0.24, y + s * at, s * 0.2, 0, 7);
          c.fill();
          drawDust(c, X(d) + s * 0.24, y + s * at, s * 0.56, info.time * 3 + d);
        },
      });
    }
  }
  room.pieces.forEach((p, q) => {
    const [a, b] = [from.pieces[q], to.pieces[q]];
    const xs = p.cells.map((t) => t[0]);
    const ys = p.cells.map((t) => t[1]);
    const pw = (Math.max(...xs) - Math.min(...xs) + 1) * s;
    const ph = (Math.max(...ys) - Math.min(...ys) + 1) * s;
    const shake = info.strained.includes(q) && k < 1 ? Math.sin(k * 40) * s * 0.03 : 0;
    const px = mix(X(a), X(b)) + shake;
    const py = mix(Y(a), Y(b));
    list.push({ z: py + ph, f: () => furniture(c, px, py, pw, ph, s, p.weight, `${p.weight}人`) });
  });
  list.sort((a, b) => a.z - b.z).forEach((e) => e.f());

  // The selves come last and are printed over each other: paper first, then one ink after another.
  const crowd = new Map();
  const people = from.people.map((a, i) => {
    const b = to.people[i];
    const who = info.people[i];
    const n = crowd.get(b) || 0;
    crowd.set(b, n + 1);
    const bump = info.bumped.includes(i) ? Math.sin(k * Math.PI) * s * 0.12 : 0;
    const d = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[who.act] || [0, 0];
    return { who, walk: a !== b ? k : 0, x: mix(X(a), X(b)) + s / 2 + d[0] * bump + n * s * 0.17, y: mix(Y(a), Y(b)) + s * 0.95 + d[1] * bump - n * s * 0.04 };
  });
  for (const p of people) {
    c.save();
    pose(c, p.x, p.y, s, { ...p.who, walk: p.walk });
    c.fillStyle = c.strokeStyle = PAPER;
    c.lineWidth = 26;
    c.lineJoin = 'round';
    c.stroke(MAN);
    c.fill(MAN);
    c.restore();
  }
  c.globalCompositeOperation = 'multiply';
  for (const p of people) drawMe(c, p.x, p.y, s, { ...p.who, num: 0, walk: p.walk });
  c.globalCompositeOperation = 'source-over';
  for (const p of people) {
    const { who, x, y } = p;
    drawMe(c, x, y, s, { ...who, color: 'transparent', walk: p.walk });
    if (who.me) {
      // the one you are walking now
      c.fillStyle = BLACK;
      c.beginPath();
      c.moveTo(x, y - s * 1.0);
      c.lineTo(x - s * 0.13, y - s * 1.19);
      c.lineTo(x + s * 0.13, y - s * 1.19);
      c.fill();
    }
  }
  // when an earlier self will lean on something heavy: a round stamp of its ink on that edge, with the steps until then
  (info.ahead || []).forEach(({ push }, i) => {
    if (!push || k < 1) return;
    const x = (X(push.from) + X(push.cell)) / 2 + s / 2;
    const y = (Y(push.from) + Y(push.cell)) / 2 + s / 2;
    const r = Math.max(12, s * 0.23);
    c.fillStyle = info.people[i].color;
    c.strokeStyle = BLACK;
    c.lineWidth = Math.max(2, s * 0.05);
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = BLACK;
    c.font = `900 ${r * (push.in ? 1.35 : 0.85)}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(push.in || 'いま', x, y + r * (push.in ? 0.48 : 0.3));
  });
  // puffs where dust went
  for (const p of info.puffs) {
    const u = (info.time - p.t) / 0.45;
    if (u < 0 || u > 1) continue;
    c.globalAlpha = 1 - u;
    c.fillStyle = BLACK;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + p.cell;
      c.beginPath();
      c.arc(X(p.cell) + s / 2 + Math.cos(a) * s * 0.5 * u, Y(p.cell) + s * 0.5 + Math.sin(a) * s * 0.35 * u, s * 0.07 * (1 - u * 0.5), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  // said aloud
  for (const b of info.says) {
    const i = to.people[b.i];
    c.font = `900 ${Math.max(15, s * 0.32)}px ${FONT}`;
    const hh = Math.max(24, s * 0.5);
    const tw = c.measureText(b.text).width + s * 0.32;
    const bx = Math.min(Math.max(X(i) + s / 2 - tw / 2, 4), view.W - tw - 4);
    const by = Math.max(4, Y(i) - s * 0.2 - hh);
    c.fillStyle = PAPER;
    c.fillRect(bx - 2.5, by - 2.5, tw + 5, hh + 5);
    c.fillStyle = BLACK;
    c.fillRect(bx, by, tw, hh);
    c.fillStyle = PAPER;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(b.text, bx + tw / 2, by + hh * 0.53);
  }
}

/** 茶の間: everyone who has finished, lying on the tatami in the shape of 大. `n` people, `night` 0..1. */
export function drawRest(c, W, H, n, time, night, all) {
  const tall = H > W;
  const hz = H * (tall ? 0.36 : 0.4);
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
  // the window: the sky is printed too
  const ww = tall ? Math.min(W * 0.62, hz * 0.95) : Math.min(W * 0.34, hz * 1.15);
  const [wx, wy, wh] = [W - ww - (tall ? 22 : W * 0.08), hz - ww * 0.72 - 24, ww * 0.66];
  const dawn = night > 0.99;
  c.save();
  c.beginPath();
  c.rect(wx, wy, ww, wh);
  c.clip();
  c.fillStyle = dawn ? '#ffe37a' : night > 0.5 ? '#2a4e9c' : '#bfe4ef';
  c.fillRect(wx, wy, ww, wh);
  c.globalCompositeOperation = 'multiply';
  if (dawn) {
    c.fillStyle = COLORS[1];
    c.beginPath();
    c.arc(wx + ww * 0.5, wy + wh * 0.66, ww * 0.2, 0, 7);
    c.fill();
  }
  c.fillStyle = COLORS[0];
  c.beginPath();
  c.moveTo(wx, wy + wh);
  for (const [a, b] of [[0, 0.72], [0.3, 0.6], [0.62, 0.8], [1, 0.66]]) c.lineTo(wx + ww * a, wy + wh * b);
  c.lineTo(wx + ww, wy + wh);
  c.fill();
  c.restore();
  c.strokeStyle = BLACK;
  c.lineWidth = Math.max(5, ww * 0.035);
  c.strokeRect(wx, wy, ww, wh);
  c.beginPath();
  c.moveTo(wx + ww / 2, wy);
  c.lineTo(wx + ww / 2, wy + wh);
  c.stroke();
  // tatami
  c.fillStyle = FLOORS.tatami.base;
  c.fillRect(0, hz, W, H - hz);
  c.strokeStyle = BLACK;
  c.lineWidth = 4;
  c.beginPath();
  for (let i = -4; i <= 4; i++) {
    c.moveTo(W / 2 + i * W * 0.24, hz);
    c.lineTo(W / 2 + i * W * 0.44, H);
  }
  c.moveTo(0, hz + (H - hz) * 0.4);
  c.lineTo(W, hz + (H - hz) * 0.4);
  c.stroke();
  c.fillStyle = BLACK;
  c.fillRect(0, hz - 6, W, 9);
  // everyone, wherever there was room to fall
  const floor = H - hz;
  const s = Math.min(W * 0.42, floor * 0.6, Math.sqrt((W * floor) / Math.max(3, n)) * 1.18);
  const cols = Math.max(1, Math.round(Math.sqrt((n * W) / floor)));
  const rows = Math.ceil(n / cols);
  c.save();
  c.beginPath();
  c.rect(0, hz + 3, W, floor);
  c.clip();
  c.globalCompositeOperation = 'multiply';
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const inRow = Math.min(cols, n - r * cols);
    const x = (((i % cols) + 0.5 + (((i * 37) % 11) - 5) * 0.026) / inRow) * W;
    const y = hz + ((r + 0.5 + (((i * 53) % 13) - 6) * 0.02) / rows) * floor;
    c.save();
    c.translate(x, y);
    c.rotate((((i * 71) % 23) / 23 - 0.5) * 2.2 + (i % 5 === 3 ? Math.PI : 0));
    const breath = 1 + Math.sin(time * 1.4 + i * 1.7) * 0.012;
    const k = (s / 350) * breath * (all && Math.sin(time * 2 + i) > 0.92 ? 1.05 : 1);
    c.scale(i % 2 ? k : -k, k);
    c.translate(0, -37);
    c.fillStyle = COLORS[(i * 7 + (i >> 2)) % 5];
    c.fill(MAN);
    c.restore();
  }
  c.restore();
}

/** The picture to send, after the poster: everyone who did it, all of them me, printed side by side; the clean room above. */
export function drawPhoto(c, W, H, room, state, { floor, used, name, words, trails }) {
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
  // the room
  const s = Math.min(560 / (room.w - 1.2), 330 / (room.h - 0.9));
  const [w, h] = [s * (room.w - 1.24), s * (room.h - 0.94)];
  const [x0, y0] = [70, 60 + (330 - h) / 2];
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.clip();
  drawRoom(c, { s, ox: x0 - s * 0.62, oy: y0 - s * 0.32, W }, room, state, state, 1, { floor, time: 0, doorOpen: new Map(), strained: [], bumped: [], people: [], puffs: [], says: [], trails, inks: COLORS });
  c.restore();
  // its name and the count, in letters printed out of register
  c.globalCompositeOperation = 'multiply';
  c.textAlign = 'center';
  const tx = (x0 + w + W) / 2 + 6;
  const room4 = W - x0 - w - 90;
  [[COLORS[0], -5, 3], [COLORS[1], 0, -3], [COLORS[2], 6, 4]].forEach(([ink, dx, dy]) => {
    c.fillStyle = ink;
    [[name, 180, 96], [words, 330, 118]].forEach(([t, y, size]) => {
      c.font = `900 ${size}px ${FONT}`;
      const tw = c.measureText(t).width;
      if (tw > room4) c.font = `900 ${(size * room4) / tw}px ${FONT}`;
      c.fillText(t, tx + dx, y + dy);
    });
  });
  // the selves
  const size = 372;
  const gap = Math.min(250, (W - 420) / Math.max(1, used - 1));
  for (let i = 0; i < used; i++) drawMe(c, W / 2 + (i - (used - 1) / 2) * gap, 786 - (i % 2) * 10, size, { color: COLORS[i % 5] });
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = BLACK;
  const says = used === 1 ? ['ぜんぶ、わたし'] : ['わたし', 'わたしも', '同じく', 'わたしです', '右に同じ'];
  for (let i = 0; i < used; i++) {
    const x = W / 2 + (i - (used - 1) / 2) * gap;
    c.font = `900 32px ${FONT}`;
    c.fillText(says[i], x, 786 - size * 0.94 - 14 - (i % 2) * 10);
  }
}
