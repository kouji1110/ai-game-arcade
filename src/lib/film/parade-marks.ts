/**
 * What stands behind the road in 「みんなの一生、早送り」: one thing from someone's life, at the year
 * it comes up in what is written. `word` is in that year's lines (tests check it), so the picture
 * never says something the life does not.
 */
import { clear, type Pt } from './engine';
import { blend } from './figures';
import type { Mark, Walker } from './parade';
import { box, dot, line, type Ctx } from './shapes';

export type MarkKind = keyof typeof DRAW;
export interface MarkPlan {
  id: string;
  age: number;
  kind: MarkKind;
  label: string;
  word: string;
}

export const MARKS: readonly MarkPlan[] = [
  { id: 'lucia-berti', age: 1, kind: 'gondola', label: '川の運搬橋', word: '運搬橋' },
  { id: 'hanna-kowalska', age: 2, kind: 'tram', label: '路面電車の工場', word: '路面電車' },
  { id: 'iwanaga-teruyo', age: 0, kind: 'lighthouse', label: '灯島の灯台', word: '灯台' },
  { id: 'olafur-bjarnason', age: 22, kind: 'fissure', label: '町のすぐ東の噴火', word: '地面が裂け' },
  { id: 'hanna-kowalska', age: 21, kind: 'crane', label: '造船所のクレーン', word: 'クレーン' },
  { id: 'mitsuhashi-yoko', age: 0, kind: 'furnace', label: '八幡の製鉄所', word: '製鉄所' },
  { id: 'sevim-arslan', age: 12, kind: 'strait', label: '海峡のはじめての橋', word: 'ボスポラス海峡' },
  { id: 'aminata-diallo', age: 19, kind: 'mast', label: 'ダカールのラジオ局', word: 'ラジオ局' },
  { id: 'mitsuhashi-yoko', age: 22, kind: 'rocket', label: '高炉の横のロケット', word: 'ロケット' },
  { id: 'lucia-berti', age: 60, kind: 'gondolaStill', label: '動かなくなった運搬橋', word: '運搬橋のゴンドラは、もう動いていない' },
  { id: 'lucia-berti', age: 83, kind: 'gondola', label: 'また動きだした運搬橋', word: '運搬橋のゴンドラが、57年ぶりに' },
  { id: 'gilson-amaral', age: 18, kind: 'cars', label: '中古車の店', word: '中古車の店' },
  { id: 'marisol-cruz', age: 16, kind: 'scaffold', label: '作り直す教会の塔', word: '塔の作り直し' },
  { id: 'park-minjun', age: 25, kind: 'dredger', label: '海の底を掘る船', word: 'しゅんせつ' },
  { id: 'nguyen-thi-thu', age: 1, kind: 'eyeBoat', label: '目のある、父の舟', word: '舟の目' },
  { id: 'ravi-menon', age: 22, kind: 'freighter', label: '初めて乗る貨物船', word: 'ばら積み船' },
  { id: 'toma-kautu', age: 8, kind: 'palms', label: '祖父の島', word: '祖父の島' },
  { id: 'toma-kautu', age: 15, kind: 'hillHouse', label: '坂の途中の家', word: '坂の途中' },
  { id: 'toribio-condori', age: 2, kind: 'busBoat', label: 'バスをのせて渡す船', word: 'バスを一台ずつのせて' },
];

/** Least distance between two things, in years: their pictures and signs must not run together. */
export const MARK_GAP = 1.6;

/** The things of these people, in order along the road; one that would overlap moves a little later. */
export function planMarks(walkers: readonly Walker[], plans: readonly MarkPlan[] = MARKS): Mark[] {
  const out: Mark[] = [];
  const known = plans.flatMap(({ id, age, kind, label }) => {
    const who = walkers.find((w) => w.id === id);
    return who && age <= who.upTo ? [{ id, hue: who.hue, age, at: who.born + age + 0.55, kind, label }] : [];
  });
  for (const mark of known.toSorted((a, b) => a.at - b.at || a.id.localeCompare(b.id))) {
    out.push({ ...mark, at: Math.max(mark.at, (out.at(-1)?.at ?? -Infinity) + MARK_GAP) });
  }
  return out;
}

