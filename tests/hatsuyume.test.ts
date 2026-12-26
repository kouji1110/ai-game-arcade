import { describe, expect, it } from 'vitest';
import * as L from '../public/play/hatsuyume/logic.js';
import { PICTURES } from '../public/play/hatsuyume/dreams.js';
import { PEOPLE } from '../public/play/hatsuyume/room.js';

const run = (night: (typeof L.NIGHTS)[number], ...tools: string[]) => tools.reduce(L.touch, L.begin(night));

describe('初夢は、作れます', () => {
  it('every night can be done within its touches, with something to spare', () => {
    for (const [i, n] of L.NIGHTS.entries()) {
      const way = L.solve(L.begin(n));
      expect(way, `${i + 1}`).not.toBeNull();
      expect(way!.length, `${i + 1}`).toBeLessThan(n.limit);
      expect(PEOPLE).toHaveProperty(n.who);
    }
  });
  it('has a picture for every dream, and a way to every one of them', () => {
    expect(Object.keys(L.DREAMS)).toHaveLength(39);
    for (const d of [...Object.keys(L.DREAMS), ...Object.keys(L.PLAIN)]) expect(PICTURES[d as keyof typeof PICTURES]?.().length, d).toBeGreaterThan(200);
    for (const d of Object.keys(L.DREAMS)) expect(L.solve(L.begin({ ...L.FREE, wants: [d] } as never), 6), d).not.toBeNull();
  });
  it('makes the body light for two touches after the cat has gone', () => {
    const free = L.FREE as never;
    expect(run(free, 'surume', 'neko').dream).toBe('kaijuu');
    expect(run(free, 'surume', 'neko', 'neko').dream).toBe('taka');
    expect(run(free, 'surume', 'neko', 'neko', 'mado').dream).toBe('taka');
    expect(run(free, 'surume', 'neko', 'neko', 'mado', 'yutanpo').dream).toBe('surume');
  });
  it('lets the mosquito coil make dreams of its own', () => {
    const free = L.FREE as never;
    expect(run(free, 'senko').dream).toBe('senko');
    expect(run(free, 'senko', 'yutanpo').dream).toBe('natsuyasumi');
    expect(run(free, 'senko', 'mizu').dream).toBe('katatsumuri');
    expect(run(free, 'senko', 'neko', 'neko', 'mado').dream).toBe('ginga');
    // 前からある夢の番号（だれにたのむかが決まる）は、ずらさない
    expect(Object.keys(L.DREAMS).indexOf('kikyuu')).toBe(30);
  });
  it('keeps the habits of its sleepers', () => {
    const [, , , jii, , neko, kame] = L.NIGHTS as [never, never, never, never, never, never, never];
    expect(run(jii, 'mikan', 'mizu', 'neko')).toMatchObject({ turned: true, dream: 'kikyuu' });
    expect(run(neko, 'mizu')).toMatchObject({ awake: true, shock: true });
    expect(run(kame, 'mikan').dream).toBe('none');
    expect(run(kame, 'mikan', 'neko').dream).toBe('mikan');
  });
  it('wakes when touched too often, and does not count the same smell twice', () => {
    const [first] = L.NIGHTS as [never];
    expect(run(first, 'musubi', 'musubi').moves).toBe(1);
    expect(run(first, ...Array(6).fill('mado')).awake).toBe(true);
  });
});
