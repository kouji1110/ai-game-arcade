/** Draws 「みんなの一生、早送り」 (the plan is in parade.ts). Flat shapes, one colour per person. */
import { clamp01, clear, ease, lerp, rand, rgb, type Pt } from './engine';
import { blend } from './figures';
import { foot } from './gait';
import { gaitAt, heightAt, march, YEAR_W } from './parade-gait';
import { drawMark } from './parade-marks';
import { box, dot, line, TAU, type Ctx } from './shapes';
import { backEnd, bornAt, leadAt, momentAt, stopAt, walkEnd, walkingTag, type Moment, type Parade, type Walker } from './parade';

/** How fast the things standing behind the road pass, next to the road itself. */
export const MARK_DEPTH = 0.95;

/** An oklch colour as hex, so scenes can shade it (canvas in older browsers does not know oklch). */
export function oklch(l: number, c: number, h: number): string {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const [L, M, S] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((x) => x ** 3);
  const lin = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
  return `#${lin.map((v) => Math.round(255 * clamp01(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('')}`;
}

interface Look {
  skin: string;
  hair: string;
  style: 'short' | 'bob' | 'bun' | 'tail' | 'curly' | 'wrap';
  skirt: boolean;
  /** What they wear or carry once grown up. */
  prop?: 'headphones' | 'headset' | 'helmet' | 'cap' | 'roll' | 'bag' | 'knit' | 'book' | 'sheet' | 'lamp' | 'tyre' | 'umbrella' | 'pot' | 'towel' | 'mic' | 'pole' | 'gloves';
}
const LOOKS: Readonly<Record<string, Look>> = {
  'lucia-berti': { skin: '#e8b592', hair: '#4a2c1d', style: 'bun', skirt: true, prop: 'knit' },
  'hanna-kowalska': { skin: '#f0c4a4', hair: '#c99a4e', style: 'bob', skirt: true, prop: 'roll' },
  'iwanaga-teruyo': { skin: '#efc39c', hair: '#1c1717', style: 'bob', skirt: true, prop: 'headset' },
  'sevim-arslan': { skin: '#dfa67c', hair: '#2a1a15', style: 'tail', skirt: false, prop: 'book' },
  'aminata-diallo': { skin: '#6b3d28', hair: '#1d1211', style: 'wrap', skirt: true, prop: 'headphones' },
  'mitsuhashi-yoko': { skin: '#efc39c', hair: '#231a18', style: 'tail', skirt: false, prop: 'book' },
  'gilson-amaral': { skin: '#a8683f', hair: '#1d1211', style: 'curly', skirt: false, prop: 'cap' },
  'park-minjun': { skin: '#edbf98', hair: '#1c1717', style: 'short', skirt: false, prop: 'helmet' },
  'marisol-cruz': { skin: '#c98a5e', hair: '#1f1412', style: 'tail', skirt: false, prop: 'roll' },
  'ravi-menon': { skin: '#8c5434', hair: '#17100f', style: 'short', skirt: false, prop: 'bag' },
  'nguyen-thi-thu': { skin: '#e2ae82', hair: '#191413', style: 'tail', skirt: false, prop: 'bag' },
  'olafur-bjarnason': { skin: '#f2c8ab', hair: '#b5532a', style: 'curly', skirt: false, prop: 'bag' },
  'wagih-nassar': { skin: '#b9794c', hair: '#17100f', style: 'short', skirt: false, prop: 'bag' },
  'toribio-condori': { skin: '#a5683f', hair: '#17100f', style: 'short', skirt: false, prop: 'sheet' },
  'edna-piercey': { skin: '#f4cdb2', hair: '#8a4b2a', style: 'bob', skirt: true, prop: 'bag' },
  'wendy-tulloch': { skin: '#efc0a0', hair: '#b9793f', style: 'tail', skirt: false, prop: 'headset' },
  'alaba-ogundele': { skin: '#5f3724', hair: '#17100f', style: 'short', skirt: false },
  'ketevan-maisuradze': { skin: '#ecc0a0', hair: '#2c1a14', style: 'curly', skirt: false, prop: 'lamp' },
  'harold-clegg': { skin: '#f0c9ac', hair: '#a4683c', style: 'short', skirt: false, prop: 'pole' },
  'romel-cagas': { skin: '#b07a52', hair: '#17100f', style: 'short', skirt: false, prop: 'mic' },
  'fausto-pozzi': { skin: '#e6b48f', hair: '#33201a', style: 'curly', skirt: false, prop: 'gloves' },
  'dorjiin-enebish': { skin: '#dda273', hair: '#17100f', style: 'short', skirt: false, prop: 'tyre' },
  'egbert-fairweather': { skin: '#7a4a2e', hair: '#17100f', style: 'short', skirt: false, prop: 'umbrella' },
  'mulu-wolde': { skin: '#8a5434', hair: '#17100f', style: 'wrap', skirt: true, prop: 'pot' },
  'siiri-lahtinen': { skin: '#f4d0b8', hair: '#d8b464', style: 'bun', skirt: true, prop: 'towel' },
  'toma-kautu': { skin: '#8a5232', hair: '#17100f', style: 'curly', skirt: false },
};
const SKINS = ['#efc39c', '#c98a5e', '#8c5434', '#e8b592', '#6b3d28'];
const STYLES = ['short', 'bob', 'curly', 'tail', 'bun'] as const;
/** How someone looks; people who join later get a look of their own from their name. */
export function lookOf(id: string): Look {
  const seed = [...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7);
  return LOOKS[id] ?? { skin: SKINS[seed % 5], hair: '#1f1715', style: STYLES[Math.floor(seed / 5) % 5], skirt: false };
}

