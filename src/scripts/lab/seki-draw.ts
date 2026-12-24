/**
 * The car seen from above (lab/seki.astro): 3 + 2 seats a row, the door at the front. It lies on a wide
 * screen and stands upright on a phone; everything is placed along (u) and across (v) the car, then turned.
 */
import type { Ride } from '../../lib/lab/seki';
import { font, pen, type Tones } from './kit';

export interface Timetable {
  /** For each person: when they come through the door, when they find their own seat taken, when they set off for another, when they sit. */
  come: number[];
  found: number[];
  leave: number[];
  sit: number[];
  end: number;
}

/** Most walk in one after another. The queue waits while somebody has to look for another seat, and for the last one. */
export function timetable(ride: Ride): Timetable {
  const n = ride.sat.length;
  const gap = Math.min(0.32, 4.5 / n);
  const come: number[] = [];
  const found: number[] = [];
  const leave: number[] = [];
  const sit: number[] = [];
  let next = 0;
  for (let who = 0; who < n; who++) {
    const last = who === n - 1;
    const moved = ride.pushed.includes(who);
    if (last) next = Math.max(next, sit[who - 1] ?? 0) + 0.5;
    const walk = last ? 1.2 : who === 0 ? 0.9 : 0.45;
    come.push(next);
    found.push(next + walk);
    leave.push(next + walk + (moved ? 0.5 : 0));
    sit.push(next + walk + (moved ? 1.1 : 0));
    next = who === 0 || moved ? sit[who]! : next + gap;
  }
  return { come, found, leave, sit, end: sit[n - 1]! + 0.1 };
}

export interface Car {
  n: number;
  /** Where each person's own seat is, as a place in the car (row × 5 + column). */
  place: readonly number[];
  ride?: Ride;
  plan?: Timetable;
  time: number;
}

const ACROSS = 6.3; // in seat widths: two walls, five seats and the aisle
const DECK = 1.25; // in rows, at each end
const AISLE = 3.6; // the middle of the aisle
/** The middle of each of the five seats across: three, the aisle, two. */
const COLUMN = [0.8, 1.8, 2.8, 4.4, 5.4];

