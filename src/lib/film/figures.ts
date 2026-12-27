import { clamp01, lerp, rgb, type Pt } from './engine';
import { creases, hand, shoe as foots, sleeve } from './cloth';
import { STRIDE, foot } from './gait';

/**
 * People for the films: jointed figures in long robes, dresses or trousers, drawn from a pose. Sizes are in hundredths of
 * the person's height, with (0,0) between the feet, so a child is not just a small adult: `grown`
 * changes the proportions.
 */
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** A hex colour between two others. */
export function blend(a: string, b: string, k: number): string {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p.map((v, i) => Math.round(lerp(v, q[i], clamp01(k))).toString(16).padStart(2, '0')).join('')}`;
}

/** What makes one face this person's and nobody else's. Without it, a plain face. */
export interface Face {
  /** Width and length of the head; 1 is plain. */
  wide?: number;
  long?: number;
  /** 0 a pointed chin, 1 a square jaw. */
  jaw?: number;
  nose?: 'small' | 'long' | 'round' | 'hook';
  eyes?: 'round' | 'narrow' | 'droop' | 'dot';
  /** Thickness of the brows, 1 is plain. */
  brow?: number;
  /** Hair on the face, in the hair's colour. */
  beard?: 'moustache' | 'stubble' | 'full';
  glasses?: string;
  /** Lines of age, 0–1. */
  lines?: number;
  mole?: boolean;
  /** Build: 1 is plain. */
  stout?: number;
}

export interface Figure {
  look?: Face;
  x: number;
  y: number;
  /** Standing height. */
  h: number;
  /** 0 a toddler, 1 an adult. */
  grown?: number;
  face: 1 | -1;
  /** The head seen exactly from the side: one eye, the nose against what is behind it. For whoever looks at something. */
  side?: boolean;
  /** The back of old age, 0–1: round shoulders, the head in front of the chest, the knees a little bent. */
  stoop?: number;
  /** Turning round: 1 is side on, near 0 is the moment in the middle of the turn. */
  turn?: number;
  skin?: string;
  robe: string;
  /** Second colour: hem band and pattern. */
  trim: string;
  pattern?: 'dots' | 'bands' | 'plain';
  head: 'wrap' | 'puffs' | 'braids' | 'cap' | 'short' | 'grey' | 'bob' | 'bun' | 'tail' | 'flat' | 'hat' | 'bowler';
  hair?: string;
  /** What they wear: a robe to the ground, a dress to the knee, or a shirt and trousers in `legs`. */
  cut?: 'robe' | 'dress' | 'trousers';
  legs?: string;
  /** Short sleeves show the forearm. */
  bare?: boolean;
  cloth?: string;
  sit?: boolean;
  /** Whoever sits in trousers kneels on the ground, or has the lower legs hanging this far (in their units) from a seat at `y`. */
  chair?: number;
  /** Getting up from a squat: 0 down on the heels, 1 upright (not with `sit`). */
  rise?: number;
  /** Walking phase in radians; undefined stands still. `going` 0–1 is how far they are in their stride (`trip` in gait.ts gives both). */
  walk?: number;
  going?: number;
  stride?: number;
  /** Where the feet are, far and near, when the ground is not flat (`stairFeet`). */
  feet?: readonly [Pt, Pt];
  /** Forward lean and head tilt, radians. */
  lean?: number;
  nod?: number;
  /** Where the hands are, in the figure's units, forward positive. */
  near?: Pt;
  far?: Pt;
  /** Draws what the near hand has in it, in the scene's own coordinates; it comes after the palm and before the fingers, which close round it. */
  hold?: () => void;
  /** How far the fingers are closed, 0–1; whoever holds something closes them. */
  grip?: number;
  /** The near hand holds something to the ear, elbow down, so the face stays free. */
  call?: boolean;
  /** Mouth open 0–1, eyes shut 0–1, smile -1–1. */
  sing?: number;
  shut?: number;
  smile?: number;
  headphones?: boolean;
  /** A baby tied on the back, or held in front. */
  baby?: 'back' | 'arms';
  /** The scene's light: colours lean toward `tone` by `dim`; `lit` is the side the light is on. */
  tone?: string;
  dim?: number;
  lit?: 1 | -1;
  /** Not on their feet: no shadow under them. */
  lying?: boolean;
  t: number;
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, turn = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
  ctx.fill();
}
function limb(ctx: Ctx, pts: readonly Pt[], width: number, colour: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
/** An arm or a leg without cloth: straight, round at the joint, straight again. */
function bent(ctx: Ctx, [a, j, b]: readonly [Pt, Pt, Pt], width: number, colour: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(lerp(a[0], j[0], 0.55), lerp(a[1], j[1], 0.55));
  ctx.quadraticCurveTo(j[0], j[1], lerp(j[0], b[0], 0.45), lerp(j[1], b[1], 0.45));
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

/** What a body does by itself while it stands or sits: each person at a time of their own, never two together. */
export interface Alive {
  /** The weight goes from one foot to the other: a lean of the trunk and, a little later, of the head. */
  lean: number;
  nod: number;
  breath: number;
  /** Where the eyes look, -1–1, and whether they are shut. */
  look: number;
  blink: boolean;
}
const part = (n: number) => n - Math.floor(n);
export function alive(who: string, t: number): Alive {
  let seed = 7;
  for (let i = 0; i < who.length; i++) seed = (seed * 31 + who.charCodeAt(i)) % 9973;
  const own = seed / 9973;
  const slow = t * (0.5 + own * 0.25) + own * TAU;
  // The eyes rest, then jump: a new place every 1.9 to 2.9 seconds.
  const every = 1.9 + own;
  const turn = Math.floor(t / every + own * 5);
  const place = part(Math.sin((turn + 1) * 12.9898 + seed) * 43758.5453);
  const wink = 3.1 + own * 1.9;
  return {
    lean: Math.sin(slow) * 0.016 + Math.sin(slow * 2.3) * 0.005,
    nod: Math.sin(slow - 0.9) * 0.032 + (place - 0.5) * 0.03,
    breath: Math.sin(t * (1.45 + own * 0.4) + own * 9),
    look: place < 0.4 ? 0 : (place - 0.7) * 3.3,
    blink: part((t + own * 7) / wink) * wink < 0.13,
  };
}

/** What somebody wears over trousers, out of what they are called here. */
export function topOf(who: string): 'knit' | 'buttons' | 'belt' {
  let seed = 3;
  for (let i = 0; i < who.length; i++) seed = (seed * 33 + who.charCodeAt(i)) % 7919;
  return (['knit', 'buttons', 'belt'] as const)[seed % 3]!;
}

/** The elbow between a shoulder and a hand; too far a reach straightens the arm toward it. */
export function elbow(s: Pt, h: Pt, upper: number, lower: number, bend: 1 | -1): { elbow: Pt; hand: Pt } {
  const dx = h[0] - s[0];
  const dy = h[1] - s[1];
  const full = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(full, upper + lower - 0.2);
  const a = Math.atan2(dy, dx);
  const c = Math.min(1, Math.max(-1, (upper * upper + d * d - lower * lower) / (2 * upper * d)));
  const b = a + bend * Math.acos(c);
  return { elbow: [s[0] + Math.cos(b) * upper, s[1] + Math.sin(b) * upper], hand: [s[0] + Math.cos(a) * d, s[1] + Math.sin(a) * d] };
}

export function person(ctx: Ctx, f: Figure): void {
  const grown = f.grown ?? 1;
  const dim = f.dim ?? 0;
  const tone = f.tone ?? '#0d1436';
  const col = (c: string) => blend(c, tone, dim);
  const lit = (f.lit ?? 1) * f.face;
  const skin = col(f.skin ?? '#6b3d28');
  const skinDark = blend(skin, '#1a0b08', 0.28);
  const skinLit = blend(skin, '#ffb878', 0.22 * (1 - dim));
  const robe = col(f.robe);
  const robeDark = blend(robe, '#120a18', 0.32);
  const robeLit = blend(robe, '#ffdca8', 0.2 * (1 - dim * 0.7));
  const trim = col(f.trim);
  const stoop = f.stoop ?? 0;
  const drop = f.sit ? 36 : Math.max(32 * (1 - (f.rise ?? 1)), stoop * 5);
  // 1 when the near foot is out in front, -1 when it is behind.
  const going = f.walk === undefined || f.sit ? 0 : (f.going ?? 1);
  const phase = f.walk ?? 0;
  const step = Math.cos(phase) * going;
  const own = alive(f.robe + f.trim + f.head + (f.skin ?? '') + (f.cloth ?? ''), f.t);
  const idle = lerp(own.lean, Math.sin(phase * 2 + 0.6) * 0.014, going);
  const lean = (f.lean ?? 0) + stoop * 0.24 + idle;
  // Lowest with both feet on the ground, highest over the one that carries.
  const bob = lerp(own.breath * 0.5, 0.9 + Math.cos(phase * 2) * 1.3, going);
  const headR = lerp(12.5, 7.6, grown);
  const shoulder = lerp(-63, -77, grown) + drop + bob;
  const look = f.look ?? {};
  const wide = lerp(9.5, 11, grown) * (look.stout ?? 1);
  const reach = lerp(12.5, 17.5, grown);
  const cut = f.cut ?? 'robe';
  const stride = (f.stride ?? STRIDE[cut]) * going;
  const feet = ([-1, 1] as const).map((side) => {
    const own = f.feet?.[side < 0 ? 0 : 1];
    if (own) return { x: own[0], up: -own[1], pitch: 0 };
    const s = foot(phase + (side < 0 ? Math.PI : 0), stride, 5 * going);
    return { x: s.x + side * lerp(3.4, 1.2, going), up: s.up, pitch: s.pitch * going };
  }) as [ReturnType<typeof foot>, ReturnType<typeof foot>];
  const legs = col(f.legs ?? '#2c2a33');
  const scene = ctx.getTransform();
  // A knitted top, a shirt with buttons, or a shirt tucked in under a belt: always the same for the same person in the same clothes.
  const top = cut === 'trousers' ? topOf(f.robe + f.trim + f.head + (f.cloth ?? '')) : 'knit';
  const shoe = col('#231c1e');

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.translate(f.x, f.y);
  if (f.chair) ellipse(ctx, f.face * f.h * 0.14, 1 + (f.chair * f.h) / 100, f.h * 0.16, f.h * 0.024, 'rgba(20,8,20,0.28)');
  else if (!f.lying) ellipse(ctx, 0, 1, f.h * (f.sit ? 0.34 : 0.22), f.h * 0.028, 'rgba(20,8,20,0.28)');
  ctx.scale((f.h / 100) * f.face * Math.max(0.35, f.turn ?? 1), f.h / 100);

  const upper = (draw: () => void) => {
    ctx.save();
    ctx.translate(0, -40 + drop);
    ctx.rotate(lean);
    ctx.translate(0, 40 - drop);
    draw();
    ctx.restore();
  };
  const joints = (target: Pt | undefined, side: 1 | -1) => {
    // side 1 is the arm nearer to us.
    const s: Pt = [side * -4.5, shoulder + 4.5];
    // What a hand holds or touches stays where it is while the body moves behind it.
    const [px, py] = target ? [target[0], target[1] + 40 - drop] : [0, 0];
    const own = idle + stoop * 0.24;
    const held: Pt | undefined = target && [px * Math.cos(own) + py * Math.sin(own), py * Math.cos(own) - px * Math.sin(own) - 40 + drop];
    // Against the leg on the same side, a little late; the elbow gives as the hand comes forward.
    const swing = -side * Math.cos(phase - 0.35) * going * 10;
    const j = f.call && side > 0 && held ? { elbow: [s[0] + 5, s[1] + 15] as Pt, hand: held } : elbow(s, held ?? [lerp(side > 0 ? -5 : 0, side * -3, going) + swing + 3, shoulder + reach * 2.1 - Math.max(0, swing) * 0.55 - going * 1.2], reach, reach, 1);
    return { s, ...j };
  };
  const arm = (target: Pt | undefined, side: 1 | -1) => {
    const { s, ...j } = joints(target, side);
    const cloth = side > 0 ? robe : robeDark;
    const tint = side > 0 ? skin : skinDark;
    const a = Math.atan2(j.hand[1] - j.elbow[1], j.hand[0] - j.elbow[0]);
    if (cut === 'robe') sleeve(ctx, [j.elbow, [(j.elbow[0] + j.hand[0]) / 2, (j.elbow[1] + j.hand[1]) / 2], j.hand], [4.9, 4.5, 3.6], tint);
    else sleeve(ctx, [s, j.elbow, j.hand], [lerp(5.4, 6, grown), lerp(4.9, 4.9, grown), lerp(3.9, 3.6, grown)], tint);
    hand(ctx, j.hand, a, tint, f.grip ?? (target ? 0.3 : 0.45), side > 0 && f.hold ? () => { ctx.setTransform(scene); f.hold!(); } : undefined);
    const w = lerp(0.94, 1, grown);
    if (cut !== 'robe') {
      const fold = blend(cloth, '#120a18', 0.34);
      if (f.bare) {
        const cuff: Pt = [lerp(s[0], j.elbow[0], 0.72), lerp(s[1], j.elbow[1], 0.72)];
        sleeve(ctx, [s, [lerp(s[0], cuff[0], 0.5), lerp(s[1], cuff[1], 0.5)], cuff], [8 * w, 7.9 * w, 7.7 * w], cloth, true);
      } else {
        const cuff: Pt = [lerp(j.elbow[0], j.hand[0], 0.86), lerp(j.elbow[1], j.hand[1], 0.86)];
        const wrist: Pt = [lerp(j.elbow[0], j.hand[0], 0.76), lerp(j.elbow[1], j.hand[1], 0.76)];
        sleeve(ctx, [s, j.elbow, cuff], [8 * w, 6.9 * w, 5.3 * w], cloth, true);
        creases(ctx, [s, j.elbow, cuff], 6.9 * w, fold);
        // The cuff, a little tighter than the sleeve above it.
        const [nx, ny] = [-Math.sin(a) * 2.6 * w, Math.cos(a) * 2.6 * w];
        limb(ctx, [[wrist[0] - nx, wrist[1] - ny], [wrist[0] + nx, wrist[1] + ny]], 0.5, fold);
      }
      return;
    }
    // A loose sleeve that hangs from the forearm.
    const m: Pt = [lerp(j.elbow[0], j.hand[0], 0.32), lerp(j.elbow[1], j.hand[1], 0.32)];
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(s[0] - 4.5, s[1] - 1);
    ctx.quadraticCurveTo(j.elbow[0] - 5.5, j.elbow[1] - 1, j.elbow[0] - 3, j.elbow[1] + 9 + Math.sin(f.t * 2 + side) * 0.7);
    ctx.quadraticCurveTo(m[0] + 1, m[1] + 8, m[0] + 2.4, m[1] - 2.4);
    ctx.quadraticCurveTo(j.elbow[0] + 4, j.elbow[1] - 5, s[0] + 5, s[1] - 3);
    ctx.closePath();
    ctx.fill();
    if (side > 0) {
      ctx.save();
      ctx.clip();
      // It is gathered at the shoulder and falls from the bend of the arm.
      for (const k of [0.25, 0.6]) limb(ctx, [[s[0] + 1, s[1] + 4], [lerp(j.elbow[0], m[0], k) - 1, lerp(j.elbow[1], m[1], k) + 7]], 0.8, blend(cloth, '#120a18', 0.2));
      ctx.restore();
      limb(ctx, [[j.elbow[0] - 3, j.elbow[1] + 8.4], [m[0] + 1.4, m[1] + 3.6]], 1.5, trim);
    }
  };

  // Feet, then the robe.
  const trouser = (leg: readonly [Pt, Pt, Pt], side: number) => {
    const colour = blend(legs, '#0c0810', side > 0 ? 0 : 0.25);
    sleeve(ctx, leg, [9.8, 8, 6.7], colour, true);
    creases(ctx, leg, 8, blend(colour, '#08060c', 0.42));
  };
  if (!f.sit) {
    feet.forEach(({ x, up, pitch }, i) => {
      const side = i ? 1 : -1;
      const robed = cut === 'robe';
      const colour = robed ? (side > 0 ? skin : skinDark) : shoe;
      if (!robed) {
        const hip: Pt = [side * (cut === 'trousers' ? 2 : 2.4), -42 + drop + bob * 0.6 + going * 0.7];
        const ankle: Pt = [x - Math.sin(pitch) * 2, -4 - up - Math.max(0, pitch) * 4];
        const knee = elbow(hip, ankle, 19.04, 19.04, -1).elbow;
        if (cut === 'trousers') trouser([hip, knee, ankle], side);
        else sleeve(ctx, [hip, knee, ankle], [6.4, 5, 3.4], side > 0 ? skin : skinDark);
      }
      // The foot turns at the toes as it leaves, and lands on the heel.
      ctx.save();
      ctx.translate(x + (pitch > 0 ? 6 : -1), -0.4 - up);
      ctx.rotate(pitch);
      foots(ctx, pitch > 0 ? -3.6 : 3.4, colour, robed);
      ctx.restore();
    });
  }
  if (f.sit && cut === 'trousers') for (const side of [-1, 1] as const) {
    const colour = blend(legs, '#0c0810', side > 0 ? 0 : 0.25);
    const hip: Pt = [side * 1.6, -5];
    if (f.chair) {
      const knee: Pt = [19 + side, -5];
      trouser([hip, knee, [17 + side * 2.4, f.chair - 3]], side);
      ctx.save();
      ctx.translate(20.4 + side * 2.4, f.chair - 0.4);
      foots(ctx, 0, shoe, false);
      ctx.restore();
    } else {
      ellipse(ctx, -9 + side, -2, 5, 2.4, shoe);
      limb(ctx, [hip, [18 + side * 1.5, -4], [-5 + side, -3]], 7.4, colour);
    }
  }
  // In a dress on a chair the shins come down from under the skirt.
  if (f.sit && f.chair && cut === 'dress') for (const side of [-1, 1] as const) {
    sleeve(ctx, [[14, -4], [20 + side * 1.6, -1], [19 + side * 2.4, f.chair - 3]], [6.4, 5, 3.4], side > 0 ? skin : skinDark);
    ctx.save();
    ctx.translate(21 + side * 2.4, f.chair - 0.4);
    foots(ctx, 0, shoe, false);
    ctx.restore();
  }
  upper(() => arm(f.far, -1));

  const sway = Math.sin(f.t * 1.5) * 0.8 * (1 - going * 0.5);
  // The cloth goes out with the foot in front and trails after the one behind.
  const kick = Math.max(0, Math.max(feet[0].x, feet[1].x) - 4) * 0.95 * going;
  const trail = Math.max(0, -Math.min(feet[0].x, feet[1].x) - 4) * 0.7 * going;
  // Whoever walks in a long robe shows their ankles.
  const lifted = going * 3.4;
  const hem = lerp(15, 17.5, grown) * lerp(1, look.stout ?? 1, 0.8);
  const sx = Math.sin(lean) * (-shoulder - 40 + drop);
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(sx - 3.2, shoulder - 3.6);
    ctx.bezierCurveTo(sx - wide * 0.62, shoulder - 1.7, sx - wide - 0.4, shoulder - 0.8, sx - wide - 0.4, shoulder + 7.5);
    if (f.sit && f.chair && cut === 'dress') {
      // Over the lap to the knees, and down from there.
      const hang = f.chair * 0.55;
      ctx.bezierCurveTo(-wide + 2.4, -24, -wide - 1, -14, -wide + 0.5, -2);
      ctx.quadraticCurveTo(0, 1.8, 14, 0.5);
      ctx.lineTo(17, hang);
      ctx.quadraticCurveTo(21, hang + 1.4, 25.5, hang);
      ctx.bezierCurveTo(24.5, hang * 0.3, 25.5, -9, 19, -10);
      ctx.bezierCurveTo(12, -11.5, wide, -15, wide + sx * 0.6, shoulder + 14);
    } else if (f.sit && cut !== 'trousers') {
      ctx.bezierCurveTo(-wide - 1, -16, -22, -14, -23, -1.5);
      ctx.quadraticCurveTo(0, 2.5, 29, -1.2);
      ctx.bezierCurveTo(34, -9, 24, -17, wide + 3, -18);
    } else if (cut === 'dress') {
      ctx.bezierCurveTo(-wide + 2.4, -52, -hem * 0.8, -44, -hem + 1 + sway * 0.7 - trail * 0.6, -25);
      ctx.quadraticCurveTo(sway, -22, hem - 1 + sway * 0.7 + kick * 0.6, -25);
      ctx.bezierCurveTo(hem * 0.8, -44, wide - 2 + sx * 0.4, -54, wide + sx * 0.8, shoulder + 14);
    } else if (cut === 'trousers') {
      // The back goes in above the belt, the belly comes forward when there is one; the hem sits on the hips.
      const waist = shoulder * 0.42 + (-38 + drop) * 0.58;
      const belly = Math.max(0, (look.stout ?? 1) - 1) * 12;
      const end = (top === 'belt' ? -40.6 : top === 'buttons' ? -37 : -37.2) + drop;
      const slim = (top === 'belt' ? 1.5 : 0) + (f.sit ? 0.8 : 0);
      ctx.bezierCurveTo(sx - wide - 0.2, shoulder + 16, sx * 0.4 - wide + 2.6 + slim * 0.4, waist, -wide + 1.3 + slim, end - 2.3);
      ctx.quadraticCurveTo(-wide + 0.9 + slim, end - 0.2, -wide + 2.6 + slim, end);
      // The tail of a shirt hangs lower in the middle.
      ctx.quadraticCurveTo(0, end + (top === 'buttons' ? 5 : 1.8), wide - 2.4 - slim, end);
      ctx.quadraticCurveTo(wide - 0.7 - slim, end - 0.2, wide - 1.1 - slim + belly * 0.4, end - 2.3);
      ctx.bezierCurveTo(sx * 0.4 + wide - 1.4 - slim * 0.4 + belly, waist, sx + wide + 0.4 + belly * 0.4, shoulder + 17, sx + wide + 0.4, shoulder + 8);
    } else {
      ctx.bezierCurveTo(-wide - 1, -46, -hem + sway * 0.4, -26, -hem + sway - trail, -4.4 - lifted);
      ctx.quadraticCurveTo(sway + (kick - trail) / 2, -1.2 - lifted, hem + sway + kick, -4.4 - lifted);
      ctx.bezierCurveTo(hem + sway * 0.4 + kick * 0.7, -26, wide + 1.4, -46, wide + sx * 0.6, shoulder + 16);
    }
    ctx.bezierCurveTo(sx + wide + 0.2, shoulder - 0.8, sx + wide * 0.62, shoulder - 1.7, sx + 3.2, shoulder - 3.6);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(-hem, 0, hem, 0);
  g.addColorStop(0, lit > 0 ? robeDark : robeLit);
  g.addColorStop(0.55, robe);
  g.addColorStop(1, lit > 0 ? robeLit : robeDark);
  ctx.fillStyle = g;
  body();
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();
  if (f.pattern === 'dots') {
    ctx.globalAlpha *= 0.8;
    for (let r = 0; r < 14; r++) for (let i = -5; i <= 5; i++) ellipse(ctx, i * 7 + (r % 2) * 3.5 + (sway * r) / 14, -75 + drop + r * 6, 0.95, 0.95, trim);
  } else if (f.pattern === 'bands') {
    for (let r = 0; r < 5; r++) {
      ctx.strokeStyle = trim;
      ctx.lineWidth = r % 2 ? 0.9 : 2.2;
      ctx.beginPath();
      ctx.moveTo(-40, -56 + drop + r * 11);
      ctx.quadraticCurveTo(sway, -52 + drop + r * 11, 40, -56 + drop + r * 11);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Folds fall from the shoulders.
  ctx.save();
  body();
  ctx.clip();
  ctx.globalAlpha *= cut === 'trousers' ? 0 : 0.4;
  for (const [a, b] of (f.sit ? [[-3, -14], [5, 16]] : [[-6, -9], [1, 1], [6, 10]]) as [number, number][]) {
    ctx.strokeStyle = robeDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx + a, shoulder + 16);
    ctx.quadraticCurveTo(a + step * a * 0.25, -30 + drop * 0.7, b + sway + (b > 0 ? kick : -trail) * 0.8, -3);
    ctx.stroke();
  }
  ctx.restore();
  // A shirt has no weight of its own: it is pulled by whichever arm is up, and gathers above the hem.
  const near = joints(f.near, 1);
  ctx.save();
  body();
  ctx.clip();
  if (cut === 'trousers') {
    const base = -38 + drop;
    const pull = clamp01((near.elbow[0] + 6) / 16);
    const line = (from: Pt, mid: Pt, to: Pt, w: number, k: number) => {
      ctx.globalAlpha = k;
      ctx.strokeStyle = robeDark;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.quadraticCurveTo(mid[0], mid[1], to[0], to[1]);
      ctx.stroke();
    };
    const keep = ctx.globalAlpha;
    line([sx - 2, shoulder + 12], [sx - 5, shoulder + 21], [-wide + 2, shoulder + 27 - pull * 4], 1.1, keep * (0.35 + pull * 0.4));
    line([sx + 0.5, shoulder + 12], [sx + 1 - pull * 3, shoulder + 24], [-wide * 0.45, base - 5], 1, keep * (0.25 + pull * 0.45));
    // The cloth under the chest, and what gathers over the belt.
    line([sx + wide + 1, shoulder + 13], [sx + wide * 0.6, shoulder + 17], [sx + wide * 0.25, shoulder + 16.4], 1, keep * 0.55);
    if (top === 'knit') {
      for (const [x, long] of [[-0.62, 5], [-0.2, 3.6], [0.7, 4]] as const) line([x * wide, base - 1.8], [x * wide + 1.2, base - 3.4], [x * wide + 0.6 + sx * 0.1, base - 2 - long - (f.sit ? 2 : 0)], 0.9, keep * 0.5);
      line([-wide, base - 1.6], [0, base + 0.4], [wide, base - 1.6], 0.6, keep * 0.7);
    } else {
      // Pulled out a little over the belt, or hanging straight from the last button.
      if (top === 'belt') for (const [x, to] of [[-0.55, -0.85], [0.1, 0.02], [0.5, 0.78]] as const) line([x * wide, base - 3], [x * wide, base - 7], [to * wide, base - 10], 0.9, keep * 0.5);
      const front: readonly [Pt, Pt, Pt] = [[sx + wide * 0.42, shoulder - 1], [sx + wide * 0.62, shoulder + 16], [wide * 0.4, base + 3]];
      line(...front, 0.55, keep * 0.75);
      ctx.globalAlpha = keep * 0.8;
      for (let i = 1; i < 6; i++) {
        const k = i / 6;
        const at = (n: 0 | 1) => (1 - k) ** 2 * front[0][n] + 2 * k * (1 - k) * front[1][n] + k * k * front[2][n];
        ellipse(ctx, at(0) + 0.95, at(1), 0.5, 0.5, trim);
      }
    }
    ctx.globalAlpha = keep;
  }
  // The arm in front throws its shadow on the body.
  ctx.globalAlpha *= 0.32;
  ctx.translate(1.5, 2.2 - 40 + drop);
  ctx.rotate(lean);
  ctx.translate(0, 40 - drop);
  sleeve(ctx, [near.s, near.elbow, near.hand], cut === 'robe' ? [9, 10, 5] : [8, 7, 5], blend(robe, '#120a18', 0.6));
  ctx.restore();
  if (!f.sit && cut === 'robe') {
    if (going > 0) {
      // The thigh of the leg that comes forward presses into the cloth.
      ctx.save();
      body();
      ctx.clip();
      const front = Math.max(feet[0].x, feet[1].x);
      ctx.globalAlpha *= 0.4 * going;
      ctx.strokeStyle = robeLit;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx * 0.3 + 2, -44);
      ctx.quadraticCurveTo(4 + front * 0.9, -28, front + 1, -7);
      ctx.stroke();
      ctx.strokeStyle = robeDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx * 0.3 - 2, -42);
      ctx.quadraticCurveTo(front * 0.55, -26, front - 6, -7);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-hem + sway + 0.8 - trail, -6 - lifted);
    ctx.quadraticCurveTo(sway + (kick - trail) / 2, -2.8 - lifted, hem + sway - 0.8 + kick, -6 - lifted);
    ctx.stroke();
  }

  if (top === 'belt' && cut === 'trousers') {
    limb(ctx, [[-wide + 3.4, -39.6 + drop], [0, -38.9 + drop], [wide - 4, -39.6 + drop]], 2, blend(legs, '#0c0810', 0.55));
    ellipse(ctx, wide * 0.42, -39.2 + drop, 1.1, 0.9, col('#c9b27a'));
  }
  if (cut === 'dress' && !f.sit) limb(ctx, [[sx * 0.4 - wide + 2, -51], [sx * 0.4 + wide - 1.6, -51]], 2, trim);

  const infant = (x: number, y: number, cloth: string) => {
    ellipse(ctx, x, y + 4, 7.4, 9.5, blend(cloth, '#120a18', 0.12), 0.1);
    ellipse(ctx, x + 0.8, y - 6.4, 4.7, 4.7, skinLit);
    limb(ctx, [[x + 1.6, y - 6.2], [x + 3.4, y - 5.9]], 0.6, skinDark);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x + 0.8, y - 6.4, 4.9, Math.PI * 1.02, Math.PI * 1.9);
    ctx.stroke();
  };
  upper(() => {
    // The round of an old back, above the shoulder blades.
    if (stoop) ellipse(ctx, -wide * 0.42, shoulder + 5, wide * 0.72, 8.4 * stoop, robe, -0.5);
    if (f.baby === 'back') infant(-13, shoulder + 14, col(f.cloth ?? f.trim));
    // Neck and collar.
    const [hx, hy] = [stoop * 6.5, stoop * 4.2];
    limb(ctx, [[hx, shoulder - 5.5 + hy], [0, shoulder + 1]], lerp(5.4, 5, grown), skinDark);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, shoulder - 2.6, 4.6, 0.15, Math.PI - 0.15);
    ctx.stroke();

    ctx.save();
    ctx.translate(0.6 + hx, shoulder - 5 + hy);
    ctx.rotate((f.nod ?? 0) - stoop * 0.2 + lerp(own.nod, -idle, going));
    ctx.scale(look.wide ?? 1, look.long ?? 1);
    const jaw = look.jaw ?? 0.35;
    const cy = -headR * 1.02;
    const r = headR;
    const cloth = col(f.cloth ?? f.trim);
    const hair = col(f.hair ?? '#1d1211');
    const brow = blend(col('#1d1211'), hair, 0.35);
    if (f.head === 'bob') {
      ellipse(ctx, -r * 0.42, cy + r * 0.12, r * 0.86, r * 1.02, hair);
      ellipse(ctx, -r * 0.62, cy + r * 0.72, r * 0.52, r * 0.42, hair);
    }
    if (f.head === 'bun') ellipse(ctx, -r * 1.12, cy - r * 0.1, r * 0.46, r * 0.44, hair);
    if (f.head === 'tail') limb(ctx, [[-r * 0.8, cy - r * 0.5], [-r * 1.45, cy + r * 0.1], [-r * 1.3 + Math.sin(f.t * 1.5) * 0.6, cy + r * 1.25]], r * 0.5, hair);
    if (f.head === 'puffs') for (const s of [-1, 1]) ellipse(ctx, s * r * 0.75 - 1, cy - r * 0.85, r * 0.48, r * 0.48, hair);
    if (f.head === 'braids' || f.head === 'bowler') {
      for (let i = 0; i < 4; i++) limb(ctx, [[-r * 0.7 + i * 0.5, cy - r * 0.2], [-r * (1.02 - i * 0.12) + Math.sin(f.t * 1.6 + i) * 0.7, cy + r * (1.05 + i * 0.1)]], r * 0.2, hair);
    }
    if (f.side) {
      sideHead(ctx, f, { r, cy, skin, skinDark, skinLit, hair, cloth, brow, blink: own.blink, glance: own.look, col });
      ctx.restore();
      arm(f.near, 1);
      return;
    }
    // Skull and jaw.
    const hg = ctx.createLinearGradient(-r, 0, r, 0);
    hg.addColorStop(0, lit > 0 ? skinDark : skinLit);
    hg.addColorStop(0.5, skin);
    hg.addColorStop(1, lit > 0 ? skinLit : skinDark);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-r * 0.86, cy - r * 0.1);
    ctx.bezierCurveTo(-r * 0.9, cy - r * 1.25, r * 0.95, cy - r * 1.25, r * 0.9, cy - r * 0.12);
    ctx.quadraticCurveTo(r * 1.1, cy + r * 0.2, r * 0.93, cy + r * 0.26);
    const chin = lerp(-0.12, 0.23, jaw);
    ctx.bezierCurveTo(r * (0.87 + chin * 0.22), cy + r * (0.87 + chin * 0.35), r * (0.4 + chin), cy + r * 1.16, r * 0.12, cy + r * 1.1);
    ctx.bezierCurveTo(-r * (0.4 + chin * 1.2), cy + r * 1.02, -r * (0.77 + chin * 0.3), cy + r * (0.52 + chin), -r * 0.86, cy - r * 0.1);
    ctx.fill();
    const beard = look.beard;
    if (beard === 'full' || beard === 'stubble') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = beard === 'full' ? hair : blend(skinDark, hair, 0.35);
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, cy + r * 0.2);
      ctx.quadraticCurveTo(-r * 0.3, cy + r * 0.62, r * 0.1, cy + r * 0.52);
      ctx.quadraticCurveTo(r * 0.5, cy + r * 0.42, r * 1.1, cy + r * 0.55);
      ctx.lineTo(r * 1.1, cy + r * 1.4);
      ctx.lineTo(-r * 1.1, cy + r * 1.4);
      ctx.fill();
      ctx.restore();
    }
    // Hair or headwrap.
    if (f.head === 'wrap') {
      ctx.fillStyle = cloth;
      ctx.beginPath();
      ctx.moveTo(-r * 0.98, cy + r * 0.12);
      ctx.bezierCurveTo(-r * 1.5, cy - r * 1.2, -r * 0.7, cy - r * 2.05, r * 0.1, cy - r * 1.8);
      ctx.bezierCurveTo(r * 1.1, cy - r * 1.75, r * 1.25, cy - r * 0.8, r * 0.95, cy - r * 0.42);
      ctx.quadraticCurveTo(0, cy - r * 0.82, -r * 0.98, cy + r * 0.12);
      ctx.fill();
      ellipse(ctx, -r * 0.75, cy - r * 1.42, r * 0.52, r * 0.36, blend(cloth, '#ffffff', 0.13), -0.7);
      ctx.strokeStyle = blend(cloth, '#120a18', 0.3);
      ctx.lineWidth = r * 0.09;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.95, cy - r * (0.2 + i * 0.36));
        ctx.quadraticCurveTo(0, cy - r * (0.98 + i * 0.3), r * 0.98, cy - r * (0.6 + i * 0.32));
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = f.head === 'grey' && !f.hair ? col('#b9b1aa') : f.head === 'cap' || f.head === 'flat' ? cloth : hair;
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, cy + r * 0.16);
      ctx.bezierCurveTo(-r * 1.12, cy - r * 1.42, r * 1.02, cy - r * 1.42, r * 0.92, cy - r * 0.34);
      ctx.quadraticCurveTo(r * 0.1, cy - r * 0.86, -r * 0.55, cy - r * 0.3);
      ctx.quadraticCurveTo(-r * 0.62, cy, -r * 0.92, cy + r * 0.16);
      ctx.fill();
      if (f.head === 'hat') {
        // A soft hat with a brim all round, in the cloth's colour.
        ctx.fillStyle = cloth;
        ctx.beginPath();
        ctx.moveTo(-r * 0.98, cy - r * 0.5);
        ctx.bezierCurveTo(-r * 1.05, cy - r * 1.7, -r * 0.5, cy - r * 1.75, 0, cy - r * 1.56);
        ctx.bezierCurveTo(r * 0.55, cy - r * 1.75, r * 1.05, cy - r * 1.6, r * 0.96, cy - r * 0.56);
        ctx.fill();
        limb(ctx, [[-r * 0.94, cy - r * 0.68], [r * 0.92, cy - r * 0.72]], r * 0.26, blend(cloth, '#120a18', 0.6));
        ellipse(ctx, 0, cy - r * 0.47, r * 1.72, r * 0.25, cloth, 0.02);
        ellipse(ctx, 0, cy - r * 0.4, r * 1.5, r * 0.13, blend(cloth, '#120a18', 0.35), 0.02);
      }
      if (f.head === 'bowler') bowler(ctx, r, cy, cloth);
      if (f.head === 'flat') limb(ctx, [[r * 0.4, cy - r * 0.62], [r * 1.35, cy - r * 0.42]], r * 0.24, blend(cloth, '#120a18', 0.25));
    }
    // Ear and earring.
    ellipse(ctx, -r * 0.42, cy + r * 0.16, r * 0.17, r * 0.24, skinDark);
    if (f.head === 'wrap' || f.head === 'puffs' || f.head === 'braids') ellipse(ctx, -r * 0.42, cy + r * 0.52, r * 0.13, r * 0.13, col('#ffb52e'));
    // Eyes: two, turned a little away from us; they blink and look about by themselves.
    const shut = own.blink ? 1 : (f.shut ?? 0);
    const glance = own.look * r * 0.05;
    for (const [ex, w] of [[r * 0.12, 1], [r * 0.68, 0.8]] as const) {
      const ey = cy + r * 0.12;
      if (shut > 0.5) {
        ctx.strokeStyle = brow;
        ctx.lineWidth = r * 0.1;
        ctx.beginPath();
        ctx.arc(ex, ey - r * 0.05, r * 0.17 * w, 0.25, Math.PI - 0.25);
        ctx.stroke();
      } else {
        const kind = look.eyes ?? 'round';
        if (kind === 'dot') ellipse(ctx, ex + r * 0.03 + glance, ey, r * 0.1 * w, r * 0.13, brow);
        else {
          const tall = kind === 'narrow' ? 0.105 : kind === 'droop' ? 0.15 : 0.19;
          ellipse(ctx, ex, ey, r * 0.17 * w, r * tall, col('#fff6e6'), kind === 'droop' ? 0.25 : 0);
          ellipse(ctx, ex + r * 0.05 + glance, ey, r * 0.1 * w, r * Math.min(0.14, tall), brow);
          // The lid, heavier for narrow and drooping eyes.
          if (kind !== 'round') limb(ctx, [[ex - r * 0.2 * w, ey - r * (kind === 'droop' ? 0.13 : 0.07)], [ex, ey - r * tall * 0.95], [ex + r * 0.22 * w, ey + r * (kind === 'droop' ? 0.05 : -0.07)]], r * 0.08, brow);
        }
      }
      ctx.strokeStyle = look.lines && f.hair ? blend(brow, hair, 0.7) : brow;
      ctx.lineWidth = r * 0.08 * (look.brow ?? 1);
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.2 * w, ey - r * 0.32);
      ctx.quadraticCurveTo(ex, ey - r * (look.eyes === 'narrow' ? 0.36 : 0.43), ex + r * 0.2 * w, ey - r * (look.eyes === 'droop' ? 0.25 : 0.32));
      ctx.stroke();
      if (look.lines) limb(ctx, [[ex - r * 0.13 * w, ey + r * 0.27], [ex + r * 0.12 * w, ey + r * 0.29]], r * 0.045, blend(skin, skinDark, look.lines));
    }
    if (look.lines) {
      const age = blend(skin, skinDark, look.lines);
      limb(ctx, [[r * 0.16, cy + r * 0.44], [r * 0.08, cy + r * 0.56], [r * 0.1, cy + r * 0.72]], r * 0.05, age);
      limb(ctx, [[-r * 0.14, cy + r * 0.04], [-r * 0.24, cy + r * 0.0]], r * 0.045, age);
      limb(ctx, [[-r * 0.14, cy + r * 0.14], [-r * 0.25, cy + r * 0.17]], r * 0.045, age);
    }
    const nose = look.nose ?? 'small';
    if (nose === 'small') limb(ctx, [[r * 0.5, cy + r * 0.24], [r * 0.6, cy + r * 0.42], [r * 0.42, cy + r * 0.45]], r * 0.07, skinDark);
    else if (nose === 'round') {
      ellipse(ctx, r * 0.52, cy + r * 0.4, r * 0.18, r * 0.14, blend(skin, skinDark, 0.55));
      ellipse(ctx, r * 0.55, cy + r * 0.36, r * 0.08, r * 0.06, skinLit);
    } else limb(ctx, nose === 'long' ? [[r * 0.44, cy + r * 0.06], [r * 0.66, cy + r * 0.5], [r * 0.42, cy + r * 0.53]] : [[r * 0.42, cy + r * 0.04], [r * 0.64, cy + r * 0.2], [r * 0.7, cy + r * 0.5], [r * 0.46, cy + r * 0.47]], r * 0.085, skinDark);
    if (look.mole) ellipse(ctx, r * 0.8, cy + r * 0.56, r * 0.055, r * 0.055, brow);
    if (beard === 'moustache' || beard === 'full') {
      ctx.strokeStyle = hair;
      ctx.lineWidth = r * 0.17;
      ctx.beginPath();
      ctx.moveTo(r * 0.12, cy + r * 0.64);
      ctx.quadraticCurveTo(r * 0.45, cy + r * 0.5, r * 0.78, cy + r * 0.62);
      ctx.stroke();
    }
    if (look.glasses) {
      ctx.strokeStyle = col(look.glasses);
      ctx.lineWidth = r * 0.075;
      for (const [ex, w] of [[r * 0.12, 1], [r * 0.7, 0.82]] as const) {
        ctx.beginPath();
        ctx.ellipse(ex, cy + r * 0.13, r * 0.27 * w, r * 0.26, 0, 0, TAU);
        ctx.stroke();
      }
      limb(ctx, [[-r * 0.15, cy + r * 0.1], [-r * 0.45, cy + r * 0.04]], r * 0.07, col(look.glasses));
    }
    const sing = f.sing ?? 0;
    if (sing > 0.08) ellipse(ctx, r * 0.42, cy + r * 0.73, r * (0.15 + sing * 0.05), r * (0.06 + sing * 0.17), '#4a1512');
    else {
      ctx.strokeStyle = blend(skinDark, '#8c1f1f', 0.35);
      ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, cy + r * 0.7);
      ctx.quadraticCurveTo(r * 0.42, cy + r * (0.72 + 0.16 * (f.smile ?? 0.3)), r * 0.64, cy + r * 0.69);
      ctx.stroke();
    }
    if (f.headphones) {
      ctx.strokeStyle = col('#e8e2d6');
      ctx.lineWidth = r * 0.17;
      ctx.beginPath();
      ctx.arc(-r * 0.05, cy - r * (f.head === 'wrap' ? 0.35 : 0.1), r * (f.head === 'wrap' ? 1.42 : 1.12), Math.PI * 1.02, Math.PI * 1.75);
      ctx.stroke();
      ellipse(ctx, -r * 0.42, cy + r * 0.12, r * 0.38, r * 0.5, col('#b9532f'));
      ellipse(ctx, -r * 0.42, cy + r * 0.12, r * 0.2, r * 0.3, col('#6e2b18'));
    }
    ctx.restore();
    if (f.baby === 'arms') {
      ctx.save();
      ctx.translate(11, shoulder + 15);
      ctx.rotate(1.15);
      infant(0, 0, col('#fbf1dc'));
      ctx.restore();
    }
    arm(f.near, 1);
  });
  ctx.restore();
}

/** A round hard hat with a narrow brim, as the women of the high plain wear it: a little too small, and level. */
function bowler(ctx: Ctx, r: number, cy: number, cloth: string) {
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, cy - r * 0.78);
  ctx.bezierCurveTo(-r * 0.86, cy - r * 2.1, r * 0.86, cy - r * 2.1, r * 0.8, cy - r * 0.78);
  ctx.fill();
  limb(ctx, [[-r * 0.76, cy - r * 0.92], [r * 0.76, cy - r * 0.92]], r * 0.2, blend(cloth, '#fff3dc', 0.75));
  limb(ctx, [[-r * 1.16, cy - r * 0.76], [r * 1.18, cy - r * 0.76]], r * 0.2, cloth);
}

interface Side { r: number; cy: number; skin: string; skinDark: string; skinLit: string; hair: string; cloth: string; brow: string; blink: boolean; glance: number; col: (c: string) => string }
/** The head from the side, looking forward (第498回): what makes a face this person's is now its outline, above all the nose and the chin. */
function sideHead(ctx: Ctx, f: Figure, { r, cy, skin, skinDark, hair, cloth, brow, blink, col }: Side) {
  const look = f.look ?? {};
  const age = look.lines ?? 0;
  const kid = clamp01(1 - (f.grown ?? 1) * 1.6);
  const at = (x: number, y: number): Pt => [x * r, cy + y * r];
  const nose = { small: [1.06, 0.34, 0.06], long: [1.2, 0.46, 0.08], round: [1.14, 0.38, 0.1], hook: [1.2, 0.48, 0.2] }[look.nose ?? 'small'];
  const tip = lerp(nose[0]!, 0.98, kid);
  const chin = 0.8 + (look.jaw ?? 0.35) * 0.14 - kid * 0.12;
  const open = clamp01(f.sing ?? 0) * 0.17;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(...at(-0.5, 0.98));
    ctx.quadraticCurveTo(...at(-0.62, 0.62), ...at(-0.86, 0.3));
    ctx.bezierCurveTo(...at(-1.25, -0.5), ...at(-0.75, -1.12), ...at(0.02, -1.12));
    ctx.bezierCurveTo(...at(0.6, -1.12), ...at(0.86, -0.72), ...at(0.82 + kid * 0.06, -0.3));
    ctx.quadraticCurveTo(...at(0.86, -0.14), ...at(0.78, 0));
    // The bridge, the hump of a hooked nose, its tip, and back under it.
    ctx.quadraticCurveTo(...at(0.88 + nose[2]!, 0.14), ...at(tip, nose[1]! - 0.02));
    ctx.quadraticCurveTo(...at(tip + 0.02, nose[1]! + 0.12), ...at(0.84, nose[1]! + 0.12));
    ctx.lineTo(...at(0.94, 0.64 - open * 0.3));
    ctx.lineTo(...at(0.8, 0.71));
    ctx.lineTo(...at(0.9 - open * 0.5, 0.8 + open));
    ctx.quadraticCurveTo(...at(0.74, 0.86 + open), ...at(chin, 0.98 + open));
    ctx.quadraticCurveTo(...at(chin - 0.02, 1.2 + open), ...at(0.52, 1.17 + open * 0.8));
    ctx.quadraticCurveTo(...at(0.1, 1.12 + age * 0.05), ...at(-0.16, 0.8));
    ctx.lineTo(...at(-0.1, 1.2));
    ctx.closePath();
  };
  path();
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // Shadow under the cheekbone and along the jaw.
  ctx.fillStyle = skinDark;
  ctx.beginPath();
  ctx.moveTo(...at(-0.6, 0.3));
  ctx.quadraticCurveTo(...at(0.1, 0.66), ...at(0.34, 0.62));
  ctx.quadraticCurveTo(...at(0.36, 0.98), ...at(0.62, 1.3));
  ctx.lineTo(...at(-0.9, 1.4));
  ctx.fill();
  if (look.beard) {
    ctx.fillStyle = look.beard === 'stubble' ? blend(skinDark, hair, 0.4) : hair;
    if (look.beard !== 'moustache') {
      ctx.beginPath();
      ctx.moveTo(...at(-0.3, 0.1));
      ctx.quadraticCurveTo(...at(0.1, 0.72), ...at(0.7, 0.56));
      ctx.lineTo(...at(1.2, 0.84));
      ctx.lineTo(...at(1, 1.6));
      ctx.lineTo(...at(-0.6, 1.4));
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(...at(1.02, 0.5));
    ctx.quadraticCurveTo(...at(0.62, 0.52), ...at(0.5, 0.78));
    ctx.quadraticCurveTo(...at(0.8, 0.66), ...at(1.02, 0.7));
    ctx.fill();
  }
  ctx.restore();
  // Hair from the forehead over the ear to the nape; drawn back when it is long.
  ctx.fillStyle = f.head === 'grey' && !f.hair ? col('#b9b1aa') : f.head === 'wrap' || f.head === 'cap' || f.head === 'flat' ? cloth : hair;
  ctx.beginPath();
  ctx.moveTo(...at(-0.62, 0.8));
  ctx.quadraticCurveTo(...at(-1.1, 0.4), ...at(-1.06, -0.2));
  ctx.bezierCurveTo(...at(-1.02, -1.45), ...at(0.86, -1.5), ...at(0.86, -0.46));
  ctx.quadraticCurveTo(...at(0.42, -0.74 - age * 0.12), ...at(0.2, -0.3));
  ctx.quadraticCurveTo(...at(0.12, 0.02), ...at(-0.02, -0.02));
  ctx.quadraticCurveTo(...at(-0.42, 0.04), ...at(-0.62, 0.8));
  ctx.fill();
  if (f.head === 'bowler') bowler(ctx, r, cy, cloth);
  if (f.head === 'hat') { limb(ctx, [at(-1.5, -0.5), at(1.6, -0.5)], r * 0.26, cloth); ellipse(ctx, 0, cy - r * 1.05, r * 0.9, r * 0.6, cloth); }
  if (f.head === 'cap' || f.head === 'flat') limb(ctx, [at(0.5, -0.56), at(1.34, -0.42)], r * 0.2, blend(cloth, '#120a18', 0.3));
  // The ear in the middle of the head.
  ellipse(ctx, -r * 0.08, cy + r * 0.2, r * 0.16, r * 0.25, skin, 0.12);
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = r * 0.08;
  ctx.beginPath();
  ctx.arc(-r * 0.08, cy + r * 0.2, r * 0.17, -2.6, 1.9);
  ctx.stroke();
  const [ex, ey] = at(0.55, 0.1);
  if (blink || (f.shut ?? 0) > 0.5) limb(ctx, [[ex - r * 0.17, ey], [ex, ey + r * 0.07], [ex + r * 0.15, ey + r * 0.03]], r * 0.09, brow);
  else {
    ctx.fillStyle = col('#fff6e6');
    ctx.beginPath();
    ctx.moveTo(ex - r * 0.2, ey + r * 0.04);
    ctx.quadraticCurveTo(ex + r * 0.02, ey - r * 0.22, ex + r * 0.17, ey - r * 0.1);
    ctx.quadraticCurveTo(ex + r * 0.2, ey + r * 0.06, ex + r * 0.1, ey + r * 0.13);
    ctx.fill();
    ellipse(ctx, ex + r * 0.1, ey, r * 0.08, r * 0.12, brow);
    limb(ctx, [[ex - r * 0.2, ey + r * 0.02], [ex, ey - r * 0.13], [ex + r * 0.18, ey - r * 0.1]], r * 0.08, brow);
  }
  limb(ctx, [[ex - r * 0.22, ey - r * 0.26], [ex + r * 0.02, ey - r * 0.36], [ex + r * 0.24, ey - r * 0.26]], r * 0.09 * (look.brow ?? 1), age ? blend(brow, hair, 0.7) : brow);
  if (age) {
    const mark = blend(skin, skinDark, age);
    limb(ctx, [at(0.74, 0.5), at(0.58, 0.62), at(0.56, 0.84)], r * 0.06, mark);
    for (const k of [-1, 0, 1]) limb(ctx, [at(0.28, 0.1 + k * 0.04), at(0.14, 0.12 + k * 0.12)], r * 0.045, mark);
  }
  if (look.glasses) {
    ctx.strokeStyle = col(look.glasses);
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.ellipse(ex + r * 0.08, ey + r * 0.02, r * 0.2, r * 0.27, 0, 0, TAU);
    ctx.stroke();
    limb(ctx, [[ex - r * 0.12, ey - r * 0.02], at(-0.02, 0.06)], r * 0.07, col(look.glasses));
  }
  if (open < 0.02) limb(ctx, [at(0.86, 0.71), at(0.7, 0.71 - (f.smile ?? 0.2) * 0.03), at(0.56, 0.71 - (f.smile ?? 0.2) * 0.1)], r * 0.09, blend(skinDark, '#5a1512', 0.5));
  else poly3(ctx, at(0.94, 0.66), at(0.56, 0.72), at(0.86, 0.8 + open), '#4a1512');
}
function poly3(ctx: Ctx, a: Pt, b: Pt, c: Pt, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.fill();
}

/** Folk seen from the waist up behind a table whose top is at `edge`. */
export const behind = (ctx: Ctx, edge: number, f: Figure) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-2000, -2000, 4000, 2000 + edge);
  ctx.clip();
  person(ctx, { ...f, y: edge + f.h * 0.44 });
  ctx.restore();
};