interface Body {
  age: number;
  pose: 'walk' | 'sit' | 'wave';
  /** Steps in radians. */
  phase: number;
  t: number;
  coat: string;
  look: Look;
  shade: (c: string) => string;
}

/** One person, drawn in hundredths of a grown-up's height, feet at (0,0), looking right. */
function body(ctx: Ctx, b: Body): void {
  const { age, look, shade } = b;
  const H = heightAt(age) * 100;
  const grown = clamp01((age - 3) / 14);
  const old = clamp01((age - 58) / 25);
  const sit = b.pose === 'sit';
  const walk = b.pose === 'walk';
  const r = lerp(H * 0.21, H * 0.098, grown);
  const g = gaitAt(age);
  const stand = H * lerp(0.38, 0.47, grown);
  // Up over the planted leg when walking; up between two steps when trotting.
  const rise = walk ? Math.cos(2 * (b.phase - Math.PI * g.down)) * H * g.rise : 0;
  const hip = sit ? H * 0.24 : stand + rise;
  const drop = sit ? H * lerp(0.36, 0.46, grown) - hip : 0;
  const bob = walk ? rise : Math.sin(b.t * 2) * 0.4;
  const neck = H - r * 2 - drop + bob - old * 5;
  const lean = old * 9 + (walk ? 2 : 0);
  const wide = lerp(H * 0.15, H * 0.12, grown);
  const thick = lerp(H * 0.1, H * 0.075, grown);
  const skin = shade(look.skin);
  const coat = shade(b.coat);
  const coatDark = blend(coat, '#0b0c18', 0.3);
  const coatLight = blend(coat, '#ffffff', 0.22);
  const legs = shade(look.skirt ? blend(look.skin, '#2a1a20', 0.25) : '#2b2e42');
  const shoes = shade('#1b1c28');
  const hair = shade(blend(look.hair, '#e6e4e2', clamp01((age - 48) / 26)));
  const grownUp = age >= 19;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Legs. A leg is two straight halves; the knee goes forward as much as the foot is near.
  const half = (stand - 3) * 0.54;
  const near = walk ? foot(b.phase, g.stride, g.lift, g.down) : undefined;
  const off = walk ? foot(b.phase + Math.PI, g.stride, g.lift, g.down) : undefined;
  for (const side of [-1, 1] as const) {
    const far = side < 0;
    const tone = far ? blend(legs, '#0b0c18', 0.3) : legs;
    if (sit) {
      const knee: Pt = [hip * 0.95 + (far ? 3 : 0), -hip];
      line(ctx, [[0, -hip], knee, [knee[0] + 2, -3]], thick, tone);
      line(ctx, [[knee[0] + 2, -3], [knee[0] + 8, -3]], thick * 0.9, shoes);
      continue;
    }
    const f = far ? off : near;
    const long = H * 0.085;
    // The heel comes up over the toes as a step ends, and the toes are up as it lands.
    const pitch = f?.pitch ?? 0;
    const sole: Pt = f ? [(f.x * H) / 100, -3 - (f.up * H) / 100 - Math.max(0, Math.sin(pitch)) * long * 0.7] : [side * 0.034 * H, -3];
    const d = Math.min(half * 2, Math.hypot(sole[0], sole[1] + hip));
    const bend = Math.sqrt(half * half - (d * d) / 4) / (Math.hypot(sole[0], sole[1] + hip) || 1);
    const knee: Pt = [sole[0] / 2 + (sole[1] + hip) * bend, (sole[1] - hip) / 2 - sole[0] * bend];
    line(ctx, [[0, -hip], knee, sole], thick, tone);
    line(ctx, [sole, [sole[0] + long * Math.cos(pitch), sole[1] + long * Math.sin(pitch)]], thick * 0.9, shoes);
  }
  const top: Pt = [lean, -neck];
  const shoulder = neck - H * 0.03;
  const arm = (side: 1 | -1, to?: Pt) => {
    const from: Pt = [lean - side * 1, -shoulder];
    // Against the leg of the same side.
    const swing = walk ? (-(side > 0 ? near! : off!).x / g.stride) * 0.75 : 0.12;
    const len = H * lerp(0.26, 0.33, grown);
    const hand: Pt = to ?? (sit ? [hip * 0.8, -hip - 5] : [lean * 0.6 + swing * len * 0.75, -shoulder + len * (1 - Math.abs(swing) * 0.2)]);
    const mid: Pt = [(from[0] + hand[0]) / 2 - H * 0.03, (from[1] + hand[1]) / 2 + (to ? H * 0.03 : 2)];
    line(ctx, [from, mid, hand], thick * 0.92, side > 0 ? coatDark : blend(coat, '#0b0c18', 0.5));
    dot(ctx, hand[0], hand[1], thick * 0.56, skin);
    return hand;
  };
  arm(-1);
  // Coat.
  const hem = look.skirt ? -hip * (sit ? 0.75 : 0.5) : -hip * 0.88;
  const flare = look.skirt ? 1.65 : 1.12;
  const sway = walk ? Math.sin(b.phase * 2) * 1.2 : 0;
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(top[0] - wide * 0.6, top[1] + 1);
  ctx.quadraticCurveTo(top[0] - wide * 1.05, top[1] + 2, top[0] - wide, top[1] + 9);
  ctx.lineTo(-wide * flare + sway, hem);
  ctx.quadraticCurveTo(sway, hem + 3, (sit ? hip * 0.8 : wide * flare) + sway, hem);
  ctx.lineTo(top[0] + wide, top[1] + 9);
  ctx.quadraticCurveTo(top[0] + wide * 1.05, top[1] + 2, top[0] + wide * 0.6, top[1] + 1);
  ctx.closePath();
  ctx.fill();
  line(ctx, [[top[0] + wide * 0.45, top[1] + 8], [wide * flare * 0.5 + sway, hem - 2]], 1.6, coatLight);

  // Things carried behind the front arm.
  if (grownUp && look.prop === 'bag') {
    line(ctx, [[top[0] + 4, top[1] + 4], [-wide * 0.9, -hip + 2]], 2, shoes);
    box(ctx, -wide * 1.7, -hip - 3, 15, 13, 3, shade('#5a4636'));
  }
  if (grownUp && look.prop === 'roll' && !sit) {
    ctx.save();
    ctx.translate(lean - 4, -shoulder + 12);
    ctx.rotate(-0.5);
    box(ctx, -22, -3.6, 38, 7.2, 3.6, shade('#f7f2e4'));
    dot(ctx, 14.5, 0, 2, shade('#b8b09c'));
    ctx.restore();
  }

  if (grownUp && look.prop === 'sheet' && !sit) {
    // The sea of the school play, folded, under the arm; its corner blows behind.
    const flap = Math.sin(b.t * 2.6) * 2;
    ctx.fillStyle = shade('#3f86c4');
    ctx.beginPath();
    ctx.moveTo(lean - 6, -shoulder + 12);
    ctx.quadraticCurveTo(lean - 22, -shoulder + 12 + flap, lean - 30, -shoulder + 19 + flap);
    ctx.lineTo(lean - 25, -shoulder + 27 + flap * 0.6);
    ctx.quadraticCurveTo(lean - 16, -shoulder + 22, lean - 6, -shoulder + 24);
    ctx.closePath();
    ctx.fill();
    box(ctx, lean - 10, -shoulder + 11, 20, 14, 2.5, shade('#3f86c4'));
    line(ctx, [[lean - 9, -shoulder + 18], [lean + 9, -shoulder + 18]], 1.4, shade('#a8d6e6'));
  }

  // The pole for waking upstairs windows stands behind the head.
  if (grownUp && look.prop === 'pole' && !sit) {
    line(ctx, [[-wide - 9, -3], [lean - wide + 1, -H * 1.42]], 2.4, shade('#8a6a44'));
    line(ctx, [[lean - wide + 1, -H * 1.42], [lean - wide + 9, -H * 1.45], [lean - wide + 11, -H * 1.4]], 1.4, shade('#2a2c38'));
  }
  // A quarter share of a truck: one of its wheels, slung on the back.
  if (grownUp && look.prop === 'tyre' && !sit) {
    const [cx, cy] = [lean - wide - 6, -shoulder + 14];
    dot(ctx, cx, cy, 14, shade('#22242e'));
    dot(ctx, cx, cy, 7, shade('#c9ccd6'));
    dot(ctx, cx, cy, 2.4, shade('#22242e'));
  }

  // Head.
  const hx = lean + r * 0.25;
  const hy = -neck - r * 0.86;
  if (look.style === 'tail') line(ctx, [[hx - r * 0.7, hy - r * 0.2], [hx - r * 1.45, hy + r * 0.2], [hx - r * 1.5 + (walk ? Math.sin(b.phase * 2) * 1.5 : 0), hy + r * 1.1]], r * 0.55, hair);
  if (look.style === 'bun') dot(ctx, hx - r * 0.85, hy - r * 0.6, r * 0.5, hair);
  if (look.style === 'bob') box(ctx, hx - r * 1.15, hy - r * 0.5, r * 1.3, r * 1.6, r * 0.5, hair);
  dot(ctx, hx, hy, r, skin);
  dot(ctx, hx + r * 0.98, hy + r * 0.2, r * 0.17, skin);
  ctx.fillStyle = hair;
  if (look.style === 'curly') for (let i = 0; i < 6; i++) dot(ctx, hx - r * 0.95 + i * r * 0.32, hy - r * (0.45 + Math.sin((i / 5) * Math.PI) * 0.55), r * 0.4, hair);
  else {
    ctx.beginPath();
    ctx.arc(hx, hy, r * 1.07, Math.PI * 0.86, Math.PI * 1.88);
    ctx.quadraticCurveTo(hx + r * 0.1, hy - r * 0.45, hx - r * 0.35, hy + r * 0.05);
    ctx.closePath();
    ctx.fill();
  }
  if (look.style === 'wrap' && age >= 10) {
    // With the coffee pot goes the white cloth of her country; otherwise it takes its colour from the coat.
    const cloth = look.prop === 'pot' ? shade('#fbf8ee') : blend(coat, '#ffe08a', 0.45);
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(hx - r * 1.05, hy + r * 0.1);
    ctx.bezierCurveTo(hx - r * 1.6, hy - r * 1.7, hx + r * 0.5, hy - r * 2.1, hx + r * 1.02, hy - r * 0.4);
    ctx.closePath();
    ctx.fill();
    dot(ctx, hx - r * 0.9, hy - r * 1.05, r * 0.42, cloth);
  }
  const blink = (b.t + age * 1.3) % 4.1 < 0.14;
  for (const ex of [0.3, 0.74]) {
    if (blink || sit) line(ctx, [[hx + r * (ex - 0.1), hy + r * 0.06], [hx + r * (ex + 0.1), hy + r * 0.06]], r * 0.09, shoes);
    else dot(ctx, hx + r * ex, hy + r * 0.02, r * 0.1, shoes);
  }
  line(ctx, [[hx + r * 0.38, hy + r * 0.46], [hx + r * 0.52, hy + r * 0.52], [hx + r * 0.68, hy + r * 0.44]], r * 0.08, blend(skin, '#5a1a1a', 0.55));

  if (grownUp) {
    if (look.prop === 'towel') {
      // From the bathhouse: over the shoulder.
      line(ctx, [[top[0] - wide * 0.35, top[1] + 2], [top[0] + wide * 0.75, top[1] + 4], [top[0] + wide * 0.95, top[1] + 27]], 7, shade('#f7f2e4'));
      line(ctx, [[top[0] + wide * 0.91, top[1] + 22], [top[0] + wide * 0.93, top[1] + 23]], 7, shade('#3f86c4'));
    }
    if (look.prop === 'helmet' || look.prop === 'cap' || look.prop === 'knit') {
      const tone = shade(look.prop === 'helmet' ? '#ffe500' : look.prop === 'cap' ? '#f3f4f6' : '#d8593f');
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(hx, hy - r * 0.22, r * 1.12, Math.PI, TAU);
      ctx.closePath();
      ctx.fill();
      if (look.prop === 'knit') dot(ctx, hx - r * 0.1, hy - r * 1.4, r * 0.3, shade('#fbf1dc'));
      else line(ctx, [[hx + r * 0.4, hy - r * 0.24], [hx + r * 1.65, hy - r * 0.18]], r * 0.2, tone);
    }
    if (look.prop === 'headphones' || look.prop === 'headset') {
      ctx.strokeStyle = shade('#2a2c38');
      ctx.lineWidth = r * 0.2;
      ctx.beginPath();
      ctx.arc(hx - r * 0.05, hy - r * 0.1, r * 1.2, Math.PI * 1.05, Math.PI * 1.75);
      ctx.stroke();
      dot(ctx, hx - r * 0.3, hy + r * 0.12, r * 0.38, shade('#2a2c38'));
      if (look.prop === 'headset') line(ctx, [[hx - r * 0.2, hy + r * 0.4], [hx + r * 0.5, hy + r * 0.85]], r * 0.11, shade('#2a2c38'));
    }
  }
  // Front arm.
  if (b.pose === 'wave') {
    const w = Math.sin(b.t * 5) * 5;
    arm(1, [lean + H * 0.27 + w, -H * 1.02]);
  } else {
    const stick = age > 72 && walk && !(look.prop === 'umbrella' || look.prop === 'pole');
    // The stick goes with the far leg and, while it is down, stays where it is like a foot.
    const tip = stick ? foot(b.phase + Math.PI, g.stride, g.lift, g.down) : undefined;
    const hand = arm(1, tip && [lean + H * 0.14 + (tip.x * H) / 320, -hip - H * 0.02]);
    if (tip) line(ctx, [hand, [H * 0.16 + (tip.x * H) / 100, -1 - (tip.up * H) / 100]], 2.6, shade('#5a4636'));
    if (grownUp && look.prop === 'book' && !sit) box(ctx, hand[0] - 5, hand[1] - 4, 11, 14, 1.5, shade('#ffe500'));
    if (grownUp && look.prop === 'lamp' && !sit) lamp(ctx, hand[0] + 1, hand[1] + 1, shade);
    if (grownUp && !sit) held(ctx, look.prop, hand, shade);
  }
}

