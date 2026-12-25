import { describe, expect, it } from 'vitest';
import { HOUSES, REACH, START, best, build, fair, houseOf, measure, open, step } from '../public/play/santa-no-shitami/logic.js';

const things = (kind: string, more = {}) => ({ things: [{ kind, x: 50, y: 120, a: -Math.PI / 2, ...more }], goals: [{ x: 50, y: 15 }] });

describe('サンタの下見', () => {
  it('a step goes as far as a leg reaches', () => {
    const g = open(things('block', { x: 10 }));
    step(g, 50, 0);
    expect(g.at.y).toBeCloseTo(START.y - REACH);
    expect(g.noise).toBe(0);
  });

  it('what lies there is heard: a block hurts, a train carries the foot on, a table stops it', () => {
    const block = open(things('block'));
    step(block, 50, 120);
    expect(block).toMatchObject({ noise: 1, hits: [{ kind: 'block' }] });
    const train = open(things('train'));
    step(train, 50, 120);
    expect(train.at.y).toBeCloseTo(103);
    const table = open(things('table', { x: 40, y: 110, w: 20, h: 14 }));
    step(table, 50, 118);
    expect(table.at).toEqual(START);
  });

  it('three noises wake the child, and nothing moves after that', () => {
    const g = open(things('block'));
    for (let i = 0; i < 5; i++) step(g, 50, 120);
    expect([g.over, g.noise, g.steps]).toEqual(['awake', 3, 3]);
  });

  it('the twins want two stockings filled', () => {
    const g = open({ things: [], goals: [{ x: 35, y: 116 }, { x: 65, y: 116 }] });
    step(g, 35, 118);
    expect(g.over).toBeNull();
    step(g, 65, 116);
    expect(g.over).toBe('done');
  });

  it.each(HOUSES.map((h: { id: string }) => [h.id, h]))('%s: straight on fails, a remembered way arrives', (_, plan) => {
    const house = build(plan);
    expect(fair(measure(house, 60), 0.2)).toBe(true);
    // Along a wall neither, but for the very first house.
    if (plan.id !== 'yui') expect(measure(house, 60)!.wall).toBeLessThanOrEqual(0.12);
    // Clean all the way when the feet go where they should.
    const g = open(house);
    for (const q of [...best(house)!, house.goals.at(-1)]) step(g, q.x, q.y);
    expect([g.over, g.noise]).toEqual(['done', 0]);
  });

  it('the houses of two months to come can all be done without a sound, and stay the same', () => {
    const day = Math.floor(Date.UTC(2026, 11, 25) / 864e5);
    for (let i = 0; i < 60; i++) expect(best(houseOf(day + i)), `day ${i}`).not.toBeNull();
    expect(houseOf(day)).toEqual(houseOf(day));
  });
});
