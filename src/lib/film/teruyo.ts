import { clamp01, clear, ease, lerp, ramp, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { STRIDE, trip } from './gait';
import { box, disc, poly, type Ctx } from './kit';
import { CLOTH, DEEP, FLOOR, INK, LIGHT, LOOKS, MID, PHONE, PIER, POLE, ROD, SNOW, WALL, bag, bed, boot, dark, elder, far, flag, folded, futon, handset, house, lived, mourning, near, phone, place, rod, shed, ship, skyOf, who, type Look, type Yard } from './teruyo-props';

/**
 * 「照代の81年」: the camera never leaves the yard of the house on the island, and nobody says a word. The line of the film is the
 * rod for the washing, and on it hang as many futons as people sleep in the house. When she goes away the camera stays with those who
 * stay; between two years a night goes by, with the lighthouse and a lamp in every house that is still lived in.
 */
const BED = 272;
const DUSK = 1;

interface Scene {
  id: string;
  age?: number;
  dur: number;
  silent?: string;
  season: Yard['season'];
  /** Of the forty homes, how many: by the age when not given. */
  homes?: number;
  /** How the scene differs from the yard as it was at that age. */
  yard?: Partial<Yard>;
  /** The whole scene is at night. */
  night?: true;
  /** Before the washing, and in the yard, and inside the house. */
  back?: (ctx: Ctx, t: number, v: View) => void;
  play?: (ctx: Ctx, t: number, v: View) => void;
  inside?: (ctx: Ctx, t: number) => void;
}

const walk = (t: number, when: readonly [number, number], way: readonly [number, number], h = 290, stride: number = STRIDE.trousers) => ({ ...trip(t, when, way, h, stride), face: (way[1] < way[0] ? -1 : 1) as 1 | -1 });
const { ma: MA, pa: PA, gramp: GRAMP, her: HERS, guest: GUEST, he: HIS, other: OTHER } = CLOTH;
/** The futons that hang all through a scene, from the house outward. */
const hang = (ctx: Ctx, t: number, whose: readonly number[], from = 0) => whose.forEach((c, i) => futon(ctx, c, place(i + from), t));
/** Somebody comes along with a futon and hangs it at place `n`; before that it is over their arms. */
const carries = (ctx: Ctx, look: Look, n: number, t: number, arrive: number, from: number, set: number, extra: object = {}) => {
  const w = walk(t, [arrive - Math.abs(from - place(set) - 46) / 190, arrive], [from, place(set) + 46]);
  const up = ramp(t, arrive + 0.1, arrive + 0.8);
  futon(ctx, n, place(set), t, ramp(t, arrive + 0.4, arrive + 1.2));
  who(ctx, look, { ...w, y: BED, t, face: t > arrive ? -1 : w.face, near: [lerp(17, 14, up), lerp(-56, -108, up)], far: [lerp(18, 20, up), lerp(-54, -106, up)], hold: up < 0.6 ? () => folded(ctx, n, w.x + (t > arrive ? -1 : w.face) * 48, BED - 158 - up * 90, 0.95) : undefined, ...extra });
};
/** Indoors on the floor behind the open side. */
const IN = FLOOR + 2;
const calls = (ctx: Ctx, look: Look, t: number, from: number, extra: object = {}) =>
  who(ctx, look, { x: PHONE - 62, y: IN, h: 268, face: 1, t, near: [9, -88], call: true, hold: () => handset(ctx, PHONE - 40, IN - 238), sing: t > from && Math.sin(t * 9) > 0 ? 0.6 : 0, ...extra });

const wave = (t: number): Pt => [15, -96 + Math.sin(t * 7) * 6];

const scenes: readonly Scene[] = [
  {
    id: 'title', dur: 5, season: 'spring', homes: 38, night: true,
  },
  {
    id: 'born', age: 0, dur: 8.2, silent: '産婆が走って、間に合う。船で来た医者は、間に合わない', season: 'spring',
    back: (ctx, t) => ship(ctx, lerp(-640, PIER - 60, ease(clamp01((t - 0.2) / 3.4))), 62, 0.62, 1),
    play: (ctx, t) => {
      hang(ctx, t, [MA, PA, GRAMP]);
      const run = walk(t, [0.5, 2.3], [-260, 196], 290, STRIDE.dress);
      if (t < 2.4) who(ctx, LOOKS.midwife, { ...run, y: BED, t, lean: 0.16, near: [17, -52], far: [18, -50], hold: () => bag(ctx, run.x + 52, BED - 160, 0.8) });
      const doc = walk(t, [4.2, 6.4], [-420, 20]);
      const late = ramp(t, 6.6, 7.1);
      if (t > 4) who(ctx, LOOKS.doctor, { ...doc, y: BED + 18, t, lean: lerp(0.16, 0.02, late), near: [lerp(8, 11, late), lerp(-42, -40, late)], nod: late * 0.2, hold: () => bag(ctx, doc.x + 30, BED - 104, 0.86) });
    },
    inside: (ctx, t) => {
      // The one who was in time comes out with the child in her arms.
      if (t < 4.6) return;
      const w = walk(t, [4.8, 5.9], [420, 250], 268, STRIDE.dress);
      who(ctx, LOOKS.midwife, { ...w, y: IN, h: 268, t, baby: 'arms', near: [15, -52], far: [12, -50], nod: 0.14, smile: 0.8, face: -1 });
    },
  },
  {
    id: 'back', age: 4, dur: 7.4, silent: '祖父に負ぶわれて、島でいちばん高い山へ', season: 'spring',
    play: (ctx, t) => {
      hang(ctx, t, [MA, PA, GRAMP, HERS]);
      const w = walk(t, [1, 6.9], [150, -470], 292, 11);
      const y = BED - ramp(t, 4.4, 6.6) * 40;
      const up = Math.sin(w.walk * 2) * 3 * w.going;
      who(ctx, LOOKS.small, { x: w.x + 34, y: y - 92 + up, h: 168, face: -1, t, lying: true, cut: 'dress', near: [18, -74 + Math.sin(t * 3) * 6], far: [16, -62], smile: 0.8, nod: -0.12, lean: 0.12 });
      who(ctx, LOOKS.gramp, { ...w, y, h: 292, t, lean: 0.2, near: [-11, -44], far: [-9, -46], smile: 0.4 });
    },
    inside: (ctx, t) => who(ctx, LOOKS.ma, { x: 262, y: IN, h: 268, face: -1, t, near: t > 1.4 && t < 4.6 ? wave(t) : [8, -42], smile: 0.5 }),
  },
  {
    id: 'osaka', age: 8, dur: 8, silent: '同じ組の子が2人、家族ごと大阪へ移る', season: 'winter', homes: 36,
    back: (ctx, t) => ship(ctx, PIER - 60 - ease(clamp01((t - 6.6) / 3)) * 180, 62 + Math.sin(t) * 1.5, 0.62, -1),
    play: (ctx, t) => {
      hang(ctx, t, [MA, PA, GRAMP, HERS]);
      const go = (d: number, h: number) => walk(t, [1 + d * 0.32, 6.6 + d * 0.32], [70 + d * 56, -640 + d * 40], h, h < 220 ? 10 : STRIDE.trousers);
      const [a, b, c, d] = [go(0, 296), go(1.4, 170), go(2.5, 280), go(3.9, 190)];
      who(ctx, { ...LOOKS.pa, robe: INK }, { ...a, y: BED + 14, h: 296, t, lean: 0.12, near: [-10, -78], far: [-6, -76], hold: () => { box(ctx, a.x - 2, BED - 226, 74, 82, 16, INK); box(ctx, a.x + 3, BED - 221, 64, 72, 13, MID); rod(ctx, [a.x + 5, BED - 186], [a.x + 66, BED - 186], 6, INK); } });
      who(ctx, LOOKS.son, { ...b, y: BED + 16, h: 170, grown: 0.2, t, near: [9, -40] });
      who(ctx, { ...LOOKS.ma, robe: MID }, { ...c, y: BED + 14, h: 280, t, near: [10, -42], far: [16, -40], hold: () => bag(ctx, c.x - 32, BED - 106, 0.9) });
      // The last one looks back, and walks on backwards for a little.
      const turned = t > 3.2 && t < 5.2;
      who(ctx, { ...LOOKS.son, robe: DEEP }, { ...d, y: BED + 16, h: 190, grown: 0.3, t, face: turned ? 1 : -1, near: turned ? wave(t) : [8, -42] });
      who(ctx, LOOKS.girl, { x: 132, y: BED, h: 200, face: -1, t, near: t > 2.8 && t < 6 ? wave(t + 1) : [7, -42], nod: ramp(t, 6.4, 7.2) * 0.2, smile: lerp(0.3, -0.5, ramp(t, 5.8, 6.6)) });
    },
  },
  {
    id: 'leaves', age: 15, dur: 9.8, silent: '中学を出て、島を出る。母は手をふらない', season: 'spring',
    back: (ctx, t) => ship(ctx, PIER - 60 - ease(clamp01((t - 5.4) / 4)) * 420, 62 + Math.sin(t) * 1.5, 0.62, -1),
    play: (ctx, t) => {
      const grab = ramp(t, 7.3, 8);
      hang(ctx, t, [MA, PA, GRAMP]);
      futon(ctx, 3, place(3), t, 1 - ramp(t, 7.5, 8.4));
      const w = walk(t, [0.9, 4.6], [60, -600], 278, STRIDE.dress);
      const look = t > 2.2 && t < 3.1;
      who(ctx, LOOKS.teen, { ...w, y: BED + 14, h: 278, t, face: look ? 1 : -1, near: look ? wave(t) : [8, -42], far: [2, -40], hold: undefined });
      bag(ctx, w.x - 26, BED - 98, 0.95);
      // The mother has her back to it: she keeps smoothing the same futon, then takes it in.
      const m = walk(t, [6, 7.2], [-122, place(3) + 48], 284, STRIDE.dress);
      who(ctx, LOOKS.ma, { ...m, y: BED - 8, h: 284, t, face: t < 5 ? 1 : -1, near: t < 5 ? [18, -70 + Math.sin(t * 1.8) * 2] : [lerp(10, 15, grab), lerp(-44, -98, grab)], far: t < 5 ? [21, -68 + Math.sin(t * 1.8) * 2] : [lerp(9, 18, grab), lerp(-44, -96, grab)], nod: t < 5 ? 0.14 : 0, smile: -0.4 });
      if (t > 8.1) folded(ctx, 3, m.x - 40, BED - 168, 0.95);
    },
  },
  {
    id: 'call', age: 16, dur: 8.2, silent: '寮の赤電話から、初めての電話。いきなり母が出る', season: 'summer',
    play: (ctx, t) => {
      hang(ctx, t, [MA, PA, GRAMP]);
      if (t < 4.1) {
        const w = walk(t, [2.5, 4.1], [-150, 200], 284, STRIDE.dress);
        who(ctx, LOOKS.ma, { ...w, y: BED - 8, h: 284, t, near: t < 2.5 ? [15, -92 + Math.sin(t * 3) * 8] : [14, -56], far: t < 2.5 ? [18, -86] : [-6, -52], lean: t > 2.5 ? 0.16 : 0, face: 1 });
      }
    },
    inside: (ctx, t) => {
      const got = t > 5;
      phone(ctx, t, t > 1.5 && !got && t % 1.4 < 0.95, got);
      if (t < 4.1) return;
      if (!got) return who(ctx, LOOKS.ma, { ...walk(t, [4.1, 5], [226, PHONE - 62], 268, STRIDE.dress), y: IN, h: 268, t });
      // She bows to the telephone, as she did for thirty years at the exchange.
      calls(ctx, LOOKS.ma, t, 5.4, { smile: 0.7, nod: ramp(t, 5.6, 6) * 0.2, lean: Math.max(0, Math.sin((t - 5.6) * 3)) * 0.16 });
    },
  },
  {
    id: 'gramp', age: 17, dur: 5.8, silent: '祖父が亡くなる。残った手帳に、木の絵', season: 'summer',
    play: (ctx, t) => {
      hang(ctx, t, [MA, PA]);
      futon(ctx, 2, place(2), t, 1 - ramp(t, 2.4, 3.4));
      const grab = ramp(t, 2, 2.6);
      who(ctx, { ...LOOKS.ma, robe: INK }, { x: place(2) + 48, y: BED - 8, h: 284, t, face: -1, near: [lerp(10, 15, grab), lerp(-44, -98, grab)], far: [lerp(9, 18, grab), lerp(-44, -96, grab)], nod: 0.12, smile: -0.5 });
      if (t > 3.1) folded(ctx, 2, place(2) + 8, BED - 168, 0.95);
      who(ctx, { ...LOOKS.teen, robe: INK, trim: SNOW }, { x: 214, y: FLOOR, h: 280, t, sit: true, chair: 24, face: -1, near: [20, -30], far: [22, -27], nod: 0.26, smile: -0.3, hold: () => { box(ctx, 138, FLOOR - 96, 44, 32, 3, INK); box(ctx, 142, FLOOR - 92, 17, 24, 1, SNOW); box(ctx, 161, FLOOR - 92, 17, 24, 1, SNOW); rod(ctx, [150, FLOOR - 72], [150, FLOOR - 86], 2.6, INK); } });
      // His hat stays on the boards.
      box(ctx, 256, FLOOR - 9, 62, 8, 4, INK); box(ctx, 270, FLOOR - 28, 34, 22, 8, INK); box(ctx, 270, FLOOR - 15, 34, 5, 0, SNOW);
    },
  },
  {
    id: 'he', age: 24, dur: 9.4, silent: '正月、勝を連れて帰る。父は何も聞かず、船に乗せる', season: 'winter',
    yard: { boat: false },
    back: (ctx, t) => {
      const out = t < 5 ? ramp(t, 3.4, 5) : 1 - ramp(t, 5.4, 6.9);
      const x = 6 - out * 480;
      const y = 74 - out * 34;
      poly(ctx, [[x - 34, y - 9], [x + 40, y - 14], [x + 28, y + 6], [x - 28, y + 6]], INK); box(ctx, x - 14, y - 24, 20, 14, 1, SNOW); rod(ctx, [x + 14, y - 12], [x + 14, y - 46], 3, INK);
    },
    play: (ctx, t) => {
      hang(ctx, t, [MA, PA, HERS, HIS]);
      const back = t > 6.6;
      const p = back ? walk(t, [6.6, 8.2], [-480, -170]) : walk(t, [1.7, 4.3], [40, -560]);
      const m = back ? walk(t, [6.8, 8.5], [-430, -30]) : walk(t, [2.2, 4.8], [-46, -640]);
      const jab = ramp(t, 0.9, 1.3) * (1 - ramp(t, 1.7, 2));
      who(ctx, LOOKS.paOld, { ...p, y: BED, h: 292, t, face: back ? 1 : -1, near: [lerp(8, 24, jab), lerp(-42, -76, jab)], smile: 0 });
      // Back again he keeps smelling at his hands.
      const smell = ramp(t, 8.6, 9);
      who(ctx, LOOKS.he, { ...m, y: BED + 16, h: 276, t, face: back ? 1 : t < 2.1 ? 1 : -1, near: [lerp(8, 13, smell), lerp(-42, -83, smell)], far: [lerp(7, 14, smell), lerp(-42, -82, smell)], nod: t < 2 ? ramp(t, 0.7, 1.1) * 0.3 : smell * 0.1, smile: back ? 0.6 : -0.3, lean: t < 2 ? ramp(t, 0.7, 1.1) * 0.16 : 0 });
      if (back) { box(ctx, p.x + 26, BED - 124, 5, 46, 0, INK); for (const [q, z] of [[0, 0], [14, 12]] as const) poly(ctx, [[p.x + 28 + q, BED - 80 + z], [p.x + 40 + q, BED - 60 + z], [p.x + 28 + q, BED - 34 + z], [p.x + 40 + q, BED - 22 + z], [p.x + 16 + q, BED - 22 + z], [p.x + 26 + q, BED - 36 + z], [p.x + 17 + q, BED - 58 + z]], SNOW); }
      who(ctx, LOOKS.her, { x: 128, y: BED, h: 280, t, face: -1, near: [9, -48], far: [12, -46], smile: back ? 0.9 : 0.2 });
    },
    inside: (ctx, t) => who(ctx, LOOKS.maMid, { x: 270, y: IN, h: 262, face: -1, t, near: [8, -46], smile: 0.4 }),
  },
  {
    id: 'storm', age: 36, dur: 7.6, silent: '大きな台風。屋根が半分、畑に行く', season: 'autumn',
    play: (ctx, t, v) => {
      const gust = ramp(t, 1.2, 2.6);
      // Half the roof leaves for the field.
      for (let i = 0; i < 34; i++) {
        const k = clamp01((t - 2 - (i % 12) * 0.24) / 1.6);
        if (!k) continue;
        const x = 150 + (i % 9) * 30 - k * (700 + (i % 5) * 130);
        const y = -210 - (i % 4) * 26 - Math.sin(k * Math.PI) * (80 + (i % 6) * 40) + k * k * 330;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-k * (5 + (i % 4) * 2)); box(ctx, -14, -7, 28, 14, 5, i % 2 ? SNOW : MID); ctx.restore();
      }
      const f = clamp01((t - 1.4) / 2.2);
      if (f < 1) { ctx.save(); ctx.translate(72 - f * 900, -90 - Math.sin(f * 3) * 130); ctx.rotate(-f * 5); ctx.translate(-72, 90); futon(ctx, 0, 72, t * 4, 1, 0.7); ctx.restore(); }
      for (const [x, look, d] of [[150, LOOKS.paOld, 0], [252, LOOKS.maMid, 0.8]] as const) who(ctx, look, { x, y: x < 200 ? BED : IN, h: x < 200 ? 292 : 262, t, face: 1, lean: 0.24 * gust + Math.sin(t * 9 + d) * 0.02, near: [23, -80], far: [22, -62], nod: 0.1, smile: -0.6, shut: gust });
      // The shutter they hold.
      box(ctx, 214, -140, 26, 330, 2, SNOW); box(ctx, 220, -132, 14, 314, 0, INK);
      ctx.strokeStyle = SNOW; ctx.lineWidth = 3.4; ctx.beginPath();
      for (let i = 0; i < 150; i++) { const p = (i * 0.618 + t * (1.5 + (i % 5) * 0.2)) % 1; const x = v.hw + 160 - p * (v.hw * 2 + 420); const y = -v.hh - 80 + ((i * 0.371) % 1) * (v.hh * 2 + 100) + p * 130; ctx.moveTo(x, y); ctx.lineTo(x - 48 - gust * 40, y + 15); }
      ctx.stroke();
    },
  },
  {
    id: 'boot', age: 43, dur: 9, silent: '朝の港から帰った父が、長靴を片方ぬいだところで亡くなる', season: 'summer', yard: { boat: false },
    play: (ctx, t) => {
      hang(ctx, t, [MA]);
      futon(ctx, 1, place(1), t, 1 - ramp(t, 5.8, 7));
      // One boot stands at the step; the other one is gone with him. She puts it straight.
      const set = ramp(t, 2.6, 3.2);
      boot(ctx, lerp(150, 178, set), 238, -1, set < 0.4);
      const sits = t < 4.8;
      if (sits) who(ctx, LOOKS.maOld, { x: 262, y: FLOOR, h: 270, t, sit: true, chair: 25, face: -1, near: [lerp(16, 26, ramp(t, 1.8, 2.5) * (1 - ramp(t, 3.4, 4))), lerp(-28, -4, ramp(t, 1.8, 2.5) * (1 - ramp(t, 3.4, 4)))], far: [18, -28], lean: ramp(t, 1.8, 2.5) * (1 - ramp(t, 3.4, 4)) * 0.4, nod: 0.24, smile: -0.4 });
      else {
        const w = walk(t, [4.8, 5.7], [170, place(1) + 48], 262, STRIDE.dress);
        const grab = ramp(t, 5.6, 6);
        who(ctx, LOOKS.maOld, { ...w, y: BED - 8, h: 262, t, stoop: 0.4, face: -1, near: [lerp(8, 16, grab), lerp(-42, -104, grab)], far: [lerp(8, 19, grab), lerp(-42, -102, grab)], smile: -0.4 });
        if (t > 6.7) folded(ctx, 1, w.x - 40, BED - 156, 0.95);
      }
    },
  },
  {
    id: 'home', age: 45, dur: 8.4, silent: '30年ぶりに島に住む。朝の船で降りたのは、照代と郵便の袋だけ', season: 'spring',
    back: (ctx, t) => ship(ctx, lerp(-560, PIER - 60, ease(clamp01(t / 2.4))) - ease(clamp01((t - 5) / 4)) * 300, 62, 0.62, t < 5 ? 1 : -1),
    play: (ctx, t) => {
      hang(ctx, t, [MA]);
      const w = walk(t, [1.5, 4.8], [-600, -110], 280);
      who(ctx, LOOKS.mid, { ...w, y: BED + 12, h: 280, t, near: [5, -40], far: [3, -40], smile: ramp(t, 5, 5.6) * 0.7 });
      if (t < 8.9) bag(ctx, w.x + 14, BED - 98 + ramp(t, 4.9, 5.2) * 72, 1.05);
      // Without a word a second futon goes up.
      if (t > 3.4) carries(ctx, LOOKS.maOld, 3, t, 6, 190, 1, { h: 262, stoop: 0.4 });
    },
    inside: (ctx, t) => { if (t < 3.4) who(ctx, LOOKS.maOld, { x: 262, y: IN, h: 256, face: -1, t, stoop: 0.4, near: [9, -48], smile: 0.1, nod: -0.05 }); },
  },
  {
    id: 'boots', age: 48, dur: 8.4, silent: '釣り客のふりをして勝が来る。母は父の長靴をはかせる', season: 'summer',
    play: (ctx, t) => {
      hang(ctx, t, [MA, HERS]);
      if (t > 7) futon(ctx, HIS, place(2), t, ramp(t, 7, 7.8));
      const w = walk(t, [0.7, 3], [-600, -40], 276);
      const on = t > 5.8;
      who(ctx, LOOKS.heLate, { ...w, y: BED + 10, h: 276, t, near: [12, -62], far: on ? [10, -46] : [-2, -76], nod: t > 3.2 && t < 5.6 ? 0.24 : 0, smile: on ? 0.8 : 0.2, hold: () => { const [hx, hy] = [w.x + 33, BED + 10 - 171]; rod(ctx, [hx - 40, hy + 60], [hx + 96, hy - 176], 5, INK); ctx.strokeStyle = SNOW; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx + 96, hy - 176); ctx.quadraticCurveTo(hx + 116 + Math.sin(t * 2) * 6, hy - 90, hx + 104 + Math.sin(t * 2) * 10, hy - 24); ctx.stroke(); disc(ctx, hx + 104 + Math.sin(t * 2) * 10, hy - 20, 9, SNOW); disc(ctx, hx + 104 + Math.sin(t * 2) * 10, hy - 15, 5, INK); } });
      if (on) for (const q of [-15, 13]) boot(ctx, w.x + q, BED + 12, 1);
      const m = walk(t, [3, 4.6], [200, 44], 262, STRIDE.dress);
      const give = ramp(t, 4.7, 5.2);
      if (t > 2.6) who(ctx, LOOKS.maOld, { ...m, y: BED, h: 262, t, stoop: 0.4, face: -1, near: [lerp(13, 24, give), lerp(-52, -50, give)], far: [lerp(11, 22, give), -48], smile: 0.4, sing: t > 5 && t < 7 && Math.sin(t * 10) > 0 ? 0.6 : 0 });
      if (t > 2.6 && !on) for (const q of [0, 22]) boot(ctx, m.x - lerp(38, 62, give) - q, BED - 86, -1);
      if (t > 2.6) return;
      boot(ctx, 178, 238); boot(ctx, 200, 238);
    },
    inside: (ctx, t) => who(ctx, LOOKS.mid, { x: 276, y: IN, h: 262, face: -1, t, near: t > 1 ? [12, -84] : [8, -42], smile: ramp(t, 5.8, 6.4), nod: t > 5.8 ? Math.sin(t * 8) * 0.05 : 0 }),
  },
  {
    id: 'eight', age: 50, dur: 11.4, silent: '大阪の娘の電話を待つ母に、照代は庭の物置から電話をかける', season: 'autumn', night: true,
    play: (ctx, t) => {
      const w = t < 9.2 ? walk(t, [0.5, 2.5], [150, -330]) : walk(t, [9.2, 11.1], [-330, 170]);
      ctx.fillStyle = DEEP; ctx.beginPath(); ctx.ellipse(w.x, BED + 28, 96, 15, 0, 0, Math.PI * 2); ctx.fill();
      const on = t > 3 && t < 9;
      who(ctx, LOOKS.mid, { ...w, y: BED + 24, h: 284, t, face: t < 2.5 ? -1 : 1, near: on ? [10, -87] : [8, -42], call: on || undefined, lean: on ? 0.06 : 0, sing: (t > 5.6 && t < 6.6) || (t > 7.8 && t < 8.6) ? (Math.sin(t * 10) > 0 ? 0.6 : 0) : 0, smile: 0.4, hold: on ? () => { box(ctx, w.x + 22, BED - 252, 12, 36, 3, INK); box(ctx, w.x + 25, BED - 248, 6, 20, 1, SNOW); } : undefined });
    },
    inside: (ctx, t) => {
      const got = t > 5 && t < 9.2;
      phone(ctx, t, t > 3.2 && t < 5 && (t - 3.2) % 1 < 0.7, got);
      if (!got) box(ctx, PHONE - 108, IN - 62, 58, 62, 4, DEEP);
      if (!got) return who(ctx, LOOKS.maOld, { x: PHONE - 88, y: IN - 64, h: 262, sit: true, chair: 24, face: 1, t, near: [20, -14], far: [19, -13], stoop: 0.4, nod: 0.12, smile: t > 9 ? 0.8 : 0.1 });
      calls(ctx, LOOKS.maOld, t, 6.7, { x: PHONE - 60, h: 252, near: [8, -88], stoop: 0, smile: 0.9, nod: Math.max(0, Math.sin(t * 3)) * 0.18, sing: t > 6.7 && t < 7.8 && Math.sin(t * 10) > 0 ? 0.7 : 0, hold: () => handset(ctx, PHONE - 38, IN - 224) });
    },
  },
  {
    id: 'nine', age: 53, dur: 9.2, silent: '母の葬式。電話をつないでもらった年寄りが9人ならぶ', season: 'summer',
    play: (ctx, t) => {
      // No washing on this day.
      // Each steps up, says a number, bows, and goes; the row moves up by one.
      const beat = 0.8;
      const turn = clamp01((t - 1.1) / (beat * 9)) * 9;
      for (let i = 8; i >= 0; i--) {
        const done = i < Math.floor(turn);
        if (done) {
          const since = (turn - i - 1) * beat;
          const x = 130 + since * 190;
          if (x < 900) who(ctx, elder(i), { x, y: BED + 40, h: 246 + (i % 3) * 9, t, face: 1, walk: since * 11, going: 1, stride: 8, stoop: 0.5, near: [8, -42] });
          continue;
        }
        const move = ease(clamp01((turn % 1) * 3));
        const at = i - Math.floor(turn) + (turn >= 1 && turn % 1 > 0 ? 1 - move : 0);
        const mine = i === Math.floor(turn) && t > 1.1;
        const bow = mine ? Math.sin(clamp01((turn % 1) * 1.6 - 0.45) * Math.PI) : 0;
        who(ctx, elder(i), { x: 130 - at * 72, y: BED, h: 246 + (i % 3) * 9, t, face: 1, stoop: 0.45, lean: bow * 0.42, near: [13, -61], far: [13, -60], sing: mine && turn % 1 < 0.3 ? 0.8 : 0 });
      }
    },
    inside: (ctx, t) => { mourning(ctx); who(ctx, { ...LOOKS.late, hair: '#6b647c', robe: INK, trim: SNOW }, { x: 262, y: IN, h: 262, sit: true, face: -1, t, near: [20, -22], far: [18, -20], nod: 0.1 + Math.max(0, Math.sin((t - 1.4) * 7.85)) * 0.12, smile: -0.1 }); },
  },
  {
    id: 'inn', age: 55, dur: 8.8, silent: '民宿を始める。便所の戸がとどくまで、大漁旗を下げて歌う', season: 'summer', yard: { hut: 'flag' },
    play: (ctx, t) => {
      hang(ctx, t, [HERS, GUEST, OTHER], 1);
      const into = t > 2.3 && t < 6.4;
      const p = t < 3 ? walk(t, [0.6, 2.2], [-230, 128], 296) : walk(t, [6.5, 8.6], [128, -330], 296);
      if (!into) who(ctx, LOOKS.angler, { ...p, y: BED + 8, h: 296, t, near: [9, -44], smile: 0.6 });
      // The boy waits outside and joins in, louder than him.
      const loud = t > 3.2 && t < 6.2;
      const b = walk(t, [0.9, 2.4], [-330, -30], 212);
      who(ctx, LOOKS.son, { ...b, y: BED + 16, h: 212, t, face: 1, near: loud ? [16, -72 + Math.sin(t * 9) * 14] : [8, -42], far: loud ? [-10, -72 - Math.sin(t * 9) * 14] : undefined, sing: loud ? Math.abs(Math.sin(t * 5)) : 0, smile: 0.9, nod: loud ? Math.sin(t * 9) * 0.1 : 0 });
      flag(ctx, t, into ? 0 : Math.max(0, 1 - Math.abs(t - 2.3) * 2, 1 - Math.abs(t - 6.5) * 2));
      if (into) { box(ctx, 112, 206, 18, 26, 3, INK); box(ctx, 140, 206, 18, 26, 3, INK); }
      if (loud) for (let i = 0; i < 9; i++) {
        const k = ((t - 3.2) * 0.62 + i / 9) % 1;
        if (k > (t - 3.2) * 0.62 + 0.02) continue;
        const own = i % 3 !== 0;
        const x = (own ? -10 : 134) + Math.sin(k * 7 + i) * 26 - k * (own ? 70 : 20);
        const y = (own ? 40 : 6) - k * 260;
        ctx.save(); ctx.globalAlpha *= Math.min(1, (1 - k) * 4); ctx.translate(x, y); ctx.rotate(-0.12); box(ctx, 8, -38, 5, 40, 0, INK); poly(ctx, [[8, -40], [30, -30], [30, -20], [8, -28]], INK); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(1, 2, 12, 8.5, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    },
    inside: (ctx, t) => who(ctx, { ...LOOKS.late, hair: '#6b647c' }, { x: 268, y: IN, h: 262, face: -1, t, near: [14, -82], smile: 0.9, nod: t > 3.4 && t < 6.2 ? Math.sin(t * 9) * 0.08 : 0 }),
  },
  {
    id: 'stays', age: 60, dur: 9.2, silent: '勝が3日の約束で来て、帰らない。2階の布団は勝が干すように', season: 'summer', yard: { hut: 'door' },
    play: (ctx, t) => {
      const w = walk(t, [0.5, 2.2], [-560, -240], 276);
      hang(ctx, t, [HERS]);
      if (t < 2.7) {
        who(ctx, LOOKS.heLate, { ...w, y: BED + 10, h: 276, t, near: [5, -40], smile: 0.4 }); bag(ctx, w.x + 14, BED - 98, 0.95);
        return who(ctx, LOOKS.late, { x: 36, y: BED, h: 276, t, face: -1, near: [9, -46], smile: 0.4 });
      }
      // The days go by faster and faster: each morning another futon, always by him.
      const n = days(t);
      hang(ctx, t, [HIS, GUEST, OTHER, MA, PA].slice(0, n), 1);
      const at = place(Math.min(5, n) || 1) + 46;
      who(ctx, LOOKS.heLate, { x: Math.max(at, -300), y: BED + 10, h: 276, t, face: -1, near: [14, -104 + Math.sin(t * 12) * 3], far: [18, -102], smile: 0.7 });
      // She writes one receipt after another.
      who(ctx, LOOKS.late, { x: 226, y: FLOOR, h: 274, t, sit: true, chair: 24, face: -1, near: [19, -30 + Math.sin(t * 14) * 1.5], far: [22, -26], nod: 0.24, smile: 0.5, hold: () => box(ctx, 148, FLOOR - 88, 40, 26, 1, SNOW) });
      for (let i = 0; i < n; i++) box(ctx, 176 + (i % 2) * 5, FLOOR - 6 - i * 5, 38, 4, 0, i % 2 ? MID : SNOW);
    },
  },
  {
    id: 'half', age: 66, dur: 7.4, silent: '手首を折った勝の布団を、下から半分持つ', season: 'autumn', yard: { hut: 'door' },
    play: (ctx, t) => {
      hang(ctx, t, [HERS], 1);
      const w = walk(t, [0.7, 4.4], [150, place(0) - 20], 270, 8);
      const slip = Math.max(0, Math.sin(clamp01((t - 1.5) / 0.9) * Math.PI));
      const help = ramp(t, 2.1, 2.7);
      const up = ramp(t, 4.6, 5.6);
      futon(ctx, HIS, place(0), t, ramp(t, 5, 6));
      const x = lerp(w.x + 96, place(0) + 92, ramp(t, 4, 4.6));
      const s = walk(t, [1.2, 2.2], [-190, 0], 268);
      const hx = lerp(s.x, x - 176, help);
      const y = BED - 156 + slip * 44 - up * 70;
      // On his side it hangs low, until she has the other end.
      who(ctx, LOOKS.heOld, { x, y: BED + 12, h: 272, t, face: -1, walk: w.walk, going: w.going, near: [15, lerp(-52, -92, up)], far: [17, lerp(-60, -90, up)], lean: slip * 0.2, smile: lerp(-0.5, 0.5, help) });
      box(ctx, x - 52, y + 4, 26, 13, 4, SNOW);
      who(ctx, LOOKS.late, { x: hx, y: BED + 12, h: 268, t, face: 1, walk: w.walk + 1, going: Math.max(s.going * (1 - help), w.going * help), near: [lerp(8, 17, help), lerp(-42, lerp(-52, -92, up), help)], far: [lerp(8, 18, help), lerp(-42, lerp(-54, -92, up), help)], smile: 0.4 });
      if (up < 0.8) { ctx.save(); ctx.translate(lerp(x - 48, x - 88, help), y + slip * 10); ctx.rotate(slip * -0.4); folded(ctx, HIS, 0, 0, 0.98); ctx.restore(); }
    },
  },
  {
    id: 'tower', age: 70, dur: 8, silent: '北の岬の灯台がこわされる', season: 'summer', yard: { hut: 'door', tower: false },
    back: (ctx, t) => {
      const [x, y] = [LIGHT.x, -58];
      const fall = ease(clamp01((t - 3) / 1.5));
      box(ctx, x - 96, y - 26, 46, 24, 3, SNOW); box(ctx, x - 104, y - 4, 62, 10, 5, INK); rod(ctx, [x - 72, y - 24], [x, -236], 6, INK); rod(ctx, [x - 92, y - 24], [x, -236], 3, INK); rod(ctx, [x, -232], [x, lerp(-180, -205, fall)], 3, INK);
      ctx.save();
      ctx.translate(x + 14, y); ctx.rotate(fall * 1.5); ctx.translate(-x - 14, -y);
      if (fall < 1) { poly(ctx, [[x - 14, y], [x - 9, -146], [x + 9, -146], [x + 14, y]], SNOW); box(ctx, x - 14, -152, 28, 7, 1, INK); box(ctx, x - 8, -170, 16, 19, 2, SNOW); poly(ctx, [[x - 12, -169], [x, -182], [x + 12, -169]], INK); }
      ctx.restore();
      const dust = clamp01((t - 4.2) / 2.4);
      if (dust > 0 && dust < 1) for (let i = 0; i < 12; i++) { ctx.fillStyle = clear(SNOW, (1 - dust) * 0.9); ctx.beginPath(); ctx.arc(x + 10 + i * 9 - dust * 20, y - 8 - ((i * 7) % 11) * 4 * dust, 9 + dust * 18, 0, Math.PI * 2); ctx.fill(); }
    },
    play: (ctx, t) => {
      hang(ctx, t, [HERS, HIS]);
      const shock = ramp(t, 4.3, 4.6);
      who(ctx, LOOKS.late, { x: -196, y: BED, h: 274, t, face: -1, side: true, near: [lerp(8, 12, shock), lerp(-42, -78, shock)], smile: -0.4, nod: -0.06 });
      who(ctx, LOOKS.heOld, { x: -84, y: BED + 8, h: 272, t, face: -1, near: [lerp(8, 10, shock), lerp(-42, -92, shock)], nod: shock * 0.22, hold: shock > 0.5 ? () => box(ctx, -132, BED - 252, 34, 13, 5, SNOW) : undefined, head: shock > 0.5 ? 'grey' : 'cap' });
    },
  },
  {
    id: 'ship', age: 73, dur: 13, silent: '灯台のあった所に灯りをともす。沖の船が、いちど消して、つける', season: 'autumn', night: true, yard: { hut: 'door' },
  },
  {
    id: 'alone', age: 74, dur: 9.2, silent: '勝が大阪へ移る。毎月25日の昼に電話がくる', season: 'winter', yard: { hut: 'door' },
    back: (ctx, t) => ship(ctx, PIER - 60 - ease(clamp01((t - 3.4) / 3)) * 420, 62, 0.62, -1),
    play: (ctx, t) => {
      hang(ctx, t, [HERS]);
      const w = walk(t, [0.6, 3.8], [-130, -620], 268, 10);
      if (t < 4) {
        who(ctx, LOOKS.heOld, { ...w, y: BED + 12, h: 268, t, stoop: 0.3, near: [-8, -80], far: [6, -42], hold: () => folded(ctx, HIS, w.x + 34, BED - 200, 0.86) }); bag(ctx, w.x - 24, BED - 92, 0.8);
      }
      // His futon goes with him; hers hangs alone.
      if (t < 5.6) who(ctx, LOOKS.old, { x: 100, y: BED, h: 262, t, stoop: 0.5, face: -1, near: t > 1.6 && t < 3.6 ? [15, -78 + Math.sin(t * 6) * 4] : [9, -48], far: [11, -46], smile: -0.2 });
    },
    inside: (ctx, t) => {
      const got = t > 7.2;
      phone(ctx, t, t > 5.2 && !got && (t - 5.2) % 1 < 0.7, got);
      if (t < 5.9) return;
      if (!got) return who(ctx, LOOKS.old, { ...walk(t, [5.9, 7.2], [226, PHONE - 60], 252), y: IN, h: 252, t, stoop: 0.5 });
      calls(ctx, LOOKS.old, t, 7.6, { h: 252, near: [8, -88], smile: 0.8, nod: Math.max(0, Math.sin(t * 3)) * 0.14, hold: () => handset(ctx, PHONE - 40, IN - 224) });
    },
  },
  {
    id: 'wire', age: 80, dur: 8.2, silent: '島の銅の線をしまう日。どの線がどの家か、照代の帳面だけが知っている', season: 'summer', yard: { hut: 'door' },
    back: (ctx, t) => {
      // One man at the top of the pole; the lines come down one after the other.
      who(ctx, LOOKS.wire, { x: POLE + 30, y: -118, h: 210, t, face: -1, near: [17, -92 + Math.sin(t * 6) * 3], far: [14, -70], feet: [[8, 0], [10, -16]], lying: true });
      rod(ctx, [POLE, WALL + 4], [POLE, -330], 9, INK); rod(ctx, [POLE - 26, -308], [POLE + 26, -308], 6, INK);
    },
    play: (ctx, t, v) => {
      hang(ctx, t, [HERS]);
      for (const [q, at] of [[-24, 5.2], [24, 6.4]] as const) for (const side of [-1, 1] as const) {
        const k = ease(clamp01((t - at) / 0.9));
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(side > 0 ? 236 : -v.hw - 460, side > 0 ? -262 : -330);
        const [ex, ey] = [lerp(POLE + q, side > 0 ? 190 : -430, k), lerp(-308, 150, k)];
        ctx.quadraticCurveTo(side > 0 ? lerp(0, 200, k) : lerp(-480, -470, k), lerp(-230, -60, k), ex, ey); ctx.stroke();
      }
      // She has carried the list out to them: the old numbers, in her hand.
      const y = BED + 14;
      who(ctx, LOOKS.wire, { x: -92, y, h: 292, t, face: 1, near: [16, -60], far: [20, -56], nod: t < 4 ? 0.24 : -0.16, smile: ramp(t, 2.6, 3.2) * 0.8, sing: t > 4 && t < 5 ? Math.abs(Math.sin(t * 9)) : 0 });
      box(ctx, -42, y - 196, 58, 44, 3, INK); box(ctx, -38, y - 191, 24, 34, 1, SNOW); box(ctx, -12, y - 191, 24, 34, 1, SNOW); for (const q of [-34, -8]) for (const z of [0, 9, 18]) rod(ctx, [q, y - 182 + z], [q + 15, y - 182 + z], 2.6, DEEP);
      const point = 0.5 + Math.sin(t * 2.2) * 0.5;
      who(ctx, LOOKS.old, { x: 66, y, h: 258, t, face: -1, stoop: 0.5, near: [24, -56 - point * 8], far: [9, -44], nod: 0.14, smile: 0.5, sing: t > 1 && t < 4 && Math.sin(t * 9) > 0 ? 0.5 : 0 });
    },
  },
  {
    id: 'six', age: 81, dur: 11, silent: '孫の航が、客の布団を6組とも干す', season: 'spring', yard: { hut: 'door', wire: false },
    play: (ctx, t) => {
      const out = [1.4, 2.1, 2.7, 3.2, 3.6, 4];
      const n = out.filter((q) => t > q).length;
      for (let i = 0; i < n; i++) {
        const k = i === 5 - Math.floor(clamp01((t - 7.6) / 2.4) * 6) ? 1 : t > 7.6 && i > 5 - Math.floor(((t - 7.6) / 2.4) * 6) ? 0 : 1;
        futon(ctx, [MA, PA, GRAMP, GUEST, HIS, OTHER][i]!, place(i), t, k * ramp(t, out[i]!, out[i]! + 0.35));
      }
      const at = t < 1.4 ? walk(t, [0.5, 1.4], [170, place(0) + 44], 270).x : t < 7.4 ? lerp(place(0), place(5), ramp(t, 1.4, 4.2)) + 44 : lerp(place(5), place(0), clamp01((t - 7.6) / 2.4)) + 44;
      // From where she lies he asks and she answers: two fingers, seen against the paper door.
      const tell = t > 4.8 && t < 7.4;
      const x = tell ? lerp(place(5) + 44, 120, ramp(t, 4.5, 5.3)) : at;
      who(ctx, LOOKS.boy, { x: Math.max(-330, x), y: BED + 10, h: 272, t, face: tell ? 1 : -1, walk: t * 11, going: tell ? 1 - ramp(t, 5.1, 5.4) : t > 4.2 && t < 4.8 ? 0 : 0.8, stride: 9, near: tell ? [16, -92] : [15, -100], far: tell ? undefined : [18, -98], smile: 0.5 });
      if (tell && t > 5.4) for (const q of [-7, 7]) box(ctx, 163 + q, BED - 290, 8, 30, 4, SNOW);
    },
    inside: (ctx, t) => {
      bed(ctx, t, ramp(t, 5.7, 6.2) * (1 - ramp(t, 7, 7.4)));
    },
  },
  {
    id: 'twelve', age: 81, dur: 12.6, silent: '25日の昼。呼び出しの音が、12回', season: 'spring', yard: { hut: 'door', wire: false, lamp: false },
    inside: (ctx, t) => phone(ctx, t, ringing(t)),
  },
  {
    id: 'end', dur: 6.5, season: 'spring', homes: 3, night: true, yard: { hut: 'door', wire: false, lamp: false },
  },
];
/** In `stays` a day is shorter each time. */
const DAYS = [2.7, 3.9, 4.9, 5.7, 6.35, 6.9, 7.35, 7.75, 8.1];
const days = (t: number) => DAYS.filter((d) => t >= d).length;
/** The twelve calls of the last noon. */
const RING = Array.from({ length: 12 }, (_, i) => 1.2 + i * 0.85);
const ringing = (t: number) => RING.some((r) => t >= r && t < r + 0.5);

const yardOf = (s: Scene, t: number): Yard => {
  const age = s.age ?? (s.id === 'title' ? 0 : 81);
  // A night goes by between two scenes: it ends in this one and falls again before the next.
  const edge = Math.max(1 - ramp(t, 0.1, DUSK), ramp(t, s.dur - DUSK, s.dur - 0.15));
  const flicker = s.id === 'stays' && t > 2.3 && t < 8.3 ? Math.max(...DAYS.map((d) => 0.92 - Math.abs(t - d) * 6.5), 0) : 0;
  return {
    homes: s.homes ?? lived(age), night: s.night ? 1 : Math.max(edge, flicker), tower: age < 70 && s.id !== 'end', wire: true, boat: age < 41, season: s.season,
    lamp: true, bare: s.id === 'storm' ? ramp(t, 1.8, 4.6) * 0.6 : 0, ...s.yard,
  };
};
/** The open side of the house by day; at night paper doors with the lamp behind them. */
function doors(ctx: Ctx, yard: Yard) {
  const k = clamp01(yard.night * 2 - 0.9);
  if (!k || !yard.lamp) return;
  ctx.save();
  ctx.globalAlpha *= k;
  box(ctx, 218, -114, 236, FLOOR + 114, 0, SNOW);
  for (const x of [218, 334, 450]) box(ctx, x - 2, -114, 6, FLOOR + 114, 0, INK);
  for (const y of [-54, 6, 66, 126]) box(ctx, 218, y, 236, 3, 0, DEEP);
  ctx.restore();
}

/** What passes in the night of the ship: her lamp on the cape, and the answer from the sea. */
function answer(ctx: Ctx, t: number) {
  const here = t > 5.2 && !(t > 9.8 && t < 10.6);
  const [x, y] = [-60, 26];
  // The cape shows against the sky, and the foot of the old lighthouse on it.
  poly(ctx, [[-1400, -128], [-560, -96], [-470, -64], [-386, -58], [-346, -36], [-1400, -36]], DEEP);
  poly(ctx, [[x - 128, y - 20], [x + 150, y - 26], [x + 122, y + 10], [x - 108, y + 10]], DEEP);
  poly(ctx, [[x + 60, y - 24], [x + 60, y - 74], [x + 108, y - 74], [x + 112, y - 25]], DEEP);
  const top = !(t > 7.4 && t < 8.2);
  for (let i = 0; i < 12; i++) box(ctx, x - 100 + i * 19, y - 14 - (i % 3) * 2, 7, 6, 0, SNOW);
  for (const q of [68, 84, 98]) for (const z of [-66, -50]) box(ctx, x + q, y + z, 7, 7, 0, SNOW);
  rod(ctx, [x - 70, y - 20], [x - 70, y - 92], 5, DEEP);
const star = (px: number, py: number, r: number) => { disc(ctx, px, py, r * 2.1, MID); disc(ctx, px, py, r * 1.5, SNOW); };
  if (top) star(x - 70, y - 98, 13);
  // They go through the yard with the one lamp there is, she in front; then only the lamp is seen, going up the ridge.
  if (t < 3) {
    const w = walk(t, [0.3, 2.9], [150, -640], 268);
    ctx.fillStyle = DEEP; ctx.beginPath(); ctx.ellipse(w.x + 20, BED + 14, 190, 20, 0, 0, Math.PI * 2); ctx.fill();
    who(ctx, { ...LOOKS.heOld, robe: MID }, { ...w, x: w.x + 96, y: BED + 10, h: 268, t, stoop: 0.3, nod: 0.2 });
    who(ctx, LOOKS.late, { ...w, y: BED + 10, h: 268, t });
    star(w.x - 16, BED - 246, 9);
    return;
  }
  const up = ease(clamp01((t - 3) / 1.9));
  if (here || t <= 5.2) star(lerp(-600, LIGHT.x, up), lerp(-92, -86, up) - Math.abs(Math.sin(t * 5)) * 3 * (1 - ramp(t, 4.7, 4.9)), t > 5.2 ? 12 : 6);
}

const shots: readonly Shot[] = scenes.map((s) => ({
  id: s.id, age: s.age, dur: s.dur, caption: '', silent: s.silent, sky: skyOf(s.season), ground: '#cfc3e8', groundY: 150, ink: INK, width: 9, enter: [0, 0], stays: true,
  // It never turns and never comes nearer.
  cam: (_, v) => (v.hw > v.hh * 1.3 ? { x: -84, y: 6, zoom: 1.24 } : { x: 0, y: 10, zoom: 1 }),
  line: () => [[-476, ROD], [212, ROD]],
  under: (ctx, t, _, v) => {
    const yard = yardOf(s, t);
    far(ctx, v, yard, t);
    s.back?.(ctx, t, v);
    near(ctx, v, { ...yard, wire: yard.wire && s.id !== 'wire' }, t);
    rod(ctx, [-466, 250], [-466, ROD - 26], 11, INK);
  },
  over: (ctx, t, _, v) => {
    const yard = yardOf(s, t);
    const set = { ...yard, wire: yard.wire && s.id !== 'wire' };
    const seen = s.id === 'eight';
    house(ctx, v, { ...set, lamp: yard.lamp && seen });
    if (!s.inside || !/call|eight|alone|twelve/.test(s.id)) phone(ctx, t, false);
    s.inside?.(ctx, t);
    shed(ctx);
    s.play?.(ctx, t, v);
    dark(ctx, v, yard, t + (s.id === 'title' ? 1.2 : 0));
    if (seen) {
      // The room is lit: it is painted again over the night. She stands in the light of her own telephone.
      ctx.save(); ctx.beginPath(); ctx.rect(218, -114, 266, FLOOR + 118); ctx.clip();
      house(ctx, v, set); s.inside!(ctx, t);
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(-640, -34, 830, 560); ctx.clip(); s.play?.(ctx, t, v); ctx.restore();
    } else doors(ctx, yard);
    if (s.id === 'ship') answer(ctx, t);
  },
}));

/** A tune of so many notes as futons hang, once a scene; the bell of the telephone; and at the end the bell alone. */
const hz = (n: number) => 196 * 2 ** (n / 12);
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const notes: Note[] = [];
  const at = (id: string, s: number) => starts[shots.findIndex((x) => x.id === id)]! + s;
  const STEPS = [0, 4, 7, 9, 12, 16];
  const beds: Readonly<Record<string, number>> = { born: 4, back: 4, osaka: 4, leaves: 4, call: 3, gramp: 3, he: 4, boot: 2, home: 1, boots: 2, nine: 1, inn: 4, stays: 1, half: 5, tower: 2, alone: 2, wire: 1 };
  for (const [id, n] of Object.entries(beds)) for (let i = 0; i < n; i++) notes.push({ at: at(id, 1.1 + i * 0.46), kind: 'pluck', hz: hz(STEPS[i]!), len: 1.5, gain: 0.12 });
  // One note comes back lower where one futon is taken in, higher where one goes up.
  for (const [id, s, n] of [['leaves', 8, -5], ['gramp', 3, -5], ['boot', 6.4, -5], ['home', 6.6, 4], ['boots', 7.4, 7], ['half', 5.4, 12]] as const) notes.push({ at: at(id, s), kind: 'pluck', hz: hz(n), len: 2, gain: 0.13 });
  DAYS.forEach((d, i) => notes.push({ at: at('stays', d), kind: 'pluck', hz: hz(STEPS[i % 6]!), len: 0.7, gain: 0.1 }));
  [1.4, 2.1, 2.7, 3.2, 3.6, 4].forEach((d, i) => notes.push({ at: at('six', d), kind: 'pluck', hz: hz(STEPS[i]!), len: 1.2, gain: 0.12 }));
  const ring = (id: string, times: readonly number[], len: number) => times.forEach((s) => { for (let q = 0; q < len; q += 0.09) notes.push({ at: at(id, s + q), kind: 'bell', hz: (Math.round(q / 0.09) % 2 ? 1180 : 1040), len: 0.16, gain: 0.045 }); });
  ring('call', [1.5, 2.8, 4.2], 0.72); ring('eight', [3.2, 4.2], 0.6); ring('alone', [5.2, 6.2], 0.6); ring('twelve', RING, 0.45);
  for (const [i, n] of [0, 4, 7, 4, 0, 4, 7, 12, 9, 7].entries()) notes.push({ at: at('inn', 3.2 + i * 0.3), kind: 'pluck', hz: hz(n + 12), len: 0.35, gain: 0.1 });
  for (let i = 0; i < 9; i++) notes.push({ at: at('nine', 1.4 + i * 0.8), kind: 'hum', hz: hz(-12 + (i % 3) * 2), len: 0.7, gain: 0.06 });
  for (const [s, f, g] of [[4.4, 60, 0.26], [4.6, 48, 0.2]] as const) notes.push({ at: at('tower', s), kind: 'knock', hz: f, len: 0.3, gain: g });
  for (let i = 0; i < 12; i++) notes.push({ at: at('storm', 2 + i * 0.3), kind: 'knock', hz: 120 + (i % 4) * 40, len: 0.08, gain: 0.1 });
  for (const [s, n] of [[1, -12], [5.2, 0], [7.4, 7], [8.2, 12], [9.8, 0], [10.6, 12]] as const) notes.push({ at: at('ship', s), kind: 'hum', hz: hz(n), len: 1.6, gain: 0.05 });
  notes.push({ at: at('title', 1.2), kind: 'hum', hz: hz(-12), len: 3, gain: 0.06 }, { at: at('end', 1), kind: 'hum', hz: hz(-12), len: 3, gain: 0.06 }, { at: at('end', 4.4), kind: 'pluck', hz: hz(0), len: 2.4, gain: 0.1 });
  return notes.toSorted((a, b) => a.at - b.at);
}

export const teruyo: Film = {
  slug: 'iwanaga-teruyo', title: '照代の81年', pitch: '字は出ません。水玉の服が照代です。カメラは庭から動かず、本人が島を出ても追いかけません。物干しの布団の数と、夜の窓の明かりを見ていてください。', born: 1955, card: SNOW, before: '字は出ません。水玉の服が照代です。布団の数を見ていてください',
  shots, notes: score(),
  air: Object.fromEntries(shots.map((s) => [s.id, s.id === 'storm' ? { sea: 1, snow: 0.8 } : s.id === 'eight' || s.id === 'title' ? { sea: 0.35, insects: 0.5 } : /call|gramp|boots|inn|stays|wire|tower/.test(s.id) ? { sea: 0.35, insects: 0.25 } : { sea: 0.4 }])),
};