/** The things that only one of them has in the front hand. */
function held(ctx: Ctx, prop: Look['prop'], [x, y]: Pt, shade: (c: string) => string): void {
  const dark = shade('#22242e');
  if (prop === 'umbrella') {
    // Furled, in case it does not stay fine.
    line(ctx, [[x, y - 3], [x + 3, y - 8], [x - 1, y - 9]], 2, dark);
    ctx.fillStyle = shade('#1f9a94');
    ctx.beginPath();
    ctx.moveTo(x - 1, y + 1);
    ctx.lineTo(x + 9, y + 9);
    ctx.lineTo(x + 8, y + 33);
    ctx.lineTo(x - 2, y + 11);
    ctx.closePath();
    ctx.fill();
    line(ctx, [[x, y - 3], [x + 9, y + 38]], 1.6, dark);
  }
  if (prop === 'pot') {
    // The black clay coffee pot: round belly, long neck, a spout.
    dot(ctx, x + 2, y + 13, 8.5, dark);
    box(ctx, x - 1, y - 2, 6, 11, 2, dark);
    line(ctx, [[x + 8, y + 11], [x + 15, y + 1]], 2.6, dark);
    box(ctx, x - 1.5, y - 4, 7, 3.5, 1.5, shade('#e0b050'));
  }
  if (prop === 'mic') {
    line(ctx, [[x, y + 2], [x + 6, y - 9]], 3.4, dark);
    dot(ctx, x + 7.5, y - 12, 5, shade('#c9ccd6'));
    line(ctx, [[x, y + 2], [x - 6, y + 14], [x - 2, y + 24]], 1.2, dark);
  }
  if (prop === 'gloves') {
    // White gloves, for clapping to be seen.
    dot(ctx, x, y, 5.4, shade('#ffffff'));
    line(ctx, [[x + 1, y - 2], [x + 5, y - 8]], 3.4, shade('#ffffff'));
  }
}

