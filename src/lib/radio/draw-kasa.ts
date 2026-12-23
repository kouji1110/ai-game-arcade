/**
 * The picture of つづきの電話 「傘を、お返しします」: on the left the desk of the station, on the right the up
 * platform, and in both the same umbrella in the same place. At one line of every day it changes on both sides at
 * once. What it means is told nowhere on the site; the notes are in kasa/script.ts and kasa/state.ts.
 */
import { clamp01, ease, lerp } from '../film/engine';
import { grip, lamp, lampHead, once, upTo, woman } from './kasa/people';
import { penOn, type Dot, type Pen } from './kasa/pen';
import { airAt, beyond, cordTo, curtains, desk, jaws, outside, platform, room, weather, type Air, type Bus } from './kasa/places';
import { KASA, dateOf } from './kasa/script';
import { nowOf, sidesAt, sinceCue, type Side } from './kasa/state';
import { HOLD, LEAN, last, marked, needle, pole, sheet, side, strap, toHalf, type Places } from './kasa/umbrella';
import { jst } from './schedule';
import type { SerialMoment } from './serial';

const WEEK = ['', '月', '火', '水', '木', '金', '土', '日', '月', '火', '水'] as const;
/** The dark line between the two. */
const GAP = 5;
const HER: Dot = [212, 520];

/** Loose needles on the platform, and in a row on the desk. */
const DROPPED: readonly (readonly [Dot, Dot])[] = [
  [[128, 522], [18, 516]], [[36, 531], [150, 527]], [[182, 531], [288, 536]], [[24, 517], [134, 526]], [[120, 534], [226, 524]], [[262, 533], [156, 520]], [[34, 528], [146, 519]], [[210, 536], [98, 531]],
];
const laid = (i: number): readonly [Dot, Dot] => [[128 + (i % 3) * 7, 455 + i * 2.1], [268 + (i % 2) * 9, 457 + i * 2.1]];
const AT_HOME: Places = { needle: (i) => DROPPED[i], last: [[268, 494], 0.12], strap: [168, 512] };

type Say = { line: string; before: string };
const sayOf = (m: SerialMoment): Say => {
  const told = KASA.told(m.n);
  return { line: told[m.said - 1] ?? '', before: told[m.said - 2] ?? '' };
};
const starts = (line: string, ...words: string[]) => words.some((w) => line.startsWith(w));
const laughs = (line: string) => (starts(line, 'himari: おっしゃったとおりで') ? 1 : starts(line, 'himari: ……すみません、笑って') ? 0.9 : starts(line, 'himari: ……いま、すこし') ? 0.6 : 0);
const bows = (line: string) => (starts(line, 'himari: 傘を、お返しします', 'himari: あの、傘をお借り', 'himari: すみません。傘の', 'himari: ……はじめまして') ? 1 : 0);

/** The umbrella on its way to or from the bus: `k` 1 is in its place. */
function carried(p: Pen, [bx, by]: Dot, k: number, draw: () => void): void {
  if (k >= 1) return draw();
  const e = ease(k);
  const size = lerp(0.17, 1, e);
  const [x, y] = [lerp(bx, HOLD[0], e), lerp(by, HOLD[1], e) - Math.sin(e * Math.PI) * 34];
  p.at(x, y, (1 - e) * -0.75, () => {
    p.ctx.scale(size, size);
    p.ctx.translate(-HOLD[0], -HOLD[1]);
    draw();
  });
}

/** Night, or the grey of the day, over everything the lamp does not reach. */
function dusk(p: Pen, a: Air, [x, y]: Dot, reach: number, high: number, room: boolean): void {
  const deep = room ? 0.1 + a.dark * 0.52 : a.dark * 0.6 + (a.sky === 'clear' ? 0 : 0.05);
  const by = room ? 0.02 : a.dark * 0.05;
  const rgb = room ? '24,17,38' : '14,22,56';
  const g = p.ctx.createRadialGradient(x, y, 20, x, y, reach);
  g.addColorStop(0, `rgba(${rgb},${by.toFixed(3)})`);
  g.addColorStop(0.42, `rgba(${rgb},${lerp(by, deep, 0.42).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb},${deep.toFixed(3)})`);
  p.ctx.fillStyle = g;
  p.ctx.fillRect(-160, high, 680, 760 - high);
  p.glow(x, y, reach * 0.86, '255,196,104', a.dark * (room ? 0.26 : 0.07));
}

