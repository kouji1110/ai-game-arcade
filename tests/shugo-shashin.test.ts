import { describe, expect, it } from 'vitest';
import { KINDS, PLACES, addPerson, arrange, careless, defaultState, lens, parseState, shotsNeeded, timer, type Kind, type State } from '../src/lib/shugo-shashin';

/** 決まった順の乱数 */
function random(seed: number) {
  let a = seed;
  return () => ((a = (a * 48271) % 2147483647) / 2147483647);
}

function group(n: number, seed: number): State {
  const r = random(seed);
  const state: State = { people: [], place: 'out', tall: false };
  const kinds: Kind[] = ['adult', 'adult', 'adult', 'teen', 'child', 'small', 'baby'];
  for (let i = 0; i < n; i++) {
    const kind = i === 0 ? 'adult' : kinds[Math.floor(r() * kinds.length)]!;
    const p = addPerson(state, kind)!;
    const k = KINDS[kind];
    const [lo, hi] = kind === 'adult' ? [148, 185] : [k.cm - 12, k.cm + 12];
    p.cm = Math.round(lo + r() * (hi - lo));
    p.chair = kind === 'adult' && r() < 0.25;
  }
  return state;
}

const inFrame = (state: State, shot: ReturnType<typeof arrange>) => {
  const { h, v } = lens(state.tall);
  return shot.spots.every((s) => (Math.abs(s.x) + s.r) / s.z <= h * 0.8401 && (s.y + s.r - shot.height) / s.z <= v * 0.8401 && (s.y - s.r - shot.height) / s.z >= -v);
};

describe('集合写真の並び方', () => {
  it('the example: careless order hides faces, the worked-out one hides none', () => {
    const state = defaultState();
    expect(careless(state).hidden.length).toBeGreaterThanOrEqual(2);
    const shot = arrange(state);
    expect(shot.hidden).toEqual([]);
    expect(shot.short).toBeNull();
    expect(inFrame(state, shot)).toBe(true);
    expect(shot.presser).not.toBeNull();
  });

  it('hides nobody in any group of 2 to 20 when there is room', () => {
    const bad: string[] = [];
    for (let n = 2; n <= 20; n++) {
      for (let seed = 1; seed <= 6; seed++) {
        for (const tall of [false, true]) {
          const state = { ...group(n, n * 100 + seed), tall };
          const shot = arrange(state);
          expect(shot.spots).toHaveLength(n);
          expect(inFrame(state, shot)).toBe(true);
          if (!shot.short && shot.hidden.length) bad.push(`${n}/${seed}/${tall}: ${shot.hidden.length}`);
        }
      }
    }
    expect(bad).toEqual([]);
  }, 30_000);

  it('says that there is no room instead of fitting 20 adults into 6 mats', () => {
    const state: State = { people: [], place: 'r6', tall: false };
    for (let i = 0; i < 20; i++) addPerson(state, 'adult');
    const shot = arrange(state);
    expect(shot.short).not.toBeNull();
    const width = Math.max(...shot.spots.map((s) => s.x)) - Math.min(...shot.spots.map((s) => s.x));
    expect(shot.short === 'deep' || width + 45 > PLACES.r6.width).toBe(true);
    expect(addPerson(state, 'adult')).toBeNull();
  });

  it('counts the shots for blinking and the walk of the one who presses', () => {
    expect(shotsNeeded(2)).toBe(3);
    expect(shotsNeeded(8)).toBe(5);
    expect(shotsNeeded(20)).toBeGreaterThan(shotsNeeded(8));
    const t = timer(arrange(defaultState()));
    expect(t.cm).toBeGreaterThan(150);
    expect(t.enough).toBe(10);
  });

  it('reads back what was kept and falls back to the example', () => {
    const state = defaultState();
    expect(parseState(JSON.stringify(state))).toEqual(state);
    expect(parseState('x')).toEqual(state);
  });
});