/** The paraffin lamp of her portrait, hanging from the hand by its wire: a green bowl, the glass, the flame. */
function lamp(ctx: Ctx, x: number, y: number, shade: (c: string) => string): void {
  line(ctx, [[x - 5, y + 14], [x, y], [x + 5, y + 14]], 1, shade('#2a2c38'));
  box(ctx, x - 3.2, y + 4, 6.4, 11, 3, shade('#e8f4ee'));
  dot(ctx, x, y + 11, 2, '#ffe500');
  box(ctx, x - 6, y + 14, 12, 7, 3.5, shade('#239c6c'));
}

/** The first year of a life: a little cart that rolls along by itself. */
function cart(ctx: Ctx, b: Body) {
  const { shade, look, coat } = b;
  const tone = shade(coat);
  dot(ctx, 4, -34, 9.5, shade(look.skin));
  ctx.fillStyle = shade(look.hair);
  ctx.beginPath();
  ctx.arc(3, -36, 9.5, Math.PI * 0.95, Math.PI * 1.75);
  ctx.closePath();
  ctx.fill();
  for (const x of [7, 11]) dot(ctx, x, -34, 1.1, shade('#1b1c28'));
  box(ctx, -19, -31, 40, 21, 7, tone);
  box(ctx, -19, -31, 40, 5, 2.5, blend(tone, '#ffffff', 0.3));
  line(ctx, [[-19, -26], [-32, -44]], 3, shade('#2b2e42'));
  for (const x of [-11, 13]) {
    dot(ctx, x, -7, 7, shade('#2b2e42'));
    line(ctx, [[x + Math.cos(b.phase) * 4, -7 + Math.sin(b.phase) * 4], [x - Math.cos(b.phase) * 4, -7 - Math.sin(b.phase) * 4]], 1.6, shade('#c9ccd6'));
  }
}