const busAt = (m: SerialMoment): { street?: Bus; bridge?: Bus; spot: Dot; spotOver: Dot } => {
  const spot: Dot = [208, 312];
  const spotOver: Dot = [48, 296];
  if (m.n === 1) {
    const [gone, here] = [sinceCue(m, 'home'), sinceCue(m, 'desk')];
    return {
      spot, spotOver,
      ...(gone === undefined || gone < 4 ? { bridge: { x: 44 - (gone === undefined ? 0 : Math.max(0, gone - 1.2) ** 2 * 90), way: -1 as const, ...(gone !== undefined && gone > 1.1 && { load: 'broom' as const }) } } : {}),
      ...(here !== undefined && here < 7 ? { street: { x: lerp(350, 212, upTo(here, 1.1)), way: -1 as const, ...(here < 1.1 && { load: 'broom' as const }) } } : {}),
    };
  }
  if (m.n === 10) {
    const [gone, comes] = [sinceCue(m, 'desk'), sinceCue(m, 'bus')];
    const off = gone === undefined ? 0 : Math.max(0, gone - 1.5) ** 2 * 70;
    return {
      spot, spotOver,
      ...(gone === undefined || gone < 4.5 ? { street: { x: 212 + off, way: 1 as const, ...(gone !== undefined && gone > 1.3 && { load: 'new' as const }) } } : {}),
      ...(comes !== undefined ? { bridge: { x: lerp(-70, 44, upTo(comes, 1.8)), way: 1 as const, ...(sinceCue(m, 'home') === undefined && { load: 'new' as const }) } } : {}),
    };
  }
  return { spot, spotOver };
};

interface Stage {
  p: Pen;
  a: Air;
  m: SerialMoment;
  high: number;
  s: Side;
  week: string;
}

function station({ p, a, m, high, s, week }: Stage): void {
  const { n, voice } = m;
  const { t } = a;
  const { line, before } = sayOf(m);
  const on = nowOf(s);
  const bus = busAt(m);
  const shown = { date: dateOf(n), week, line: !!voice && voice !== 'desk' && voice !== 'hall', empty: !on };
  const window: [number, number, number, number] = [60, 300, 22, 336];
  p.ctx.save();
  p.ctx.beginPath();
  p.ctx.rect(60, 22, 240, 314);
  p.ctx.clip();
  outside(p, a, { bus: bus.street, half: n > 5 || (n === 5 && m.said > 0), kohaku: voice === 'kohaku', metan: voice === 'metan' }, 22);
  weather(p, a, window);
  p.ctx.restore();
  room(p, a, shown, high);
  desk(p, a, shown);

  // What waits on the desk for today or for tomorrow
  const given = s.since !== undefined;
  const wait = n === 2 && !given ? [0, 1, 2] : n === 3 ? (given ? [6, 7] : [3, 4, 5, 6, 7]) : n === 4 && !given ? [6, 7] : [];
  for (const i of wait) needle(p, i, ...laid(i));
  const sewing = sinceCue(m, 'sew');
  const lines = sewing === undefined ? 0 : n === 5 ? clamp01((m.said - 9 + clamp01(m.since / 4)) / 4) : 0;
  if (n === 5 && !given) curtains(p, upTo(sewing, 0.8) * (1 - lines * 0.92));
  if (n === 7 && !given) p.at(186, 425, 0, () => last(p));

  const near = s.since !== undefined && s.since < 3 ? upTo(s.since, 0.7) : n === 5 && sewing !== undefined && !given ? 1 : 0;
  const swap = n === 9 ? 0.95 : 0;
  const desked: Side = swap && s.since !== undefined ? { ...s, since: s.since < swap ? undefined : s.since - swap } : s;
  if (n === 9) {
    // The new pole lies ready; then the old one does, to be taken back.
    const k = upTo(s.since, swap);
    if (k < 1) {
      const [a0, b0] = [toHalf([0, -246]), toHalf([0, 34])];
      const [fa, fb] = [[lerp(92, a0[0], k), lerp(464, a0[1], k)], [lerp(286, b0[0], k), lerp(468, b0[1], k)]];
      p.at(fa[0], fa[1], Math.atan2(fb[1] - fa[1], fb[0] - fa[0]) - Math.PI / 2, () => pole(p, 'new', 0, Math.hypot(fb[0] - fa[0], fb[1] - fa[1])));
    } else p.at(100, 466, -Math.PI / 2 + 0.02, () => pole(p, 'broom', 0, 214));
  }

  const [hx, hy] = lampHead(near);
  const places: Places = { needle: laid, last: [[186, 425], 0], strap: [hx - 8, hy + 12] };
  const put = () => side(p, desked, places, t, { ...(n === 5 && !given && { cloth: lines }) });
  if (n === 1) {
    if (given) carried(p, bus.spot, upTo(s.since! - 1.1, 1), put);
  } else if (n === 10) {
    const k = given ? 1 - upTo(s.since! - 0.2, 1.1) : 1;
    if (k > 0) carried(p, bus.spot, k, () => side(p, { from: s.from, to: s.from, since: undefined }, places, t, { open: given ? clamp01(1 - s.since! * 2.2) : 1 }));
  } else put();
  if (on && (n !== 1 || (s.since ?? 0) > 2)) jaws(p);

  // The lamp: it looks at the work, turns to the voice, hangs its head when there are no words.
  const aimOf = (l: string) => (/^(himari: )?……/.test(l) ? 0.62 : l.startsWith('himari:') ? 0.12 : l.startsWith('hut:') || l.startsWith('kohaku:') || l.startsWith('metan:') ? 0.34 : -0.3);
  const nod = voice === 'desk' ? Math.sin(t * 7) * 0.035 : 0;
  const bow = starts(line, '……はい。はじめまして') ? once(m.since, 1.8) * 0.6 : 0;
  const aim = near ? lerp(-0.3, -0.52, near) : lerp(aimOf(before), aimOf(line), upTo(m.since, 0.6));
  const light = a.dark > 0.3 ? 1 : voice === 'desk' ? 0.8 : 0.5;
  const tagged = n < 8 || (n === 8 && !given);
  lamp(p, { t, aim: aim + nod + bow, near, light, tagged });
  dusk(p, a, [hx + 70, hy - 30], 330, high, true);
  p.glow(hx + Math.cos(aim) * 28, hy + Math.sin(aim) * 28, 74, '255,228,160', 0.2 + a.dark * 0.45);
  record(p, m, high, () => {
    put();
    jaws(p);
  });
}

