/**
 * The picture of 部長の実況中継: the tortoise from close by, a tape measure, the goal, the commentators'
 * table and the people behind the rope. He stands still in it. Only while everybody's eyes are shut does
 * he move, and then the picture is the inside of your eyelids, unless you peek.
 */
import { clamp01, ease, lerp } from '../film/engine';
import { lightAt, mix } from './draw';
import { EYES_SHUT, type Goal, type Live, type Pose, type Round } from './live';
import { mulberry } from './rng';
import { jst } from './clock';
import type { Slot } from './schedule';

const TAU = Math.PI * 2;
const BLINK = 0.22;

interface Moment {
  /** Rounds that are over. */
  done: number;
  /** 0 eyes open, 1 shut. */
  shut: number;
  /** How far through the shut time, 0–1; undefined while the eyes are open. */
  k?: number;
}
/** What the eyes see at `t` seconds into the slot. */
export function momentAt(slot: Slot, t: number): Moment {
  let done = 0;
  for (const l of slot.lines) {
    if (l.text !== EYES_SHUT) continue;
    if (t < l.at) break;
    const p = t - l.at;
    if (p < l.len) return { done, shut: Math.min(clamp01(p / BLINK), clamp01((l.len - p) / BLINK)), k: p / l.len };
    done++;
  }
  return { done, shut: 0 };
}

const START: Omit<Round, 'cm'> = { to: 0, pose: 'stand', face: 1 };