// The whole film is one day: dawn at the first birth, dusk about now, stars over the years to come.
const SKY: readonly [number, string, string][] = [
  [0, '#5d6fb0', '#ffc9a3'],
  [0.12, '#8fc0ec', '#ffeccb'],
  [0.4, '#58a9ea', '#d8f0fb'],
  [0.68, '#6ea6dc', '#fbe7bd'],
  [0.86, '#5a5a9e', '#ff9d6b'],
  [0.95, '#262a5e', '#8c5a8e'],
  [1, '#0f1236', '#38397a'],
];
function skyAt(k: number): [string, string] {
  const i = Math.max(1, SKY.findIndex(([at]) => at >= k) === -1 ? SKY.length - 1 : SKY.findIndex(([at]) => at >= k));
  const [a, b] = [SKY[i - 1], SKY[i]];
  const m = clamp01((k - a[0]) / (b[0] - a[0]));
  return [blend(a[1], b[1], m), blend(a[2], b[2], m)];
}

const SEASONS = ['#f3b3c4', '#4fa05a', '#e08a3c', '#eef2f7'];
const FIELDS = ['#a9cf7c', '#7fbf6a', '#d3b45f', '#e6ebf2'];
/** A colour that goes round the seasons with the part of the year. */
function season(list: readonly string[], year: number): string {
  const q = (year - Math.floor(year)) * 4 - 0.5;
  const i = Math.floor(q);
  return blend(list[(i + 4) % 4], list[(i + 5) % 4], ease((q - i - 0.3) / 0.4));
}