/** 「机に、1本。ホームに、1本。同じ傘です。」 Everything else steps back, and what both umbrellas share is marked. */
function record(p: Pen, m: SerialMoment, high: number, again: () => void): void {
  const k = upTo(sinceCue(m, 'record'), 0.9);
  if (!k) return;
  p.ctx.fillStyle = `rgba(12,14,28,${(0.6 * k).toFixed(3)})`;
  p.ctx.fillRect(-160, high, 680, 760 - high);
  marked(p, 3, k);
  again();
}

function upPlatform({ p, a, m, high, s, week }: Stage): void {
  const { n, voice } = m;
  const { t } = a;
  const { line, before } = sayOf(m);
  const lines = KASA.told(n).length;
  const given = s.since !== undefined;
  const bus = busAt(m);
  const over = m.said > lines;
  const flown = n === 5 ? sinceCue(m, 'home') : undefined;
  const landed = n === 5 ? sinceCue(m, 'land') : undefined;
  const train = n === 1 ? upTo(sinceCue(m, 'train'), 3.4) : 0;
  const gone = n === 1 && over;
  const crack = n === 9 && !given ? upTo(sinceCue(m, 'crack') === undefined ? undefined : sinceCue(m, 'crack')! - 2.4, 0.35) : 0;
  const gusty = sinceCue(m, 'gust');
  const wind = a.sky === 'wind' ? (gusty === undefined ? 0.35 : 1) : 0;
  const view = {
    date: dateOf(n), week, page: sinceCue(m, 'page'), caught: upTo(landed, 3), hut: voice === 'hut', broom: n === 10 || (n === 9 && !given),
    train, leaving: gone ? Math.max(0, m.since - 1.2) / 3 : 0, bus: bus.bridge, hanging: gone,
  };
  beyond(p, a, view, high);
  platform(p, a, view);

  const open = n === 6 ? lerp(0.24, 1, upTo(sinceCue(m, 'dry'), 1.3)) : 1;
  const held = n === 1 ? !given || s.since! < 0.3 : n === 10 ? given && s.since! > 0.9 : true;
  const more = {
    open, crack, cut: n === 8 && !given && (sinceCue(m, 'snap') ?? 0) > 1.6,
    flap: a.sky === 'wind' ? (gusty === undefined ? 0.5 : 1) : a.sky === 'cloud' ? 0.04 : 0.12,
  };
  const put = () => side(p, s, AT_HOME, t, more);
  if (n === 1) {
    const k = given ? 1 - upTo(s.since! - 0.1, 1) : 1;
    if (k > 0) carried(p, bus.spotOver, k, () => side(p, { from: s.from, to: s.from, since: undefined }, AT_HOME, t));
  } else if (n === 10) {
    if (given) carried(p, bus.spotOver, upTo(s.since, 1.2), () => side(p, s, AT_HOME, t, { open: upTo(s.since! - 1.1, 0.8) }));
  } else put();
  if (n === 9 && given) {
    // Two pieces of what was in it until this morning
    p.at(30, 524, 1.5, () => pole(p, 'new', -118, 0));
    p.at(206, 531, 1.62, () => pole(p, 'new', -76, 0));
  }
  if (n === 8 && more.cut) {
    const k = clamp01(((sinceCue(m, 'snap') ?? 0) - 1.6) / 0.8);
    const from = toHalf([100, -160]);
    p.at(lerp(from[0], 168, k), lerp(from[1], 516, k * k), k * 1.7, () => strap(p, 0));
  }

  if (!gone) {
    const ear: Dot = [HER[0] + 15, HER[1] - 203];
    cordTo(p, ear, t);
    const settled = (l: string, f: (x: string) => number) => lerp(f(before), f(l), upTo(m.since, 0.5));
    p.at(HER[0], HER[1], 0, () =>
      woman(p, {
        t, says: voice === 'himari', laugh: settled(line, laughs), bow: settled(line, bows), wind, holds: held,
        ...(a.sky === 'snow' && { on: 'snow' as const }), ...(n === 10 && { on: 'wet' as const }),
      }),
    );
    if (held) grip(p, HOLD, LEAN);
  }
  if (flown !== undefined && landed === undefined) {
    // Off the needles, round once in the air, and down towards the bridge
    const k = clamp01(flown / 4.2);
    const e = ease(k);
    const x = lerp(196, 98, e) + Math.sin(k * Math.PI * 1.6) * 92 * (1 - k);
    const y = lerp(196, 304, e) - Math.sin(k * Math.PI) * 120;
    p.at(x, y, Math.sin(k * 9) * 0.5 * (1 - k), () => sheet(p, lerp(238, 72, e), lerp(92, 27, e), t, lerp(13, 3, e)));
  }
  const sheltered = n === 10 && given && s.since! > 1.6;
  weather(p, a, [-160, 520, high, 545], sheltered ? (x, y) => x > 66 && x < 318 && y > 262 - ((x - 80) / 234) * 68 : undefined);
  dusk(p, a, [262, 168], 400, high, false);
  if (a.dark > 0.25) {
    // The light under the lamp
    const g = p.ctx.createLinearGradient(0, 50, 0, 530);
    g.addColorStop(0, `rgba(255,226,150,${(a.dark * 0.1).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,226,150,0.004)');
    p.ctx.fillStyle = g;
    for (const w of [0, 14, 28, 42, 56, 70]) {
      p.ctx.beginPath();
      p.ctx.moveTo(258, 52);
      p.ctx.lineTo(286, 52);
      p.ctx.lineTo(420 - w, 530);
      p.ctx.lineTo(64 + w, 530);
      p.ctx.fill();
    }
    p.glow(272, 50, 60, '255,240,190', a.dark * 0.8);
  }
  record(p, m, high, () => {
    put();
    grip(p, HOLD, LEAN);
  });
}

/** `sec` is Unix seconds: it gives the light outside and the movement. */
export function drawKasa(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, moment: SerialMoment, still = false): void {
  // Without movement every change is over as soon as its line begins.
  const m = still ? { ...moment, since: 99 } : moment;
  const { hour, minute } = jst(sec);
  const { sky } = KASA.episodes[m.n - 1];
  const a = airAt(hour + minute / 60, sky, still ? 0 : sec % 86_400);
  const p = penOn(ctx);
  const half = (width - GAP) / 2;
  const k = Math.min(height / 540, half / 350);
  const high = 540 - height / k;
  const sides = sidesAt(m);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0c0e18';
  ctx.fillRect(0, 0, width, height);
  // On 「同じ傘です」 both come nearer.
  const close = m.n === 3 ? upTo(sinceCue(m, 'record'), 1.2) * 0.24 : 0;
  const part = (from: number, draw: (g: Stage) => void, s: Side) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(from, 0, half, height);
    ctx.clip();
    ctx.setTransform(k, 0, 0, k, from + half / 2 - 180 * k, height - 540 * k);
    if (close) {
      ctx.translate(196, 250);
      ctx.scale(1 + close, 1 + close);
      ctx.translate(-lerp(196, 190, close), -lerp(250, 262, close));
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    draw({ p, a, m, high, s, week: WEEK[m.n] });
    ctx.restore();
  };
  part(0, station, sides.desk);
  part(half + GAP, upPlatform, sides.home);
}
