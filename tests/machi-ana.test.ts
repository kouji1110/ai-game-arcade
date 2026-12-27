import { describe, expect, it } from 'vitest';
import { REACH, WORDS, begin, depth, fall, within, type Fall } from '../src/lib/machi-ana';

/** From the mouth of the hole to the core, and from there to the ground of the other side and to the foot of the map. */
const SHAPES = { wide: { top: -2464, end: 384, foot: 824 }, tall: { top: -4932, end: 656, foot: 1644 } };

function ride(top: number) {
  const seen: (Fall & { t: number })[] = [];
  let f = begin(top);
  for (let t = 0; t < 120 && !f.rest; t += 1 / 60) { f = fall(f, 1 / 60); seen.push({ ...f, t }); }
  return seen;
}

describe.each(Object.entries(SHAPES))('穴に落ちる (%s)', (_name, { top, end, foot }) => {
  const seen = ride(top);
  it('comes out on the other side, stays on the map, and ends in the middle', () => {
    const far = Math.max(...seen.map((f) => f.y));
    expect(far).toBeGreaterThan(end + 100);
    expect(far).toBeLessThan(foot - 60);
    expect(seen.at(-1)).toMatchObject({ y: 0, v: 0, rest: true });
  });
  it('is no longer than a short ride', () => {
    expect(seen.find((f) => f.swings === 1)!.t).toBeGreaterThan(6);
    expect(seen.find((f) => f.swings === 1)!.t).toBeLessThan(13);
    expect(seen.at(-1)!.t).toBeLessThan(28);
  });
  it('says every word once its time has come', () => {
    for (const w of WORDS) expect(seen.some((f) => w.is(f, top, end)), w.say[0]).toBe(true);
  });
});

it('does not depend on how often the screen is drawn', () => {
  let [a, b] = [begin(-1916), begin(-1916)];
  for (let i = 0; i < 600; i++) a = fall(a, 1 / 60);
  for (let i = 0; i < 300; i++) b = fall(b, 1 / 30);
  expect(Math.abs(a.y - b.y)).toBeLessThan(2);
});

it('says how deep one is in km', () => {
  expect(depth(-1916, -1916, 384)).toBe(0);
  expect(depth(0, -1916, 384)).toBe(6371);
  expect(depth(800, -1916, 384)).toBe(12742);
});

it('takes hold of the nearest house on that side, or of nothing', () => {
  const doors = [{ id: 'a', side: 'left', y: 0 }, { id: 'b', side: 'left', y: 100 }, { id: 'c', side: 'right', y: 0 }] as const;
  expect(within(doors, 'left', { y: 70, v: 0 })?.id).toBe('b');
  expect(within(doors, 'left', { y: 30, v: 400 })?.id).toBe('b');
  expect(within(doors, 'right', { y: 20, v: 0 })?.id).toBe('c');
  expect(within(doors, 'right', { y: REACH + 20, v: 0 })).toBeUndefined();
});