export function drawParade(ctx: Ctx, p: Parade, t: number, w: number, h: number, font: string, dpr = 1): Moment {
  const m = momentAt(p, t);
  const scale = Math.min(w, h) / 1000;
  const [hw, hh] = [w / 2 / scale, h / 2 / scale];
  const tall = hh > hw;
  const span = p.to + 1 - p.from;
  // The light follows the calendar: dusk is reached this year, whatever years the lives cover.
  const nowK = clamp01((p.now - p.from) / span);
  const raw = clamp01((m.at - p.from) / span);
  const day = raw < nowK ? (raw / nowK) * 0.88 : 0.88 + ((raw - nowK) / Math.max(0.001, 1 - nowK)) * 0.12;
  const night = ease((day - 0.84) / 0.14);
  const [high, low] = skyAt(day);
  const shade = (c: string) => blend(blend(c, '#ff9d6b', 0.12 * clamp01((day - 0.75) / 0.12) * (1 - night)), '#141a4a', night * 0.42);
  const camX = m.at * YEAR_W;
  const ground = tall ? 60 : 20;
  ctx.setTransform(scale, 0, 0, scale, w / 2, h / 2);
  ctx.globalAlpha = 1;
  ctx.lineCap = 'round';

  const g = ctx.createLinearGradient(0, -hh, 0, ground);
  g.addColorStop(0, high);
  g.addColorStop(1, low);
  ctx.fillStyle = g;
  ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
  if (night > 0) {
    for (let i = 0; i < 110; i++) {
      ctx.globalAlpha = night * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + i * 1.7)));
      dot(ctx, (rand(i) * 2 - 1) * hw, -hh + rand(i + 500) * (ground + hh) * 0.9, 1.4 + rand(i + 900) * 2.4, '#fdf6d8');
    }
    ctx.globalAlpha = 1;
  }
  // Sun by day, moon by night, crossing the sky once in the whole film.
  const sun = clamp01(day / 0.93);
  dot(ctx, lerp(-0.8, 0.8, sun) * hw, ground + 30 + night * 180 - Math.sin(sun * Math.PI) * (hh * 0.92 + ground * 0.4), tall ? 62 : 70, blend('#fff6c8', '#ff7d4a', ease((day - 0.6) / 0.28)));
  if (night > 0) {
    const y = lerp(ground, -hh * 0.62, night);
    dot(ctx, -hw * 0.55, y, 46, '#fdf6d8');
    dot(ctx, -hw * 0.55 + 20, y - 12, 42, high);
  }
  // Clouds.
  for (let i = 0; i < 7; i++) {
    const x = ((((rand(i + 40) * 3000 - camX * 0.06 + i * 640) % (hw * 2 + 700)) + hw * 2 + 700) % (hw * 2 + 700)) - hw - 350;
    const y = -hh * (0.35 + rand(i + 60) * 0.5);
    ctx.globalAlpha = 0.62 * (1 - night * 0.8);
    const c = blend('#ffffff', low, 0.25);
    box(ctx, x, y, 190 + rand(i) * 120, 34, 17, c);
    box(ctx, x + 40, y - 24, 100 + rand(i + 9) * 50, 48, 24, c);
  }
  ctx.globalAlpha = 1;
  // Hills.
  for (const [depth, up, colour] of [[0.14, 150, '#8db3c9'], [0.32, 78, '#7ba88c']] as const) {
    ctx.fillStyle = blend(shade(colour), low, depth < 0.2 ? 0.45 : 0.18);
    ctx.beginPath();
    ctx.moveTo(-hw, ground + 10);
    for (let x = -hw; x <= hw + 20; x += 20) {
      const u = (x + camX * depth) / 260;
      ctx.lineTo(x, ground - up * (0.45 + 0.3 * Math.sin(u) + 0.25 * Math.sin(u * 0.43 + depth * 9)));
    }
    ctx.lineTo(hw, ground + 10);
    ctx.fill();
  }
  // Fields and road, tinted by the season they pass through.
  const yearAtX = (x: number) => m.at + x / YEAR_W;
  const fill = (list: readonly string[], y: number, height: number, to: string, by: number) => {
    const grad = ctx.createLinearGradient(-hw, 0, hw, 0);
    const n = 32;
    for (let i = 0; i <= n; i++) grad.addColorStop(i / n, blend(shade(season(list, yearAtX(lerp(-hw, hw, i / n)))), to, by));
    ctx.fillStyle = grad;
    ctx.fillRect(-hw, y, hw * 2, height);
  };
  fill(FIELDS, ground, hh, shade('#8cc474'), 0.35);
  const roadTop = ground + 66;
  const roadH = tall ? 210 : 176;
  fill(FIELDS, roadTop, roadH, shade('#f3e4c6'), 0.88);
  fill(FIELDS, roadTop + roadH, hh * 2, shade('#5e9a5a'), 0.72);
  // Pebbles lie still on the road, so that one sees it pass under the feet.
  const pebble = shade('#c4a97e');
  ctx.globalAlpha = 0.75;
  for (let i = Math.floor((camX - hw) / 76); i <= (camX + hw) / 76 + 1; i++) {
    const size = 5 + rand(i + 21) * 7;
    box(ctx, i * 76 + rand(i + 11) * 50 - camX, roadTop + 14 + rand(i + 31) * (roadH - 26), size * 2, size * 0.8, size * 0.4, pebble);
  }
  ctx.globalAlpha = 1;
  // Tufts along the near edge, passing faster than the road.
  for (let i = Math.floor((camX * 1.25 - hw) / 90); i <= (camX * 1.25 + hw) / 90 + 1; i++) {
    const x = i * 90 + rand(i) * 60 - camX * 1.25;
    const y = roadTop + roadH + 16 + rand(i + 3) * (hh - roadTop - roadH);
    for (const d of [-9, 0, 9]) line(ctx, [[x, y], [x + d, y - 20 - rand(i + d) * 14]], 5, shade('#4b8550'));
    if (i % 3 === 0) dot(ctx, x + 9, y - 34, 6, shade(['#ffe500', '#ffffff', '#f3b3c4'][((i % 9) + 9) % 9 / 3]));
  }

  // What stands in their lives, further off than the trees: it passes slower than the road.
  const colourAt = (hue: number) => oklch(0.62, 0.19, hue);
  const signs: { name: string; text: string; hue: number; x: number; y: number }[] = [];
  const names = new Map(p.walkers.map((who) => [who.id, who.short]));
  for (const mark of p.marks) {
    const x = (mark.at - m.at) * YEAR_W * MARK_DEPTH;
    if (Math.abs(x) > hw + 420) continue;
    ctx.save();
    ctx.translate(x, ground + 12);
    const top = drawMark(ctx, mark.kind, { t, night, shade: (c) => blend(shade(c), low, 0.12), colour: colourAt(mark.hue) });
    ctx.restore();
    signs.push({ name: names.get(mark.id) ?? '', text: mark.label, hue: mark.hue, x, y: ground + 12 - top });
  }

  // Trees, houses where people were born, and a post for every year.
  const first = Math.floor(yearAtX(-hw - 240));
  const last = Math.ceil(yearAtX(hw + 240));
  const X = (year: number) => (year - m.at) * YEAR_W;
  const word = (text: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = 'center') => {
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  };
  const small = Math.max(25, (13 * dpr) / scale);
  for (let y = first; y <= last; y++) {
    for (let i = 0; i < 4; i++) {
      const at = y + 0.125 + i * 0.25 + (rand(y * 4 + i) - 0.5) * 0.1;
      // No trees in front of what stands there.
      if (p.marks.some((mark) => Math.abs(mark.at - at) < 0.5)) continue;
      const x = X(at);
      const size = 0.7 + rand(y * 4 + i + 77) * 0.45;
      const base = ground + 16 + rand(y * 9 + i) * 26;
      line(ctx, [[x, base], [x, base - 62 * size]], 9 * size, shade('#6a4d3c'));
      if (i < 3) for (const [dx, dy, r] of [[-20, -70, 27], [18, -76, 29], [0, -100, 31]] as const) dot(ctx, x + dx * size, base + dy * size, r * size, shade(SEASONS[i]));
      else for (const [dx, dy] of [[-22, -98], [20, -104], [3, -118]] as const) line(ctx, [[x, base - 52 * size], [x + dx * size, base + dy * size]], 4.5 * size, shade('#6a4d3c'));
    }
    if (y >= p.from && y <= p.to + 1) {
      const ten = y % 10 === 0;
      const x = X(y);
      const top = roadTop - (ten ? 74 : 40);
      line(ctx, [[x, roadTop + 4], [x, top]], 6, shade('#ffffff'));
      const size = ten ? small * 1.5 : small;
      box(ctx, x - size * 1.45, top - size * 0.75, size * 2.9, size * 1.5, size * 0.3, ten ? '#0f1014' : shade('#ffffff'));
      word(String(y), x, top + size * 0.04, size, ten ? '#ffe500' : shade('#0f1014'));
    }
  }
  const colourOf = (who: Walker) => colourAt(who.hue);
  for (const who of p.walkers) {
    const x = X(bornAt(who)) - 96;
    if (Math.abs(x) > hw + 200) continue;
    const c = shade(colourOf(who));
    box(ctx, x - 62, roadTop - 92, 124, 96, 6, blend(c, '#ffffff', 0.62));
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - 80, roadTop - 88);
    ctx.lineTo(x, roadTop - 148);
    ctx.lineTo(x + 80, roadTop - 88);
    ctx.fill();
    box(ctx, x + 8, roadTop - 60, 34, 64, 4, shade('#3a3d48'));
    box(ctx, x - 42, roadTop - 66, 32, 30, 3, '#ffe9a0');
  }

  for (const { name, text, hue, x, y } of signs) {
    ctx.font = `800 ${small}px ${font}`;
    const own = ctx.measureText(name).width + small * 0.5;
    const tw = own + ctx.measureText(text).width;
    box(ctx, x - tw / 2 - small * 0.55, y - small * 2.1, tw + small * 1.1, small * 1.6, small * 0.35, shade('#ffffff'));
    word(name, x - tw / 2, y - small * 1.27, small, oklch(0.45, 0.16, hue), 'left');
    word(text, x - tw / 2 + own, y - small * 1.27, small, shade('#0f1014'), 'left');
  }

  // Everyone, far ones first.
  const back = m.phase === 'back' || m.phase === 'end';
  const lead = leadAt(p.leads, m.time);
  const cast = p.walkers.map((who, i) => ({ who, ...march(who, i, p.walkers.length, p.leads, m.time, hw, tall) })).toSorted((a, b) => a.near - b.near);
  const heads = new Map<string, Pt>();
  const tags: { who: Walker; x: number; y: number; text: string; a: number; led: boolean }[] = [];
  for (const { who, at, offset, age, near, settle, size, phase } of cast) {
    if (m.time < bornAt(who)) continue;
    const stopped = m.time >= stopAt(who);
    // They come out of their own door, then find their place among the others.
    const shift = back ? lerp(offset, 0, ease((t - walkEnd(p)) / 0.9)) : offset;
    const x = X(at) + shift;
    if (Math.abs(x) > hw + 160) continue;
    const y = lerp(roadTop + 18, lerp(roadTop + 26, roadTop + roadH - 14, near), settle);
    const pose = !stopped ? 'walk' : who.ended ? 'wave' : 'sit';
    // Those who are gone stay on the road, waving, in a light of their own.
    const gone = who.ended && stopped ? clamp01((m.time - stopAt(who)) / 1.2) : 0;
    const b: Body = { age, pose, phase, t: t + who.hue, coat: colourOf(who), look: lookOf(who.id), shade: gone ? (c) => blend(shade(c), '#fff3b8', gone * 0.5) : shade };
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(15,16,40,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34 * size * 0.8, 7 * size * 0.8, 0, 0, TAU);
    ctx.fill();
    if (gone > 0) {
      const halo = ctx.createRadialGradient(0, -60 * size, 0, 0, -60 * size, 110 * size);
      halo.addColorStop(0, clear('#fff3b8', 0.75 * gone));
      halo.addColorStop(1, clear('#fff3b8', 0));
      ctx.fillStyle = halo;
      ctx.fillRect(-110 * size, -170 * size, 220 * size, 220 * size);
    }
    if (pose === 'sit') box(ctx, -15 * size, -22 * size, 30 * size, 22 * size, 5 * size, shade('#a9a39b'));
    ctx.scale(size, size);
    // The cart's wheels roll by the way gone over the road.
    if (age < 1.15) cart(ctx, { ...b, phase: (at * YEAR_W + offset) / (7 * size) });
    else body(ctx, b);
    ctx.restore();
    const head = y - heightAt(age) * 100 * size * (pose === 'sit' ? 0.8 : 1);
    heads.set(who.id, [x, head]);
    const speaking = m.line && (m.line.id === who.id || m.line.with.includes(who.id));
    const fresh = clamp01(3.4 - (m.time - bornAt(who)));
    const led = !stopped && who.id === lead;
    // Where there is room, everyone keeps their name on.
    const plain = tall ? 0 : 0.72;
    if (speaking || fresh > 0 || stopped || led || plain) {
      const text = led ? walkingTag(who.short, who.id, age, m.line) : stopped ? `${who.short} ${who.ended ? `${who.upTo}歳まで` : `${who.upTo}歳・つづく`}` : who.short;
      tags.push({ who, x, y: head - small * 1.35, text, a: speaking || stopped || led ? 1 : Math.max(plain, fresh), led });
    }
  }
  // A meeting: a thread between two of them.
  if (m.line?.with.length) {
    const from = heads.get(m.line.id);
    const k = ease((m.lineAge - 0.2) / 1.2) * clamp01((m.lineFor - m.lineAge) / 0.6);
    for (const id of m.line.with) {
      const to = heads.get(id);
      if (!from || !to || k <= 0) continue;
      const top = Math.min(from[1], to[1]) - 130;
      ctx.strokeStyle = '#ffe500';
      ctx.lineWidth = 9;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = (i / 40) * k;
        const x = (1 - u) ** 2 * from[0] + 2 * u * (1 - u) * ((from[0] + to[0]) / 2) + u * u * to[0];
        const y = (1 - u) ** 2 * (from[1] - 6) + 2 * u * (1 - u) * top + u * u * (to[1] - 6);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }
  // Name tags, kept off each other.
  const placed: { x: number; y: number; w: number }[] = [];
  const tagH = small * 1.6;
  for (const tag of tags.toSorted((a, b) => Number(b.led) - Number(a.led) || b.y - a.y)) {
    const size = tag.led ? small * 1.3 : small;
    const th = size * 1.6;
    ctx.font = `800 ${size}px ${font}`;
    const tw = ctx.measureText(tag.text).width + size * 1.2;
    if (Math.abs(tag.x) > hw + 40) continue;
    const x = Math.min(hw - tw / 2 - 10, Math.max(tw / 2 + 10 - hw, tag.x));
    let y = tag.y;
    for (let tries = 0; tries < 8 && placed.some((o) => Math.abs(o.x - x) < (o.w + tw) / 2 + 6 && Math.abs(o.y - y) < tagH + 4); tries++) y -= tagH * 0.5;
    placed.push({ x, y, w: tw });
    ctx.globalAlpha = tag.a;
    if (tag.led) {
      // The one to follow: a yellow flag that points down at them.
      ctx.fillStyle = '#ffe500';
      ctx.beginPath();
      ctx.moveTo(x - size * 0.45, y + th * 0.4);
      ctx.lineTo(x + size * 0.45, y + th * 0.4);
      ctx.lineTo(x, y + th * 0.85);
      ctx.fill();
    }
    box(ctx, x - tw / 2, y - th / 2, tw, th, th / 2, tag.led ? '#ffe500' : oklch(0.45, 0.16, tag.who.hue));
    word(tag.text, x, y + size * 0.05, size, tag.led ? '#0f1014' : '#ffffff');
  }
  ctx.globalAlpha = 1;
  if (m.phase === 'title' || m.phase === 'end') {
    const a = m.phase === 'title' ? 1 - ease((t - 2.2) / 0.8) : ease((t - backEnd(p) - 0.2) / 1.2);
    const [r, gg, b] = rgb('#0f1014');
    ctx.fillStyle = `rgba(${r},${gg},${b},${0.72 * a})`;
    ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
  }
  return m;
}

/** The year on the counter. */
export const shownYear = (p: Parade, m: Moment) => Math.min(p.to, Math.floor(m.at + (m.phase === 'back' ? 0 : 0.001)));
