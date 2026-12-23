import { describe, expect, it } from 'vitest';
import { createSchool } from '../public/play/rakugaki-aruku/learn.js';
import { practice } from '../public/play/rakugaki-aruku/practice.js';
import { raceOf } from '../public/play/rakugaki-aruku/race.js';
import { RESIDENTS, genesOf } from '../public/play/rakugaki-aruku/residents.js';
import { buildRig } from '../public/play/rakugaki-aruku/rig.js';
import { COURSES, GOAL, PRAISES, geneLength, praiseOf, run, wave } from '../public/play/rakugaki-aruku/sim.js';
import { STAGES, createWorld } from '../public/play/rakugaki-aruku/stages.js';

const ring = (x: number, y: number, r: number) => ({ c: 1, pts: Array.from({ length: 25 }, (_, i) => [Math.round(x + r * Math.cos((i / 24) * Math.PI * 2)), Math.round(y + r * Math.sin((i / 24) * Math.PI * 2))]) });
const line = (...pts: number[][]) => ({ c: 0, pts });
const WALKER = [ring(180, 110, 50), line([165, 155], [150, 250]), line([200, 155], [215, 250])];

describe('線から体を作る', () => {
  it('makes a closed line a body and open lines legs that bend', () => {
    const rig = buildRig(WALKER)!;
    expect(rig.bodies).toHaveLength(1);
    expect(rig.hinges.length).toBe(4); // つけ根2つと、ひざ2つ
    expect(rig.eye).not.toBeNull();
  });

  it('joins lines left apart, and takes a drawn face as a face', () => {
    const rig = buildRig([ring(180, 80, 40), line([170, 170], [160, 250]), ring(170, 75, 8)])!;
    expect(rig.ink.filter((s: { deco?: boolean }) => s.deco)).toHaveLength(1);
    expect(rig.eye).toBeNull();
    expect(rig.hinges.length).toBeGreaterThan(0);
  });

  it('says no to a speck, and stays standing on any scribble', () => {
    expect(buildRig([line([10, 10], [14, 12])])).toBeNull();
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 60; k++) {
      const strokes = Array.from({ length: 1 + Math.floor(rnd() * 16) }, () => line(...Array.from({ length: 2 + Math.floor(rnd() * 12) }, () => [Math.round(6 + rnd() * 348), Math.round(6 + rnd() * 256)])));
      const rig = buildRig(strokes);
      if (!rig) continue;
      expect(rig.hinges.flat().every((i: number) => i < rig.nodes.length)).toBe(true);
      const genes = Array.from({ length: geneLength(rig) }, (_, i) => (i ? rnd() * 0.6 : 1.5));
      expect(run(rig, genes, COURSES[k % 5], 1).bad).toBeUndefined();
    }
  });
});

describe('歩く練習', () => {
  const rig = buildRig(WALKER)!;
  const learn = (praise: string) => {
    const school = createSchool(rig, COURSES[0], 3, null, praiseOf(praise));
    while (school.round < 10) school.tryOne();
    return school;
  };

  // 歩く計算を何百回もするので、混んだ機械では時間がかかる
  it.each([['far', 'm', 3], ['back', 'm', -3], ['jump', 'air', 0.8], ['stand', 'up', 0.8]] as const)('learns what is praised: %s', { timeout: 30_000 }, (praise, what, least) => {
    const got = learn(praise).best[what];
    if (least < 0) expect(got).toBeLessThan(least);
    else expect(got).toBeGreaterThan(least);
  });

  it('goes on from what it knew, and from what it learned for another praise', { timeout: 30_000 }, () => {
    const far = learn('far').best!;
    for (const from of [far.genes, [far.genes, learn('jump').best!.genes]]) {
      const school = createSchool(rig, COURSES[0], 9, from, praiseOf('far'));
      while (!school.round) school.tryOne();
      expect(school.best!.m).toBeGreaterThanOrEqual(far.m);
    }
  });

  it('says in which round it last got clearly better, and never when it did not', { timeout: 30_000 }, async () => {
    const last = async (floor?: number) => {
      let note;
      for await (const n of practice({ strokes: WALKER, course: 'hiroba', praise: 'far', seed: 3, from: null, rounds: 4, floor })) note = n;
      return note!;
    };
    expect((await last()).grew).toBeGreaterThan(0);
    expect(await last(500)).toMatchObject({ round: 4, grew: 0 });
  });

  it('walks the same way every time', { timeout: 30_000 }, () => {
    const { best } = learn('far');
    expect(run(rig, best!.genes, COURSES[0]).m).toBe(best!.m);
    for (const t of [0, 0.1, 0.25, 0.4, 0.6, 0.99]) expect(wave(t)).toBeCloseTo(Math.sin(t * Math.PI * 2), 5);
    expect(PRAISES).toHaveLength(4);
  });
});

describe('ステージ', () => {
  const LONG = [ring(180, 60, 26), line([175, 85], [120, 160], [100, 256]), line([188, 85], [240, 160], [262, 256])];

  it('leaves somebody who only stands where they were', () => {
    const rig = buildRig(LONG)!;
    for (const q of STAGES) expect(run(rig, [1, ...Array(geneLength(rig) - 1).fill(0)], q).state, q.id).not.toBe('clear');
  });

  // 長い足の絵なら、この数回の練習で着く。ほかのステージに向く絵は、作るときに調べた（docs/devlog.md 第194回）
  it.each([['mizo', 6], ['suzu', 7], ['kaze', 8]] as const)('%s can be cleared by practice', { timeout: 60_000 }, (id, rounds) => {
    const q = STAGES.find((x) => x.id === id)!;
    const rig = buildRig(LONG)!;
    const school = createSchool(rig, q, 11, null, GOAL);
    while (school.round < rounds) school.tryOne();
    expect(school.best!.state).toBe('clear');
    expect(run(rig, school.best!.genes, q)).toMatchObject({ state: 'clear', time: school.best!.time });
  });

  it('drops the planks under a heavy drawing sooner', () => {
    const planks = STAGES.find((x) => x.id === 'ita')!;
    expect(createWorld(planks, 12).hold).toBeLessThan(createWorld(planks, 5).hold);
  });
});

describe('先輩たちとかけっこ', () => {
  it('has seniors who fit their genes, and 部長 stays where he is', () => {
    for (const r of RESIDENTS) for (const c of COURSES) {
      expect(genesOf(r.id, c.id), `${r.id} ${c.id}: node scripts/rakugaki-residents.mjs`).toHaveLength(geneLength(buildRig(r.strokes)!));
    }
    for (const c of COURSES) expect(Math.abs(run(buildRig(RESIDENTS.find((r) => r.id === 'bucho')!.strokes)!, genesOf('bucho', c.id)!, c).m)).toBeLessThan(0.2);
  });

  it('gives everyone the same race, three different rivals, another road tomorrow', () => {
    for (let d = 1; d <= 9; d++) {
      const race = raceOf(`2027-01-0${d}`);
      expect(new Set(race.rivals).size).toBe(3);
      expect(race).toEqual(raceOf(`2027-01-0${d}`));
      if (d > 1) expect(race.course.id).not.toBe(raceOf(`2027-01-0${d - 1}`).course.id);
    }
  });
});
