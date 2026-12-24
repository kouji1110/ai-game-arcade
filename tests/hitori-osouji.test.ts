/** ひとりで大そうじ: every room can be done, and the rules hold where players lean on them. */
import { describe, expect, it } from 'vitest';
import { ahead, initial, openDoors, parseRoom, run, step, walkTo } from '../public/play/hitori-osouji/logic.js';
import { ROOMS, turnRoom } from '../public/play/hitori-osouji/rooms.js';

interface Room { name: string; need: number; steps: number; map: string[]; answer: string[] }

describe('rooms', () => {
  it.each((ROOMS as Room[]).map((r) => [r.name, r] as const))('%s is clean after its answer', (_, r) => {
    expect(new Set(r.map.map((row) => row.length)).size).toBe(1);
    expect(r.answer).toHaveLength(r.need);
    const { cleanAt } = run(parseRoom(r.map), r.answer, r.steps);
    expect(cleanAt).toBeGreaterThan(0);
    expect(cleanAt).toBeLessThanOrEqual(r.steps);
  });
  it('are the same rooms when they are turned for an upright phone', () => {
    for (const r of ROOMS as Room[]) {
      const t = turnRoom(r) as Room;
      expect(run(parseRoom(t.map), t.answer, r.steps).cleanAt, r.name).toBe(run(parseRoom(r.map), r.answer, r.steps).cleanAt);
      expect(turnRoom(t)).toEqual(r);
    }
  });
  it('have names of their own', () => {
    expect(new Set((ROOMS as Room[]).map((r) => r.name)).size).toBe(ROOMS.length);
  });
});

describe('rules', () => {
  const room = parseRoom(['######', '#....#', '#.22.#', '#S...#', '######']);
  const at = (x: number, y: number) => y * 6 + x;
  const stand = (...people: number[]) => ({ ...initial(room, people.length), people });

  it('a chest for two moves only when two stand side by side', () => {
    expect(step(room, stand(at(2, 3), at(3, 3)), ['U', 'U']).moved).toEqual([0]);
    expect(step(room, stand(at(2, 3)), ['U']).moved).toEqual([]);
    // two people in the same spot are still one pair of hands wide
    expect(step(room, stand(at(2, 3), at(2, 3)), ['U', 'U']).moved).toEqual([]);
    // and it will not go into somebody
    expect(step(room, stand(at(2, 3), at(3, 3), at(2, 1)), ['U', 'U', 'W']).moved).toEqual([]);
  });

  it('a door is open while its mat is held down, by a person or a box', () => {
    const r = parseRoom(['######', '#S1Aa#', '######']);
    const s = initial(r, 1);
    expect(openDoors(r, s).size).toBe(0);
    expect(openDoors(r, step(r, s, ['R']).state).size).toBe(1);
  });

  it('says in how many steps an earlier self leans on a chest, and never walks through one', () => {
    const takes = ['WWUW'];
    const sim = run(room, [...takes, ''], 6);
    // the first self stands at S, under no chest: it walks up and never meets it
    expect(ahead(room, sim, takes, 0)[0].push).toBeNull();
    const right = ['UWR'];
    const other = run(room, [...right, ''], 6);
    expect(ahead(room, other, right, 0)[0].push).toEqual({ in: 2, from: at(1, 2), cell: at(2, 2) });
    expect(ahead(room, other, right, 3)[0].push).toBeNull();
    const s = initial(room, 1);
    expect(walkTo(room, s, at(1, 3), at(4, 1))).toHaveLength(5);
    expect(walkTo(room, s, at(1, 3), at(2, 2))).toBeNull();
  });
});
