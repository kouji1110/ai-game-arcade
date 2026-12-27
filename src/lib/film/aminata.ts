import { MARGIN, clamp01, ease, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { AMI, AMI_CHILD, AMINATA_FACES, FATHER, FATOU } from './aminata-faces';
import { withFaces } from './closeup';
import { type Face, person } from './figures';
import { trip } from './gait';
import { TAU, across, arc, box, disc, poly, through, type Ctx } from './kit';
import { AMINATA_ENTER, AMINATA_MOVES, withMoves, withNear, AMINATA_NEAR } from './moves';

/** One face each, so that people are known again from scene to scene. */
const MOTHER: Face = { wide: 1.05, jaw: 0.6, eyes: 'narrow', brow: 1.6, nose: 'round', lines: 0.4, stout: 1.12 };
const SHOPMAN: Face = { wide: 1.1, long: 0.97, jaw: 0.85, eyes: 'dot', brow: 1.6, nose: 'round', beard: 'moustache', stout: 1.22 };
const ENGINEER: Face = { wide: 0.9, long: 1.08, jaw: 0.5, eyes: 'narrow', nose: 'long', glasses: '#e8dcc0', stout: 0.88 };
const SINGER: Face = { wide: 1.12, long: 0.94, jaw: 0.35, eyes: 'droop', brow: 0.8, nose: 'round', lines: 0.95, stout: 1.2 };
const SAILOR: Face = { wide: 1.04, long: 1.04, jaw: 0.8, eyes: 'narrow', brow: 1.8, nose: 'round', beard: 'stubble', lines: 0.5, stout: 1.1 };

/**
 * アミナタ・ジャロ (1962–2003), a radio voice. The line of her film is recording tape: it is the river
 * she was born on, the record, the wave of her voice, the splice, and in the end the river again.
 */
const SAND = '#f3e2c4';
const CLAY = '#d98a5b';
const RUST = '#b9532f';
const INDIGO = '#24387f';
const DEEP = '#16225a';
const NIGHT = '#0d1436';
const CREAM = '#fbf1dc';
const BROWN = '#3d2417';
const SUN = '#ffb52e';
const SPLICE = '#fffdf6';

const river = (t: number, view: View) => across(view, (x) => 130 + Math.sin(x / 90 + t * 0.9) * 9 + Math.sin(x / 37 - t * 1.3) * 4);
/** A voice: small waves inside slow swells. */
const voice = (x: number, t: number, size: number) =>
  Math.sin(x / 13 + t * 9) * size * (0.35 + 0.65 * Math.abs(Math.sin(x / 120 - t * 1.6) * Math.sin(x / 47 + t * 0.7)));

/** Turning round: `k` 0 looks the way of `from`, 1 the other way, side on at both ends. */
const about = (k: number, from: 1 | -1) => ({ face: (k < 0.5 ? from : -from) as 1 | -1, turn: Math.max(0.12, Math.abs(Math.cos(clamp01(k) * Math.PI))) });
/** Up on their toes and down again, `n` times between two moments: 0–1. */
const hops = (t: number, a: number, b: number, n: number) => (t <= a || t >= b ? 0 : Math.abs(Math.sin(((t - a) / (b - a)) * Math.PI * n)));

function stars(ctx: Ctx, t: number, a: number, view: View, bottom = 60) {
  for (let i = 0; i < 90; i++) {
    const x = lerp(-view.hw - 80, view.hw + 80, rand(i));
    const y = lerp(-view.hh, bottom, rand(i + 200));
    ctx.globalAlpha = a * (0.35 + 0.5 * Math.abs(Math.sin(t * 0.8 + i)));
    disc(ctx, x, y, 1.2 + rand(i + 400) * 2, CREAM);
  }
  ctx.globalAlpha = a;
}
function sunrise(ctx: Ctx, t: number, a: number, view: View, y: number) {
  ctx.globalAlpha = a;
  ctx.beginPath();
  ctx.rect(-view.hw - MARGIN, -view.hh - MARGIN, (view.hw + MARGIN) * 2, view.hh + MARGIN + 130);
  ctx.clip();
  disc(ctx, 0, y, 170, SUN);
}
function glints(ctx: Ctx, t: number, a: number, colour: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    const w = (150 - i * 13) * (0.75 + 0.25 * Math.sin(t * 1.4 + i * 1.7));
    ctx.globalAlpha = a * (0.75 - i * 0.07);
    ctx.beginPath();
    ctx.moveTo(-w, 165 + i * 24);
    ctx.lineTo(w, 165 + i * 24);
    ctx.stroke();
  }
}
/** A finger pointing at the tape, tip at (fx, fy), with the hand behind it. */
function finger(ctx: Ctx, fx: number, fy: number, w: number, len: number, tilt: number, skin: string, nail: string) {
  ctx.save(); ctx.translate(fx, fy); ctx.rotate(tilt);
  box(ctx, -w * 0.85, w * 4.4, w * 1.7, len, w * 0.7, skin);
  box(ctx, -w * 1.25, w * 2.3, w * 2.5, w * 2.9, w * 0.9, skin);
  // The other fingers, folded away from the tape.
  for (let i = 0; i < 3; i++) disc(ctx, (tilt > 0 ? -1 : 1) * w * (0.25 + i * 0.42), w * (2.35 + i * 0.32), w * 0.44, skin);
  box(ctx, -w / 2, 0, w, w * 3.4, w / 2, skin); box(ctx, -w * 0.28, 9, w * 0.56, w * 0.6, w * 0.26, nail); ctx.restore();
}
const SKIN = '#5d3422';
const SKIN_BACK = '#4a281a';
const NAIL = '#bd8063';
/** The hand that holds the razor blade from above; (0, 0) is the middle of the blade's upper edge. */
function bladeHand(ctx: Ctx, part: 'behind' | 'front') {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const stroke = (pts: readonly Pt[], w: number, colour: string) => {
    ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  };
  if (part === 'behind') {
    // Sleeve, wrist, the back of the hand and the forefinger behind the blade.
    stroke([[196, -196], [330, -400]], 92, SKIN);
    stroke([[262, -300], [520, -690]], 150, RUST); stroke([[236, -318], [322, -262]], 20, SUN);
    stroke([[112, -118], [186, -186]], 112, SKIN);
    stroke([[96, -132], [34, -84], [22, 10]], 44, SKIN_BACK);
  } else {
    // Three fingers folded into the palm, then the thumb on this side.
    for (let i = 0; i < 3; i++) stroke([[128 + i * 30, -92 - i * 20], [104 + i * 34, -48 - i * 24]], 40, i % 2 ? SKIN : '#54301f');
    stroke([[140, -150], [92, -70], [46, 6]], 46, SKIN);
    ctx.translate(41, 12); ctx.rotate(0.62); box(ctx, -12, -16, 24, 30, 11, NAIL);
  }
  ctx.restore();
}
function reel(ctx: Ctx, x: number, y: number, r: number, turn: number, tape: number, ink: string, hub: string) {
  disc(ctx, x, y, tape, ink);
  disc(ctx, x, y, r, hub);
  ctx.strokeStyle = ink;
  ctx.lineWidth = r * 0.26;
  for (let i = 0; i < 6; i++) {
    const g = turn + (i / 6) * TAU;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(g) * r * 0.62, y + Math.sin(g) * r * 0.62);
    ctx.lineTo(x + Math.cos(g) * r * 0.98, y + Math.sin(g) * r * 0.98);
    ctx.stroke();
  }
}
/** A splice: the white patch that holds two ends of tape. */
function splice(ctx: Ctx, x: number, y: number, w: number, h: number) {
  box(ctx, x - w / 2, y - h / 2, w, h, 3, SPLICE);
}

/** Where the ship lies, as far from the mast as the picture goes. */
const SHIP = 590;
const CARD = { x: -300, y: -330, w: 600, h: 400 };
const card = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y + h],
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
  [x + w, y + h],
];
/** The dress on the washing line, one half; mirrored for the other. */
const HALF: Pt[] = [
  [-48, -300],
  [-125, -290],
  [-370, -50],
  [-330, 45],
  [-262, 25],
  [-158, -70],
  [-232, 205],
  [-115, 224],
  [0, 218],
];
const dress = (t: number): Pt[] => {
  const pts = [...HALF, ...HALF.slice(0, -1).toReversed().map(([x, y]) => [-x, y] as Pt)];
  return pts.map(([x, y]) => [x * 0.66 + Math.sin(t * 1.3 + y / 160) * ((y + 300) / 500) * 22, -300 + (y + 300) * 0.66] as Pt);
};

const LETTERS = Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * 122, y: -110 + Math.abs(i - 3) ** 2 * 11, r: (i - 3) * 0.075 }));
const TOTAL = 214;
const HUM_AT = 2.4;

