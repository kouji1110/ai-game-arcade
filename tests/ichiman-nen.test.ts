import { describe, expect, it } from 'vitest';
import { effect, later, measure } from '../public/play/ichiman-nen/change.js';
import { CRAYONS } from '../public/play/ichiman-nen/draw.js';
import { packEgg, readEgg } from '../public/play/ichiman-nen/egg.js';
import { createEngine } from '../public/play/ichiman-nen/engine.js';
import { LATE, createIsland, found } from '../public/play/ichiman-nen/evolve.js';
import { FINDS } from '../public/play/ichiman-nen/finds.js';
import { LIMIT, bodyOf, boxOf, gaitLength, inherit, miscopy, random } from '../public/play/ichiman-nen/genome.js';
import { icon } from '../public/play/ichiman-nen/icons.js';
import { pack, toEngine, unpack } from '../public/play/ichiman-nen/keep.js';
import { MAX_STROKES } from '../public/play/ichiman-nen/rig.js';
import { SAMPLE, STARTERS } from '../public/play/ichiman-nen/sample.js';
import { FAVS, KEEP, createShelf, okPast } from '../public/play/ichiman-nen/shelf.js';
import { createSim, trial } from '../public/play/ichiman-nen/sim.js';
import { bands } from '../public/play/ichiman-nen/tree.js';
import { EVENTS, HOMES, START, newIsland, placeOf } from '../public/play/ichiman-nen/world.js';

type Pt = [number, number];
type Line = { pts: Pt[] };
const DOG = { ...found(STARTERS[1], CRAYONS), name: 'いぬ' };

describe('かきまちがえた子', () => {
  it('stays one body that can move, and inside the limits, after 300 miscopies in a row', () => {
    const rnd = random(4);
    let strokes = DOG.strokes;
    let bodies = 0;
    for (let i = 0; i < 300; i++) {
      strokes = miscopy(strokes, rnd);
      const b = boxOf(strokes);
      expect(strokes.length).toBeGreaterThan(0);
      expect(strokes.length).toBeLessThanOrEqual(MAX_STROKES);
      expect(b.w).toBeLessThan(LIMIT.w + 60);
      expect(b.h).toBeLessThan(LIMIT.h + 60);
      expect(strokes.flatMap((s: Line) => s.pts.flat()).every(Number.isFinite)).toBe(true);
      const rig = bodyOf(strokes);
      if (rig) bodies++;
    }
    expect(bodies).toBeGreaterThan(280);
  });

  it('keeps no line floating away from the rest', () => {
    const rnd = random(9);
    let strokes = DOG.strokes;
    for (let i = 0; i < 120; i++) {
      strokes = miscopy(strokes, rnd);
      const rig = bodyOf(strokes);
      if (!rig) continue;
      // Lines that touch are joined at a node; a far one would be tied on with a long invisible bone.
      const long = rig.bones.filter(([a, b]: number[]) => Math.hypot(rig.nodes[a!].x - rig.nodes[b!].x, rig.nodes[a!].y - rig.nodes[b!].y) > LIMIT.w);
      expect(long).toEqual([]);
    }
  });

  it('walks like its parent when it is drawn the same', () => {
    const rnd = random(1);
    const rig = bodyOf(DOG.strokes);
    const gait = inherit(rig, null, null, rnd);
    expect(gait).toHaveLength(gaitLength(rig));
    expect(inherit(rig, rig, gait, rnd)).toEqual(gait);
  });
});

describe('島', () => {
  it('has a place to stand for every starter in every home', () => {
    const isle = newIsland();
    for (const drawing of STARTERS) {
      const rig = bodyOf(found(drawing, CRAYONS).strokes);
      expect(rig).not.toBeNull();
      const still = Array(gaitLength(rig)).fill(0);
      for (const home of HOMES) expect(trial(rig, still, placeOf(home, isle), 1, START[home as keyof typeof START]).bad).toBeUndefined();
    }
  });

  it('lives on, gives the same history from the same seed, and goes on from a save as if nothing happened', { timeout: 60_000 }, () => {
    const run = (seed: number) => {
      const it = createIsland(DOG, seed);
      it.begin();
      for (let i = 0; i < 9; i++) it.age();
      return it;
    };
    const a = run(3);
    const saved = JSON.parse(JSON.stringify(a.dump()));
    const c = createIsland(DOG, 1);
    c.restore(saved);
    for (const isle of [a, c]) for (let i = 0; i < 3; i++) isle.age();
    const look = (isle: typeof a) => isle.world.folk.map((q: { id: number; v: number; home: string }) => [q.id, q.v, q.home]);
    expect(look(c)).toEqual(look(a));
    expect(a.world.folk.length).toBeGreaterThan(5);
    // Everybody can be traced back to the first one.
    for (const q of a.world.folk as { id: number }[]) {
      let at = a.world.book.get(q.id);
      while (at.mom) at = a.world.book.get(at.mom);
      expect(at.id).toBe(1);
    }
  });

  it('survives every event, even the stone from the sky', { timeout: 60_000 }, () => {
    const engine = createEngine();
    let snap = engine.start({ ancestor: DOG, guest: null, seed: 8 })!;
    for (const e of EVENTS) {
      snap = engine.happen({ id: e.id });
      expect(snap.folk.length, e.id).toBeGreaterThan(0);
      expect(icon(e.id)).toContain('<svg');
      snap = engine.age();
    }
    const names = snap.kinds.filter((k: { known: boolean }) => k.known).map((k: { name: string }) => k.name);
    expect(new Set(names).size).toBe(names.length);
    const rows = bands(snap.kinds, engine.history());
    expect(rows[0]!.kind.id).toBe(0);
    expect(rows.every((r: { slot: number }) => r.slot >= 0)).toBe(true);
    expect((engine.line({ id: snap.folk[0].id }) as { id: number }[])[0]!.id).toBe(1);
  });
});

