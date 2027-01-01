import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/lib/machi';
import { ARTISTS, FOOD, GROUND, HELD, PARTS, TOOLS, portraitOf, type Facts, type Opened } from '../src/lib/nigaoe';
import { HELD_THINGS, shift, strokesOf } from '../src/lib/nigaoe-draw';
import { mulberry } from '../src/lib/radio/rng';
import { TOWNSPEOPLE } from '../src/lib/soudan';

const TOWN: Opened[] = PLACES.map((p) => ({ ref: p.ref, title: 'あ'.repeat(30), kind: p.kind ?? (p.ref.startsWith('game:') ? '遊ぶ' : p.ref.startsWith('art:') ? '見る' : '読む'), at: p.district.id }));
const nobody: Facts = { opened: [], favs: 0, spoke: false, solved: 0, hour: 13 };
const visitor = (seed: number): Facts => {
  const dice = mulberry(seed);
  const n = Math.floor(dice() ** 2 * 80);
  return { opened: Array.from({ length: n }, () => TOWN[Math.floor(dice() * TOWN.length)]!).filter((o, i, all) => all.indexOf(o) === i), ...(n > 0 && { last: 'い'.repeat(30) }), favs: Math.floor(dice() * 3), spoke: dice() < 0.3, solved: Math.floor(dice() * 2), hour: Math.floor(dice() * 24) };
};

describe('町の人がかいた、あなたの似顔絵', () => {
  it('is drawn whole by one person, and every clue is short', () => {
    const shapes = new Set<string>();
    for (let n = 0; n < 500; n++) {
      const one = portraitOf(visitor(n), n % 4);
      for (const { part, say } of one.why) expect([...say].length, `${part} ${say}`).toBeLessThanOrEqual(52);
      expect([...one.say].length, one.say).toBeLessThanOrEqual(52);
      expect(one.say).not.toBe('');
      const { under, over } = strokesOf(one);
      for (const q of [...under, ...over]) expect(q.d, JSON.stringify(one.shapes)).toMatch(/^M[-\d]/);
      expect(JSON.stringify([under, over])).not.toMatch(/NaN|undefined/);
      for (const part of PARTS) shapes.add(`${part}:${one.shapes[part]}`);
    }
    // Every shape that was drawn can come out, but those of an empty browser
    expect(shapes.size).toBeGreaterThanOrEqual(5 + 5 + 5 + 1 + 5);
  });

  it('says only what this browser really holds', () => {
    const empty = portraitOf(nobody);
    expect(empty.shapes).toMatchObject({ head: 'plain', mouth: 'shut' });
    expect([empty.held, empty.why]).toEqual([undefined, []]);
    const one = TOWN.find((o) => o.ref === 'game:takoage')!;
    const kite = portraitOf({ ...nobody, opened: [{ ...one, title: '凧あげ' }], last: '凧あげ' });
    expect(kite.held).toBe('tako');
    expect(kite.say).toContain('『凧あげ』');
    expect(kite.why[1]!.say).toContain('1つ');
    expect(portraitOf({ ...nobody, hour: 1 }).shapes.eyes).toBe('sleepy');
  });

  it('is the same drawing until one asks for somebody else, who has another tool', () => {
    const v = visitor(7);
    expect(portraitOf(v)).toEqual(portraitOf(v));
    for (let n = 0; n < 60; n++) {
      const turns = [0, 1, 2, 3, 4, 5].map((t) => portraitOf(visitor(n), t));
      expect(new Set(turns.map((t) => t.tool)).size).toBe(6);
    }
    expect(new Set(Object.keys(ARTISTS).map((_, t) => portraitOf(v, t).by.id)).size).toBe(Object.keys(ARTISTS).length);
    // They go by something else that is just as true
    const two = { ...nobody, opened: ['game:takoage', 'game:sekken-suberi', 'story:mikan-ga-hitotsu'].map((ref) => TOWN.find((o) => o.ref === ref)!), favs: 1 };
    const [a, b] = [portraitOf(two, 0), portraitOf(two, 1)];
    expect([a.shapes.head, b.shapes.head, a.shapes.mouth, b.shapes.mouth]).toEqual(['run', 'pile', 'eat', 'smile']);
    expect(a.held).not.toBe(b.held);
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