const shots: Shot[] = [
  {
    id: 'title', dur: 7, caption: '',
    sky: SAND, ground: CLAY, groundY: 130, ink: BROWN, width: 7,
    glow: { x: 0, y: 40, r: 620, colour: '#fff0c8', a: 0.7 },
    line: river,
    under: (ctx, t, a, v) => { ctx.save(); sunrise(ctx, t, a, v, lerp(330, 40, ramp(t, 0, 6))); ctx.restore(); glints(ctx, t, a * ramp(t, 2, 5), SAND); },
  },
  {
    id: 'bridge', age: 0, dur: 7.5, caption: '川の河口の島の町に生まれる。\n国が独立して2年目だった。',
    sky: SAND, ground: '#4f8fa8', groundY: 130, ink: BROWN, width: 8,
    glow: { x: 0, y: 0, r: 620, colour: '#fff0c8', a: 0.7 },
    line: (_, v) => {
      const n = Math.ceil((v.hw + MARGIN) / 200) * 2;
      return Array.from({ length: n }, (__, i) => arc((i - n / 2 + 0.5) * 200, 20, 100, 125, 0.5, 1, 24)).flat();
    },
    under: (ctx, t, a, v) => {
      ctx.save(); sunrise(ctx, t, a, v, 0); ctx.restore();
      ctx.globalAlpha = a;
      for (let x = -Math.ceil((v.hw + MARGIN) / 200) * 200; x <= v.hw + MARGIN; x += 200) {
        box(ctx, x - 15, 20, 30, 130, 4, BROWN);
        for (let i = 1; i < 4; i++) { const h = Math.sin((i / 4) * Math.PI) * 125; ctx.fillStyle = BROWN; ctx.fillRect(x + i * 50 - 2, 20 - h, 4, h); }
      }
      ctx.fillStyle = BROWN;
      ctx.fillRect(-v.hw - MARGIN, 16, (v.hw + MARGIN) * 2, 14);
      glints(ctx, t, a, SAND);
    },
    over: (ctx, t) => {
      // Her mother carries her home across the bridge.
      person(ctx, { look: MOTHER, ...trip(t, [-1, 9], [-420, 340], 215), y: 18, h: 215, face: 1, robe: INDIGO, trim: SUN, pattern: 'dots', head: 'wrap', cloth: RUST, baby: 'back', far: [-9, -47], nod: 0.05, t });
    },
  },
  {
    id: 'vat', age: 1, dur: 7.5, caption: '母の染め場の、藍のおけのそばで\n昼寝をした。',
    sky: '#f0d3a4', ground: CLAY, groundY: 190, ink: BROWN, width: 9,
    line: (_, v) => through(v, 190, [...arc(-90, -60, 250, 250, 0.5, 0.25, 30), ...arc(-90, -60, 250, 250, 0.25, 0, 30), ...arc(-90, -60, 250, 42, 0, -1, 60), [160, 20], [200, 190]]),
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      poly(ctx, arc(-90, -60, 250, 250, 0, 0.5, 40), '#8c4a2a');
      ctx.fillStyle = INDIGO; ctx.beginPath(); ctx.ellipse(-90, -60, 250, 42, 0, 0, TAU); ctx.fill();
      // The cloth goes down pale and comes up blue.
      const dip = (1 - Math.cos(t * 1.25)) / 2;
      const top = lerp(-390, -230, dip);
      const wave = (y: number) => Math.sin(y / 40 + t * 2) * 9;
      const cloth: Pt[] = [];
      for (let y = top; y <= -55; y += 15) cloth.push([-190 + wave(y), y]);
      for (let y = -55; y >= top; y -= 15) cloth.push([10 + wave(y + 30), y]);
      const g = ctx.createLinearGradient(0, top, 0, -55);
      g.addColorStop(0, CREAM); g.addColorStop(clamp01(0.75 - ramp(t, 1.5, 6) * 0.7), CREAM); g.addColorStop(1, INDIGO);
      ctx.fillStyle = g; ctx.beginPath(); cloth.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    },
    over: (ctx, t, a) => {
      // Her mother works the cloth: her hands go down and up with it.
      const dip = (1 - Math.cos(t * 1.25)) / 2;
      const hand = lerp(-92, -58, dip);
      person(ctx, { look: MOTHER, x: -375, y: 262, h: 440, face: 1, robe: RUST, trim: SUN, pattern: 'bands', head: 'wrap', cloth: INDIGO, lean: 0.05 + dip * 0.12, nod: 0.12, near: [34, hand], far: [38, hand + 3], smile: 0.4, t });
      ctx.globalAlpha = a;
      const breath = Math.sin(t * 1.8) * 4;
      ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(330, 158 - breath / 2, 105, 42 + breath, 0, 0, TAU); ctx.fill();
      disc(ctx, 245, 138, 32, '#6b3d28');
      ctx.strokeStyle = CREAM; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(238, 137, 8, 0.2, Math.PI - 0.2); ctx.stroke();
    },
  },
  {
    id: 'snow', age: 5, dur: 8, caption: '宛先の分からない絵はがき。\n壁に知らない国の雪がはられた。',
    sky: CLAY, ground: RUST, groundY: 200, ink: BROWN, width: 8,
    glow: { x: 0, y: -130, r: 620, colour: '#ffd9a0', a: 0.4 },
    line: (_, v) => through(v, 70, card(CARD.x, CARD.y, CARD.w, CARD.h)),
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 0, '#a9c4d8');
      ctx.beginPath(); ctx.rect(CARD.x, CARD.y, CARD.w, CARD.h); ctx.clip();
      ctx.fillStyle = SPLICE; ctx.beginPath(); ctx.ellipse(-120, 110, 380, 170, 0, 0, TAU); ctx.ellipse(260, 120, 300, 130, 0, 0, TAU); ctx.fill();
      for (const [x, y, s] of [[-190, -40, 1], [-110, -20, 0.75], [190, 5, 1.1]] as const) {
        for (let i = 0; i < 3; i++) poly(ctx, [[x - (34 + i * 13) * s, y + i * 32 * s], [x, y + (i * 32 - 62) * s], [x + (34 + i * 13) * s, y + i * 32 * s]], '#2f5a53');
      }
      box(ctx, 30, -30, 90, 62, 0, RUST);
      poly(ctx, [[18, -30], [75, -82], [132, -30]], SPLICE);
      box(ctx, 63, -8, 24, 22, 2, SUN);
      for (let i = 0; i < 70; i++) {
        const y = CARD.y + ((rand(i) * CARD.h + t * (34 + rand(i + 9) * 40)) % CARD.h);
        disc(ctx, CARD.x + rand(i + 50) * CARD.w + Math.sin(t + i) * 12, y, 3 + rand(i + 90) * 4, SPLICE);
      }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; disc(ctx, 0, CARD.y + 18, 11, SUN);
      // Her father comes in and smooths the corner down; she runs up under the snow and jumps for it. He goes down on his heels to see it from where she is.
      const done = ramp(t, 4, 5);
      const raise = ramp(t, 2.8, 3.5);
      const down = ramp(t, 6, 6.9);
      person(ctx, { look: FATHER, ...trip(t, [0, 3.2], [-800, -372], 470), y: 338, h: 470, rise: 1 - down * 0.5, lean: down * 0.2, face: 1, skin: '#5a3223', robe: INDIGO, trim: CREAM, pattern: 'bands', head: 'cap', cloth: CREAM, near: [lerp(lerp(lerp(8, 30, raise), 12, done), 33, down), lerp(lerp(lerp(-46, -68, raise), -44, done), -62, down)], nod: lerp(lerp(-0.08, 0.14, done), -0.24, down), smile: lerp(0.5, 0.9, down), t });
      const reach = ramp(t, 4, 4.5);
      const run = trip(t, [2, 4.1], [720, 205], 235, 17);
      const hop = hops(t, 4.4, 6.5, 3);
      person(ctx, { look: AMI_CHILD, ...run, stride: 17, lean: run.going * 0.16, y: 338 - hop * 58, h: 235, lying: hop > 0.1, grown: 0.1, face: -1, robe: SUN, trim: RUST, pattern: 'bands', head: 'puffs', nod: lerp(-0.12, -0.3, reach), near: [lerp(16, 18, reach), lerp(-50, -96, reach)], far: [lerp(12, 8, reach), lerp(-46, -96 + 34 * down, reach)], smile: 0.9, sing: hop * 0.7, t: t + 1 });
    },
  },
  {
    id: 'moon', age: 7, dur: 8.5, caption: '人が月に着いた。\n月からの声も聞こえるのだろうか。',
    sky: NIGHT, ground: DEEP, groundY: 170, ink: CREAM, width: 7,
    glow: { x: 130, y: -190, r: 480, colour: '#b9c6ff', a: 0.4 },
    line: (_, v) => through(v, 170, [[-250, 170], [-60, -30], ...arc(130, -190, 150, 150, 0.4, 1.4, 70), [190, 170]]),
    under: (ctx, t, a, v) => {
      stars(ctx, t, a, v, 160);
      disc(ctx, 130, -190, 150, '#f4e3b8');
      for (const [x, y, r] of [[80, -240, 28], [175, -160, 38], [115, -120, 18], [195, -255, 16]] as const) disc(ctx, x, y, r, '#e2cc98');
      ctx.strokeStyle = SUN; ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.45 + i / 4) % 1;
        ctx.globalAlpha = a * (1 - p) * 0.9;
        ctx.beginPath(); ctx.arc(-330, 90, 60 + p * 420, -1.15, -0.25); ctx.stroke();
      }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      ctx.strokeStyle = CREAM; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-280, 60); ctx.lineTo(-225, -40); ctx.stroke();
      box(ctx, -430, 60, 200, 118, 16, RUST);
      disc(ctx, -382, 119, 36, '#6e2b18');
      box(ctx, -330, 84, 80, 24, 5, SUN);
      disc(ctx, -270, 142, 14, CREAM);
      // First with her ear on the set. Then the moon itself is asked, from as near as she can get: on top of the radio, on her toes.
      const girl = { look: AMI_CHILD, h: 235, grown: 0.15, robe: SUN, trim: RUST, pattern: 'bands', head: 'puffs', tone: NIGHT, dim: 0.18, t } as const;
      if (t < 4.4) {
        const up = ramp(t, 2.5, 3.1);
        person(ctx, { ...girl, x: -168, y: 180, ...about(ramp(t, 2.6, 3.1), -1), sit: true, lean: lerp(0.34, 0, up), nod: lerp(0.2, -0.34, up), shut: 1 - up, smile: lerp(0.1, 0.8, up), near: [lerp(24, 17, up), lerp(-26, -20, up)] });
      } else {
        const toes = 7 * ramp(t, 5.6, 6.2) + 9 * hops(t, 6.3, 8, 2);
        const wobble = Math.sin(t * 5.2) * 0.05 * ramp(t, 5.8, 6.4);
        person(ctx, { ...girl, x: -335, y: 62 - toes, face: 1, lean: 0.06 + wobble, nod: -0.36, smile: 0.9, near: [15, -99], far: [-14 - wobble * 60, -56], sing: 0.3 + 0.5 * hops(t, 6.2, 8.2, 3) });
      }
    },
  },
  {
    id: 'record', age: 12, dur: 7, caption: 'おばの家に、\nレコードプレーヤーがあった。',
    sky: '#e9a04c', ground: RUST, groundY: 260, ink: '#efe0c0', width: 5,
    line: (t, v) => {
      const arms = Array.from({ length: 361 }, (_, i) => {
        const k = Math.abs(i / 180 - 1);
        const r = 105 + k * 195 + Math.sin(i / 9 - t * 5) * 1.6;
        const g = (i / 360) * TAU * 8.5 + Math.PI;
        return [Math.cos(g) * r, -90 + Math.sin(g) * r] as Pt;
      });
      return [[-v.hw - MARGIN, -90], ...arms, [v.hw + MARGIN, -90]];
    },
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      disc(ctx, 0, -90, 322, '#241712');
      // Light catches the grooves as it turns.
      ctx.fillStyle = 'rgba(255,240,210,0.13)';
      for (const q of [0, Math.PI]) { ctx.beginPath(); ctx.moveTo(0, -90); ctx.arc(0, -90, 318, q + t * 2.6, q + t * 2.6 + 0.5); ctx.closePath(); ctx.fill(); }
      disc(ctx, 0, -90, 88, INDIGO);
      ctx.save(); ctx.translate(0, -90); ctx.rotate(t * 2.6);
      box(ctx, -52, -34, 104, 12, 6, SUN); box(ctx, -34, 24, 68, 9, 4, CREAM); ctx.restore();
      disc(ctx, 0, -90, 9, CREAM);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; ctx.strokeStyle = CREAM; ctx.lineWidth = 16;
      const g = lerp(0.12, -0.02, ramp(t, 1.6, 3)) + t * 0.006;
      ctx.translate(400, -370); ctx.rotate(g);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, 210); ctx.lineTo(-165, 300); ctx.stroke();
      disc(ctx, 0, 0, 34, BROWN); box(ctx, -192, 282, 48, 34, 6, BROWN);
      ctx.rotate(-g); ctx.translate(-400, 370);
      // Twelve years old: her nose nearly on the grooves, then she goes round as the record does.
      const danced = ramp(t, 2.9, 3.4);
      const round = Math.max(0, t - 3.2) * 0.62;
      const half = round % 2;
      const way = half < 1 ? about(ramp(half, 0.55, 1), 1) : about(ramp(half, 1.55, 2), -1);
      const beat = Math.sin(t * 5.2);
      person(ctx, { look: AMI_CHILD, x: lerp(-345, -375, danced), y: 372 - Math.abs(beat) * 11 * danced, h: 400, grown: 0.5, ...way, robe: SUN, trim: INDIGO, pattern: 'dots', head: 'braids', lean: lerp(0.24, beat * 0.09, danced), nod: lerp(0.1 + Math.sin(t * 2.6) * 0.12, beat * 0.1 - 0.06, danced), near: [lerp(27, 22, danced), lerp(-52, -84 + beat * 9, danced)], far: [lerp(30, -20, danced), lerp(-50, -78 - beat * 9, danced)], shut: danced * (half > 1 ? 1 : 0), smile: 0.9, t });
    },
  },
  {
    id: 'dress', age: 17, dur: 10, caption: '藍の染め方を教わるのをことわる。\n四日目、服だけが濃い藍になっていた。',
    sky: SAND, ground: CLAY, groundY: 240, ink: BROWN, width: 8,
    line: (t, v) => through(v, -300, dress(t)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      disc(ctx, v.hw * 0.62, -230, 90, SUN);
      const d = dress(t);
      poly(ctx, d, CREAM);
      ctx.save(); ctx.beginPath(); d.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      const top = lerp(70, -330, ramp(t, 2.2, 6.4));
      const surf: Pt[] = [[-400, 260]];
      for (let x = -400; x <= 400; x += 20) surf.push([x, top + Math.sin(x / 40 + t * 2.4) * 11]);
      surf.push([400, 260]);
      poly(ctx, surf, INDIGO);
      // The undyed dots her mother ties into the cloth.
      ctx.globalAlpha = a * ramp(t, 4.4, 6.8);
      for (let r = 0; r < 8; r++) for (let i = -5; i <= 5; i++) disc(ctx, i * 44 + (r % 2) * 22, -268 + r * 42, 5, '#c9d6f2');
      ctx.restore();
    },
    over: (ctx, t) => {
      // Her mother says nothing: her back turned, her arms folded. She looks round when her daughter is busy with the dress, and is caught at it.
      const peep = ramp(t, 5.6, 6.1) * (1 - ramp(t, 7.9, 8.25));
      person(ctx, { look: MOTHER, x: -285, y: 262, h: 430, ...about(peep, -1), robe: RUST, trim: SUN, pattern: 'bands', head: 'wrap', cloth: INDIGO, near: [13, -58], far: [15, -54], lean: peep * 0.13 - 0.03, nod: lerp(-0.13, 0.05, peep), smile: lerp(-0.6, 0.5, peep), t });
      const come = trip(t, [1.4, 4.8], [700, 285], 415);
      const felt = ramp(t, 5, 5.7);
      const sees = ramp(t, 7.4, 7.8);
      person(ctx, { look: AMI, ...come, y: 268, h: 415, grown: 0.85, face: -1, robe: CREAM, trim: CLAY, head: 'braids', lit: 1, near: [lerp(9, 33, felt), lerp(-44, lerp(-60, -57, sees), felt)], far: [lerp(6, 28, felt), lerp(-44, lerp(-66, -63, sees), felt)], lean: felt * lerp(0.12, 0.02, sees), nod: lerp(lerp(-0.1, 0.06, come.going), lerp(0.2, -0.04, sees), felt), smile: lerp(0.1, 0.9, sees), t: t + 1 });
    },
  },
  {
    id: 'cassette', age: 18, dur: 8.5, caption: '市場でカセットを売る。\n客の鼻歌を聞いて、曲を当てる。',
    sky: SUN, ground: CLAY, groundY: 230, ink: BROWN, width: 9,
    line: (_, v) => through(v, 130, card(-330, -330, 660, 460)),
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, -330, -330, 660, 460, 0, CREAM);
      box(ctx, -290, -292, 580, 250, 14, RUST);
      box(ctx, -262, -268, 524, 60, 6, CREAM);
      ctx.strokeStyle = INDIGO; ctx.lineWidth = 6; ctx.beginPath();
      for (let i = 0; i <= 90 * ramp(t, 1.8, 4.5); i++) { const x = -235 + i * 4.8; const y = -238 + Math.sin(i * 0.9) * 9 * (1 + Math.sin(i * 0.23)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      box(ctx, -205, -185, 410, 116, 58, BROWN);
      const k = clamp01(t / 8.5);
      reel(ctx, -130, -127, 34, -t * 3, 52 - k * 14, '#241712', CREAM);
      reel(ctx, 130, -127, 34, -t * 3, 38 + k * 14, '#241712', CREAM);
      poly(ctx, [[-215, 130], [-185, 10], [185, 10], [215, 130]], '#d9c39a');
      disc(ctx, -120, 85, 15, BROWN); disc(ctx, 120, 85, 15, BROWN);
    },
    over: (ctx, t) => {
      // A customer hums with his whole body; she has a hand behind her ear, and the right cassette up before he is through.
      const listens = ramp(t, 1.2, 1.7);
      const knows = ramp(t, 3.4, 3.9);
      const tune = ramp(t, 1.2, 1.6) * (1 - ramp(t, 4.4, 4.7));
      const won = ramp(t, 4.6, 5) * (1 - ramp(t, 7.2, 7.8));
      person(ctx, { look: SHOPMAN, x: 330, y: 330 - 26 * hops(t, 4.9, 6.9, 3), h: 430, face: -1, robe: INDIGO, trim: CREAM, pattern: 'bands', head: 'cap', cloth: CREAM, sing: t > 1.4 && t < 4.6 ? 0.5 + 0.5 * Math.sin(t * 7) : 0, lean: Math.sin(t * 3.5) * 0.13 * tune - 0.06 * won, nod: Math.sin(t * 3.5 - 0.6) * 0.12 * tune, near: [lerp(lerp(12, 27 + Math.sin(t * 3.5) * 6, tune), 28, won), lerp(lerp(-44, -66 + Math.sin(t * 7) * 11, tune), -90, won)], far: [lerp(lerp(8, 23 - Math.sin(t * 3.5) * 6, tune), 15, won), lerp(lerp(-44, -60 - Math.sin(t * 7) * 11, tune), -99, won)], shut: tune, smile: lerp(0.4, 1, won), t: t + 1 });
      person(ctx, { look: AMI, x: -330, y: 330, h: 425, grown: 0.9, face: 1, robe: DEEP, trim: SUN, pattern: 'dots', head: 'wrap', cloth: SUN, hold: knows > 0.02 ? () => { const [hx, hy] = [-330 + lerp(9, 27, knows) * 4.25, 330 + lerp(-90, -97, knows) * 4.25]; ctx.save(); ctx.translate(hx + 6, hy - 14); ctx.rotate(-0.16); box(ctx, -40, -26, 80, 52, 5, CREAM); box(ctx, -32, -19, 64, 24, 4, RUST); disc(ctx, -14, -7, 6, BROWN); disc(ctx, 14, -7, 6, BROWN); ctx.restore(); } : undefined, near: [lerp(lerp(14, 9, listens), 27, knows), lerp(lerp(-48, -90, listens), -97, knows)], far: [10, -44], lean: listens * lerp(0.17, -0.03, knows), nod: lerp(0.1 * listens, -0.08, knows), shut: listens * (1 - knows), smile: 0.4 + 0.6 * knows, t });
    },
  },
  {
    id: 'boxes', age: 19, dur: 9, caption: 'ラジオ局に、試しに一日。\n仕事は重い箱を運ぶことだった。',
    sky: '#c7b08a', ground: '#7a5138', groundY: 250, ink: BROWN, width: 9,
    glow: { x: 260, y: -60, r: 520, colour: '#fff3cf', a: 0.6 },
    line: (_, v) => through(v, 250, [[150, 250], [150, -310], [410, -310], [410, 250]]),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // The open door of the studio, the lamp over it, and tapes along the corridor wall.
      box(ctx, 150, -310, 260, 560, 0, '#ffe9b0');
      box(ctx, 205, -390, 150, 50, 25, t > 5.4 ? '#e2391f' : '#7c3a2c');
      for (let row = 0; row < 3; row++) {
        const y = -250 + row * 125;
        for (let i = 0; i * 50 < v.hw; i++) box(ctx, 90 - (i + 1) * 50, y - 84 + rand(i + row * 40) * 12, 44, 90, 3, [CREAM, RUST, INDIGO, SUN, CLAY][Math.floor(rand(i * 3 + row) * 5)]);
        box(ctx, -v.hw - MARGIN, y + 6, v.hw + MARGIN + 100, 12, 0, '#5a3a26');
      }
    },
    over: (ctx, t, a) => {
      person(ctx, { look: ENGINEER, x: 330, y: 300, h: 500, face: -1, robe: '#e8dcc0', trim: INDIGO, head: 'cap', cloth: DEEP, near: [lerp(12, 27, ramp(t, 6, 6.7)), lerp(-44, -60, ramp(t, 6, 6.7))], far: [lerp(10, 29, ramp(t, 6.1, 6.8)), lerp(-44, -59, ramp(t, 6.1, 6.8))], smile: 0.5, t: t + 1 });
      const way = trip(t, [0.5, 6], [-520, -40], 460, 7);
      const { x, walk, going } = way;
      const lift = (0.9 + Math.cos(walk * 2) * 1.3) * going * 4.6;
      person(ctx, { look: AMI, ...way, stride: 7, y: 318, h: 460, face: 1, robe: DEEP, trim: SUN, pattern: 'dots', head: 'wrap', cloth: SUN, near: [24, -40], far: [30, -39.5], lean: -0.09, smile: lerp(0.2, 0.9, ramp(t, 7.4, 8)), t });
      // Six boxes, up to her eyes, each a little later than the one under it. At the door he takes the top two, and there she is.
      const take = ramp(t, 6.7, 7.7);
      ctx.globalAlpha = a;
      for (let i = 0; i < 6; i++) {
        const off = i > 3 ? take : 0;
        ctx.save(); ctx.translate(lerp(x + 124 + Math.sin(walk - i * 0.35) * i * going * 1.7, 214, off), lerp(318 - 200 - i * 36 + lift, 300 - 306 - (i - 4) * 36, off) - Math.sin(off * Math.PI) * 26);
        box(ctx, -62, -34, 124, 33, 4, [CREAM, CLAY, SUN, '#8fa6d8', CREAM, RUST][i]); box(ctx, -20, -26, 40, 16, 2, 'rgba(40,20,12,0.35)'); ctx.restore();
      }
    },
  },
  {
    id: 'cut', age: 20, dur: 9.5, caption: 'テープを切って、つなぐ。\n指を切った日のテープも放送された。',
    sky: CREAM, ground: '#e4c99a', groundY: 40, ink: '#5a3421', width: 46,
    line: (t, v) => across(v, (x) => -90 + Math.sin(x / 260 + t * 0.5) * 5),
    gap: (t) => [0.5, 0.035 * ramp(t, 3, 3.5) * (1 - ramp(t, 4.4, 5.3))],
    under: (ctx, _, a) => { ctx.globalAlpha = a; box(ctx, -420, -165, 840, 150, 16, '#b8b2a6'); box(ctx, -5, -165, 10, 150, 0, '#8d877c'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const y = lerp(-520, -190, ramp(t, 2.1, 2.9)) + 95 * ramp(t, 2.9, 3.05) - 520 * ramp(t, 3.6, 4.4);
      // The other hand keeps the tape down, well away from the groove.
      finger(ctx, lerp(-420, -236, ramp(t, 0.6, 1.5)), lerp(120, -72, ramp(t, 0.6, 1.5)) + 8 * ramp(t, 1.5, 1.8), 50, 560, 0.42, SKIN, NAIL);
      ctx.save(); ctx.translate(0, y);
      ctx.translate(34, -110); bladeHand(ctx, 'behind'); ctx.translate(-34, 110);
      box(ctx, -80, -110, 160, 104, 8, '#dfe5ea'); box(ctx, -80, -12, 160, 10, 0, '#ffffff'); box(ctx, -45, -70, 90, 16, 8, '#8d99a3');
      ctx.translate(34, -110); bladeHand(ctx, 'front');
      ctx.restore();
      const p = ramp(t, 5.2, 5.8);
      if (p > 0) { ctx.globalAlpha = a * p; ctx.save(); ctx.translate(0, lerp(-170, -90, p)); ctx.rotate(0.06); splice(ctx, 0, 0, 92, 54); ctx.restore(); }
      // The finger that presses the splice is the one she cut.
      const q = ramp(t, 5.4, 6);
      if (q > 0) { ctx.globalAlpha = a; finger(ctx, lerp(330, 74, q), lerp(330, -58, q), 50, 560, -0.42, SKIN, NAIL); disc(ctx, lerp(330, 74, q) + 27, lerp(330, -58, q) + 62, 8 * ramp(t, 6, 6.5), '#c3271b'); }
    },
  },
  {
    id: 'hum', age: 21, dur: 9, caption: 'マイクが切れていなかった。\n鼻歌が十二秒流れる。',
    sky: DEEP, ground: NIGHT, groundY: 230, ink: SUN, width: 7,
    glow: { x: 0, y: -330, r: 520, colour: '#ff5a3c', a: 0.22 },
    line: (t, v) => across(v, (x) => -90 + voice(x, t, 95 * ramp(t, HUM_AT - 0.4, HUM_AT + 0.8) * (1 - ramp(t, 7.8, 8.8))) * Math.exp(-(((x - 190) / 330) ** 2))),
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const on = 0.75 + 0.25 * Math.sin(t * 3);
      disc(ctx, 0, -330, 92, `rgba(255,70,40,${0.18 * on})`);
      box(ctx, -105, -368, 210, 76, 38, '#e2391f');
      ctx.fillStyle = CREAM; ctx.font = '800 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('放送中', 0, -329);
      for (let i = 0; i < 12; i++) disc(ctx, 40 + i * 34, 130, i < (t - HUM_AT) * 2.1 ? 10 : 5, i < (t - HUM_AT) * 2.1 ? SUN : '#5b6cae');
    },
    over: (ctx, t, a) => {
      // Sure that nobody hears: she conducts herself.
      const bar = Math.sin(((t - HUM_AT) / 1.08) * Math.PI);
      const singing = ramp(t, HUM_AT - 0.2, HUM_AT + 0.3) * (1 - ramp(t, 7.9, 8.4));
      person(ctx, { look: AMI, x: -300, y: 330, h: 470, face: 1, robe: RUST, trim: SUN, pattern: 'dots', head: 'wrap', cloth: SUN, headphones: true, sit: true, near: [lerp(27, 24 + bar * 5, singing), lerp(-34, -48 + Math.abs(bar) * 13, singing)], far: [lerp(22, 14 - bar * 6, singing), lerp(-30, -44 - Math.abs(bar) * 11, singing)], shut: singing, smile: 0.9, nod: 0.02 + bar * 0.13 * singing, lean: 0.03 + bar * 0.12 * singing, tone: DEEP, dim: 0.12, t });
      // The microphone nobody switched off.
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#0a1030'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-60, 260); ctx.lineTo(-60, 60); ctx.lineTo(-105, 20); ctx.stroke();
      ctx.save(); ctx.translate(-120, 4); ctx.rotate(-0.8); box(ctx, -24, -46, 48, 84, 24, '#8d99a3'); box(ctx, -24, 2, 48, 9, 0, SUN); ctx.restore();
    },
  },
  {
    id: 'sunday', age: 22, dur: 8.5, caption: '日曜の夜おそく、番組をもらう。\n返事のかわりに一曲うたう。',
    sky: '#4a2140', ground: '#2c1230', groundY: 260, ink: SUN, width: 7,
    glow: { x: -60, y: -120, r: 620, colour: '#ffb04a', a: 0.38 },
    line: (t, v) => across(v, (x) => -250 + voice(x, t, 60 * ramp(t, 4.4, 5.4)) * clamp01((x + 60) / 200)),
    over: (ctx, t, a) => {
      // Close to her face for the first time: she reads, puts the letter down, and sings.
      const song = ramp(t, 4.2, 4.8);
      person(ctx, { look: AMI, x: -120, y: 640, h: 860, face: 1, robe: INDIGO, trim: SUN, pattern: 'dots', head: 'wrap', cloth: RUST, headphones: true, near: [24, lerp(-60, -46, song)], far: [lerp(19, 29, song), lerp(-57, -66 + Math.sin(t * 2.4) * 5, song)], nod: lerp(0.16, -0.05, song) + Math.sin(t * 2.4) * 0.03 * song, sing: song * (0.5 + 0.4 * Math.sin(t * 4.6)), shut: song * 0.95, smile: 0.7, lean: 0.02 + Math.sin(t * 2.4) * 0.055 * song, tone: '#2c1230', dim: 0.1, t });
      ctx.globalAlpha = a;
      ctx.save(); ctx.translate(-120 + 27 * 8.6, 640 - lerp(61, 46, song) * 8.6); ctx.rotate(lerp(-0.12, 0.35, song));
      box(ctx, -70, -100, 165, 200, 4, '#fbeccb'); ctx.strokeStyle = INDIGO; ctx.lineWidth = 5;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); for (let x = 0; x <= (i === 5 ? 60 : 125); x += 3) { const y = -72 + i * 29 + Math.sin(x * 0.45 + i) * 5; if (x) ctx.lineTo(-50 + x, y); else ctx.moveTo(-50, y); } ctx.stroke(); }
      ctx.restore();
      // The microphone hangs between her and us.
      ctx.strokeStyle = '#1b0a1e'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(430, -480); ctx.lineTo(330, -190); ctx.lineTo(235, -120); ctx.stroke();
      ctx.save(); ctx.translate(205, -100); ctx.rotate(1.05); box(ctx, -38, -62, 76, 124, 38, '#a9b3bc'); box(ctx, -38, 4, 76, 13, 0, SUN); ctx.restore();
    },
  },
  {
    id: 'sea', age: 23, dur: 8.5, caption: '', silent: '番組が海の上の船にもとどく',
    sky: NIGHT, ground: INDIGO, groundY: 120, ink: CREAM, width: 6,
    glow: { x: -330, y: -250, r: 560, colour: '#ffb52e', a: 0.22 },
    // The camera goes the way of the wave: from the mast, over the dark water, to one ship.
    cam: (t) => { const k = ramp(t, 1.9, 5.9); return { x: lerp(-330, SHIP, k), y: lerp(-150, 30, k), zoom: lerp(1.6, 2.15, k) - Math.sin(k * Math.PI) * 0.6 }; },
    line: (t, v) => across(v, (x) => 120 + Math.sin(x / 70 + t * 1.4) * 14 + Math.sin(x / 29 - t) * 4),
    under: (ctx, t, a, v) => {
      stars(ctx, t, a, { hw: v.hw + MARGIN, hh: v.hh }, 80);
      const x = -330;
      ctx.save(); ctx.beginPath(); ctx.rect(-v.hw - MARGIN, -v.hh - MARGIN, (v.hw + MARGIN) * 2, v.hh + MARGIN + 122); ctx.clip();
      ctx.lineWidth = 6; ctx.strokeStyle = SUN;
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.2 + i / 6) % 1;
        ctx.globalAlpha = a * (1 - p ** 3) * 0.8;
        ctx.beginPath(); ctx.arc(x, -250, 30 + p * 1010, -0.75, 0.62); ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = a; ctx.strokeStyle = CREAM; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x - 75, 125); ctx.lineTo(x, -250); ctx.lineTo(x + 75, 125);
      for (let i = 1; i < 6; i++) { const w = 75 * (i / 6); const y = -250 + 375 * (i / 6); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); }
      ctx.stroke();
      disc(ctx, x, -256, 14, Math.sin(t * 4) > 0 ? '#ff5b3a' : '#7c2414');
      ctx.translate(SHIP, 118 + Math.sin(t * 1.2) * 7); ctx.rotate(Math.sin(t) * 0.02);
      // One man on the night watch, and the set on a box beside him.
      const heard = ramp(t, 5, 6);
      poly(ctx, [[-190, -50], [210, -50], [165, 32], [-160, 32]], RUST);
      box(ctx, 60, -150, 110, 102, 4, CREAM); box(ctx, 112, -205, 32, 58, 2, SUN); box(ctx, -190, -56, 400, 9, 4, CREAM);
      disc(ctx, 98, -106, 40 * heard, 'rgba(255,196,70,0.35)'); disc(ctx, 98, -106, 15, SUN);
      box(ctx, -110, -84, 46, 30, 3, '#6b4630'); box(ctx, -112, -114, 50, 32, 6, '#8fa6d8'); disc(ctx, -98, -98, 9, DEEP); box(ctx, -84, -106, 16, 6, 2, heard > 0.5 ? SUN : DEEP);
      disc(ctx, -88, -98, 62 * heard, 'rgba(255,196,70,0.22)');
      // He hears it, stops, and goes down on his heels with his ear at the box.
      const ear = ramp(t, 5.2, 6);
      person(ctx, { look: SAILOR, ...trip(t, [1.6, 4.6], [40, -34], 122), y: -52, h: 122, rise: 1 - ear * 0.92, lean: ear * 0.2, face: -1, robe: '#e8dcc0', trim: INDIGO, legs: INDIGO, cut: 'trousers', head: 'cap', cloth: DEEP, near: [lerp(12, 31, ramp(t, 4.4, 5)), lerp(-44, -47, ramp(t, 4.4, 5))], nod: lerp(-0.04, 0.16, heard) + Math.sin(t * 2.2) * 0.04 * heard, shut: ramp(t, 6.4, 7), smile: heard, tone: NIGHT, dim: 0.12, t });
    },
  },
  {
    id: 'letters', age: 24, dur: 10, caption: '父の机に、番組あての下書きが七通。\n名前も字も、一通ずつちがった。',
    sky: '#c9d3cf', ground: '#8d6b4a', groundY: 190, ink: BROWN, width: 7,
    glow: { x: 0, y: -60, r: 600, colour: '#fff3d0', a: 0.6 },
    line: (_, v) => through(v, 190, [[-460, 190], [-430, 120], [430, 120], [460, 190]]),
    over: (ctx, t, a) => {
      LETTERS.forEach((l, i) => {
        const p = ramp(t, 1.4 + i * 0.5, 2.3 + i * 0.5);
        if (p <= 0) return;
        ctx.save(); ctx.globalAlpha = a * p;
        ctx.translate(lerp(0, l.x, p), lerp(150, l.y, p)); ctx.rotate(l.r * p);
        box(ctx, -68, -112, 136, 210, 4, i % 2 ? SPLICE : '#fbeccb');
        ctx.strokeStyle = [INDIGO, BROWN, RUST, '#2f5a53', DEEP, '#7b2f55', BROWN][i]; ctx.lineWidth = [4, 3, 5, 3, 6, 3, 4][i];
        const written = ramp(t, 2.2 + i * 0.5, 4.4 + i * 0.5) * 6;
        for (let r = 0; r < 6; r++) {
          const k = clamp01(written - r); if (k <= 0) break;
          ctx.beginPath();
          const wide = r === 5 ? 50 : 100;
          for (let x = 0; x <= wide * k; x += 2) {
            const y = -82 + r * 31 + [Math.sin(x * 0.5) * 6, Math.sin(x * 0.9) * 4, Math.abs(Math.sin(x * 0.28)) * -11, Math.sin(x * 0.35) * Math.sin(x * 0.1) * 11, (x % 14 < 7 ? 5 : -5), Math.sin(x * 0.7 + r) * 7 + x * 0.05, Math.sign(Math.sin(x * 0.45)) * 5][i];
            if (x) ctx.lineTo(-50 + x, y); else ctx.moveTo(-50, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      });
    },
  },
  {
    id: 'reply', age: 24, dur: 9, caption: '父には何も聞かなかった。\n最初の曲を、父の好きな歌にした。',
    sky: '#1d2a4a', ground: '#141c33', groundY: 240, ink: SUN, width: 6,
    glow: { x: -190, y: 40, r: 560, colour: '#ffb52e', a: 0.4 },
    line: (t, v) => across(v, (x) => -210 + voice(x, t, 66 * ramp(t, 2.2, 3.4)) * Math.exp(-(((x + 40) / 420) ** 2))),
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      // His table at home: the radio, the ink, and a pen laid down.
      box(ctx, -400, 110, 330, 20, 3, '#6b4630'); box(ctx, -380, 130, 20, 180, 0, '#54351f'); box(ctx, -110, 130, 20, 180, 0, '#54351f');
      box(ctx, -385, -20, 220, 130, 16, RUST); disc(ctx, -328, 46, 42, '#6e2b18');
      const on = ramp(t, 1.4, 2.2);
      box(ctx, -272, 8, 88, 28, 5, on > 0.4 ? SUN : '#5d3a24'); disc(ctx, -228, 72, 15, CREAM);
      ctx.strokeStyle = SUN; ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; ctx.globalAlpha = a * on * (1 - q) * 0.7; ctx.beginPath(); ctx.arc(-328, 46, 50 + q * 200, -1.2, 0.35); ctx.stroke(); }
      ctx.globalAlpha = a;
      box(ctx, -140, 78, 34, 32, 5, '#22346f'); ctx.strokeStyle = CREAM; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-100, 104); ctx.lineTo(-76, 106); ctx.stroke();
    },
    over: (ctx, t) => {
      // Her father hears his own song, and knows that she knows. He turns it up, his hand goes to his chest, and at last he sings along.
      const heard = ramp(t, 3.2, 4.2);
      const turns = ramp(t, 1.4, 2.2);
      const along = ramp(t, 6.9, 7.4);
      person(ctx, { look: FATHER, hair: '#b9b2a8', x: 130, y: 345, h: 610, face: -1, skin: '#5a3223', robe: '#8fa6d8', trim: CREAM, pattern: 'bands', head: 'grey', sit: true, near: [lerp(lerp(25, 35, turns), 9, heard), lerp(lerp(-24, -40, turns), -36, heard)], far: [24, -20 - 5 * Math.max(0, Math.sin(t * 5.2)) * along], shut: ramp(t, 4.6, 5.4), lean: turns * 0.16 * (1 - heard) + Math.sin(t * 2.6) * 0.1 * along, nod: lerp(-0.04, 0.2, heard) + Math.sin(t * 2.6 - 0.5) * 0.09 * heard - 0.16 * along, sing: along * (0.35 + 0.3 * Math.sin(t * 5.2)), smile: lerp(-0.1, 0.8, ramp(t, 5, 6.4)), tone: '#141c33', dim: 0.18, t });
    },
  },
  {
    id: 'cry', age: 28, dur: 8.5, caption: '', silent: '娘のファトゥの泣き声が放送に入り、手紙が三倍来る',
    sky: '#f2b5a0', ground: RUST, groundY: 240, ink: DEEP, width: 8,
    line: (t, v) => across(v, (x) => {
      const cry = Math.max(0, Math.sin(t * 2.6)) ** 0.5 * 190;
      return 20 + voice(x, t, 26) * Math.exp(-((x / 700) ** 2)) + (Math.abs((((x + 1000) / 22) % 2) - 1) - 0.5) * 2 * cry * Math.exp(-((x / 170) ** 2));
    }),
    under: (ctx, t, a, v) => {
      for (let i = 0; i < 36; i++) {
        const p = clamp01((t - 2 - rand(i) * 2.6) / 3.4); if (p <= 0) continue;
        const x = lerp(rand(i + 7) < 0.5 ? -v.hw - 60 : v.hw + 60, (rand(i + 20) - 0.5) * v.hw * 1.5, ease(p));
        const y = lerp(-300 - rand(i + 30) * 200, 215 - rand(i + 40) * 60, ease(p)) - Math.sin(p * Math.PI) * 150;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate((rand(i + 60) - 0.5) * 1.2);
        box(ctx, -42, -28, 84, 56, 4, i % 3 ? CREAM : '#ffd98a'); ctx.strokeStyle = BROWN; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, -26); ctx.lineTo(0, 6); ctx.lineTo(40, -26); ctx.stroke(); ctx.restore();
      }
    },
    over: (ctx, t) => {
      // On the air, with Fatou in her arms; she rocks her and does not stop the programme.
      const rock = Math.sin(t * 2.6) * 0.15;
      const dip = Math.abs(Math.sin(t * 2.6));
      person(ctx, { look: AMI, x: -40 + Math.sin(t * 2.6) * 34, y: 372, h: 500, rise: 1 - dip * 0.3, face: 1, robe: INDIGO, trim: SUN, pattern: 'dots', head: 'wrap', cloth: SUN, baby: 'arms', near: [22, -56], far: [20, -66], lean: rock, nod: 0.16 - rock * 0.5, sing: t > 5.4 ? 0.25 + 0.25 * Math.sin(t * 9) : 0, smile: 1, t });
    },
  },
  {
    id: 'shelf', age: 38, dur: 9, caption: 'おばあさんたちの歌を録って歩く。\nテープは二百十四本になった。',
    sky: '#7d3b26', ground: BROWN, groundY: 215, ink: CREAM, width: 9,
    line: (_, v) => through(v, 215, [[-300, 215], [300, 215]]),
    under: (ctx, t, a, v) => {
      const cols = v.hw > 760 ? 27 : 17; const rows = Math.ceil(TOTAL / cols);
      const w = Math.min(54, (v.hw * 2 - 70) / cols); const h = Math.min(66, 560 / rows);
      const n = Math.floor(TOTAL * ramp(t, 1, 7));
      for (let i = 0; i < n; i++) {
        const x = (i % cols - cols / 2) * w; const y = 208 - (Math.floor(i / cols) + 1) * h;
        ctx.globalAlpha = a;
        box(ctx, x + 2, y + 2, w - 4, h - 4, 3, [CREAM, SUN, CLAY, '#8fa6d8', INDIGO, '#e9d2a6'][Math.floor(rand(i) * 6)]);
        box(ctx, x + w / 2 - 7, y + 10, 14, h - 24, 2, 'rgba(40,20,12,0.42)');
      }
    },
    over: (ctx, t, a) => {
      // A grandmother stirs and sings in her kitchen, swinging as she does; the microphone has to go where her mouth goes.
      const swing = Math.sin(t * 2.5);
      const stir = t * 2.5;
      person(ctx, { look: SINGER, x: 235, y: 335, h: 440, face: -1, robe: '#2f5a53', trim: SUN, pattern: 'bands', head: 'grey', sit: true, near: [28 + Math.cos(stir) * 5, -32 + Math.sin(stir) * 2.5], far: [14, t > 5.2 ? -54 + swing * 8 : -22], hold: () => { const [hx, hy] = [235 - (28 + Math.cos(stir) * 5) * 4.4, 335 + (-32 + Math.sin(stir) * 2.5) * 4.4]; ctx.strokeStyle = SAND; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx + 7, hy - 34); ctx.lineTo(hx - 12, hy + 74); ctx.stroke(); }, lean: 0.05 + swing * 0.14, sing: 0.45 + 0.45 * Math.sin(t * 5), shut: t % 5 > 2.6 ? 1 : 0, nod: swing * 0.12, lit: -1, t: t + 2 });
      person(ctx, { hold: () => { ctx.save(); ctx.translate(-175 + (32 - swing * 4) * 4.4 + 8, 335 - (43 + swing * 3) * 4.4); ctx.rotate(1.1); box(ctx, -7, -26, 14, 44, 5, '#1c1210'); box(ctx, -12, -54, 24, 34, 12, '#a9b3bc'); ctx.restore(); }, look: AMI, x: -175, y: 335, h: 440, face: 1, robe: INDIGO, trim: SUN, pattern: 'dots', head: 'wrap', cloth: RUST, headphones: true, sit: true, near: [32 - swing * 4, -42 - swing * 3], far: [8, -30], lean: 0.12 - swing * 0.11, smile: 0.9, nod: -swing * 0.08, t });
      // The pot, in front of them both.
      ctx.globalAlpha = a;
      for (const x of [30, 78, 126]) disc(ctx, x, 338, 17, '#8a6a52');
      poly(ctx, arc(78, 262, 84, 74, 0, 0.5, 24), '#120c0a'); box(ctx, -14, 252, 184, 15, 7, CLAY);
    },
  },
  {
    id: 'window', age: 40, dur: 9, caption: 'サッカーで国の代表が勝ちすすむ。\n窓を開けて、通りの音を録音した。',
    sky: DEEP, ground: NIGHT, groundY: 200, ink: CREAM, width: 10,
    line: (_, v) => through(v, 100, card(-260, -390, 520, 490)),
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const open = ramp(t, 3.4, 4.7);
      ctx.save(); ctx.beginPath(); ctx.rect(-260, -390, 520, 490); ctx.clip();
      ctx.fillStyle = '#f08a3c'; ctx.fillRect(-260, -390, 520, 490);
      for (let i = 0; i < 7; i++) { const h = 110 + rand(i + 3) * 150; box(ctx, -270 + i * 78, 100 - h, 74, h, 0, i % 2 ? '#a7452a' : '#8a3522'); for (let j = 0; j < 3; j++) box(ctx, -252 + i * 78, 118 - h + j * 42, 16, 20, 1, SUN); }
      for (let i = 0; i < 80; i++) {
        const y = 110 - Math.abs(Math.sin(t * (1.5 + rand(i)) + i)) * (60 + rand(i + 5) * 330) * open;
        disc(ctx, -250 + rand(i + 11) * 500, y, 6 + rand(i + 21) * 5, ['#1c8f4e', SUN, '#e2391f'][i % 3]);
      }
      ctx.restore();
      ctx.fillStyle = '#5d2a1b';
      ctx.fillRect(-260, -390, 260 * (1 - open * 0.86), 490); ctx.fillRect(260 - 260 * (1 - open * 0.86), -390, 260 * (1 - open * 0.86), 490);
    },
    over: (ctx, t, a) => {
      // Fatou is out of the door before anybody can say a word.
      const off = trip(t, [0.5, 3.1], [-560, 1150], 340, 22);
      if (t < 3.2) person(ctx, { look: FATOU, ...off, stride: 22, y: 372, h: 340, grown: 0.55, face: 1, robe: SUN, trim: RUST, pattern: 'bands', head: 'braids', lean: 0.22, nod: -0.2, near: [22, -94], far: [6, -96], sing: 0.8, smile: 1, tone: DEEP, dim: 0.1, t });
      // Her mother comes with the microphone in her hand, pushes the shutter, and holds it out as far as she is long.
      const out = ramp(t, 4.6, 5.5);
      const push = ramp(t, 2.9, 3.4) * (1 - out);
      const way = trip(t, [0.6, 3.5], [-660, -215], 470);
      const far = 0.2 * out + 0.025 * Math.sin(t * 7) * out;
      const hand: Pt = [lerp(lerp(13, 22, push), 30, out), lerp(lerp(-50, -72, push), -84, out)];
      const [hx, hy] = [way.x + (hand[0] + 1) * 4.7, 330 + (hand[1] - 1) * 4.7 + (0.9 + Math.cos(way.walk * 2) * 1.3) * way.going];
      person(ctx, { hold: () => { ctx.save(); ctx.translate(hx, hy); ctx.rotate(lerp(0.15, 0.5, out)); box(ctx, -7, -30, 14, 46, 5, BROWN); box(ctx, -12, -58, 24, 34, 12, '#8d99a3'); ctx.restore(); }, look: AMI, ...way, y: 330, h: 470, face: 1, robe: RUST, trim: SUN, pattern: 'dots', head: 'wrap', cloth: SUN, headphones: true, near: hand, lean: far, far: push > 0 ? [lerp(8, 30, push), lerp(-46, -70, push)] : out > 0 ? [lerp(8, 5, out), lerp(-46, -88, out)] : undefined, shut: ramp(t, 5.9, 6.3), smile: 0.9, tone: DEEP, dim: 0.16, t });
    },
  },
  {
    id: 'breath', age: 41, dur: 9.5, caption: '「息のあとで切ると、歌がつながる。\n息の前で切ると、人がいなくなる」',
    sky: '#3a2140', ground: '#22132c', groundY: 250, ink: SUN, width: 7,
    glow: { x: 40, y: -60, r: 640, colour: '#ffc46e', a: 0.42 },
    // The song, the small breath after it, and then the next song.
    line: (t, v) => across(v, (x) => -300 + voice(x, t * 0.4, 62) * ramp(x, -20, -150) + Math.sin(x * 0.55 + t * 5) * 7 * Math.exp(-(((x - 45) / 45) ** 2)) + voice(x + 300, t * 0.4, 62) * ramp(x, 125, 260) * ramp(t, 5, 6.6)),
    over: (ctx, t, a) => {
      // Her hand goes up at the breath and stays in the air as long as she holds her own. The girl leans in with a hand behind her ear.
      const here = ramp(t, 2.9, 3.3) * (1 - ramp(t, 5, 5.6));
      const leans = ramp(t, 1.4, 2.1) * (1 - ramp(t, 5.6, 6.2));
      person(ctx, { look: AMI, x: 215, y: 640, h: 800, face: -1, robe: RUST, trim: SUN, pattern: 'dots', head: 'wrap', cloth: INDIGO, headphones: true, near: [lerp(21, 25, here), lerp(-58, -84 + 5 * ramp(t, 4.2, 4.6), here)], far: [12, -56], lean: -0.07 * here + 0.07 * ramp(t, 5, 5.6), shut: ramp(t, 1.6, 2.2) * (1 - ramp(t, 6.4, 7)), nod: 0.1 - 0.13 * here, smile: 0.5, tone: '#22132c', dim: 0.12, t });
      person(ctx, { look: FATOU, x: -265, y: 640, h: 640, grown: 0.5, face: 1, robe: SUN, trim: RUST, pattern: 'bands', head: 'braids', lean: lerp(0.03, 0.17, leans), near: [lerp(13, 9, leans), lerp(-46, -86, leans)], far: [12, -46], nod: -0.08 + leans * 0.14 + ramp(t, 5.4, 6.4) * 0.12, smile: ramp(t, 5.4, 6.4), tone: '#22132c', dim: 0.12, t: t + 2 });
      // Where to cut: just after the breath.
      const p = ramp(t, 3.2, 4);
      ctx.globalAlpha = a * p; ctx.strokeStyle = SPLICE; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(108, -300 - 92 * p); ctx.lineTo(108, -300 + 62 * p); ctx.stroke();
    },
  },
  {
    id: 'hands', age: 41, dur: 10, caption: '娘に、つなぎ方を教える。\n「どっちが前か、まちがえないこと」',
    sky: '#2a1c33', ground: '#1c1224', groundY: 140, ink: '#c78a55', width: 46,
    line: (t, v) => across(v, (x) => -60 + Math.sin(x / 300 + t * 0.4) * 5),
    gap: (t) => [0.5, 0.16 * (1 - ramp(t, 2.6, 5.4))],
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(0, -120, 30, 0, -120, 560);
      g.addColorStop(0, `rgba(255,196,110,${0.62 + Math.sin(t * 1.2) * 0.03})`); g.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = g; ctx.fillRect(-600, -700, 1200, 1200);
    },
    over: (ctx, t, a) => {
      const p = ramp(t, 5.6, 6.3);
      if (p > 0) { ctx.globalAlpha = a * p; splice(ctx, 0, lerp(-150, -60, p), 104, 56); }
      ctx.globalAlpha = a;
      // Two hands: a child's from the left, her mother's from the right, on top.
      const x = lerp(230, 52, ramp(t, 2.6, 5.4));
      const press = ramp(t, 6.4, 7) * 14;
      finger(ctx, -x, -52 + press * 0.3, 50, 560, 0.5, '#7b4a31', '#d59a7c');
      finger(ctx, x - 26, -62 + press, 66, 640, -0.42, '#5d3422', '#bd8063');
    },
  },
  {
    id: 'night', age: 41, dur: 11, caption: '9月、ダカールで亡くなる。\n日曜の夜、つなぎ目の多い一本が流れた。',
    sky: NIGHT, ground: '#080c22', groundY: 170, ink: SUN, width: 6,
    glow: { x: 0, y: 170, r: 900, colour: '#5a3f8f', a: 0.5 },
    line: (t, v) => across(v, (x) => -200 + voice(x, t, 70 * ramp(t, 1.5, 3))),
    under: (ctx, t, a, v) => {
      stars(ctx, t, a, v, 0);
      const n = Math.ceil((v.hw + MARGIN) / 48);
      for (let i = -n; i < n; i++) {
        const h = 90 + rand(i + 77) * 190;
        ctx.globalAlpha = a; box(ctx, i * 48, 172 - h, 46, h + 4, 0, '#1b2759');
        // One window after another turns its radio on.
        for (let j = 0; j < Math.floor(h / 46); j++) {
          const on = ramp(t, 2 + rand(i * 9 + j) * 6.5, 2.4 + rand(i * 9 + j) * 6.5);
          box(ctx, i * 48 + 14, 186 - h + j * 44, 17, 22, 2, on > 0.5 ? SUN : '#0f183f');
        }
      }
    },
    over: (ctx, t, a, v) => {
      // The splices go by, each a small jump in the sound.
      ctx.globalAlpha = a;
      for (let i = 0; i < 9; i++) { const span = v.hw * 2 + 200; const x = ((i * span) / 9 - t * 110 + span * 4) % span - span / 2; splice(ctx, x, -200, 18, 44); }
      // Fatou on the roof with the small set. She listens for the breath before each splice; near the end she shuts her eyes.
      ctx.globalAlpha = a;
      box(ctx, -v.hw - MARGIN, 262, v.hw + MARGIN + 60, 500, 6, '#141c46'); box(ctx, -v.hw - MARGIN, 252, v.hw + MARGIN + 74, 18, 4, '#26336e');
      // Bent over it with both arms round it, to be nearer to the voice.
      const close = ramp(t, 3.2, 4.4);
      const on = 0.8 + Math.sin(t * 2) * 0.1;
      disc(ctx, -96, 214, 150, `rgba(255,181,46,${0.13 * on})`); disc(ctx, -96, 214, 84, `rgba(255,181,46,${0.16 * on})`);
      person(ctx, { look: FATOU, x: -262, y: 268, h: 385, grown: 0.65, face: 1, robe: SUN, trim: RUST, pattern: 'bands', head: 'braids', sit: true, near: [lerp(27, 33, close), lerp(-24, -31, close)], far: [lerp(22, 29, close), lerp(-22, -25, close)], lean: close * 0.3 - 0.1 * ramp(t, 9.2, 10), nod: 0.12 + close * 0.12 + Math.sin(t * 1.9) * 0.05, shut: ramp(t, 7.4, 8.2), smile: lerp(-0.2, 0.4, ramp(t, 7.8, 9)), tone: NIGHT, dim: 0.2, t });
      box(ctx, -140, 186, 92, 66, 8, RUST); disc(ctx, -114, 220, 19, '#6e2b18'); box(ctx, -86, 200, 30, 11, 3, SUN); disc(ctx, -71, 230, 7, CREAM);
    },
  },
  {
    id: 'end', dur: 9, caption: '',
    sky: SAND, ground: CLAY, groundY: 130, ink: BROWN, width: 7,
    glow: { x: 0, y: 40, r: 620, colour: '#fff0c8', a: 0.7 },
    line: river,
    under: (ctx, t, a, v) => { ctx.save(); sunrise(ctx, t, a, v, 40); ctx.restore(); glints(ctx, t, a, SAND); },
    over: (ctx, t, a, v) => {
      // Forty-one splices on the line: one for each year.
      const y = (x: number) => 130 + Math.sin(x / 90 + t * 0.9) * 9 + Math.sin(x / 37 - t * 1.3) * 4;
      for (let i = 0; i < 41; i++) { const p = ramp(t, 1.8 + i * 0.09, 2.2 + i * 0.09); if (p <= 0) continue; ctx.globalAlpha = a * p; const x = (i - 20) * Math.min(38, (v.hw * 2 - 60) / 41); splice(ctx, x, y(x), 8, 24 * p); }
    },
  },
];