describe('吹きあげ谷', () => {
  const place = placeOf('tani', newIsland());
  const wing = bodyOf([{ pts: [[-150, -6], [0, -12], [150, -6]], h: 0, s: 1, l: 0.5 }]);
  const ball = bodyOf(found(STARTERS[0], CRAYONS).strokes);
  it('holds up what is light and flat, lets a heavy ball fall, and lets nobody fly out of the picture', () => {
    const still = (rig: unknown) => Array(gaitLength(rig)).fill(0);
    expect(trial(wing, still(wing), place, 4, START.tani).loft).toBeGreaterThan(0.9);
    expect(trial(ball, still(ball), place, 4, START.tani).loft).toBeLessThan(0.6);
    const sim = createSim(wing, still(wing), place, { at: START.tani });
    for (let i = 0; i < 60 * 25; i++) sim.step();
    expect(sim.ok()).toBe(true);
    expect(sim.middle()).toBeGreaterThan(-760);
  });
});

describe('2ひきの島', () => {
  it('keeps the two families apart, and knows whose descendant everybody is', { timeout: 60_000 }, () => {
    const engine = createEngine();
    let snap = engine.start({ ancestor: DOG, guest: { ...found(STARTERS[3], CRAYONS), name: 'くも' }, seed: 5 })!;
    expect(snap.lines[0]!.text).toBe('「いぬ」は草原に、「くも」は林に着いた。8ひきずつ。');
    const home = (root: number) => [...new Set((snap.folk as { kind: number; home: string }[]).filter((q) => snap.kinds[q.kind].root === root).map((q) => q.home))];
    expect([home(0), home(1)]).toEqual([['hara'], ['mori']]);
    for (let i = 0; i < 12; i++) snap = engine.age();
    for (const q of snap.folk as { id: number; kind: number }[]) {
      const line = engine.line({ id: q.id }) as { kind: number }[];
      expect(snap.kinds[q.kind].root).toBe(line[0]!.kind);
    }
  });
});

/** What the screen keeps while an island runs (game.js), gathered here from the engine's reports. */
type Creature = { id: number; mom: number | null; kind: number; strokes: Line[]; gait: number[]; fang: number };
function watch(engine: ReturnType<typeof createEngine>, first: ReturnType<typeof engine.start>) {
  const isl = { name: 'いぬ', goal: 100, asked: 0, used: [] as string[], folk: new Map<number, Creature>(), book: new Map<number, Creature>(), lines: [] as { type: string; text: string }[], history: [] as unknown[] };
  const take = (snap: NonNullable<typeof first>) => {
    const { folk, lines, past, ...rest } = snap;
    const now = new Map<number, Creature>();
    for (const part of folk as Creature[]) {
      const q = Object.assign(isl.book.get(part.id) ?? {}, part) as Creature;
      now.set(q.id, q);
      isl.book.set(q.id, q);
    }
    Object.assign(isl, rest, { folk: now });
    isl.lines.push(...lines);
    isl.history.push(past);
    return snap;
  };
  take(first!);
  return { isl: isl as typeof isl & { gen: number; kinds: any[]; more: any; isle: any; kills: number }, take };
}

