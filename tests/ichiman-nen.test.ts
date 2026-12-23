import { describe, expect, it } from 'vitest';
import { CRAYONS } from '../public/play/ichiman-nen/draw.js';
import { createEngine } from '../public/play/ichiman-nen/engine.js';
import { createIsland, found } from '../public/play/ichiman-nen/evolve.js';
import { FINDS } from '../public/play/ichiman-nen/finds.js';
import { LIMIT, bodyOf, boxOf, gaitLength, inherit, miscopy, random } from '../public/play/ichiman-nen/genome.js';
import { icon } from '../public/play/ichiman-nen/icons.js';
import { MAX_STROKES } from '../public/play/ichiman-nen/rig.js';
import { SAMPLE, STARTERS } from '../public/play/ichiman-nen/sample.js';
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
    expect(snap.lines[0]!.text).toContain('「いぬ」と「くも」');
    for (let i = 0; i < 12; i++) snap = engine.age();
    for (const q of snap.folk as { id: number; kind: number }[]) {
      const line = engine.line({ id: q.id }) as { kind: number }[];
      expect(snap.kinds[q.kind].root).toBe(line[0]!.kind);
    }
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
