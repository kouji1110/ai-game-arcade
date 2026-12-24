import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/lib/machi';
import { ARTISTS, FOOD, GROUND, HELD, PARTS, TOOLS, portraitOf, type Facts, type Opened } from '../src/lib/nigaoe';
import { HELD_THINGS, shift, strokesOf } from '../src/lib/nigaoe-draw';
import { mulberry } from '../src/lib/radio/rng';
import { TOWNSPEOPLE } from '../src/lib/soudan';

const TOWN: Opened[] = PLACES.map((p) => ({ ref: p.ref, title: 'あ'.repeat(30), kind: p.kind ?? (p.ref.startsWith('game:') ? '遊ぶ' : p.ref.startsWith('art:') ? '見る' : '読む'), at: p.district.id, area: p.district.name }));
const nobody: Facts = { opened: [], recent: 0, favs: 0, spoke: false, solved: 0, hour: 13 };
const visitor = (seed: number): Facts => {
  const dice = mulberry(seed);
  const n = Math.floor(dice() ** 2 * 80);
  return { opened: Array.from({ length: n }, () => TOWN[Math.floor(dice() * TOWN.length)]!).filter((o, i, all) => all.indexOf(o) === i), recent: Math.min(n, 6), favs: Math.floor(dice() * 3), spoke: dice() < 0.3, solved: Math.floor(dice() * 2), hour: Math.floor(dice() * 24) };
};

describe('町の人がかいた、あなたの似顔絵', () => {
  it('has every part drawn by somebody else with a tool of their own, in words that fit under them', () => {
    const shapes = new Set<string>();
    for (let s = 0; s < 500; s++) {
      const five = portraitOf(visitor(s), s % 4);
      expect(five.map((p) => p.part)).toEqual([...PARTS]);
      expect(new Set(five.map((p) => p.tool)).size).toBe(5);
      expect(new Set(five.map((p) => p.by.id)).size).toBe(5);
      for (const p of five) {
        expect([...p.say].length, p.say).toBeLessThanOrEqual(52);
        const { under, over } = strokesOf(p);
        for (const q of [...under, ...over]) expect(q.d, `${p.part} ${p.shape} ${p.held}`).toMatch(/^M[-\d]/);
        expect(JSON.stringify([under, over])).not.toMatch(/NaN|undefined/);
        shapes.add(`${p.part}:${p.shape}`);
      }
    }
    // Every shape that was drawn can come out, but those of an empty browser
    expect(shapes.size).toBeGreaterThanOrEqual(5 + 5 + 5 + 1 + 5);
  });

  it('says only what this browser really holds', () => {
    const [head, , mouth, body] = portraitOf(nobody);
    expect(head!.shape).toBe('plain');
    expect([mouth!.shape, body!.shape, body!.held]).toEqual(['shut', 'blank', undefined]);
    const one = TOWN.find((o) => o.ref === 'game:takoage')!;
    const kite = portraitOf({ ...nobody, opened: [{ ...one, title: '凧あげ' }], recent: 1 });
    expect(kite[3]!.held).toBe('tako');
    expect(kite[3]!.say).toContain('『凧あげ』');
    expect(kite[1]!.say).toContain('1軒');
    expect(portraitOf({ ...nobody, hour: 1 })[1]!.shape).toBe('sleepy');
  });

  it('is the same drawing until one says that it is not like oneself, and then others come', () => {
    const v = visitor(7);
    const who = (turn: number) => portraitOf(v, turn).map((p) => p.by.id).join();
    expect(who(0)).toBe(who(0));
    expect(who(1)).not.toBe(who(0));
    // They go by something else that is just as true
    const [game, story] = [TOWN.find((o) => o.ref === 'game:takoage')!, TOWN.find((o) => o.ref === 'story:mikan-ga-hitotsu')!];
    const two = { ...nobody, opened: [game, game, story].map((o, i) => (i === 1 ? TOWN.find((q) => q.ref === 'game:sekken-suberi')! : o)), favs: 1 };
    const seen = [0, 1].map((turn) => portraitOf(two, turn).map((p) => `${p.shape}${p.held ?? ''}`));
    expect(seen[0]![0]).toBe('run');
    expect(seen[1]![0]).toBe('pile');
    expect([seen[0]![2], seen[1]![2]]).toEqual(['eat', 'smile']);
    expect(seen[0]![3]).not.toBe(seen[1]![3]);
  });

  it('knows only people, houses and districts that exist', () => {
    const [people, refs, districts] = [TOWNSPEOPLE.map((p) => p.id), new Set(PLACES.map((p) => p.ref)), new Set(PLACES.map((p) => p.district.id))];
    for (const [id, tool] of Object.entries(ARTISTS)) { expect(people).toContain(id); expect(TOOLS).toHaveProperty(tool); }
    for (const ref of [...Object.keys(HELD), ...FOOD]) expect(refs.has(ref), ref).toBe(true);
    for (const id of Object.keys(GROUND)) expect(districts.has(id), id).toBe(true);
    for (const thing of Object.values(HELD)) expect(HELD_THINGS).toContain(thing);
  });

  it('moves a shape without bending it', () => expect(shift('M0 1L2 3a4 4 0 1 0 8 0H5V6Z', 10, 20)).toBe('M10 21L12 23a4 4 0 1 0 8 0H15V26Z'));
});

describe('町の地図の家', () => {
  // From 2026-12-24 on the lit windows lay over the links, and pressing a house did nothing: only its name did.
  it('lets a press through the pictures', () => expect(readFileSync('src/styles/machi.css', 'utf8')).toMatch(/\.machi-pane > svg \{\s*pointer-events: none;/));
});