export interface MarkLight {
  t: number;
  /** 0 by day, 1 by night. */
  night: number;
  shade: (c: string) => string;
  /** The person's own colour. */
  colour: string;
}
type Draw = (ctx: Ctx, l: MarkLight) => number;

function shape(ctx: Ctx, pts: readonly Pt[], fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** A strip of water for things that float, with a few moving lights. */
function water(ctx: Ctx, half: number, { t, shade }: MarkLight) {
  box(ctx, -half, -22, half * 2, 34, 17, shade('#4b93b8'));
  for (let i = 0; i < 5; i++) {
    const x = -half + 30 + ((i * (half * 2 - 60)) / 5 + ((t * 9) % 40));
    line(ctx, [[x, -10 + (i % 2) * 10], [x + 26, -10 + (i % 2) * 10]], 3.5, shade('#a8d6e6'));
  }
}

function smoke(ctx: Ctx, x: number, y: number, l: MarkLight) {
  for (let i = 0; i < 5; i++) {
    const k = (l.t * 0.16 + i / 5) % 1;
    ctx.globalAlpha = 0.6 * (1 - k) * Math.min(1, k * 6);
    dot(ctx, x + k * 70, y - k * 90, 12 + k * 26, l.shade('#f4f1ec'));
  }
  ctx.globalAlpha = 1;
}

/** The bridge that carries people over the river in a hanging car. */
const gondola = (moving: boolean): Draw => (ctx, l) => {
  const iron = l.shade(moving ? '#3d4657' : '#7c7f88');
  const pale = l.shade(moving ? '#6b7690' : '#a5a7ad');
  water(ctx, 200, l);
  for (const side of [-1, 1]) {
    const x = side * 150;
    for (const d of [-17, 17]) line(ctx, [[x + d, 0], [x + d * 0.7, -330]], 9, iron);
    for (let y = 0; y < 320; y += 53) line(ctx, [[x - 16, -y], [x + 14, -y - 53]], 4, pale);
  }
  for (const y of [-330, -292]) line(ctx, [[-186, y], [186, y]], 9, iron);
  for (let x = -180; x < 180; x += 36) line(ctx, [[x, -294], [x + 18, -328], [x + 36, -294]], 4, pale);
  const x = moving ? Math.sin(l.t * 0.55) * 100 : -96;
  for (const d of [-26, 26]) line(ctx, [[x + d * 0.6, -292], [x + d, -84]], 3.5, iron);
  box(ctx, x - 38, -88, 76, 46, 6, moving ? l.shade(l.colour) : pale);
  for (const d of [-25, -3, 19]) box(ctx, x + d - 5, -78, 15, 18, 2, l.shade(moving ? '#ffe9a0' : '#84868d'));
  return 342;
};

const crane = (ctx: Ctx, l: MarkLight) => {
  const c = l.shade(l.colour);
  const dark = blend(c, '#0b0c18', 0.35);
  water(ctx, 190, l);
  // The hull it is working on.
  shape(ctx, [[-60, -96], [186, -96], [160, -14], [-40, -14]], l.shade('#7a3f3a'));
  box(ctx, -60, -104, 246, 14, 3, l.shade('#d9dce2'));
  for (const x of [-150, -92]) line(ctx, [[x, 0], [-121 + (x + 121) * 0.5, -250]], 11, c);
  for (let y = 0; y < 240; y += 60) line(ctx, [[-148 + y * 0.055, -y], [-98 - y * 0.03, -y - 58]], 5, dark);
  line(ctx, [[-196, -270], [170, -330]], 12, c);
  line(ctx, [[-121, -250], [-108, -372], [170, -330]], 5, dark);
  line(ctx, [[-108, -372], [-196, -270]], 5, dark);
  box(ctx, -212, -282, 44, 40, 4, dark);
  box(ctx, -146, -284, 50, 40, 6, c);
  box(ctx, -118, -276, 18, 18, 3, l.shade('#ffe9a0'));
  const x = 70 + Math.sin(l.t * 0.4) * 55;
  const top = -270 - (x + 196) * 0.164;
  const y = -168 + Math.sin(l.t * 0.7) * 22;
  line(ctx, [[x, top], [x, y]], 3, dark);
  box(ctx, x - 30, y, 60, 12, 2, l.shade('#5b606e'));
  return 384;
};

const tower = (ctx: Ctx, l: MarkLight, broken: boolean) => {
  const stone = l.shade('#e6c79a');
  const top = broken ? -225 : -300;
  box(ctx, -150, -96, 210, 98, 4, l.shade('#d9b483'));
  box(ctx, 8, top, 92, -top + 2, 3, stone);
  for (const y of [-205, -130]) box(ctx, 38, y, 32, 44, 16, l.shade('#6d4e3c'));
  box(ctx, -78, -62, 38, 64, 19, l.shade('#6d4e3c'));
  shape(ctx, [[8, top + 2], [8, top - 18], [30, top - 4], [48, top - 26], [70, top - 2], [100, top - 12], [100, top + 2]], stone);
};

const DRAW = {
  gondola: gondola(true),
  gondolaStill: gondola(false),
  tram: (ctx, l) => {
    const c = l.shade(l.colour);
    const wall = l.shade('#b5674d');
    box(ctx, -170, -170, 340, 172, 4, wall);
    for (let i = 0; i < 4; i++) shape(ctx, [[-170 + i * 85, -168], [-170 + i * 85, -236], [-85 + i * 85, -168]], blend(wall, '#0b0c18', 0.22));
    for (let i = 0; i < 4; i++) shape(ctx, [[-164 + i * 85, -174], [-164 + i * 85, -222], [-104 + i * 85, -174]], l.shade('#cfe3ea'));
    box(ctx, -110, -130, 220, 132, 4, l.shade('#3a2f33'));
    line(ctx, [[-230, 0], [230, 0]], 5, l.shade('#4a4d58'));
    // The tram comes out of the shed and goes back in.
    const x = 60 + Math.sin(l.t * 0.35) * 70;
    line(ctx, [[x, -100], [x + 16, -122], [x - 6, -138]], 4, l.shade('#2b2e42'));
    box(ctx, x - 92, -102, 184, 88, 12, c);
    box(ctx, x - 92, -48, 184, 10, 2, l.shade('#fbf1dc'));
    for (let i = 0; i < 5; i++) box(ctx, x - 80 + i * 33, -90, 26, 32, 4, l.shade('#ffe9a0'));
    for (const d of [-56, -28, 28, 56]) dot(ctx, x + d, -10, 11, l.shade('#2b2e42'));
    return 244;
  },
  lighthouse: (ctx, l) => {
    const white = l.shade('#ffffff');
    shape(ctx, [[-190, 10], [-140, -34], [-60, -66], [70, -60], [150, -26], [200, 10]], l.shade('#6f7a70'));
    box(ctx, 52, -108, 84, 56, 4, white);
    shape(ctx, [[42, -106], [94, -140], [146, -106]], l.shade('#8d5a48'));
    // The beam goes round: long when it points sideways.
    const turn = Math.cos(l.t * 0.9);
    const reach = 420 * turn;
    const glow = ctx.createLinearGradient(-10, 0, -10 + reach, 0);
    glow.addColorStop(0, clear('#fff3b8', 0.85));
    glow.addColorStop(1, clear('#fff3b8', 0));
    if (Math.abs(turn) > 0.08) shape(ctx, [[-10, -326], [-10 + reach, -326 - 52 * Math.abs(turn)], [-10 + reach, -326 + 52 * Math.abs(turn)], [-10, -318]], glow);
    shape(ctx, [[-52, -60], [-36, -300], [16, -300], [32, -60]], white);
    shape(ctx, [[-43, -190], [-39.5, -245], [19.5, -245], [23, -190]], l.shade(l.colour));
    box(ctx, -46, -308, 72, 12, 3, l.shade('#3d4657'));
    box(ctx, -30, -344, 40, 38, 3, l.shade('#ffe9a0'));
    shape(ctx, [[-38, -342], [-10, -372], [18, -342]], l.shade('#3d4657'));
    dot(ctx, -10, -324, 11, '#fff8d2');
    return 380;
  },
  /** Fire in a row behind the last houses of the town. */
  fissure: (ctx, l) => {
    shape(ctx, [[-210, 10], [-150, -50], [-40, -92], [90, -84], [170, -40], [215, 10]], l.shade('#3a3338'));
    const glow = ctx.createRadialGradient(20, -120, 10, 20, -120, 230);
    glow.addColorStop(0, clear('#ff8a3c', 0.7));
    glow.addColorStop(1, clear('#ff8a3c', 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-210, -350, 460, 460);
    [-88, -44, 0, 46, 92].forEach((x, i) => {
      const h = 110 + [30, 84, 130, 96, 40][i] + Math.sin(l.t * 5 + i * 1.9) * 16;
      const foot = -72 - [0, 14, 20, 16, 6][i];
      const sway = Math.sin(l.t * 3 + i) * 6;
      shape(ctx, [[x - 20, foot], [x - 11, foot - h * 0.55], [x + sway, foot - h], [x + 11, foot - h * 0.5], [x + 20, foot]], '#f0592b');
      shape(ctx, [[x - 10, foot], [x + sway * 0.5, foot - h * 0.62], [x + 10, foot]], '#ffd45c');
      for (let k = 0; k < 2; k++) {
        const up = (l.t * 0.55 + i * 0.23 + k * 0.5) % 1;
        dot(ctx, x + (i - 2) * 26 * up + sway, foot - h * 0.8 - 90 * up + 130 * up * up, 4.5, clear('#ffb347', 1 - up));
      }
    });
    smoke(ctx, 40, -290, l);
    [[-170, 0], [-112, 1], [118, 2], [172, 3]].forEach(([x, i]) => {
      box(ctx, x - 24, -44, 48, 50, 3, l.shade(i % 2 ? '#ffffff' : l.colour));
      shape(ctx, [[x - 30, -42], [x, -72], [x + 30, -42]], l.shade('#a8463a'));
      box(ctx, x - 7, -30, 14, 14, 2, '#ffe9a0');
    });
    return 400;
  },
  crane: (ctx, l) => crane(ctx, l),
  furnace: (ctx, l) => {
    const iron = l.shade('#70504a');
    const dark = blend(iron, '#0b0c18', 0.35);
    for (const [x, h] of [[-160, 300], [-112, 330], [150, 280]] as const) {
      smoke(ctx, x, -h, l);
      box(ctx, x - 12, -h, 24, h + 2, 2, l.shade('#c9b6a8'));
      box(ctx, x - 12, -h + 14, 24, 20, 0, l.shade(l.colour));
    }
    shape(ctx, [[-66, 2], [-54, -110], [-38, -230], [38, -230], [54, -110], [66, 2]], iron);
    for (const y of [-60, -110, -170]) line(ctx, [[-58, y], [58, y]], 6, dark);
    line(ctx, [[-22, -230], [-22, -296], [84, -296], [112, -60]], 15, dark);
    line(ctx, [[-120, -4], [-20, -230]], 10, dark);
    box(ctx, 66, -74, 72, 76, 3, dark);
    // Hot iron at the foot of it.
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(l.t * 3);
    box(ctx, -26, -34, 52, 36, 6, '#ff9d3c');
    box(ctx, -14, -24, 28, 26, 5, '#ffe98a');
    ctx.globalAlpha = 1;
    return 340;
  },
  strait: (ctx, l) => {
    const c = l.shade('#5f6b7e');
    water(ctx, 260, l);
    line(ctx, [[-300, -104], [300, -104]], 12, c);
    const cable = (x: number) => -104 - 14 - ((x / 150) ** 2) * 176;
    for (let x = -132; x <= 132; x += 24) line(ctx, [[x, -104], [x, cable(x)]], 2.5, c);
    line(ctx, Array.from({ length: 31 }, (_, i): Pt => [-150 + i * 10, cable(-150 + i * 10)]), 6, c);
    for (const s of [-1, 1]) {
      line(ctx, [[s * 150, -294], [s * 300, -106]], 6, c);
      for (const d of [-13, 13]) line(ctx, [[s * 150 + d, -4], [s * 150 + d * 0.8, -298]], 9, c);
      for (const y of [-180, -240, -294]) line(ctx, [[s * 150 - 12, y], [s * 150 + 12, y]], 7, c);
    }
    // People crossing it on foot, the week it opened.
    for (let i = 0; i < 15; i++) {
      const x = -280 + ((i * 38 + l.t * 11) % 560);
      box(ctx, x - 4, -128, 8, 18, 4, l.shade(i % 4 === 0 ? l.colour : ['#f3e4c6', '#d8593f', '#3d4657'][i % 3]));
      dot(ctx, x, -132, 5, l.shade('#dfa67c'));
    }
    return 306;
  },
  mast: (ctx, l) => {
    const c = l.shade('#d8593f');
    const white = l.shade('#ffffff');
    box(ctx, -150, -110, 170, 112, 5, l.shade('#f0d9ae'));
    box(ctx, -160, -120, 190, 16, 3, l.shade(l.colour));
    for (const x of [-132, -92, -52]) box(ctx, x, -84, 26, 30, 3, l.shade('#ffe9a0'));
    box(ctx, -12, -70, 24, 72, 3, l.shade('#3a3d48'));
    for (let i = 0; i < 6; i++) {
      const [a, b] = [34 - i * 5, 34 - (i + 1) * 5];
      const y = -i * 56;
      const tone = i % 2 ? white : c;
      line(ctx, [[90 - a, y], [90 - b, y - 56]], 7, tone);
      line(ctx, [[90 + a, y], [90 + b, y - 56]], 7, tone);
      line(ctx, [[90 - a, y], [90 + b, y - 56]], 4, tone);
    }
    line(ctx, [[90, -334], [90, -372]], 6, c);
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      const k = (l.t * 0.45 + i / 3) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#ffe500';
      for (const s of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(90, -372, 16 + k * 90, s - 0.7, s + 0.7);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    return 396;
  },
  rocket: (ctx, l) => {
    const white = l.shade('#ffffff');
    // The old furnace still stands beside it.
    const iron = l.shade('#8f7a72');
    shape(ctx, [[-170, 2], [-158, -110], [-146, -190], [-94, -190], [-82, -110], [-70, 2]], iron);
    line(ctx, [[-132, -190], [-132, -236], [-60, -236], [-44, -40]], 11, blend(iron, '#0b0c18', 0.25));
    line(ctx, [[-2, 0], [-2, -270]], 10, l.shade('#d8593f'));
    for (let y = -40; y > -260; y -= 54) line(ctx, [[-2, y], [40, y]], 5, l.shade('#d8593f'));
    shape(ctx, [[30, -70], [2, -6], [42, -20]], l.shade(l.colour));
    shape(ctx, [[118, -70], [146, -6], [106, -20]], l.shade(l.colour));
    box(ctx, 34, -262, 80, 246, 10, white);
    ctx.fillStyle = l.shade(l.colour);
    ctx.beginPath();
    ctx.moveTo(34, -254);
    ctx.quadraticCurveTo(42, -326, 74, -356);
    ctx.quadraticCurveTo(106, -326, 114, -254);
    ctx.fill();
    dot(ctx, 74, -206, 19, l.shade('#3d4657'));
    dot(ctx, 74, -206, 13, l.shade('#a8d6e6'));
    box(ctx, 34, -120, 80, 14, 0, l.shade('#3d4657'));
    // Lights strung over the park.
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      dot(ctx, 114 + u * 90, -230 + u * 226 - Math.sin(u * Math.PI) * -26, 6, Math.floor(l.t * 2 + i) % 2 ? '#ffe500' : white);
    }
    return 364;
  },
  cars: (ctx, l) => {
    const post = l.shade('#5b606e');
    box(ctx, -190, -128, 130, 130, 5, l.shade('#f3e4c6'));
    box(ctx, -200, -142, 150, 22, 4, l.shade(l.colour));
    box(ctx, -176, -96, 60, 60, 3, l.shade('#cfe3ea'));
    for (const x of [-60, 200]) line(ctx, [[x, 0], [x, -236]], 7, post);
    const sag = (u: number) => -232 + Math.sin(u * Math.PI) * 34;
    line(ctx, Array.from({ length: 14 }, (_, i): Pt => [-60 + i * 20, sag(i / 13)]), 3, post);
    for (let i = 0; i < 12; i++) {
      const x = -48 + i * 20;
      const y = sag((i + 0.6) / 13);
      shape(ctx, [[x, y], [x + 15, y], [x + 7 + Math.sin(l.t * 4 + i) * 5, y + 26]], l.shade(['#ffe500', l.colour, '#ffffff'][i % 3]));
    }
    for (const [x, c] of [[-30, '#ffffff'], [104, '#4b7fa8']] as const) {
      const tone = l.shade(c);
      shape(ctx, [[x + 14, -46], [x + 30, -78], [x + 82, -78], [x + 100, -46]], tone);
      shape(ctx, [[x + 24, -48], [x + 35, -70], [x + 53, -70], [x + 53, -48]], l.shade('#3d4657'));
      shape(ctx, [[x + 59, -48], [x + 59, -70], [x + 78, -70], [x + 90, -48]], l.shade('#3d4657'));
      box(ctx, x - 4, -50, 124, 34, 9, tone);
      for (const d of [24, 92]) dot(ctx, x + d, -14, 14, l.shade('#23242e'));
    }
    return 246;
  },
  scaffold: (ctx, l) => {
    tower(ctx, l, true);
    const pole = l.shade('#8d6a45');
    for (const x of [-8, 54, 116]) line(ctx, [[x, 0], [x, -322]], 6, pole);
    for (const y of [-80, -160, -240, -312]) line(ctx, [[-18, y], [126, y]], 6, pole);
    for (const y of [0, -80, -160, -240]) line(ctx, [[-8, y], [54, y - 78]], 3.5, pole);
    // A stone goes up.
    const y = -40 - ((l.t * 26) % 200);
    line(ctx, [[142, -330], [142, y]], 3, l.shade('#3d4657'));
    line(ctx, [[104, -318], [146, -332]], 6, pole);
    box(ctx, 126, y, 32, 24, 3, l.shade('#e6c79a'));
    for (const [x, top] of [[24, -240], [88, -312]] as const) {
      box(ctx, x - 8, top - 30, 16, 28, 6, l.shade(l.colour));
      dot(ctx, x, top - 37, 8, l.shade('#c98a5e'));
      dot(ctx, x, top - 42, 8, l.shade('#ffe500'));
    }
    return 366;
  },
  dredger: (ctx, l) => {
    const c = l.shade(l.colour);
    const dark = l.shade('#3d4657');
    water(ctx, 230, l);
    const y = Math.sin(l.t * 1.2) * 3;
    shape(ctx, [[-190, -74 + y], [190, -74 + y], [166, -8 + y], [-170, -8 + y]], c);
    box(ctx, -190, -82 + y, 380, 12, 3, l.shade('#ffffff'));
    box(ctx, -160, -178 + y, 96, 98, 5, l.shade('#ffffff'));
    for (const d of [-148, -118, -88]) box(ctx, d, -160 + y, 20, 22, 3, dark);
    box(ctx, -132, -226 + y, 30, 50, 3, l.shade('#ffe500'));
    // The arm goes down, bites the sea floor and comes up.
    const k = (Math.sin(l.t * 0.8) + 1) / 2;
    const tip: Pt = [176, -190 + k * 130];
    line(ctx, [[20, -80 + y], [84, -266 + y], tip], 15, l.shade('#ffe500'));
    line(ctx, [[20, -80 + y], [84, -266 + y]], 5, dark);
    line(ctx, [tip, [tip[0], tip[1] + 34]], 4, dark);
    shape(ctx, [[tip[0] - 28, tip[1] + 32], [tip[0] + 28, tip[1] + 32], [tip[0] + 16, tip[1] + 66], [tip[0] - 16, tip[1] + 66]], dark);
    return 284;
  },
  eyeBoat: (ctx, l) => {
    water(ctx, 230, l);
    ctx.save();
    ctx.translate(0, Math.sin(l.t * 1.3) * 5);
    ctx.rotate(Math.sin(l.t * 0.9) * 0.025);
    const blue = l.shade('#2f6fa3');
    ctx.fillStyle = blue;
    ctx.beginPath();
    ctx.moveTo(-190, -96);
    ctx.quadraticCurveTo(0, -46, 206, -156);
    ctx.quadraticCurveTo(168, -10, 90, -8);
    ctx.lineTo(-140, -8);
    ctx.quadraticCurveTo(-180, -40, -190, -96);
    ctx.fill();
    line(ctx, [[-186, -88], [-90, -70], [20, -72], [120, -106], [200, -148]], 10, l.shade(l.colour));
    // The eye that finds the way home.
    ctx.fillStyle = l.shade('#ffffff');
    ctx.beginPath();
    ctx.ellipse(120, -62, 38, 21, -0.36, 0, Math.PI * 2);
    ctx.fill();
    dot(ctx, 125 + Math.sin(l.t * 0.8) * 5, -64, 13, l.shade('#15161c'));
    dot(ctx, 129, -69, 4, '#ffffff');
    line(ctx, [[-120, -66], [-120, -170], [-10, -170], [-10, -66]], 6, l.shade('#6a4d3c'));
    ctx.fillStyle = l.shade('#d9b483');
    ctx.beginPath();
    ctx.moveTo(-142, -166);
    ctx.quadraticCurveTo(-65, -226, 12, -166);
    ctx.fill();
    ctx.restore();
    return 212;
  },
  freighter: (ctx, l) => {
    const dark = l.shade('#3d4657');
    water(ctx, 290, l);
    const y = Math.sin(l.t * 0.8) * 3;
    shape(ctx, [[-260, -112 + y], [270, -112 + y], [232, -10 + y], [-240, -10 + y]], l.shade(l.colour));
    shape(ctx, [[-248, -46 + y], [246, -46 + y], [232, -10 + y], [-240, -10 + y]], l.shade('#7a3f3a'));
    box(ctx, -238, -262 + y, 92, 152, 5, l.shade('#ffffff'));
    box(ctx, -250, -248 + y, 116, 20, 3, dark);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) box(ctx, -226 + i * 26, -212 + r * 32 + y, 14, 14, 3, l.shade(l.night > 0.2 ? '#ffe9a0' : '#8fb3c4'));
    box(ctx, -212, -314 + y, 38, 54, 3, dark);
    smoke(ctx, -193, -314 + y, l);
    for (const x of [-116, -8, 100]) box(ctx, x, -130 + y, 88, 20, 3, l.shade('#d3b45f'));
    for (const x of [-20, 88, 206]) {
      line(ctx, [[x, -112 + y], [x, -232 + y]], 9, l.shade('#ffe9a0'));
      if (x < 200) line(ctx, [[x, -150 + y], [x + 66, -216 + y]], 6, l.shade('#ffe9a0'));
    }
    return 330;
  },
  palms: (ctx, l) => {
    water(ctx, 270, l);
    ctx.fillStyle = l.shade('#f6e7bf');
    ctx.beginPath();
    ctx.ellipse(0, -14, 200, 26, 0, Math.PI, 0);
    ctx.fill();
    box(ctx, -60, -74, 78, 38, 3, l.shade('#d9b483'));
    shape(ctx, [[-78, -70], [-46, -128], [6, -128], [36, -70]], l.shade('#9a7746'));
    for (const [x, h, lean] of [[-128, 250, -26], [74, 300, 34], [130, 210, 40]] as const) {
      const sway = Math.sin(l.t * 0.9 + x) * 7;
      const top: Pt = [x + lean + sway, -h];
      line(ctx, [[x, -28], [x + lean * 0.35, -h * 0.55], top], 12, l.shade('#8d6a45'));
      for (const [dx, dy] of [[-86, 26], [-70, -22], [-22, -46], [32, -42], [76, -12], [82, 36]] as const) {
        ctx.fillStyle = l.shade(dy < 0 ? '#4fa05a' : '#3d8a52');
        ctx.beginPath();
        ctx.moveTo(...top);
        ctx.quadraticCurveTo(top[0] + dx * 0.55, top[1] + dy - 34, top[0] + dx, top[1] + dy + sway * 0.5);
        ctx.quadraticCurveTo(top[0] + dx * 0.5, top[1] + dy * 0.5 - 4, ...top);
        ctx.fill();
      }
      for (const d of [-8, 7]) dot(ctx, top[0] + d, top[1] + 9, 9, l.shade('#6a4d3c'));
    }
    // Grandfather's boat, pulled up on the sand.
    shape(ctx, [[150, -42], [236, -46], [218, -20], [166, -20]], l.shade(l.colour));
    return 356;
  },
  busBoat: (ctx, l) => {
    // A lake high in the mountains: snow behind, and a flat wooden boat that carries one bus.
    const rock = l.shade('#6d7487');
    shape(ctx, [[-300, -14], [-196, -196], [-150, -140], [-40, -286], [70, -150], [130, -214], [300, -14]], rock);
    for (const [x, y, w] of [[-196, -196, 30], [-40, -286, 46], [130, -214, 34]] as const) {
      shape(ctx, [[x, y], [x - w * 0.62, y + w * 1.05], [x - w * 0.2, y + w * 0.8], [x + w * 0.1, y + w * 1.25], [x + w * 0.4, y + w * 0.75], [x + w * 0.72, y + w * 0.9]], l.shade('#ffffff'));
    }
    water(ctx, 270, l);
    ctx.save();
    ctx.translate(Math.sin(l.t * 0.35) * 46, Math.sin(l.t * 1.2) * 3);
    ctx.rotate(Math.sin(l.t * 0.8) * 0.018);
    shape(ctx, [[-168, -52], [176, -52], [138, -12], [-142, -12]], l.shade('#9a7746'));
    for (const y of [-41, -27]) line(ctx, [[-150, y], [154, y]], 3, l.shade('#6a4d3c'));
    const c = l.shade(l.colour);
    box(ctx, -116, -158, 226, 96, 12, c);
    box(ctx, -116, -96, 226, 11, 2, l.shade('#fbf1dc'));
    for (let i = 0; i < 5; i++) box(ctx, -104 + i * 42, -146, 34, 36, 4, l.shade(l.night > 0.2 ? '#ffe9a0' : '#cfe3ea'));
    // Bundles on the roof, and the driver, who goes on steering.
    for (const [x, w] of [[-92, 48], [-38, 34], [2, 52]] as const) box(ctx, x, -176, w, 20, 6, l.shade('#d3b45f'));
    dot(ctx, 81, -127, 9, l.shade('#3a2f33'));
    line(ctx, [[92 + Math.sin(l.t * 2) * 2, -120], [97 - Math.sin(l.t * 2) * 2, -110]], 4, l.shade('#3a2f33'));
    for (const x of [-72, 64]) dot(ctx, x, -60, 16, l.shade('#2b2e42'));
    ctx.restore();
    return 292;
  },
  hillHouse: (ctx, l) => {
    const green = l.shade('#6fae62');
    ctx.fillStyle = green;
    ctx.beginPath();
    ctx.moveTo(-300, 14);
    ctx.quadraticCurveTo(-60, -20, 90, -170);
    ctx.quadraticCurveTo(190, -250, 300, 14);
    ctx.fill();
    line(ctx, [[-250, 6], [-90, -28], [10, -98], [70, -150]], 16, l.shade('#d8d5ce'));
    const house = (x: number, y: number, s: number, c: string, lit: boolean) => {
      box(ctx, x - 44 * s, y - 62 * s, 88 * s, 80 * s, 3, l.shade('#f7f2e8'));
      shape(ctx, [[x - 56 * s, y - 58 * s], [x, y - 104 * s], [x + 56 * s, y - 58 * s]], l.shade(c));
      for (const d of [-28, 6]) box(ctx, x + d * s, y - 44 * s, 22 * s, 24 * s, 2, lit ? '#ffe9a0' : l.shade('#8fb3c4'));
    };
    house(150, -168, 0.7, '#8c929c', false);
    house(-176, -14, 0.75, '#8c929c', false);
    house(-14, -92, 1.25, l.colour, true);
    return 270;
  },
} satisfies Record<string, Draw>;

/** Low things are drawn larger, or the people walking past would hide them. */
const SIZE: Partial<Record<MarkKind, number>> = { eyeBoat: 1.45, tram: 1.2, cars: 1.2, dredger: 1.15, busBoat: 1.15 };

/** Draws one with its foot at (0,0) and says how high it is. */
export function drawMark(ctx: Ctx, kind: MarkKind, light: MarkLight): number {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const size = SIZE[kind] ?? 1;
  ctx.scale(size, size);
  return DRAW[kind](ctx, light) * size;
}