export function drawCar(canvas: HTMLCanvasElement, s: Car) {
  const width = canvas.clientWidth;
  if (!width) return;
  const rows = s.n / 5;
  const lying = width >= 680;
  // One size of seat for every car: a car of ten seats is a short car, not one with huge seats.
  // Standing up, the whole car should be on the screen with the buttons over it.
  const pitch = lying ? Math.min(52, width / (20 + 2 * DECK)) : Math.max(25, Math.min(34, (innerHeight - 270) / (20 + 2 * DECK)));
  const seat = lying ? Math.min(48, pitch * 1.05) : Math.min(60, width / ACROSS);
  const long = (rows + 2 * DECK) * pitch;
  const wide = ACROSS * seat;
  const height = `${Math.ceil(lying ? wide + 4 : long + 4)}px`;
  if (canvas.style.height !== height) canvas.style.height = height;
  const { c, w, t } = pen(canvas);
  const [ox, oy] = [(w - (lying ? long : wide)) / 2, 2];
  const xy = (u: number, v: number): [number, number] => (lying ? [ox + u, oy + v] : [ox + v, oy + u]);
  const box = (u: number, v: number, du: number, dv: number, r: number) => {
    const [x, y] = xy(u, v);
    c.beginPath();
    c.roundRect(x, y, lying ? du : dv, lying ? dv : du, r);
  };
  /** Along and across of a place. */
  const at = (p: number): [number, number] => [(DECK + Math.floor(p / 5) + 0.5) * pitch, COLUMN[p % 5]! * seat];

  body(c, t, box, rows, pitch, seat);

  // The door at the front.
  const [dx, dy] = xy(DECK * pitch * 0.5, AISLE * seat);
  c.fillStyle = t.muted;
  c.font = font(Math.min(12, pitch * 0.33), false);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('乗り口', dx, dy);

  const { ride, plan, time } = s;
  /** Who sits where by now, by place. */
  const sitter = new Map<number, number>();
  ride?.sat.forEach((own, who) => {
    if (time >= plan!.sit[who]!) sitter.set(s.place[own]!, who);
  });
  const du = pitch * 0.84;
  const dv = seat * 0.9;
  const size = Math.max(11, Math.min(15, pitch * 0.42));
  const first = s.place[0]!;
  const last = s.place[s.n - 1]!;
  for (let p = 0; p < s.n; p++) {
    const [u, v] = at(p);
    const who = sitter.get(p);
    const wrong = who !== undefined && s.place[who] !== p;
    box(u - du / 2, v - dv / 2, du, dv, 6);
    c.fillStyle = who === undefined ? t.bg : wrong ? t.hi : t.soft;
    c.fill();
    c.strokeStyle = wrong ? t.text : t.muted;
    c.lineWidth = wrong ? 2 : 1;
    c.globalAlpha = wrong ? 1 : 0.55;
    c.stroke();
    // The back of the seat: everybody faces the front.
    box(u + du / 2 - du * 0.17, v - dv / 2 + 3, du * 0.1, dv - 6, 2);
    c.fillStyle = wrong ? t.onHi : t.muted;
    c.fill();
    c.globalAlpha = 1;
    if (who !== undefined && !wrong) {
      const [x, y] = xy(u - du * 0.08, v);
      c.font = font(size, false);
      c.fillStyle = t.text;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(who + 1), x, y + 0.5);
    }
  }

  // The two seats to watch: the last one's is marked strongly, the first one's with a broken line.
  const mark = (p: number, name: string, solid: boolean) => {
    const [u, v] = at(p);
    box(u - du / 2 - 2, v - dv / 2 - 2, du + 4, dv + 4, 8);
    c.setLineDash(solid ? [] : [5, 4]);
    c.strokeStyle = t.text;
    c.lineWidth = solid ? 3.5 : 2;
    c.stroke();
    c.setLineDash([]);
    if (sitter.has(p)) return;
    const [x, y] = xy(u - du * 0.08, v);
    c.font = font(Math.min(13, size), true);
    c.fillStyle = t.text;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(name, x, y + 0.5);
  };
  if (first !== last) mark(first, '1の席', false);
  mark(last, `${s.n}の席`, true);

  if (!ride) return;
  // Who was pushed where: from the seat their ticket says to the one they took.
  const round = Math.max(10.5, Math.min(pitch, seat) * 0.4);
  const links = [0, ...ride.pushed].filter((who) => ride.sat[who] !== who);
  for (const who of links) {
    const k = Math.min(1, (time - plan!.leave[who]!) / 0.6);
    if (k <= 0) continue;
    link(c, t, xy(...at(s.place[who]!)), xy(...at(s.place[ride.sat[who]!]!)), ease(k), Math.min(pitch, seat), round);
  }
  // Over the lines: who is in a seat that is not theirs.
  for (const [p, who] of sitter) {
    if (s.place[who] === p) continue;
    const [x, y] = xy(...at(p));
    c.beginPath();
    c.arc(x, y, round, 0, 7);
    c.fillStyle = t.hi;
    c.fill();
    c.strokeStyle = t.onHi;
    c.lineWidth = 1.5;
    c.stroke();
    c.font = font(size);
    c.fillStyle = t.onHi;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(who + 1), x, y + 0.5);
  }

  // Those on their way.
  const door: [number, number] = [-0.1 * pitch, AISLE * seat];
  for (let who = 0; who < s.n; who++) {
    if (time < plan!.come[who]! || time >= plan!.sit[who]!) continue;
    const moved = ride.pushed.includes(who);
    const own = at(s.place[who]!);
    const to = at(s.place[ride.sat[who]!]!);
    // The one without a ticket goes straight to wherever it is; the others to their own seat first.
    const goal = who === 0 ? to : own;
    let u: number;
    let v: number;
    if (time < plan!.found[who]!) {
      const k = (time - plan!.come[who]!) / (plan!.found[who]! - plan!.come[who]!);
      const along = goal[0] - door[0];
      const whole = along + Math.abs(goal[1] - door[1]);
      const gone = k * whole;
      u = door[0] + Math.min(gone, along);
      v = door[1] + Math.sign(goal[1] - door[1]) * Math.max(0, gone - along);
    } else {
      const k = moved ? ease(Math.max(0, (time - plan!.leave[who]!) / 0.6)) : 1;
      u = own[0] + (to[0] - own[0]) * k;
      v = own[1] + (to[1] - own[1]) * k;
      if (who === 0) [u, v] = to;
    }
    const [x, y] = xy(u, v);
    const big = who === 0 || moved || who === s.n - 1;
    const r = Math.min(pitch, seat) * (big ? 0.44 : 0.32);
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = moved || who === 0 ? t.hi : t.text;
    c.fill();
    c.strokeStyle = t.text;
    c.lineWidth = 2;
    c.stroke();
    if (big) {
      c.font = font(12);
      c.fillStyle = moved || who === 0 ? t.onHi : t.bg;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(who + 1), x, y + 0.5);
    }
  }
}