describe('友だちのたまごは、1000年あとに着く', () => {
  const guest = { strokes: SAMPLE[1]!.at(-1)!.strokes, gait: SAMPLE[1]!.at(-1)!.gait, face: false, name: '客', late: true };
  it('leaves the visitor alone on the island first, then lands beside them, also after a save', { timeout: 60_000 }, () => {
    let engine = createEngine();
    let { isl, take } = watch(engine, engine.start({ ancestor: DOG, guest, seed: 5 }));
    expect(isl.lines[0]!.text).toContain('1000年あと');
    const roots = () => [...isl.folk.values()].map((q) => isl.kinds[q.kind].root);
    for (let i = 1; i < LATE; i++) {
      take(engine.age());
      expect(roots().every((r) => r === 0), `gen ${i}`).toBe(true);
      expect(isl.lines.some((l) => l.type === 'find' && l.text.includes('のこったほう'))).toBe(false);
      if (i !== 4) continue;
      // Closed and opened again on the way: the egg must still arrive.
      const u = unpack(JSON.parse(JSON.stringify(pack(isl))));
      engine = createEngine();
      ({ isl, take } = watch(engine, engine.restore({ data: toEngine(u) })));
      expect(isl.gen).toBe(4);
    }
    take(engine.age());
    expect(isl.lines.at(-1)!.text).toBeTruthy();
    expect(isl.lines.some((l) => l.type === 'arrive')).toBe(true);
    expect(roots().filter((r) => r === 1).length).toBeGreaterThan(3);
    expect(roots().filter((r) => r === 0).length).toBeGreaterThan(3);
    expect(isl.kinds[1]).toMatchObject({ name: '客', root: 1, born: LATE, from: null });
  });
});

describe('島をしまう', () => {
  it('folds an island small, gives every ancestor back as it was, and the island lives on', { timeout: 60_000 }, () => {
    const engine = createEngine();
    const { isl, take } = watch(engine, engine.start({ ancestor: DOG, guest: null, seed: 3 }));
    for (let i = 0; i < 14; i++) take(engine.age());
    take(engine.happen({ id: 'kiba' }));
    const text = JSON.stringify(pack(isl));
    expect(text.length).toBeLessThan(20_000);
    const u = unpack(JSON.parse(text));
    expect([...u.folk.keys()].sort()).toEqual([...isl.folk.keys()].sort());
    for (const q of u.folk.values()) {
      let at = q;
      for (; at.mom; at = u.book.get(at.mom)) {
        const was = isl.book.get(at.id)!;
        expect(at.strokes.map((s: Line) => s.pts)).toEqual(was.strokes.map((s) => s.pts.map(([x, y]) => [x + 0, y + 0])));
        expect(at.gait).toEqual(was.gait);
        expect(at.gait).toHaveLength(gaitLength(bodyOf(at.strokes, at.face)));
      }
      expect(at.id).toBe(1);
    }
    expect(u.lines.map((l: { text: string }) => l.text)).toEqual(isl.lines.map((l) => l.text));
    expect(u.kinds.filter((k) => k.known).map((k) => k.name)).toEqual(isl.kinds.filter((k) => k.known).map((k) => k.name));
    expect(bands(u.kinds, u.history).length).toBeGreaterThan(0);
    const again = createEngine();
    again.restore({ data: JSON.parse(JSON.stringify(toEngine(u))) });
    expect(again.age()).toMatchObject({ gen: 15 });
    expect(() => unpack({ ...JSON.parse(text), b: text.slice(0, 40) })).toThrow();
  });

  const entry = (name: string) => ({ id: name, name, first: DOG, folk: [DOG], years: 100 }) as any;
  const disk = (room = Infinity) => {
    const kept = new Map<string, unknown>();
    return { kept, io: { put: (k: string, v: unknown) => (kept.size < room || kept.has(k)) && !!kept.set(k, v), get: (k: string) => kept.get(k) ?? null, drop: (k: string) => void kept.delete(k) } };
  };
  it('keeps the newest ones and every favourite', () => {
    const { kept, io } = disk();
    const shelf = createShelf([], io);
    for (let i = 0; i < KEEP; i++) shelf.add(entry(`s${i}`), { i });
    shelf.star(shelf.list[0], true);
    shelf.add(entry('new'), {});
    expect(shelf.list.map((p: { name: string }) => p.name)).toEqual(['s0', ...Array.from({ length: KEEP - 2 }, (_, i) => `s${i + 2}`), 'new']);
    expect(kept.size).toBe(KEEP);
    // The same island 10,000 years later takes its own place.
    shelf.add({ ...entry('s3'), years: 200 }, { later: true });
    expect(shelf.list).toHaveLength(KEEP);
    expect(shelf.load(shelf.list.at(-1))).toEqual({ later: true });
    expect(shelf.list.map((p: unknown) => shelf.star(p, true)).filter(Boolean)).toHaveLength(FAVS);
    shelf.remove(shelf.list[0]);
    expect(kept.has('isle-s0')).toBe(false);
  });
  it('gives up old islands, then its own, when the browser has no room, but never the picture', () => {
    const { kept, io } = disk(2);
    const shelf = createShelf([], io);
    expect(['a', 'b', 'c'].map((n) => shelf.add(entry(n), {}))).toEqual([true, true, true]);
    expect([...kept.keys()]).toEqual(['isle-b', 'isle-c']);
    expect(shelf.list).toHaveLength(3);
    expect(shelf.load(shelf.list[0])).toBeNull();
    const full = createShelf([], disk(0).io);
    expect(full.add(entry('d'), {})).toBe(false);
    expect(full.list).toHaveLength(1);
  });
  it('still reads the pictures of islands kept before', () => {
    expect(okPast({ name: 'まる', first: { strokes: DOG.strokes, face: false }, guest: null, folk: [{ name: 'x', home: 'umi', strokes: DOG.strokes, fang: 0, n: 3 }], words: '', years: 100, cold: 0 })).toBe(true);
    expect(okPast({ first: {}, folk: [] })).toBe(false);
  });
});

