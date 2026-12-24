/**
 * The building of lab/erebeta.astro, seen cut open. It is a picture, so its own colours are the same in both
 * themes (greys, ink, and the yellow of the cage, the visitor and their floor); only the bars beside it, which
 * are the chart, take the page's colours.
 */
import { FLOORS, TRIES, floorAt, goesUp } from '../../lib/lab/erebeta';
import { font, hiLine, pen } from './kit';

const INK = '#15161a';
const WALL = '#ffffff';
const ROOM = '#dfe1e8';
const THING = '#8b8f9d';
const PALE = '#c3c6d0';
const SHAFT = '#3a3c47';
const RAIL = '#565966';
const HI = '#ffe500';
const HOMEROOM = '#fff4a3';

export interface Scene {
  floor: number;
  /** Where each cage is in its round. */
  phases: readonly number[];
  /** How far the doors of the cage that came are open (0 to 1). */
  open: number;
  car: number;
  /** The visitor has called: the button is lit. */
  called: boolean;
  /** What just came. */
  came: 'up' | 'down' | null;
  /** 0 to 1: the picture is faded while time passes. */
  veil: number;
  /** For floors 2 to FLOORS - 1: of TRIES calls, how many were answered going up. Shown from the bottom floor. */
  bars: readonly number[] | null;
}

export function layout(w: number, h: number, cars: number) {
  const side = w < 420 ? 62 : 84; // the bars
  const left = 8;
  const right = w - side;
  const roofY = 58;
  const ground = h - 26;
  const tall = (ground - roofY) / FLOORS;
  const bw = right - left;
  const shaft = Math.min(46, Math.max(30, bw * (cars === 1 ? 0.17 : cars === 2 ? 0.15 : 0.13)));
  const land = Math.min(96, Math.max(58, bw * 0.24));
  const shaftsX = right - land - shaft * cars - 4;
  /** The floor line a person on floor f stands on. */
  const base = (f: number) => ground - (f - 1) * tall;
  return { side, left, right, roofY, ground, tall, shaft, land, shaftsX, base };
}

