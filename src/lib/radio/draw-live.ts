/**
 * The picture of 部長の実況中継: the tortoise from close by, a tape measure, the goal, the commentators'
 * table and the people behind the rope, with the town's own houses on the hill behind them. He stands still
 * in it. Only while everybody's eyes are shut does he move, and then the picture is the inside of your
 * eyelids, unless you peek.
 */
import { clamp01, ease, lerp } from '../film/engine';
import { mix, outdoors, penOn as townPen } from './draw';
import { paintHouses } from './draw-houses';
import { TAU, lit, penOn, shade, type Dot, type Pen } from './kasa/pen';
import { EYES_SHUT, type Goal, type Live, type Pose, type Round } from './live';
import { formsOn, litPen, person, still as sheet, type Look } from './near';
import { mulberry } from './rng';
import type { Slot } from './schedule';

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

const SKIN = '#98a565';
const COATS = ['#c4532d', '#46518c', '#d9a62c', '#4d8a5b', '#8a5b83', '#3f7fae', '#7a5a44', '#b8465a'];
const SCARVES = ['#f1e6d2', '#d2503a', '#5c8fb0', '#e0b32f', '#7c9a6a'];
const HAIRS: readonly (readonly [Look['hair'], string])[] = [['cap', '#46518c'], ['bob', '#3a2a26'], ['short', '#6b4b2f'], ['bun', '#9a9da6'], ['cap', '#a8432f'], ['hat', '#5a5148'], ['short', '#26222a'], ['bald', '#8b8f98']];

