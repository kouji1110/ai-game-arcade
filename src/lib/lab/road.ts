import type { Rnd } from './rng';

export const CARS = 4000;
/** up: 細い道→広い道、down: 広い道→細い道、cut: 細い道→近道→細い道 */
export type Way = 'up' | 'down' | 'cut';
export type Flow = Record<Way, number>;
/** A narrow road takes one minute for every 100 cars on it, a wide one always 45. */
export function minutes(f: Flow): Flow {
  const first = (f.up + f.cut) / 100;
  const second = (f.down + f.cut) / 100;
  return { up: first + 45, down: 45 + second, cut: first + second };
}
export const average = (f: Flow) => {
  const m = minutes(f);
  return (f.up * m.up + f.down * m.down + f.cut * m.cut) / CARS;
};
export const calm = (): Flow => ({ up: CARS / 2, down: CARS / 2, cut: 0 });
/** The next morning: some drivers look at yesterday's times and change to the quickest way open to them. */
export function nextDay(f: Flow, open: boolean, rnd: Rnd): Flow {
  const now: Flow = { ...f };
  if (!open) {
    now.up += now.cut / 2;
    now.down += now.cut / 2;
    now.cut = 0;
  }
  const m = minutes(now);
  const ways: Way[] = open ? ['up', 'down', 'cut'] : ['up', 'down'];
  const quick = ways.reduce((a, b) => (m[b] < m[a] ? b : a));
  for (const w of ways) {
    const lost = m[w] - m[quick];
    if (lost < 0.4) continue;
    const move = Math.min(now[w], Math.round(now[w] * Math.min(0.22, lost * 0.012) * (0.8 + rnd() * 0.4) + 4));
    now[w] -= move;
    now[quick] += move;
  }
  return now;
}