type C = CanvasRenderingContext2D;
const box = (c: C, x: number, y: number, w: number, h: number, f: string, r = 0) => {
  c.fillStyle = f;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const dot = (c: C, x: number, y: number, r: number, f: string) => {
  c.fillStyle = f;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const path = (c: C, d: string, f: string, stroke = 0) => {
  const p = new Path2D(d);
  if (stroke) {
    c.strokeStyle = f;
    c.lineWidth = stroke;
    c.lineCap = c.lineJoin = 'round';
    c.stroke(p);
  } else {
    c.fillStyle = f;
    c.fill(p);
  }
};

/** Things in the rooms, drawn on a floor 40 high with x in the middle. */
const THINGS: ((c: C) => void)[] = [
  // the way in: a door and a bush
  (c) => { box(c, -13, -32, 26, 32, THING, 2); dot(c, 7, -15, 2, WALL); dot(c, -24, -6, 8, THING); dot(c, -31, -4, 6, THING); },
  // sofa and lamp
  (c) => { box(c, -25, -17, 38, 11, THING, 4); box(c, -29, -13, 8, 11, INK, 3); box(c, 9, -13, 8, 11, INK, 3); box(c, -23, -6, 34, 4, INK); box(c, 25, -30, 2, 30, INK); path(c, 'M19-28h14l-3-9h-8Z', THING); },
  // a plant and a picture
  (c) => { box(c, -20, -10, 14, 10, INK, 2); path(c, 'M-13-10q-14-6-13-18 11 3 13 18q0-22 8-26 7 12-8 26q8-13 17-12-2 11-17 12Z', THING); box(c, 8, -32, 22, 16, WALL, 1); path(c, 'M11-19l6-8 4 5 3-3 4 6Z', THING); },
  // table and two chairs
  (c) => { box(c, -16, -18, 32, 4, INK); box(c, -2, -14, 4, 14, INK); path(c, 'M-28-22v22M-28-11h9v11M28-22v22M28-11h-9v11', THING, 3); dot(c, -5, -22, 4, THING); path(c, 'M3-18v-7h7v7', THING, 2); },
  // bed
  (c) => { box(c, -28, -24, 5, 24, INK, 2); box(c, -23, -13, 52, 8, THING, 3); box(c, -20, -18, 14, 6, WALL, 3); box(c, 27, -16, 4, 16, INK, 2); },
  // shelf of books
  (c) => { box(c, -24, -34, 48, 34, INK, 2); for (let i = 0; i < 3; i++) { for (let k = 0; k < 8; k++) box(c, -21 + k * 5.4, -31 + i * 11 + (k % 3), 3.6, 8 - (k % 3), (k + i) % 3 ? PALE : THING); } },
  // a bicycle
  (c) => { c.strokeStyle = INK; c.lineWidth = 2.5; for (const x of [-14, 14]) { c.beginPath(); c.arc(x, -9, 8.5, 0, 7); c.stroke(); } path(c, 'M-14-9l8-13h15l5 13M-6-22l6 13 9-13M-9-25h7M9-22l-2-6h6', THING, 2.5); },
  // a cat on a stool
  (c) => { box(c, -12, -14, 24, 4, THING, 2); path(c, 'M-8-10l-3 10M8-10l3 10', THING, 3); path(c, 'M-9-14q-2-13 9-13l1-6 5 4 5-4 1 8q0 4-5 5l1 6Z', INK); path(c, 'M-8-15q-12 0-9-12', INK, 3); },
  // fish in a tank
  (c) => { box(c, -18, -12, 36, 12, INK, 1); box(c, -22, -32, 44, 20, WALL, 2); box(c, -22, -28, 44, 16, PALE); path(c, 'M-12-20q6-6 12 0q-6 6-12 0l-5 4v-8ZM6-17q4-4 9 0q-5 4-9 0l-3 3v-6Z', INK); },
  // piano
  (c) => { box(c, -24, -30, 40, 30, INK, 3); box(c, -26, -17, 44, 5, WALL, 1); for (let k = 0; k < 10; k++) box(c, -23 + k * 4, -17, 1.6, 3, INK); box(c, 22, -12, 10, 4, THING, 1); path(c, 'M24-8v8M30-8v8', THING, 2); },
];

/** Somebody standing with their feet at (x, y), about 34 high at s = 1. */
function person(c: C, x: number, y: number, s: number, coat: string, up = false) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  path(c, 'M-4 0v-12M4 0v-12', INK, 3.6);
  box(c, -8, -26, 16, 17, coat, 6);
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-8, -26, 16, 17, 6);
  c.stroke();
  path(c, up ? 'M-8-22l-6-10M8-22l6-10' : 'M-8-22l-3 9M8-22l3 9', INK, 2.6);
  dot(c, 0, -33, 7, WALL);
  c.beginPath();
  c.arc(0, -33, 7, 0, 7);
  c.stroke();
  path(c, 'M-7-34a7 7 0 0 1 14 0q-7-4-14 0Z', INK);
  c.restore();
}