/** The body of the car: walls with windows, a wall between each deck and the seats. */
function body(c: CanvasRenderingContext2D, t: Tones, box: (u: number, v: number, du: number, dv: number, r: number) => void, rows: number, pitch: number, seat: number) {
  const long = (rows + 2 * DECK) * pitch;
  const wide = ACROSS * seat;
  box(0, 0, long, wide, Math.min(pitch, 26));
  c.fillStyle = t.bg;
  c.fill();
  c.strokeStyle = t.text;
  c.lineWidth = 2.5;
  c.stroke();
  c.fillStyle = t.text;
  for (let row = 0; row < rows; row++) {
    for (const v of [seat * 0.08, wide - seat * 0.08 - 4]) {
      box((DECK + row + 0.2) * pitch, v, pitch * 0.6, 4, 2);
      c.fill();
    }
  }
  // Walls at both ends of the seats, open at the aisle.
  for (const u of [(DECK - 0.12) * pitch, (DECK + rows + 0.08) * pitch]) {
    for (const [v, dv] of [[0, (AISLE - 0.4) * seat], [(AISLE + 0.4) * seat, wide - (AISLE + 0.4) * seat]] as const) {
      box(u, v, 3, dv, 1);
      c.fill();
    }
  }
}

/** A bent arrow from one seat to another, as far as `k` of the way. */
function link(c: CanvasRenderingContext2D, t: Tones, a: [number, number], b: [number, number], k: number, unit: number, round: number) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const far = Math.hypot(dx, dy) || 1;
  const bend = Math.min(unit * 1.4, far * 0.18);
  const m: [number, number] = [(a[0] + b[0]) / 2 - (dy / far) * bend, (a[1] + b[1]) / 2 + (dx / far) * bend];
  // From the edge of one number to the edge of the other.
  const toward = (p: [number, number], q: [number, number]): [number, number] => {
    const away = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const step = Math.min(round + 1, away * 0.3);
    return [p[0] + ((q[0] - p[0]) / away) * step, p[1] + ((q[1] - p[1]) / away) * step];
  };
  [a, b] = [toward(a, m), toward(b, m)];
  // The first part of the curve, up to k (de Casteljau).
  const p: [number, number] = [a[0] + (m[0] - a[0]) * k, a[1] + (m[1] - a[1]) * k];
  const e: [number, number] = [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * m[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * m[1] + k * k * b[1]];
  const head = Math.atan2(e[1] - p[1], e[0] - p[0]);
  for (const [style, width] of [[t.bg, 6], [t.text, 2.5]] as const) {
    c.strokeStyle = style;
    c.lineWidth = width;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(...a);
    c.quadraticCurveTo(p[0], p[1], e[0], e[1]);
    c.moveTo(e[0] - Math.cos(head - 0.5) * 10, e[1] - Math.sin(head - 0.5) * 10);
    c.lineTo(...e);
    c.lineTo(e[0] - Math.cos(head + 0.5) * 10, e[1] - Math.sin(head + 0.5) * 10);
    c.stroke();
  }
  c.beginPath();
  c.arc(a[0], a[1], 3.5, 0, 7);
  c.fillStyle = t.text;
  c.fill();
}

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
