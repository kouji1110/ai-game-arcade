import { describe, expect, it } from 'vitest';
import { HALT, LEG, MINE, SEATS, STOPS, THINGS, WEEK, begin, earliest, go, makeWeek, points, step, taken, telling } from '../public/play/oriru-eki/logic.js';
import { LAST, NAP_HALT, NEED, SORRY, TALK, VAGUE, beginNap, makeNaps, napPoints, playNap, rouse, stepNap } from '../public/play/oriru-eki/nap.js';
import { play } from '../public/play/oriru-eki/players.js';

const weeks = Array.from({ length: 80 }, (_, i) => makeWeek(i + 1));
const mean = (who: string) => weeks.reduce((a, w, i) => a + play(w, who, i + 1).total, 0) / weeks.length;
const run = (s: ReturnType<typeof begin>, seconds: number) => {
  const out = [];
  for (let t = 0; t < seconds; t += 0.05) out.push(...step(s, 0.05));
  return out;
};

describe('降りる駅だけ知っている', () => {
  it('is won by who remembers, not by who only watches, and least by who does neither', () => {
    const [random, signs, memory, both] = ['random', 'signs', 'memory', 'both'].map(mean) as [number, number, number, number];
    expect(random).toBeLessThan(signs);
    expect(memory).toBeGreaterThan(signs * 1.3);
    expect(both).toBeGreaterThan(memory);
    expect(play({ days: WEEK }, 'both', 1).total).toBeGreaterThan(play({ days: WEEK }, 'signs', 1).total);
  });
  it('everybody gets off where they always do, unless they carry something else', () => {
    for (const { cast, days } of weeks) {
      for (const day of days) for (const p of day.seats) {
        const usual = cast.find((c) => c.id === p.id)!.to;
        const has = THINGS[p.has as keyof typeof THINGS];
        expect(p.to).toBe(p.has ? (has === MINE ? 8 : has) : usual);
      }
      expect(days.every((d) => earliest(d) <= 3)).toBe(true);
    }
    // はじめの1週間も: 物のない日の駅は、1つだけ
    const usual = new Map<string, number>();
    for (const p of WEEK.flatMap((d) => d.seats)) {
      if (p.has && p.has !== 'hon' && p.id !== 'ichiba' && p.id !== 'tsuri') continue;
      if (p.id === 'ichiba' && p.has !== 'kago') continue;
      if (p.id === 'tsuri' && p.has !== 'sao') continue;
      expect(usual.get(p.id) ?? p.to, p.id).toBe(p.to);
      usual.set(p.id, p.to);
    }
  });
  it('starts every day with six people sitting and nobody in anybody else’s place', () => {
    for (const d of [...WEEK, ...weeks.flatMap((w) => w.days)]) {
      const stand = [d.me, ...d.others.map((o) => o.at)];
      expect(d.seats).toHaveLength(SEATS);
      expect(new Set(d.seats.map((p) => p.id)).size).toBe(SEATS);
      expect(new Set(stand).size).toBe(stand.length);
    }
  });
  it('the one who stands in front sits down; the first day teaches it', () => {
    const s = begin(WEEK[0]!);
    run(s, LEG + HALT);
    expect(s.seats[2]!.id).toBe('r1');
    expect(go(s, 3)).toBe(true);
    const seen = run(s, LEG + HALT);
    expect(seen.some((e) => e.what === 'mine')).toBe(true);
    expect(points(s)).toBe(5);
    expect(STOPS[s.sat]).toBe('学園');
  });
  it('nobody takes a strap that is held, and a fidget is not a farewell', () => {
    const s = begin(WEEK[1]!);
    expect(taken(s, 4)).toBe(true);
    expect(go(s, 4)).toBe(false);
    run(s, LEG - 1);
    expect(telling(s, s.seats[0]!)).toBe(1);
    expect(telling(s, s.seats[4]!)).toBe(2);
  });
});

describe('降りる駅だけ知っている: みんなを起こす', () => {
  const trains = Array.from({ length: 60 }, (_, i) => makeNaps(i));
  const total = (who: string) => trains.reduce((a, w) => a + playNap(w, who).reduce((x: number, d: { points: number }) => x + d.points, 0), 0) / trains.length;
  it('is won by who listens and remembers, never by who wakes everybody', () => {
    const [all, talk, things, memory] = ['all', 'talk', 'things', 'memory'].map(total) as [number, number, number, number];
    expect(all).toBeLessThan(10);
    expect(talk).toBeGreaterThan(all * 2);
    expect(things).toBeGreaterThan(talk);
    expect(memory).toBeGreaterThan(things);
    expect(playNap(trains[0]!, 'memory').map((d: { good: number }) => d.good)).toEqual(NEED); // みんな起こせる
  });
  it('nobody says the name of a station in their sleep, and nobody is silent who was never seen', () => {
    for (const line of [...Object.values(TALK).flat(), ...VAGUE]) for (const name of STOPS) expect(line).not.toContain(name);
    for (const { days } of trains) {
      const met = new Set<string>();
      for (const day of days) {
        const all = [...day.seats, ...day.wait] as { id: string; to: number; usual: number; quiet?: boolean; talk: string[] }[];
        for (const p of all) if (p.quiet) expect(met.has(p.id), p.id).toBe(true);
        for (const p of all) if (p.id !== 'new') met.add(p.id);
        for (const p of all) if (p.to <= LAST && !p.quiet) expect(TALK[p.usual as 1], p.id).toContain(p.talk[0]);
        expect(day.seats).toHaveLength(SEATS);
      }
    }
  });
  it('the wrong person costs time and a point, and says where they get off', () => {
    const s = beginNap(trains[0]!.days[0]!, 0);
    const i = s.seats.findIndex((p: { to: number }) => p.to > 1);
    rouse(s, i);
    while (!s.wrong.length) stepNap(s, 0.05);
    expect(s.sorry).toBe(SORRY);
    expect(rouse(s, 3)).toBe(false);
    expect(s.seats[i]!.state).toBe('huh');
    expect(napPoints(s)).toBe(0);
  });
  it('who is not woken rides one station too far, and dreams of it the next day', () => {
    const day = trains[0]!.days[0]!;
    const s = beginNap(day, 0);
    for (let t = 0; t < 10 + NAP_HALT + 0.2; t += 0.05) stepNap(s, 0.05);
    expect(s.missed).toHaveLength(1);
    const { id } = s.missed[0]!;
    const seen = [];
    for (let t = 0; t < 10 + NAP_HALT; t += 0.05) seen.push(...stepNap(s, 0.05));
    expect(seen.some((e) => e.what === 'left' && e.who.id === id)).toBe(true);
    expect(beginNap(day, 1, [id]).seats.find((p: { id: string }) => p.id === id)!.talk[0]).toContain('寝すごして学園');
  });
});