export function drawBuilding(canvas: HTMLCanvasElement, s: Scene) {
  const { c, w, h, t } = pen(canvas);
  const L = layout(w, h, s.phases.length);
  const { left, right, roofY, ground, tall, shaft, shaftsX, base } = L;
  const cars = s.phases.length;
  const k = Math.min(1.25, tall / 44);
  const shaftsW = shaft * cars;
  const landX = shaftsX + shaftsW + 4;

  // the ground it stands on
  box(c, 0, ground, w, 5, THING, 2);
  // machine room, water tank and aerial
  box(c, shaftsX - 8, roofY - 34, shaftsW + 16, 36, PALE, 3);
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.strokeRect(shaftsX - 8, roofY - 34, shaftsW + 16, 34);
  box(c, left + 14, roofY - 30, 34, 22, PALE, 6);
  path(c, `M${left + 20} ${roofY - 8}v8M${left + 42} ${roofY - 8}v8`, THING, 3);
  path(c, `M${right - 26} ${roofY}v-38M${right - 36} ${roofY - 32}h20M${right - 33} ${roofY - 25}h14`, THING, 2.5);

  // the house
  box(c, left, roofY, right - left, ground - roofY, WALL);
  for (let f = 1; f <= FLOORS; f++) {
    const y = base(f);
    const mine = f === s.floor;
    box(c, left + 3, y - tall + 3, shaftsX - left - 6, tall - 4, mine ? HOMEROOM : ROOM);
    box(c, landX, y - tall + 3, right - landX - 3, tall - 4, mine ? HI : ROOM);
    const roomW = shaftsX - left - 6 - 28;
    const put = (x: number, n: number) => {
      c.save();
      c.translate(x, y - 1);
      c.scale(k * 0.9, k * 0.9);
      THINGS[n]!(c);
      c.restore();
    };
    if (roomW > 190) {
      put(left + 28 + roomW * 0.22, f - 1);
      put(left + 28 + roomW * 0.74, (f + 4) % 9 + 1);
    } else put(left + 30 + roomW / 2, f - 1);
    // a window at the end of each hall
    const hall = right - landX - 3;
    const ww = Math.min(22, hall * 0.34);
    const wx = right - 8 - ww;
    const wh = tall * 0.5;
    box(c, wx, y - tall * 0.76, ww, wh, mine ? WALL : PALE, 2);
    path(c, `M${wx + ww / 2} ${y - tall * 0.76}v${wh}M${wx} ${y - tall * 0.76 + wh / 2}h${ww}`, mine ? INK : WALL, 1.5);
    // someone at home here and there
    if (!mine && (f === 3 || f === 6 || f === 8)) person(c, shaftsX - 17, y - 1, k * 0.72, THING);
    box(c, left, y - 1.5, right - left, 3, INK);
    c.fillStyle = INK;
    c.font = font(mine ? 14 : 11, mine);
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(`${f}階`, left + 7, y - tall / 2);
  }
  // your floor, edged
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.strokeRect(left, base(s.floor) - tall, right - left, tall);

  // shafts, cables, counterweights, cages
  s.phases.forEach((p, i) => {
    const x = shaftsX + i * shaft;
    const mid = x + shaft / 2;
    const at = floorAt(p);
    const cageH = tall - 7;
    const top = base(at) - cageH - 2;
    box(c, x + 1, roofY, shaft - 2, ground - roofY, SHAFT);
    path(c, `M${x + 5} ${roofY}V${ground}M${x + shaft - 5} ${roofY}V${ground}`, RAIL, 2);
    // the weight goes the other way
    const wy = base(FLOORS + 1 - at) - cageH * 0.75;
    path(c, `M${mid + 7} ${roofY - 17}V${wy}`, THING, 1.5);
    box(c, mid + 3, wy, 9, cageH * 0.7, THING, 2);
    path(c, `M${mid - 7} ${roofY - 17}V${top}`, PALE, 1.5);
    // the wheel turns as the cage goes
    dot(c, mid, roofY - 17, 9, INK);
    const turn = (at * tall) / 9;
    path(c, `M${mid - Math.cos(turn) * 7} ${roofY - 17 - Math.sin(turn) * 7}L${mid + Math.cos(turn) * 7} ${roofY - 17 + Math.sin(turn) * 7}`, WALL, 2);
    const cw = shaft - 8;
    const cx = x + 4;
    box(c, cx, top, cw, cageH, INK, 4);
    box(c, cx + 2, top + 2, cw - 4, cageH - 4, HI, 3);
    const open = i === s.car ? s.open : 0;
    if (open > 0) box(c, cx + 2 + ((cw - 4) / 2) * (1 - open), top + 8, (cw - 4) * open, cageH - 10, WALL);
    path(c, `M${mid - ((cw - 4) / 2) * open} ${top + 9}V${top + cageH - 2}M${mid + ((cw - 4) / 2) * open} ${top + 9}V${top + cageH - 2}`, INK, 1.5);
    // which way it is going
    const a = goesUp(p) ? -1 : 1;
    path(c, `M${mid - 5} ${top + 5 - a * 2.5}h10l-5 ${a * 6}Z`, INK);
  });

  // the hall of your floor: the call button, you, and what came
  const y = base(s.floor);
  box(c, landX + 3, y - tall * 0.6, 8, 14, INK, 2);
  dot(c, landX + 7, y - tall * 0.6 + 7, 2.6, s.called ? HI : THING);
  person(c, landX + 26, y - 2, k, HI, s.came === 'down');
  if (s.came) {
    const word = s.came === 'up' ? '上り▲' : '下り▼';
    c.font = font(15);
    const tw = c.measureText(word).width + 18;
    const bx = Math.min(right - tw - 2, landX + 36);
    const by = y - tall - 24;
    box(c, bx, by, tw, 28, s.came === 'down' ? HI : INK, 14);
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bx, by, tw, 28, 14);
    c.stroke();
    path(c, `M${bx + 8} ${by + 24}l-2 13 14-11Z`, s.came === 'down' ? HI : INK);
    c.fillStyle = s.came === 'down' ? INK : WALL;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(word, bx + tw / 2, by + 15);
  }
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.strokeRect(left, roofY, right - left, ground - roofY);
  if (s.veil > 0) {
    c.globalAlpha = s.veil * 0.75;
    box(c, left - 2, roofY - 2, right - left + 4, ground - roofY + 4, INK);
    c.globalAlpha = 1;
  }

  // beside each floor: which way came first, out of TRIES
  const bx = right + 9;
  const bw = w - bx - 1;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillStyle = t.muted;
  c.font = font(11, false);
  if (s.bars) {
    c.fillText('下りが先', bx + bw / 2, roofY - 14);
    for (let f = 2; f < FLOORS; f++) {
      const down = (TRIES - s.bars[f - 2]!) / TRIES;
      const top = base(f) - tall + 6;
      const bh = tall - 12;
      c.save();
      c.beginPath();
      c.roundRect(bx, top, bw, bh, 6);
      c.clip();
      box(c, bx, top, bw, bh, t.text);
      box(c, bx, top, bw * down, bh, t.hi);
      c.restore();
      c.strokeStyle = t.text;
      c.lineWidth = f === s.floor ? 3 : 1.5;
      c.beginPath();
      c.roundRect(bx, top, bw, bh, 6);
      c.stroke();
      const label = `${Math.round(down * 100)}%`;
      c.font = font(12);
      const lw = c.measureText(label).width + 8;
      box(c, bx + (bw - lw) / 2, top + bh / 2 - 8, lw, 16, t.bg, 8);
      c.fillStyle = t.text;
      c.fillText(label, bx + bw / 2, top + bh / 2 + 0.5);
    }
  }
}