describe('たまごのリンク', () => {
  // Sent before 2026-12-23: JSON as letters. These links are in people's messages, so they must open for good.
  const OLD = 'eyJuIjoi44G-44KT44G-44KLIiwiZiI6MCwicyI6W1s4LDc4LDU0LDU2LC0xMzIsNDAsLTk5LDAsLTg2LC00MCwtOTksLTU2LC0xMzIsLTQwLC0xNjUsMCwtMTc4LDQwLC0xNjUsNTYsLTEzMl0sWzIxNSwyMCwyMCwtMjAsLTkyLC0zMiwwXSxbMjE1LDIwLDIwLDIyLC05MiwzNCwwXV0sImciOlsxLjQ1NiwwLjc0LDAuNjUxLDAuMDI3LC0wLjQ5MywwLjM3NywwLjc3OSwtMC4yMTgsMC4yMTUsMC4zNjQsMC4yMDYsMC4wODQsMC4xODgsMCwwLjQ3NiwwLjAwNiwtMC42MzVdfQ';
  it('opens the links sent before', () => {
    const egg = readEgg(`#tamago=${OLD}`)!;
    expect(egg).toMatchObject({ name: 'まんまる', face: false, gait: SAMPLE[0]![0]!.gait });
    expect(egg.strokes).toHaveLength(3);
  });
  it('carries every kind of body in a short link, still able to move', () => {
    for (const q of SAMPLE.flat()) {
      const code = packEgg(q, 'ナガナガウマ、の子');
      expect(code).toMatch(/^B[\w-]+$/);
      expect(code.length).toBeLessThan(420);
      const egg = readEgg(`tamago=${code}`)!;
      expect(egg.name).toBe('ナガナガウマ、の子');
      expect(egg.strokes).toHaveLength(q.strokes.length);
      expect(egg.gait).toHaveLength(gaitLength(bodyOf(q.strokes)));
      egg.gait!.forEach((v: number, i: number) => expect(Math.abs(v - q.gait[i])).toBeLessThan(0.02));
    }
  });
  it('turns away what is not an egg', () => {
    for (const bad of ['', '#tamago=', `#tamago=${'B'.repeat(40)}`, `#tamago=ey${'x'.repeat(60)}`, `#tamago=${OLD.slice(0, 90)}`]) expect(readEgg(bad)).toBeNull();
  });
});

describe('えらんで変わったこと', () => {
  it('is told in counted numbers, at once and 500 years later, for every event', () => {
    const isle = createIsland(DOG, 2);
    isle.begin();
    const before = measure(isle.world.folk, isle.world.isle);
    for (const e of EVENTS) {
      const { rows } = effect(e.id, before, before);
      expect(rows.length, e.id).toBeGreaterThan(0);
      expect(rows.flat().join(' '), e.id).not.toMatch(/undefined|NaN/);
      expect(later(e.id, before, before), e.id).toMatch(/^「.+」から500年。[^N]+。$/);
    }
    isle.world.isle.fruit = 90;
    const after = measure(isle.world.folk, isle.world.isle);
    expect(effect('hikuku', before, after).rows[0]).toEqual(['実の高さ', '1.5m', '0.9m']);
  });
});

describe('図鑑とはじめの画面', () => {
  it('has 32 different finds', () => {
    expect(new Set(FINDS.map((f: { id: string }) => f.id)).size).toBe(32);
  });
  it('shows a real family whose gaits still fit their bodies (node scripts/ichiman-sample.mjs)', () => {
    expect(SAMPLE.map((line: unknown[]) => line.length)).toEqual([13, 13, 13, 13]);
    for (const q of SAMPLE.flat()) expect(q.gait).toHaveLength(gaitLength(bodyOf(q.strokes)));
  });
});
