import { describe, expect, it } from 'vitest';
import * as L from '../public/play/hatsuyume/logic.js';
import * as W from '../public/play/hatsuyume/wake.js';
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

describe('わたしが寝る', () => {
  it('has nights whose dreams tell what was done, none of them told twice', () => {
    for (const [i, n] of W.MINE.entries()) {
      const seen = W.dreams(n.way);
      expect(seen, `${i + 1}`).not.toContain(null);
      const all = W.ways(seen, n.tools);
      // 最後の夜だけは、つぎの2つの順番がどちらでもよい
      expect(all, `${i + 1}`).toHaveLength(n.last ? 2 : 1);
      for (const w of all) expect(W.check(w, seen)).toBeNull();
      expect(W.confess(n.way).every((c: { who: string; line: string }) => PEOPLE[c.who as keyof typeof PEOPLE] && c.line)).toBe(true);
    }
  });
  it('says where the dream first turns into another one', () => {
    const seen = W.dreams(['surume', 'neko', 'yutanpo', 'neko', 'senko']);
    // ゆたんぽのかわりにまど: ちがいが見えるのは、軽くなって飛んだあと
    expect(W.check(['surume', 'neko', 'mado', 'neko', 'senko'], seen)).toEqual({ at: 4, got: 'ginga' });
    expect(W.check(['surume', 'surume', 'mado', 'neko', 'senko'], seen)).toEqual({ at: 1, got: null });
  });
  it('makes another night with one answer, and carries a night in a link', () => {
    let a = 5;
    const random = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i += 1) {
      const way = W.another(random);
      expect(W.ways(W.dreams(way))).toEqual([way]);
      expect(W.decode(W.code(way))).toEqual(way);
    }
    expect(W.code(['musubi', 'neko', 'mado'])).toBe('0167');
    expect(W.decode('0167')).toEqual(['musubi', 'neko', 'mado']);
    for (const bad of ['', '12', '1167', '0011', '123456789', 'abcd']) expect(W.decode(bad), bad).toBeNull();
  });
  it('has one night with a turn of my own, which takes the cat and the water away at once', () => {
    const { way, tools } = W.MINE.at(-1)!;
    expect(way).toContain(W.SELF);
    const seen = W.dreams(way);
    // どかしたのがねこだけ・手だけなら、ちがう夢になる
    for (const t of ['neko', 'mizu']) expect(W.check(way.map((x: string) => (x === W.SELF ? t : x)), seen)).not.toBeNull();
    expect(W.lying(way, way.indexOf(W.SELF) + 1)).toEqual(['mado']);
    expect(W.confess(way).at(-1)).toMatchObject({ tool: 'neko', on: true });
    expect(W.decode(W.code(way))).toEqual(way);
    expect(W.toolsFor(way)).toEqual(tools);
  });
  it('knows what was put there and what was taken away', () => {
    expect(W.confess(['neko', 'neko', 'kutsu']).map((c: { on: boolean }) => c.on)).toEqual([true, false, true]);
  });
});