/** Five notes to the octave from G; the hum is the tune the whole film is picked from. */
const tone = (step: number) => {
  const five = [0, 3, 5, 7, 10];
  const oct = Math.floor(step / 5);
  return 196 * 2 ** (oct + five[((step % 5) + 5) % 5] / 12);
};
const HUM = [4, 5, 7, 5, 4, 2, 4, 3, 2, 0] as const;

function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)];
  const notes: Note[] = [];
  const end = starts[starts.length - 1] + shots[shots.length - 1].dur;
  // A soft picked pattern under everything, thinner where a voice or a cut should be heard.
  const quiet = ['cut', 'hum', 'sunday', 'reply', 'breath', 'hands', 'night'].map((id) => [at(id), at(id) + shots.find((s) => s.id === id)!.dur] as const);
  for (let i = 0; i * 0.42 < end - 3; i++) {
    const t = 0.6 + i * 0.42;
    const hush = quiet.some(([a, b]) => t >= a && t < b);
    if (hush ? i % 8 !== 0 : rand(i + 5) < 0.28) continue;
    const step = i % 8 === 0 ? [-5, -3, -2, -3][Math.floor(i / 8) % 4] : HUM[Math.floor(i / 2) % HUM.length] + (i % 2 ? 0 : -3) + (rand(i) < 0.2 ? 5 : 0);
    notes.push({ at: t, kind: 'pluck', hz: tone(step), len: 1.6, gain: i % 8 === 0 ? 0.2 : 0.11 });
  }
  const sing = (from: number, pace: number, gain: number) => HUM.forEach((s, i) => notes.push({ at: from + i * pace, kind: 'hum', hz: tone(s), len: pace * (i === HUM.length - 1 ? 2 : 1.05), gain }));
  sing(at('hum') + HUM_AT, 0.54, 0.2);
  sing(at('sunday') + 4.4, 0.38, 0.17);
  sing(at('reply') + 2.4, 0.6, 0.17);
  sing(at('night') + 2.6, 0.72, 0.16);
  notes.push({ at: at('cut') + 3, kind: 'cut', hz: 2400, len: 0.09, gain: 0.25 });
  notes.push({ at: at('moon') + 1.6, kind: 'pip', hz: 880, len: 0.12, gain: 0.08 }, { at: at('moon') + 2.6, kind: 'pip', hz: 880, len: 0.12, gain: 0.08 }, { at: at('moon') + 3.6, kind: 'pip', hz: 1760, len: 0.5, gain: 0.07 });
  return notes.toSorted((a, b) => a.at - b.at);
}

export const aminata: Film = { slug: 'aminata-diallo', title: 'アミナタの41年', pitch: '録音テープの線でたどる、ラジオの人の一生。', born: 1962, shots: withFaces(withNear(withMoves(shots, AMINATA_MOVES, AMINATA_ENTER), AMINATA_NEAR), AMINATA_FACES), notes: score(),
  // The rooms where she works have a tape running in them; at the end it is all that is left of the room.
  air: {
    bridge: { river: 1 },
    moon: { insects: 1 },
    cut: { tape: 0.8 },
    hum: { tape: 1 },
    sunday: { tape: 0.7 },
    sea: { sea: 1 },
    reply: { tape: 0.5 },
    breath: { tape: 1 },
    hands: { tape: 0.8 },
    night: { insects: 0.8, tape: 0.6 },
  },
};