export function drawLive(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, slot: Slot & { live: Live }, peek: boolean, still = false): void {
  const { live } = slot;
  const { hour, minute } = jst(sec);
  const light = lightAt(hour + minute / 60);
  const { sky } = slot;
  const t = still ? 0 : sec;
  const m = momentAt(slot, sec - slot.start);

  // 560 units high, and never narrower than 620.
  const s = Math.min(height / 560, width / 620);
  const W = width / s;
  const H = height / s;
  const G = H * 0.6;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const c = (hex: string, own = 0.62) => mix(hex, '#131a38', light.dark * own);
  const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const oval = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0, from = 0, to = TAU) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, turn, from, to);
    ctx.fill();
  };
  const line = (pts: readonly (readonly [number, number])[], stroke: string, w: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const shape = (pts: readonly (readonly [number, number])[], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };

  // Sky, hedge, ground
  const grey = sky === 'clear' || sky === 'wind' ? 0 : 0.5;
  const air = ctx.createLinearGradient(0, 0, 0, G);
  air.addColorStop(0, mix(light.sky, light.dark > 0.5 ? '#1c2233' : '#a9b2bc', grey));
  air.addColorStop(1, mix(light.low, light.dark > 0.5 ? '#2c3346' : '#d3d8dc', grey));
  ctx.fillStyle = air;
  ctx.fillRect(0, 0, W, H);
  const r = mulberry(live.goalAt * 31 + live.district.length);
  for (let x = -20; x < W + 60; x += 46) oval(x + r() * 20, G - 74 - r() * 22, 44, 40, c('#5f8a63', 0.72));
  rect(0, G - 78, W, 90, c('#5f8a63', 0.72));
  const snow = sky === 'snow';
  rect(0, G - 8, W, H - G + 8, c(snow ? '#eef2f4' : '#c9b78e'));
  rect(0, G - 8, W, 10, c(snow ? '#dbe2e8' : '#a9b98c'));

  // People behind the rope. Those who are honest cover their eyes.
  const crowd = live.night ? 0 : Math.floor(W / 74);
  const COATS = ['#c4532d', '#46518c', '#e0b32f', '#4d8a5b', '#8a5b83', '#3f6fae'];
  for (let i = 0; i < crowd; i++) {
    const x = 34 + i * 74 + r() * 26;
    const tall = 8 + r() * 26;
    const coat = c(COATS[Math.floor(r() * COATS.length)]);
    const y = G - 62 - tall;
    const skin = c('#e8c3a0');
    // Nobody stands behind the commentators.
    if (x < 204) continue;
    rect(x - 19, y + 14, 38, 76, coat, 14);
    oval(x, y, 16, 17, skin);
    oval(x, y - 6, 17, 12, c(['#2a2320', '#6b4b2f', '#8b8f98'][i % 3]), 0, Math.PI, TAU);
    if (m.shut > 0.5 && i % 5 !== 3) {
      line([[x - 16, y + 34], [x - 13, y + 1], [x - 2, y - 1]], coat, 9);
      line([[x + 16, y + 34], [x + 13, y + 1], [x + 2, y - 1]], coat, 9);
      oval(x - 5, y - 1, 7, 5, skin);
      oval(x + 5, y - 1, 7, 5, skin);
    } else for (const e of [-6, 6]) oval(x + e, y - 1, 2, 2.4, '#1b1b22');
  }
  if (crowd) {
    line([[0, G - 26], [W, G - 26]], c('#c4261a'), 4);
    for (let x = 24; x < W; x += 150) rect(x - 4, G - 40, 8, 44, c('#f3f4f6'), 3);
  }

  // The commentators' table on the left
  const tx = 96;
  const ty = G + 8;
  const booth = (x: number, coat: string, hair: string, tie: boolean) => {
    rect(x - 23, ty - 62, 46, 62, c(coat), 14);
    if (tie) shape([[x - 4, ty - 58], [x + 4, ty - 58], [x + 6, ty - 26], [x, ty - 18], [x - 6, ty - 26]], c('#a3302a'));
    oval(x, ty - 78, 19, 20, c('#e8c3a0'));
    oval(x, ty - 85, 20, 14, c(hair), 0, Math.PI, TAU);
    for (const e of [-6, 6]) {
      if (m.shut > 0.5) line([[x + e - 3, ty - 78], [x + e + 3, ty - 78]], '#1b1b22', 2);
      else oval(x + e, ty - 78, 2.2, 2.6, '#1b1b22');
    }
  };
  booth(tx - 38, live.night ? '#46518c' : '#e2622f', '#3a2620', false);
  booth(tx + 38, live.night ? '#7d93b8' : '#5b5f6b', '#b9bcc4', true);
  rect(tx - 82, ty - 24, 164, 12, c('#f3f4f6'), 4);
  rect(tx - 74, ty - 14, 148, 48, c('#ffffff'), 3);
  ctx.fillStyle = '#0f1014';
  ctx.font = '800 26px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('実況席', tx, ty + 11);
  line([[tx - 38, ty - 24], [tx - 30, ty - 50]], c('#3c414c'), 4);
  oval(tx - 29, ty - 53, 6, 7, c('#3c414c'));

  // The tape measure along the ground: 0 at the start, a mark each 10 cm.
  const reach = Math.max(live.goalAt, ...live.rounds.map((x) => x.to), 60) + 14;
  const x0 = live.night ? W * 0.52 : Math.min(150, W * 0.2);
  const px = live.night ? 6 : (W - x0 - 112) / reach;
  const X = (cm: number) => x0 + cm * px;
  const floor = G + (H - G) * 0.6;
  if (!live.night) {
    const tape = floor + 26;
    rect(X(-24), tape, W, 26, c('#ffe500', 0.4));
    ctx.font = '800 15px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif';
    for (let cm = -20; X(cm) < W + 20; cm += 10) {
      const fifty = cm % 50 === 0;
      line([[X(cm), tape], [X(cm), tape + (fifty ? 12 : 7)]], '#17160a', 2);
      if (fifty) {
        ctx.fillStyle = '#17160a';
        ctx.fillText(String(cm), X(cm) + (cm ? 0 : 0), tape + 19);
      }
    }
    drawGoal(live.goal, X(live.goalAt), floor);
  }

  // Him
  const before = m.done ? live.rounds[m.done - 1] : START;
  const next = live.rounds[m.done];
  const size = Math.min(1.35, H / 470);
  if (m.k !== undefined && next && peek) {
    if (live.night) atWork(X(before.to), floor);
    else running(X(lerp(before.to, next.to, ease(clamp01((m.k - 0.12) / 0.7)))), floor, next.to < before.to ? -1 : next.face);
  } else {
    const seen = m.k !== undefined && m.k > 0.5 && next ? next : before;
    const last = live.rounds[m.done - 1];
    // Where he got to, dust still hangs in the air.
    const since = last ? sinceOpen(slot, sec - slot.start) : 9;
    if (last && Math.abs(last.cm) > 10 && !live.night && since < 1.6) {
      ctx.globalAlpha = 0.5 * (1 - since / 1.6);
      for (let i = 0; i < 7; i++) oval(X(lerp(last.to - last.cm, last.to, i / 7)) - 20, floor - 8 - since * 14, 12 + since * 16, 8 + since * 9, c('#efe3c6'));
      ctx.globalAlpha = 1;
    }
    tortoise(X(seen.to), floor, seen.face, m.done === 0 && live.night ? 'asleep' : seen.pose);
  }

  // The board: what the tape says now
  if (!live.night) {
    const cm = m.k !== undefined ? undefined : before.to;
    rect(W - 190, 22, 168, 76, '#0f1014', 16);
    ctx.fillStyle = '#ffe500';
    ctx.font = '800 38px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif';
    ctx.fillText(cm === undefined ? '？' : String(cm), W - 124, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif';
    ctx.fillText('cm', W - 58, 66);
  }

  if (snow || sky === 'rain') {
    ctx.globalAlpha = snow ? 0.9 : 0.45;
    for (let i = 0; i < 60; i++) {
      const y = (i * 71 + t * (snow ? 34 + (i % 5) * 7 : 620)) % (H + 20) - 10;
      const x = (i * 131.7 + (snow ? Math.sin(t * 0.7 + i) * 18 : 0)) % W;
      if (snow) oval(x, y, 2 + (i % 3), 2 + (i % 3), '#ffffff');
      else line([[x, y], [x - 4, y + 18]], '#e6f0f8', 2);
    }
    ctx.globalAlpha = 1;
  }

  if (m.shut && !still) lids();

  /** The inside of the eyelids. Peeking leaves a slit where he is. */
  function lids() {
    const mid = floor - 62 * size;
    const gap = peek ? lerp(H, 88 * size, m.shut) : lerp(H, 0, m.shut);
    const curve = lerp(0, 34, m.shut);
    for (const up of [true, false]) {
      const edge = up ? Math.max(-curve, mid - gap) : Math.min(H + curve, mid + gap * 0.9);
      ctx.fillStyle = up ? '#2b1512' : '#231010';
      ctx.beginPath();
      ctx.moveTo(-10, up ? -10 : H + 10);
      ctx.lineTo(-10, edge);
      ctx.quadraticCurveTo(W / 2, edge + (up ? -curve : curve) * (peek ? 0.6 : -0.6), W + 10, edge);
      ctx.lineTo(W + 10, up ? -10 : H + 10);
      ctx.fill();
      if (peek) for (let x = 12; x < W; x += 26) line([[x, edge + (up ? -4 : 4)], [x + (x - W / 2) * 0.03, edge + (up ? 14 : -10)]], '#140a0a', 3);
    }
    if (peek) return;
    // What floats there when you shut your eyes by day.
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.1 * m.shut * (1 - light.dark * 0.6);
      oval(W * (0.2 + 0.15 * i) + Math.sin(t * 0.9 + i * 2) * 26, H * (0.35 + 0.08 * ((i * 2) % 5)) + Math.cos(t * 0.7 + i) * 18, 46 + i * 9, 30 + i * 6, '#e2703a');
    }
    ctx.globalAlpha = 1;
  }

  function shell(x: number, y: number, k: number) {
    oval(x, y, 62 * k, 50 * k, c('#5d6b3a'), 0, Math.PI, TAU);
    rect(x - 64 * k, y - 5 * k, 128 * k, 12 * k, c('#7d8a4c'), 6 * k);
    for (const [dx, dy] of [[-32, -18], [0, -28], [32, -18]] as const)
      shape(Array.from({ length: 6 }, (_, i) => [x + (dx + Math.cos((i / 6) * TAU) * 14) * k, y + (dy + Math.sin((i / 6) * TAU) * 12) * k] as const), c('#76864a'));
  }
  function head(x: number, y: number, k: number, eyes: 'side' | 'front' | 'shut') {
    oval(x, y, 19 * k, 15 * k, c('#9aab66'));
    if (eyes === 'front') for (const e of [-7, 7]) oval(x + e * k, y - 3 * k, 3 * k, 3.6 * k, '#14160c');
    else if (eyes === 'side') oval(x + 7 * k, y - 4 * k, 2.8 * k, 3.4 * k, '#14160c');
    else line([[x + 3 * k, y - 3 * k], [x + 11 * k, y - 3 * k]], '#14160c', 2.4 * k);
    line(eyes === 'front' ? [[x - 5 * k, y + 6 * k], [x + 5 * k, y + 6 * k]] : [[x + 7 * k, y + 6 * k], [x + 16 * k, y + 5 * k]], '#4c5730', 2 * k);
  }
  function tortoise(x: number, y: number, face: 1 | -1, pose: Pose) {
    const k = size;
    ctx.save();
    ctx.translate(x, y);
    oval(0, 4 * k, 74 * k, 9 * k, 'rgba(20,16,10,0.22)');
    ctx.scale(face, 1);
    const kick = pose === 'dream' ? Math.sin(t * 7) * 8 : 0;
    const low = live.night ? 8 : 0;
    const leg = c('#8a9a5b');
    if (pose !== 'shell') for (const [lx, d] of [[-40, kick], [36, -kick]] as const) rect((lx - 11 + d) * k, (-20 + low) * k, 24 * k, (24 - low) * k, leg, 9 * k);
    if (pose !== 'shell') {
      const out = pose === 'asleep' || pose === 'cat' || pose === 'leaf' ? 60 : pose === 'neck' ? 84 : 78;
      const hy = live.night ? (pose === 'neck' ? -22 : -4) : -36;
      line([[50 * k, -16 * k], [out * k, hy * k]], leg, 17 * k);
      head((out + 5) * k, hy * k, k, live.night && pose !== 'neck' ? 'shut' : pose === 'look' ? 'front' : 'side');
      if (pose === 'eat') oval((out + 28) * k, (hy + 6 + Math.sin(t * 6) * 1.5) * k, 15 * k, 7 * k, c('#6fae4e'), -0.4);
    } else oval(56 * k, -12 * k, 9 * k, 9 * k, '#1d2110');
    ctx.translate(0, live.night && !still ? Math.sin(t * 1.4) * 0.8 : 0);
    shell(0, (-12 + low) * k, k);
    if (pose === 'cat') {
      const fur = c('#c98b4a');
      oval(-4 * k, -64 * k, 34 * k, 15 * k, fur);
      oval(26 * k, -70 * k, 13 * k, 12 * k, fur);
      shape([[16 * k, -76 * k], [18 * k, -90 * k], [26 * k, -80 * k]], fur);
      shape([[27 * k, -80 * k], [35 * k, -89 * k], [37 * k, -75 * k]], fur);
      line([[-34 * k, -62 * k], [-50 * k, -48 * k], [-44 * k, (-36 + Math.sin(t) * 3) * k]], fur, 7 * k);
    }
    if (pose === 'leaf') oval(4 * k, -60 * k, 15 * k, 7 * k, c('#c4632d', 0.4), -0.3);
    ctx.restore();
  }
  /** On two legs, at full speed, with his case. Nobody has ever been believed about this. */
  function running(x: number, y: number, face: 1 | -1) {
    const k = size * 0.94;
    const p = t * 24;
    ctx.save();
    ctx.translate(x, y - Math.abs(Math.sin(p)) * 7);
    ctx.scale(face, 1);
    const limb = c('#8a9a5b');
    for (const d of [0, Math.PI]) {
      const a = Math.sin(p + d);
      line([[-4 * k, -26 * k], [(a * 24 - 4) * k, -10 * k], [(a * 34 - 10) * k, (a > 0 ? 0 : -14) * k]], limb, 13 * k);
    }
    line([[6 * k, -66 * k], [(24 + Math.sin(p) * 14) * k, -52 * k], [(34 + Math.sin(p) * 18) * k, -62 * k]], limb, 11 * k);
    ctx.save();
    ctx.translate(-4 * k, -58 * k);
    ctx.rotate(-1.18);
    shell(0, 0, k * 0.78);
    ctx.restore();
    line([[8 * k, -92 * k], [22 * k, -110 * k]], limb, 15 * k);
    head(29 * k, -114 * k, k, 'side');
    const hx = (-30 - Math.sin(p) * 10) * k;
    line([[-6 * k, -72 * k], [hx, -50 * k]], limb, 11 * k);
    rect(hx - 20 * k, -48 * k, 40 * k, 27 * k, c('#5b3a24'), 4 * k);
    line([[hx - 7 * k, -49 * k], [hx - 7 * k, -55 * k], [hx + 7 * k, -55 * k], [hx + 7 * k, -49 * k]], c('#5b3a24'), 3 * k);
    ctx.restore();
    ctx.globalAlpha = 0.6;
    for (let i = 1; i < 5; i++) oval(x - face * (34 + i * 22), y - 5 - ((t * 60 + i * 9) % 14), 13 - i * 2, 9 - i, c('#efe3c6'));
    ctx.globalAlpha = 1;
  }
  /** What he does at night instead of sleeping: the papers. */
  function atWork(x: number, y: number) {
    const k = size;
    const glow = ctx.createRadialGradient(x + 74 * k, y - 70 * k, 6, x + 74 * k, y - 60 * k, 170 * k);
    glow.addColorStop(0, 'rgba(255,222,130,0.75)');
    glow.addColorStop(1, 'rgba(255,222,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 160 * k, y - 250 * k, 420 * k, 300 * k);
    ctx.save();
    ctx.translate(x, y);
    line([[0, -14 * k], [24 * k, -4 * k]], '#8a9a5b', 15 * k);
    ctx.save();
    ctx.translate(-8 * k, -44 * k);
    ctx.rotate(-1.3);
    shell(0, 0, k * 0.8);
    ctx.restore();
    line([[6 * k, -80 * k], [18 * k, -94 * k]], '#8a9a5b', 15 * k);
    head(25 * k, -98 * k, k, 'side');
    // Reading glasses, low table, a pile that does not get smaller
    ctx.strokeStyle = '#1b1b22';
    ctx.lineWidth = 2.4 * k;
    ctx.beginPath();
    ctx.arc(32 * k, -101 * k, 6.5 * k, 0, TAU);
    ctx.stroke();
    rect(38 * k, -34 * k, 124 * k, 8 * k, '#8a5b34', 2);
    for (const lx of [46, 148]) rect(lx * k, -28 * k, 7 * k, 28 * k, '#6f4727');
    for (let i = 0; i < 9; i++) rect((112 + (i % 2) * 3) * k, (-40 - i * 5) * k, 40 * k, 4 * k, i % 2 ? '#f4efe2' : '#ffffff');
    rect(50 * k, -38 * k, 40 * k, 4 * k, '#ffffff');
    const w = Math.sin(t * 13) * 5;
    line([[2 * k, -62 * k], [36 * k, -52 * k], [(66 + w) * k, -43 * k]], '#8a9a5b', 11 * k);
    line([[(66 + w) * k, -40 * k], [(74 + w) * k, -60 * k]], '#c4261a', 3.4 * k);
    line([[98 * k, -34 * k], [98 * k, -72 * k], [82 * k, -84 * k]], '#3c414c', 4 * k);
    shape([[64 * k, -78 * k], [92 * k, -92 * k], [94 * k, -72 * k]], '#ffe500');
    ctx.restore();
  }
  function drawGoal(goal: Goal, x: number, y: number) {
    if (goal === '白菜') {
      oval(x, y - 24, 25, 32, c('#f1f4dd'));
      for (const a of [-0.5, 0.5, 0]) oval(x + a * 26, y - 34, 15, 28, c(a ? '#a9cf7c' : '#c9e29a'), a * 0.7);
      for (const a of [-7, 0, 7]) line([[x + a * 0.5, y], [x + a, y - 34]], c('#fbfcf2'), 5);
    } else if (goal === 'みかん') {
      oval(x, y - 20, 24, 21, c('#f08a24'));
      oval(x + 3, y - 41, 9, 4, c('#4d8a3b'), -0.4);
      oval(x - 9, y - 27, 5, 3.4, c('#f9b567'), -0.6);
    } else if (goal === '左の長ぐつ') {
      shape([[x - 18, y - 66], [x + 12, y - 66], [x + 13, y - 24], [x + 34, y - 16], [x + 36, y], [x - 18, y]], c('#e0b32f'));
      rect(x - 20, y - 70, 34, 9, c('#b98d1c'), 3);
      rect(x - 19, y - 5, 56, 6, c('#7c5f14'), 2);
    } else if (goal === '落ちている名刺') {
      shape([[x - 30, y - 2], [x - 18, y - 24], [x + 34, y - 24], [x + 24, y - 2]], '#ffffff');
      line([[x - 12, y - 17], [x + 10, y - 17]], '#8b8f98', 2.4);
      line([[x - 16, y - 10], [x + 18, y - 10]], '#1b1b22', 3.4);
    } else {
      shape([[x - 42, y], [x - 34, y - 17], [x + 36, y - 17], [x + 44, y]], c('#a3302a'));
      line([[x - 34, y - 9], [x + 36, y - 9]], c('#c9584f'), 3);
      oval(x, y - 9, 4, 3, c('#ffe08a'));
    }
  }
}

function sinceOpen(slot: Slot, t: number): number {
  const over = slot.lines.filter((l) => l.text === EYES_SHUT && l.at + l.len <= t).at(-1);
  return over ? t - over.at - over.len : 99;
}
