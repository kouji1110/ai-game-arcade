/** One lap of 3番バス worked out from its number: who gets on and off where, and what is said when. */
import { jstParts } from '../machi';
import { mulberry } from '../radio/rng';
import { MEET, RIDERS, type Rider } from './riders';
import { LAP, LEG, STAND, STOPS, nextStop } from './route';

export const SEATS = 6;
export interface Trip {
  rider: Rider;
  seat: number;
}
export interface Line {
  /** Seconds after the bus came to the stop. */
  from: number;
  text: string;
  /** Said by the driver, not told. */
  driver?: boolean;
}

function rides(r: Rider, ms: number): boolean {
  const { hour, month, weekday } = jstParts(ms);
  if (r.months && !r.months.includes(month)) return false;
  if (r.weekday !== undefined && r.weekday !== weekday) return false;
  if (!r.hours) return true;
  const [a, b] = r.hours;
  return a < b ? hour >= a && hour < b : hour >= a || hour < b;
}

const ORDER = RIDERS.map((r, i) => ({ r, k: mulberry(77 + i * 31)() })).toSorted((a, b) => a.k - b.k).map(({ r }) => r);
/** How far the list moves on from one lap to the next. */
const TURN = 9;

/** At most one person gets on and one gets off at a stop, and nobody stands. */
export function tripsOf(lap: number): Trip[] {
  const at = lap * LAP * 1000;
  const start = (((lap * TURN) % ORDER.length) + ORDER.length) % ORDER.length;
  const queue = [...ORDER.slice(start), ...ORDER.slice(0, start)].filter((r) => rides(r, at));
  // Those who come only at some hours are let on first, or their hour would pass without them.
  queue.sort((a, b) => Number(!!b.hours) - Number(!!a.hours));
  const taken: Rider[] = [];
  for (const r of queue) {
    if (taken.some((o) => o.from === r.from || o.to === r.to)) continue;
    const full = STOPS.some((_, s) => s >= r.from && s < r.to && taken.filter((o) => s >= o.from && s < o.to).length >= SEATS);
    if (!full) taken.push(r);
  }
  const trips: Trip[] = [];
  for (const rider of taken.toSorted((a, b) => a.from - b.from)) {
    const busy = trips.filter((o) => o.rider.to > rider.from).map((o) => o.seat);
    // From the back, and not all in a heap.
    const seat = [1, 4, 2, 5, 0, 3].find((s) => !busy.includes(s))!;
    trips.push({ rider, seat });
  }
  return trips;
}
/** On the bus once it leaves stop `s`. */
export const aboard = (trips: readonly Trip[], s: number): Trip[] => trips.filter((t) => t.rider.from <= s && t.rider.to > s);

/** Everything told in a lap, stop by stop. `extra(s)` is what the driver adds on the way to stop s. */
export function scriptOf(trips: readonly Trip[], extra: (stop: number) => string | undefined = () => undefined): Line[][] {
  const said = new Map<string, number>();
  const met = new Set<string>();
  return STOPS.map((_, s) => {
    const lines: Line[] = [];
    const off = trips.find((t) => t.rider.to === s);
    const on = trips.find((t) => t.rider.from === s);
    if (off) lines.push({ from: 0, text: off.rider.off });
    if (on) lines.push({ from: off ? STAND / 2 : 0, text: on.rider.on });
    lines.push({ from: STAND, text: `次は、${STOPS[nextStop(s)].name}、${STOPS[nextStop(s)].name}です。`, driver: true });

    const riders = aboard(trips, s);
    const is = (id: string) => riders.some((t) => t.rider.id === id);
    const told: Line[] = [];
    const note = extra(nextStop(s));
    if (note) told.push({ from: 0, text: note, driver: true });
    const pair = MEET.find(([a, b]) => !met.has(a + b) && is(a) && is(b));
    if (pair && told.length < 2) {
      met.add(pair[0] + pair[1]);
      told.push({ from: 0, text: pair[2] });
    }
    // Whoever leaves first speaks first.
    for (const { rider } of riders.toSorted((a, b) => a.rider.to - b.rider.to)) {
      const n = said.get(rider.id) ?? 0;
      if (told.length >= 2 || n >= rider.say.length || (pair && (rider.id === pair[0] || rider.id === pair[1]))) continue;
      said.set(rider.id, n + 1);
      told.push({ from: 0, text: rider.say[n] });
    }
    // The driver's own words come last, just before the stop they are about.
    if (note && told.length > 1) told.push(told.shift()!);
    const first = STAND + 4;
    told.forEach((l, i) => lines.push({ ...l, from: first + (i * (LEG - first)) / Math.max(2, told.length) }));
    return lines;
  });
}
export const lineAt = (script: readonly Line[][], stop: number, t: number): Line | undefined => script[stop].findLast((l) => l.from <= t);
