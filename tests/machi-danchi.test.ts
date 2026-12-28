import { describe, expect, it } from 'vitest';
import { LODGERS, PLACES } from '../src/lib/machi';
import { ROOMS, UNOPENED, drawRoom, gaps, residents } from '../src/lib/machi-danchi';

const work = (title: string, day: string) => ({ title, kind: '遊ぶ' as const, href: `/x/${title}/`, day });

/** 雲の上のマンション: who has no house on 町の地図 lives here. */
describe('the building on the cloud', () => {
  it('takes in every work without a house by itself, the newest last', () => {
    const works = new Map([['game:new', work('new', '2027-02-01')], ['game:housed', work('housed', '2026-01-01')], ['game:moto-wa', work('moto', '2026-12-28')]]);
    const refs = residents(works, new Set(['game:housed']), (p) => `/${p}`).map((r) => r.ref);
    expect(refs[0]).toBe('game:moto-wa');
    expect(refs.at(-1)).toBe('game:new');
    expect(refs).not.toContain('game:housed');
    expect(refs).toContain('page:lab/gyakuten/');
  });
  it('shows boxes until somebody draws the room', () => {
    expect(drawRoom('game:new')).toContain(UNOPENED.art);
  });
  it('tells the end of every page who lives here', () => {
    expect(LODGERS).toEqual(Object.keys(ROOMS));
  });
  it('gives nobody a room who has a house', () => {
    const housed = new Set(PLACES.map((p) => p.ref));
    for (const [ref, room] of Object.entries(ROOMS)) {
      expect(housed.has(ref), ref).toBe(false);
      if (ref.startsWith('page:')) expect(room.label && room.kind && room.day, ref).toBeTruthy();
      expect(room.art, ref).not.toMatch(/NaN|undefined/);
    }
  });
  it('fills the last floor with beams', () => {
    expect([gaps(8, 4), gaps(9, 4), gaps(9, 2), gaps(11, 4)]).toEqual([0, 3, 1, 1]);
  });
});