export function drawLive(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, slot: Slot & { live: Live }, peek: boolean, still = false): void {
  if (!width || !height) return;
  const { live, sky } = slot;
  const out = outdoors(sec, sky);
  const { dark } = out.light;
  const t = still ? 0 : sec;
  const m = momentAt(slot, sec - slot.start);
  const { night } = live;

  // 560 units high, and never narrower than 620.
  const s = Math.min(height / 560, width / 620);
  const W = width / s;
  const H = height / s;
  const G = H * 0.6;
  const floor = G + (H - G) * 0.6;
  const size = Math.min(1.35, H / 470);
  const { cover } = out.scene;
  /** The light comes from where the sun or the moon stands: left before noon. */
  const side = (out.hour < 12 && out.hour >= 6) || out.hour >= 18 ? -1 : 1;
  const r = mulberry(live.goalAt * 31 + live.district.length);

  // Everything that stands still
  sheet(ctx, width, height, `live|${Math.floor(sec / 60)}|${sky}|${live.goalAt}`, (own) => {
    own.setTransform(s, 0, 0, s, 0, 0);
    own.lineCap = 'round';
    own.lineJoin = 'round';
    backdrop(own);
  });
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const bare = penOn(ctx);
  const pen = litPen(ctx, out.wash);
  const { form, ball, limb } = formsOn(pen, side);
  const forms = { form, ball, limb };

  if (!night) board(m.k !== undefined ? '？' : String(m.done ? live.rounds[m.done - 1].to : 0));
  // People behind the rope. Those who are honest cover their eyes.
  const people = night ? 0 : Math.floor((W - 190) / 74);
  for (let i = 0; i < people; i++) {
    const x = 232 + i * 74 + r() * 24;
    const child = r() < 0.26;
    const tall = child ? -6 : 24 + r() * 22;
    const [hair, tone] = child ? (['child', '#2c2422'] as const) : HAIRS[Math.floor(r() * HAIRS.length)];
    const look: Look = {
      coat: COATS[Math.floor(r() * COATS.length)], hair, tone, skin: ['#f0cba8', '#e6b78f', '#d9a57c'][i % 3],
      ...(r() < 0.75 && { scarf: SCARVES[Math.floor(r() * SCARVES.length)] }), glasses: r() < 0.2,
    };
    const breath = still ? 0 : Math.sin(t * 1.5 + i * 1.9) * 0.9;
    const honest = i % 5 !== 3;
    const k = child ? 0.84 : 1;
    const y = G - 66 - tall;
    const hem = child ? 44 : 78;
    pen.oval(x - side * 7, G + 7, 25, 4.5, 'rgba(24,18,34,0.26)');
    for (const e of [-9, 9]) {
      limb([[x + e * k, y + hem * k - 6], [x + e * k, G + 1]], shade(look.coat, 0.55), 10 * k);
      form([[x + e * k - 6, G - 3], [x + e * k + 6, G - 3], [x + e * k + 8, G + 6], [x + e * k - 8, G + 6]], '#4a3a34', 2, 0);
    }
    person(pen, forms, x, y + breath, k, look, m.shut > 0.5 && honest ? 'hands' : 'open', hem);
  }
  if (people) {
    for (let x = 212; x < W + 150; x += 150) {
      if (x < W) {
        form([[x - 4, G + 6, 1], [x - 4, G - 42], [x, G - 47], [x + 4, G - 42], [x + 4, G + 6, 1]], '#f3f1ea', 3, 0);
        if (cover) pen.oval(x, G - 46, 5, 3, '#ffffff');
      }
      pen.flow([[x - 150, G - 36], [x - 75, G - 25], [x, G - 36]], '#8f1f1a', 5);
      pen.flow([[x - 150, G - 37], [x - 75, G - 26], [x, G - 37]], '#d2392c', 3);
    }
  }
  table();

  // The tape measure along the ground: 0 at the start, a mark each 10 cm.
  const reach = Math.max(live.goalAt, ...live.rounds.map((x) => x.to), 60) + 14;
  const x0 = night ? W * 0.56 : Math.min(150, W * 0.2);
  const px = night ? 6 : (W - x0 - 112) / reach;
  const X = (cm: number) => x0 + cm * px;
  if (!night) {
    const y = floor + 26;
    const from = Math.max(26, X(-24));
    pen.rect(from, y + 4, W, 26, 'rgba(24,18,30,0.24)');
    pen.rect(from, y, W, 26, '#ffe500');
    pen.rect(from, y + 23, W, 3, '#cfae00');
    for (let cm = -20; X(cm) < W + 20; cm += 10) {
      if (X(cm) < from + 10) continue;
      const fifty = cm % 50 === 0;
      pen.line([[X(cm), y + 1], [X(cm), y + (fifty ? 11 : 7)]], '#17160a', 2);
      if (fifty) {
        ctx.textBaseline = 'middle';
        pen.text(String(cm), X(cm), y + 18, 14, '#17160a');
      }
    }
    // Its case
    form([[from - 24, y + 28, 1], [from - 25, y - 4], [from - 12, y - 13], [from + 6, y - 9], [from + 12, y + 28, 1]], '#3a3e4b', 5, 1.6);
    ball(from - 7, y + 9, 9, 9, '#c4402f');
    goalAt(live.goal, X(live.goalAt), floor);
  }

  // Him
  const before = m.done ? live.rounds[m.done - 1] : START;
  const next = live.rounds[m.done];
  if (m.k !== undefined && next && peek) {
    if (night) atWork(X(before.to), floor);
    else running(X(lerp(before.to, next.to, ease(clamp01((m.k - 0.12) / 0.7)))), floor, next.to < before.to ? -1 : next.face);
  } else {
    const shown = m.k !== undefined && m.k > 0.5 && next ? next : before;
    const last = live.rounds[m.done - 1];
    // Where he got to, dust still hangs in the air.
    const since = last ? sinceOpen(slot, sec - slot.start) : 9;
    if (last && Math.abs(last.cm) > 10 && !night && since < 1.6) {
      ctx.globalAlpha = 0.55 * (1 - since / 1.6);
      for (let i = 0; i < 9; i++) pen.oval(X(lerp(last.to - last.cm, last.to, i / 9)) - 20, floor - 8 - since * 14 - (i % 3) * 5, 12 + since * 18, 8 + since * 11, cover > 0.7 ? '#ffffff' : '#eadbb8');
      ctx.globalAlpha = 1;
    }
    tortoise(X(shown.to), floor, shown.face, m.done === 0 && night ? 'asleep' : shown.pose);
  }

  weather();
  if (m.shut && !still) lids();

  function backdrop(own: CanvasRenderingContext2D) {
    const p = litPen(own, out.wash);
    const plain = penOn(own);
    const f = formsOn(p, side);
    const rnd = mulberry(live.goalAt * 7 + 3);
    const air = own.createLinearGradient(0, 0, 0, G - 60);
    air.addColorStop(0, out.top);
    air.addColorStop(1, out.low);
    own.fillStyle = air;
    own.fillRect(0, 0, W, G);
    plain.glow(side < 0 ? W * 0.16 : W * 0.86, G * 0.34, 330, night ? '176,192,255' : '255,240,196', out.grey ? 0.2 : 0.6);
    if (night && !out.grey) for (let i = 0; i < 90; i++) plain.oval(rnd() * W, rnd() * (G - 190), 0.7 + rnd() * 1.3, 0.7 + rnd() * 1.3, `rgba(255,255,255,${(0.3 + rnd() * 0.6).toFixed(2)})`);
    // The town on its hill, a different part of it at every place
    const zoom = Math.max(0.92, W / 1500);
    own.save();
    own.translate(-(1600 * zoom - W) * rnd(), G - 56 - 640 * zoom);
    own.scale(zoom, zoom);
    own.beginPath();
    own.rect(0, -900, 1600, 1560);
    own.clip();
    paintHouses(townPen(own, out.wash, out.low), out.scene);
    own.restore();
    const haze = own.createLinearGradient(0, G - 330, 0, G - 40);
    const [hr, hg, hb] = (out.low.match(/\d+/g) ?? ['0', '0', '0']).map(Number);
    haze.addColorStop(0, `rgba(${hr},${hg},${hb},0.16)`);
    haze.addColorStop(1, `rgba(${hr},${hg},${hb},0.6)`);
    own.fillStyle = haze;
    own.fillRect(0, 0, W, G);
    // The hedge: lumps of leaves, the nearer the lighter
    for (const [base, high, tone] of [[G - 52, 30, '#3f6350'], [G - 34, 28, '#53795a']] as const)
      for (let x = -30; x < W + 40; x += 34 + rnd() * 16) {
        const w = 30 + rnd() * 14;
        const y = base - high * (0.5 + rnd() * 0.5);
        f.form([[x - w, G, 1], [x - w * 0.96, y + 8], [x - w * 0.4, y - 9], [x + w * 0.3, y - 12], [x + w * 0.95, y + 6], [x + w, G, 1]], tone, 8, 0);
        for (let i = 0; i < 9; i++) p.oval(x + (rnd() - 0.5) * w * 1.5, y + rnd() * 34, 3.6, 2, rnd() < 0.5 ? lit(tone, 0.16) : shade(tone, 0.14), rnd() * 3);
        if (cover) for (const [dx, dy, q] of [[-0.42, -2, 0.5], [0.3, -7, 0.56], [0.02, -8, 0.5]] as const) {
          p.oval(x + dx * w, y + dy + 3, q * w, 6 + cover * 5, '#ccd8e6');
          p.oval(x + dx * w + side * 2, y + dy, q * w, 5 + cover * 5, '#ffffff');
        }
      }
    // The ground: a trodden path, or snow
    const white = cover > 0.7;
    const earth = white ? '#eef3f8' : '#cbb68c';
    p.rect(0, G - 10, W, H - G + 10, earth);
    p.rect(0, G - 10, W, 13, white ? '#cfdae6' : '#93a06c');
    for (let x = 0; x < W; x += 7) p.line([[x, G + 4], [x + (rnd() - 0.5) * 6, G - 4 - rnd() * 9]], white ? '#ffffff' : ['#8b9a63', '#a5ad76', '#7a8a58'][Math.floor(rnd() * 3)], 2.6);
    for (let i = 0; i < 26; i++) {
      const k = rnd();
      const y = lerp(G + 14, H, k);
      p.oval(rnd() * W, y, 60 + rnd() * 130, 3 + k * 8, white ? (i % 2 ? '#f9fbfd' : '#dde6ef') : i % 2 ? '#d6c39b' : '#bda77c');
    }
    for (let i = 0; i < 70; i++) {
      const k = rnd();
      const [x, y, q] = [rnd() * W, lerp(G + 10, H, k * k), 1.4 + k * 3.4];
      if (white) p.oval(x, y, q * 1.6, q * 0.5, '#c9d6e3');
      else {
        p.oval(x - side * q * 0.5, y + q * 0.5, q * 1.5, q * 0.7, shade(earth, 0.24));
        p.oval(x, y, q * 1.3, q * 0.9, ['#a8967a', '#e4d8bd', '#978a78'][i % 3]);
      }
    }
    if (cover && !white) for (let i = 0; i < 7; i++) f.form([[i * W / 6 - 60, G + 4], [i * W / 6 - 20, G - 5 - rnd() * 4], [i * W / 6 + 50, G - 2], [i * W / 6 + 80, G + 6], [i * W / 6, G + 11 + rnd() * 6]], '#ffffff', 2, 0);
    const near = own.createLinearGradient(0, G, 0, H);
    near.addColorStop(0, 'rgba(28,20,46,0)');
    near.addColorStop(1, 'rgba(28,20,46,0.2)');
    own.fillStyle = near;
    own.fillRect(0, G, W, H - G);
    if (dark > 0.3) {
      // One street lamp stands by the table
      p.rect(188, G - 250, 6, 262, '#343a48', 2);
      p.line([[190, G - 246], [150, G - 262]], '#343a48', 5);
      p.poly([[134, G - 258], [166, G - 258], [158, G - 272], [142, G - 272]], '#343a48');
      plain.oval(150, G - 257, 13, 5, '#fff0c2');
      plain.glow(150, G - 250, 220, '255,214,138', 0.55 * dark);
      own.save();
      own.translate(150, G + 30);
      own.scale(1, 0.26);
      plain.glow(0, 0, 300, '255,214,138', 0.6 * dark);
      own.restore();
    }
  }

  /** The commentators' table on the left, under its cloth. */
  function table() {
    // By night it stands under the street lamp.
    const pen = litPen(ctx, mix(out.wash, '#ffe3b4', 0.55 * dark));
    const forms = formsOn(pen, dark > 0.3 ? 1 : side);
    const { form, ball } = forms;
    const tx = 98;
    const ty = G + 8;
    const saying = (id: string) => !still && slot.lines.some((l) => l.voice === id && sec - slot.start >= l.at && sec - slot.start < l.at + l.len);
    const mouth = (on: boolean) => (on ? Math.max(0, Math.sin(t * 15)) : 0);
    const eyes = m.shut > 0.5 ? 'shut' : 'open';
    person(pen, forms, tx - 40, ty - 82, 1.12, night ? { coat: '#5c74a8', hair: 'nightcap', tone: '#5c74a8', headset: true } : { coat: '#e2622f', hair: 'short', tone: '#3a2620', headset: true, collar: '#f7f2e6' }, eyes, 70, mouth(saying(night ? 'ancw' : 'anc')));
    person(pen, forms, tx + 40, ty - 84, 1.12, night ? { coat: '#8f86a8', hair: 'nightcap', tone: '#6f8f7a', glasses: true } : { coat: '#5b5f6b', hair: 'short', tone: '#b9bcc4', glasses: true, collar: '#ffffff', tie: '#a3302a' }, eyes, 70, mouth(saying('akashi')));
    pen.oval(tx, ty + 42, 96, 9, 'rgba(24,18,34,0.28)');
    form([[tx - 80, ty - 14, 1], [tx - 84, ty + 40, 1], [tx - 42, ty + 36], [tx, ty + 41], [tx + 42, ty + 36], [tx + 84, ty + 40, 1], [tx + 80, ty - 14, 1]], '#c93a2c', 6, 0);
    for (const x of [-58, -20, 22, 60]) pen.line([[tx + x, ty - 6], [tx + x * 1.05, ty + 36]], '#a92c22', 2.4);
    form([[tx - 88, ty - 24, 1], [tx + 88, ty - 24, 1], [tx + 90, ty - 12, 1], [tx - 90, ty - 12, 1]], '#e9dcc0', 3, 1.4);
    pen.rect(tx - 50, ty - 5, 100, 33, '#fffaf0', 2);
    ctx.textBaseline = 'middle';
    pen.text('実況席', tx, ty + 12, 25, '#17161a');
    // Two microphones, and tea
    for (const x of [-40, 38]) {
      pen.line([[tx + x + 20, ty - 24], [tx + x + 10, ty - 46]], '#2b2d36', 3);
      ball(tx + x + 8, ty - 50, 6, 7.5, '#4a4e5c');
      pen.oval(tx + x + 20, ty - 24, 8, 2.6, '#2b2d36');
    }
    form([[tx - 9, ty - 40, 1], [tx + 5, ty - 40, 1], [tx + 4, ty - 25], [tx - 8, ty - 25]], '#6f9a8a', 3, 1);
    if (!still) for (let i = 0; i < 3; i++) {
      const k = (t * 0.4 + i / 3) % 1;
      pen.oval(tx - 2 + Math.sin(t * 1.4 + i * 2) * 3, ty - 44 - k * 22, 3 + k * 4, 4 + k * 4, `rgba(255,255,255,${(0.3 * (1 - k)).toFixed(3)})`);
    }
  }

  /** The board: what the tape says now, in chalk. */
  function board(words: string) {
    const [bx, by] = [W - 196, Math.max(22, G - 330)];
    pen.rect(bx + 80, by + 60, 9, G - by - 62 - 56, '#7a5638');
    form([[bx - 4, by - 4, 1], [bx + 176, by - 4, 1], [bx + 176, by + 82, 1], [bx - 4, by + 82, 1]], '#9a6d45', 5, 2);
    pen.rect(bx + 6, by + 6, 160, 66, '#22392f', 2);
    pen.oval(bx + 110, by + 50, 44, 12, 'rgba(255,255,255,0.05)', -0.2);
    ctx.textBaseline = 'middle';
    bare.text(words, bx + 68, by + 41, 44, '#ffe95a');
    bare.text('cm', bx + 134, by + 47, 21, '#f3f0e4');
    if (cover) form([[bx - 6, by - 2], [bx + 30, by - 9], [bx + 90, by - 7], [bx + 150, by - 10], [bx + 178, by - 2], [bx + 120, by + 2], [bx + 50, by + 1]], '#ffffff', 2, 0);
  }

  function weather() {
    if (sky !== 'snow' && sky !== 'rain') return;
    const snow = sky === 'snow';
    for (let i = 0; i < (snow ? 90 : 70); i++) {
      const near = i % 9 === 0 ? 2.2 : 1;
      const y = (i * 71 + t * (snow ? (34 + (i % 5) * 7) * near : 640)) % (H + 20) - 10;
      const x = (i * 131.7 + (snow ? Math.sin(t * 0.7 + i) * 18 : 0) + W) % W;
      if (snow) bare.oval(x, y, (1.6 + (i % 3) * 0.8) * near, (1.6 + (i % 3) * 0.8) * near, `rgba(255,255,255,${near > 1 ? 0.4 : 0.92})`);
      else bare.line([[x, y], [x - 4, y + 20]], 'rgba(230,240,248,0.42)', 1.8);
    }
  }

  /** The inside of the eyelids. Peeking leaves a slit where he is. */
  function lids() {
    const mid = floor - 62 * size;
    const gap = peek ? lerp(H, 88 * size, m.shut) : lerp(H, 0, m.shut);
    const curve = lerp(0, 34, m.shut);
    for (const up of [true, false]) {
      const edge = up ? Math.max(-curve, mid - gap) : Math.min(H + curve, mid + gap * 0.9);
      const skin = ctx.createLinearGradient(0, up ? 0 : H, 0, edge);
      skin.addColorStop(0, '#1c0b0c');
      skin.addColorStop(1, night ? '#2a1416' : '#5a221b');
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.moveTo(-10, up ? -10 : H + 10);
      ctx.lineTo(-10, edge);
      ctx.quadraticCurveTo(W / 2, edge + (up ? -curve : curve) * (peek ? 0.6 : -0.6), W + 10, edge);
      ctx.lineTo(W + 10, up ? -10 : H + 10);
      ctx.fill();
      if (!peek) continue;
      // Lashes, following the lid
      for (let x = 14; x < W; x += up ? 19 : 30) {
        const k = x / W;
        const y = edge + (up ? -curve : curve) * 0.6 * 2 * k * (1 - k);
        const lean = (k - 0.5) * 26;
        const len = (up ? 30 : -15) + Math.sin(x) * 4;
        bare.poly([[x - 2.6, y - (up ? 3 : -3)], [x + 2.6, y - (up ? 3 : -3)], [x + lean * 0.8, y + len * 0.7], [x + lean, y + len]], '#140809');
      }
    }
    if (peek) return;
    // What floats there when you shut your eyes by day.
    const warm = 0.42 * m.shut * (1 - dark * 0.75);
    for (let i = 0; i < 6; i++)
      bare.glow(W * (0.14 + 0.15 * i) + Math.sin(t * 0.9 + i * 2) * 30, H * (0.3 + 0.09 * ((i * 2) % 5)) + Math.cos(t * 0.7 + i) * 20, 90 + i * 17, i % 2 ? '226,112,58' : '240,170,90', warm);
  }

  function shell(k: number) {
    const dome: Dot[] = [[-66, 2, 1], [-61, -20], [-42, -43], [0, -55], [42, -44], [62, -21], [68, 2, 1]];
    pen.at(0, 0, 0, () => {
      form(dome, '#66753c', 10, 0);
      pen.within(dome, () => {
        const plate = (x: number, y: number, w: number, h: number, lean: number) => {
          const at = (q: number): Dot[] => [[-0.52, -1], [0.52, -1], [1, 0], [0.56, 1], [-0.56, 1], [-1, 0]].map(([a, b]) => [x + (a * w + b * lean) * q, y + b * h * q, 1] as const);
          pen.poly(at(1), '#8d9a55');
          pen.poly(at(0.7), '#a3ab68');
          pen.poly(at(0.36), '#6f7338');
        };
        plate(-27, -46, 13, 8, -4);
        plate(0, -51, 14, 8, 0);
        plate(27, -46, 13, 8, 4);
        plate(-47, -23, 12, 12, -6);
        plate(-17, -26, 15, 14, -2);
        plate(16, -26, 15, 14, 2);
        plate(47, -23, 12, 12, 6);
        // Shade gathers on the side away from the light and under the dome
        const g = ctx.createLinearGradient(side * 70, -50, -side * 60, 6);
        g.addColorStop(0, 'rgba(255,240,190,0.24)');
        g.addColorStop(0.45, 'rgba(255,240,190,0)');
        g.addColorStop(1, 'rgba(24,20,40,0.42)');
        ctx.fillStyle = g;
        ctx.fillRect(-70, -60, 140, 66);
      });
      // The rim, plate by plate
      form([[-68, -3], [0, -8], [70, -3], [71, 6], [0, 9], [-69, 6]], '#8f8246', 3, 1.4);
      for (let i = -4; i <= 4; i++) pen.line([[i * 14.6, -6], [i * 15, 7]], '#6b6234', 1.8);
      if (sky === 'snow') form([[-34, -44], [-14, -56], [14, -58], [38, -45], [20, -46], [0, -49], [-18, -46]], '#ffffff', 3, 0);
    }, k);
  }
  function head(x: number, y: number, k: number, eyes: 'side' | 'front' | 'shut') {
    pen.at(x, y, 0, () => {
      form(eyes === 'front' ? [[-19, 0], [-13, -14], [0, -17], [13, -14], [19, 0], [11, 12], [-11, 12]] : [[-19, 1], [-14, -13], [2, -17], [16, -11], [22, -1], [18, 9], [4, 13], [-13, 11]], SKIN, 5, 1.6);
      for (const [dx, dy] of [[-10, -6], [-5, -11], [-12, 3], [-4, -3]] as const) pen.oval(dx, dy, 2.2, 1.6, '#7f8d50');
      if (eyes === 'front') for (const e of [-8, 8]) eye(e, -3);
      else if (eyes === 'side') eye(8, -5);
      else pen.flow([[3, -4], [8, -2], [13, -5]], '#2a2c18', 2.4);
      pen.flow(eyes === 'front' ? [[-8, 6], [0, 7.6], [8, 6]] : [[5, 7], [13, 5.4], [21, 2]], '#4f5a30', 2);
      pen.oval(eyes === 'front' ? -2.4 : 19, eyes === 'front' ? 1 : -3, 1, 1, '#4f5a30');
    }, k);
    function eye(ex: number, ey: number) {
      pen.oval(ex, ey, 5, 5.2, '#c9c98e');
      pen.oval(ex + 0.6, ey, 3.6, 4.2, '#15160c');
      bare.oval(ex + 1.6, ey - 1.6, 1.2, 1.2, '#ffffff');
      pen.flow([[ex - 5, ey - 3], [ex, ey - 6], [ex + 5, ey - 4]], '#6f7c44', 2.2);
    }
  }
  /** A thick leg with its nails. */
  function leg(x: number, lift: number) {
    form([[x - 13, -26], [x - 12, -6 - lift], [x - 15, 1 - lift], [x + 13, 1 - lift], [x + 11, -8 - lift], [x + 13, -26]], SKIN, 5, 0);
    for (const n of [-8, 0, 8]) pen.oval(x + n, -0.6 - lift, 3, 2.2, '#e3dcb4');
    for (const [dx, dy] of [[-5, -14], [4, -18], [5, -9]] as const) pen.oval(x + dx, dy - lift, 2.6, 1.8, '#7f8d50');
  }
  function tortoise(x: number, y: number, face: 1 | -1, pose: Pose) {
    const k = size;
    pen.oval(x - side * 10 * k, y + 5 * k, 86 * k, 10 * k, 'rgba(20,14,34,0.32)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(face * k, k);
    const kick = pose === 'dream' && !still ? Math.sin(t * 7) * 7 : 0;
    const low = night ? 9 : 0;
    if (pose !== 'shell') {
      form([[-60, -10 + low], [-76, -4 + low], [-84, 1 + low * 0.2], [-66, 0 + low * 0.3]], SKIN, 2, 0);
      leg(-42 + kick, Math.max(0, kick) * 0.5);
      leg(38 - kick, Math.max(0, -kick) * 0.5);
      const reach = pose === 'asleep' || pose === 'cat' || pose === 'leaf' || pose === 'dream' ? 66 : pose === 'neck' ? 88 : 82;
      const hy = night ? (pose === 'neck' ? -24 : -7) : -38;
      limb([[46, -16 + low], [62, -18 + low * 0.7], [reach, hy + 3]], SKIN, 19);
      for (const q of [0.3, 0.6]) pen.line([[lerp(52, reach, q) - 3, lerp(-14, hy, q) - 6], [lerp(52, reach, q) + 2, lerp(-14, hy, q) + 5]], '#7f8d50', 1.8);
      head(reach + 6, hy, 1, night && pose !== 'neck' ? 'shut' : pose === 'look' ? 'front' : 'side');
      if (pose === 'eat') form([[reach + 22, hy + 8], [reach + 32, hy - 7 + Math.sin(t * 6) * 1.5], [reach + 52, hy - 4], [reach + 50, hy + 9], [reach + 34, hy + 14]], '#7dbb58', 4, 1.4);
    } else pen.oval(57, -12, 11, 11, '#1d2110');
    ctx.translate(0, -12 + low + (night && !still ? Math.sin(t * 1.4) * 0.9 : 0));
    shell(1);
    if (pose === 'cat') {
      const fur = '#c98b4a';
      pen.flow([[-34, -52], [-54, -40], [-52, -24 + (still ? 0 : Math.sin(t) * 3)]], fur, 8);
      form([[-42, -46], [-30, -66], [-2, -73], [22, -66], [28, -50], [0, -47]], fur, 7, 1.6);
      for (const sx of [-22, -10, 2]) pen.flow([[sx, -70], [sx - 3, -62], [sx - 1, -55]], '#a56a30', 3.4);
      form([[14, -54], [15, -75, 1], [21, -70], [30, -70], [36, -76, 1], [38, -55], [26, -48]], fur, 4, 1.4);
      for (const e of [22, 31]) pen.flow([[e - 3, -60], [e, -58.6], [e + 3, -60]], '#3a2414', 1.6);
      pen.oval(27, -56, 1.8, 1.3, '#d9786a');
    }
    if (pose === 'leaf') {
      form([[-14, -54], [2, -66], [22, -58], [8, -50]], '#c4632d', 3, 1);
      pen.flow([[-14, -54], [4, -57], [24, -59]], '#8f4119', 1.4);
    }
    ctx.restore();
  }
  /** On two legs, at full speed, with his case. Nobody has ever been believed about this. */
  function running(x: number, y: number, face: 1 | -1) {
    const p = t * 24;
    pen.oval(x - side * 6, y + 4, 52 * size, 7 * size, 'rgba(20,14,34,0.3)');
    ctx.save();
    ctx.translate(x, y - Math.abs(Math.sin(p)) * 7);
    ctx.scale(face * size * 0.94, size * 0.94);
    for (const d of [Math.PI, 0]) {
      const a = Math.sin(p + d);
      limb([[-4, -28], [a * 24 - 4, -11], [a * 34 - 10, a > 0 ? -2 : -15]], SKIN, 15);
      pen.oval(a * 34 - 2, a > 0 ? 1 : -12, 9, 4.6, SKIN);
    }
    limb([[6, -66], [24 + Math.sin(p) * 14, -52], [34 + Math.sin(p) * 18, -62]], SKIN, 12);
    pen.at(-4, -58, -1.18, () => shell(0.78));
    limb([[6, -88], [14, -102], [24, -112]], SKIN, 17);
    head(29, -114, 1, 'side');
    const hx = -30 - Math.sin(p) * 10;
    limb([[-6, -72], [hx - 4, -62], [hx, -50]], SKIN, 12);
    form([[hx - 22, -48, 1], [hx + 22, -48, 1], [hx + 22, -19, 1], [hx - 22, -19, 1]], '#6b4229', 5, 1.6);
    pen.rect(hx - 22, -38, 44, 2.4, '#4d2d1a');
    pen.rect(hx - 4, -41, 8, 8, '#d9b34c', 1.5);
    pen.flow([[hx - 7, -48], [hx - 6, -56], [hx + 6, -56], [hx + 7, -48]], '#4d2d1a', 3.4);
    ctx.restore();
    ctx.globalAlpha = 0.66;
    for (let i = 1; i < 6; i++) pen.oval(x - face * (34 + i * 22), y - 5 - ((t * 60 + i * 9) % 14), 15 - i * 2, 11 - i * 1.4, cover > 0.7 ? '#ffffff' : '#eadbb8');
    ctx.globalAlpha = 1;
  }
  /** What he does at night instead of sleeping: the papers. */
  function atWork(x: number, y: number) {
    const k = size;
    pen.oval(x + 40 * k, y + 4 * k, 150 * k, 11 * k, 'rgba(10,8,26,0.4)');
    // His lamp has a light of its own
    const own = litPen(ctx, 'rgb(255,238,204)');
    const f = formsOn(own, 1);
    bare.glow(x + 74 * k, y - 62 * k, 230 * k, '255,214,128', 0.85);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    f.limb([[0, -16], [14, -10], [26, -5]], SKIN, 16);
    own.at(-8, -44, -1.3, () => {
      const dome: Dot[] = [[-52, 2, 1], [-48, -18], [-32, -36], [0, -44], [32, -36], [49, -18], [53, 2, 1]];
      f.form(dome, '#5d6b38', 9, 2);
      for (const px of [-30, 0, 30]) for (const [q, tone] of [[1, '#8d9a55'], [0.6, '#a3ab68'], [0.3, '#6f7338']] as const) own.poly([[-12, 0], [-6, -11], [6, -11], [12, 0], [6, 11], [-6, 11]].map(([a, b]) => [px + a * q, -21 + b * q, 1] as const), tone);
      own.rect(-54, -3, 108, 9, '#8f8246', 4);
    });
    f.limb([[4, -78], [10, -88], [20, -95]], SKIN, 17);
    f.form([[6, -97], [11, -111], [26, -115], [41, -108], [46, -98], [40, -89], [16, -86]], SKIN, 5, 1.6);
    own.oval(33, -101, 2.8, 3.4, '#15160c');
    own.flow([[34, -91], [40, -92.6], [45, -95]], '#4f5a30', 2);
    // Reading glasses, low table, a pile that does not get smaller
    own.arc(33, -101, 7, 0, TAU, '#1b1b22', 2.4);
    own.line([[26, -102], [12, -104]], '#1b1b22', 2);
    f.form([[36, -35, 1], [166, -35, 1], [166, -25, 1], [36, -25, 1]], '#9a6a40', 3, 2);
    for (const lx of [44, 150]) own.rect(lx, -25, 8, 26, '#6f4727');
    for (let i = 0; i < 11; i++) own.poly([[110 + (i % 3) * 3, -36 - i * 5], [154 + (i % 2) * 4, -36 - i * 5], [153 + (i % 2) * 4, -40.4 - i * 5], [109 + (i % 3) * 3, -40.4 - i * 5]], i % 4 === 1 ? '#cfe0ea' : i % 2 ? '#efe7d2' : '#fffdf6');
    own.poly([[50, -36], [92, -36], [89, -40], [54, -40]], '#fffdf6');
    const w = still ? 0 : Math.sin(t * 13) * 5;
    f.limb([[2, -62], [34, -54], [66 + w, -44]], SKIN, 12);
    own.line([[66 + w, -40], [74 + w, -60]], '#c4261a', 3.4);
    own.flow([[100, -36], [106, -66], [84, -84]], '#3c414c', 4);
    own.poly([[62, -76], [94, -96], [98, -74]], '#e9c83a');
    bare.poly([[62, -76], [98, -74], [80, -69]], '#fff7cf');
    ctx.restore();
  }
  function goalAt(goal: Goal, x: number, y: number) {
    pen.oval(x - side * 8, y + 2, 38, 6, 'rgba(20,14,34,0.28)');
    if (goal === '白菜') {
      form([[x - 24, y - 2], [x - 30, y - 34], [x - 22, y - 62], [x, y - 70], [x + 22, y - 62], [x + 30, y - 34], [x + 24, y - 2], [x, y + 3]], '#9cc56e', 7, 2);
      for (const a of [-1, 1]) form([[x + a * 3, y], [x + a * 23, y - 14], [x + a * 26, y - 44], [x + a * 12, y - 58], [x + a * 2, y - 30]], '#c5df97', 5, 2);
      for (const a of [-15, 0, 15]) pen.flow([[x + a * 0.5, y - 1], [x + a * 0.8, y - 24], [x + a, y - 48]], '#f7faea', a ? 4 : 7);
    } else if (goal === 'みかん') {
      ball(x, y - 22, 27, 23, '#f08a24');
      for (let i = 0; i < 12; i++) pen.oval(x + Math.cos(i * 2.4) * (6 + i * 1.4), y - 20 + Math.sin(i * 2.4) * (5 + i), 1.1, 0.9, '#d06f13');
      pen.oval(x + 2, y - 43, 4, 2, '#5b7a3a');
      form([[x + 3, y - 43], [x + 14, y - 54], [x + 29, y - 50], [x + 17, y - 42]], '#4d8a3b', 3, 1.2);
    } else if (goal === '左の長ぐつ') {
      // A left one: seen from the side, its toe to the left.
      form([[x + 18, y - 72, 1], [x - 14, y - 72, 1], [x - 14, y - 30], [x - 36, y - 20], [x - 40, y - 2], [x + 18, y - 2, 1]], '#e3b32c', 8, 2.6);
      form([[x + 21, y - 76, 1], [x - 17, y - 76, 1], [x - 17, y - 66, 1], [x + 21, y - 66, 1]], '#c4941d', 3, 1.4);
      pen.rect(x - 41, y - 5, 60, 6, '#7c5f14', 2);
    } else if (goal === '落ちている名刺') {
      form([[x - 34, y - 1, 1], [x - 20, y - 25, 1], [x + 40, y - 25, 1], [x + 28, y - 1, 1]], '#fffdf6', 2, 0);
      pen.line([[x - 12, y - 18], [x + 12, y - 18]], '#8b8f98', 2.4);
      pen.line([[x - 17, y - 10], [x + 20, y - 10]], '#1b1b22', 3.6);
    } else {
      form([[x - 48, y - 1], [x - 42, y - 20], [x, y - 25], [x + 42, y - 20], [x + 48, y - 1], [x, y + 3]], '#a3302a', 6, 2.4);
      pen.flow([[x - 45, y - 8], [x, y - 11], [x + 45, y - 8]], '#d98a5f', 2);
      ball(x, y - 21, 5, 3, '#ffe08a');
      for (const a of [-1, 1]) pen.line([[x + a * 48, y - 1], [x + a * 55, y + 3]], '#ffe08a', 3);
    }
  }
}

function sinceOpen(slot: Slot, t: number): number {
  const over = slot.lines.filter((l) => l.text === EYES_SHUT && l.at + l.len <= t).at(-1);
  return over ? t - over.at - over.len : 99;
}
