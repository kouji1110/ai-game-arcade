// What makes a night of 「上から消す」 fair. Used by scripts/jutai-ue-days.mjs and tests/jutai-ue.test.ts.
import { rng } from '../../public/play/jutai-wo-kesu/sim.js';
import { createUe, dailyUe, over, playUe, ring, stepUe, tail, won } from '../../public/play/jutai-wo-kesu/ue.js';

/** Sees an animal step out, and `late` seconds later rings the car so many behind the red. only: leaves reds behind the ambulance alone. */
export function reader(road, behind, late, only = false) {
  const run = createUe(road);
  const due = [];
  while (!over(run)) {
    stepUe(run);
    for (const e of run.events) if (e.type === 'cross' && !(only && e.a.for > road.keep)) due.splice(0, 1, run.t + late);
    if (due.length && run.t >= due[0]) {
      due.shift();
      if (run.red) {
        // Whoever looks for a car takes a car: neither the lorry nor the ambulance.
        const no = Math.min(tail(run) + behind, road.cars - 1);
        ring(run, run.cars[no].lorry || run.cars[no].keep ? no - 1 : no);
      }
    }
  }
  return run;
}

/** Rings the next lorry as soon as the red is `behind` cars before it; reds behind the ambulance are left alone. */
export function lorry(road, behind) {
  const run = createUe(road);
  while (!over(run)) {
    stepUe(run);
    if (!run.red || !run.calls || (road.keep >= 0 && run.red.from > road.keep)) continue;
    const next = road.lorries.find((l) => l > run.red.n);
    if (next !== undefined && next - run.red.n <= behind) ring(run, next);
  }
  return run;
}

/** Of 20 people who ring any car at any moment, how many win. */
export const lucky = (road) =>
  Array.from({ length: 20 }, (_, k) => {
    const r = rng((k + 1) * 7919);
    const calls = Array.from({ length: road.calls }, () => [Math.floor((4 + r() * 50) * 30), 2 + Math.floor(r() * 28)]).sort((a, b) => a[0] - b[0]);
    return won(playUe(road, calls));
  }).filter(Boolean).length;

const EYES = [4, 5, 6].flatMap((b) => [1.5, 3].map((l) => [b, l]));

/** The number of cars that may stop, or 0 when the night is not fair. week: 0 is Sunday. */
export function fair(week, seed) {
  if (week === 0) {
    const road = dailyUe(week, seed, 34);
    if (won(playUe(road)) || !won(reader(road, 5, 2, true))) return 0;
    if (EYES.filter(([b, l]) => won(reader(road, b, l, true))).length < 5) return 0;
    return EYES.some(([b, l]) => won(reader(road, b, l))) || lucky(road) > 4 ? 0 : 34;
  }
  if (week === 6) {
    const none = playUe(dailyUe(week, seed, 0)).stood;
    if (none < 14) return 0;
    const most = Math.max(5, ...[4, 5, 6, 7].map((b) => lorry(dailyUe(week, seed, 0), b).stood));
    if (most > 8 || none <= most + 6) return 0;
    const road = dailyUe(week, seed, most);
    return EYES.filter(([b, l]) => won(reader(road, b, l))).length > 1 || lucky(road) > 4 ? 0 : most;
  }
  const none = playUe(dailyUe(week, seed, 0)).stood;
  if (none < 14 || reader(dailyUe(week, seed, 0), 5, 2).stood > 9) return 0;
  const seen = EYES.map(([b, l]) => reader(dailyUe(week, seed, 0), b, l).stood).sort((a, b) => a - b);
  const most = Math.max(5, seen[4]);
  if (most > 9 || none <= most + 6) return 0;
  return lucky(dailyUe(week, seed, most)) > 5 ? 0 : most;
}