/** Why: the height of one cage over two rounds. Under your floor it will come from below; over it, from above. */
export function drawTime(canvas: HTMLCanvasElement, floor: number) {
  const { c, w, h, t } = pen(canvas);
  const left = 40;
  const top = 12;
  const low = h - 66;
  const y = (f: number) => low - ((f - 1) / (FLOORS - 1)) * (low - top);
  const x = (p: number) => left + (p / (4 * (FLOORS - 1))) * (w - left - 4);
  const at = y(floor);
  c.strokeStyle = t.muted;
  c.lineWidth = 1.5;
  c.setLineDash([5, 4]);
  c.beginPath();
  c.moveTo(left, at);
  c.lineTo(w, at);
  c.stroke();
  c.setLineDash([]);
  c.font = font(12);
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillStyle = t.muted;
  c.fillText(`${FLOORS}階`, 0, y(FLOORS));
  c.fillText('1階', 0, y(1));
  c.fillStyle = t.text;
  if (floor > 2 && floor < FLOORS - 0) c.fillText(`${floor}階`, 0, at + (floor === FLOORS - 1 ? 6 : 0));
  // cut each climb and fall where it crosses the floor
  const pts: [number, number][] = [[0, 1]];
  for (let r = 0; r < 2; r++) {
    const s = r * 2 * (FLOORS - 1);
    pts.push([s + floor - 1, floor], [s + FLOORS - 1, FLOORS], [s + 2 * (FLOORS - 1) - (floor - 1), floor], [s + 2 * (FLOORS - 1), 1]);
  }
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const trace = () => {
      c.moveTo(x(a[0]), y(a[1]));
      c.lineTo(x(b[0]), y(b[1]));
    };
    const above = (a[1] + b[1]) / 2 > floor;
    if (above) hiLine(c, t, 5, trace);
    else {
      c.strokeStyle = t.text;
      c.lineWidth = 6;
      c.beginPath();
      trace();
      c.stroke();
    }
    const bx = x(a[0]);
    const bw = x(b[0]) - bx;
    box(c, bx, h - 50, bw, 18, above ? t.hi : t.text);
    if (above) {
      c.strokeStyle = t.text;
      c.lineWidth = 1.5;
      c.strokeRect(bx, h - 50, bw, 18);
    }
  }
  c.fillStyle = t.muted;
  c.font = font(12, false);
  c.fillText('呼ぶと', 0, h - 41);
  c.textAlign = 'center';
  c.fillText('横は時間。帯は、その時に呼ぶと先に来る向き', (w + left) / 2, h - 12);
}
