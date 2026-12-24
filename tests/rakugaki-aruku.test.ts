import { describe, expect, it } from 'vitest';
import { handDown, litter } from '../public/play/rakugaki-aruku/child.js';
import { createSchool } from '../public/play/rakugaki-aruku/learn.js';
import { practice } from '../public/play/rakugaki-aruku/practice.js';
import { raceOf } from '../public/play/rakugaki-aruku/race.js';
import { RESIDENTS, genesOf } from '../public/play/rakugaki-aruku/residents.js';
import { buildRig } from '../public/play/rakugaki-aruku/rig.js';
import { COURSES, GOAL, AFTER, PRAISES, STEADY, canMix, courseOf, createSim, geneLength, measure, praiseOf, run, shovesOf, solesOf, wave } from '../public/play/rakugaki-aruku/sim.js';
import { STAGES, createWorld } from '../public/play/rakugaki-aruku/stages.js';
import { WAYS, again, awayFrom, createHunt, factsOf, okWays, shortOf, watch, wayOf } from '../public/play/rakugaki-aruku/ways.js';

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
      expect(run(rig, genes, COURSES[k % COURSES.length], 1).bad).toBeUndefined();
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
  it.each([['far', 'm', 3], ['back', 'm', -3], ['jump', 'air', 0.8], ['stand', 'up', 0.8]] as const)('learns what is praised: %s', { timeout: 90_000 }, (praise, what, least) => {
    const got = learn(praise).best[what];
    if (least < 0) expect(got).toBeLessThan(least);
    else expect(got).toBeGreaterThan(least);
  });

  it('goes on from what it knew, and from what it learned for another praise', { timeout: 90_000 }, () => {
    const far = learn('far').best!;
    for (const from of [far.genes, [far.genes, learn('jump').best!.genes]]) {
      const school = createSchool(rig, COURSES[0], 9, from, praiseOf('far'));
      while (!school.round) school.tryOne();
      expect(school.best!.m).toBeGreaterThanOrEqual(far.m);
    }
  });

  it('says in which round it last got clearly better, and never when it did not', { timeout: 90_000 }, async () => {
    const last = async (floor?: number) => {
      let note;
      for await (const n of practice({ strokes: WALKER, course: 'hiroba', praise: 'far', seed: 3, from: null, rounds: 4, floor })) note = n;
      return note!;
    };
    expect((await last()).grew).toBeGreaterThan(0);
    expect(await last(500)).toMatchObject({ round: 4, grew: 0 });
  });

  it('walks the same way every time', { timeout: 90_000 }, () => {
    const { best } = learn('far');
    expect(run(rig, best!.genes, COURSES[0]).m).toBe(best!.m);
    for (const t of [0, 0.1, 0.25, 0.4, 0.6, 0.99]) expect(wave(t)).toBeCloseTo(Math.sin(t * Math.PI * 2), 5);
    expect(PRAISES).toHaveLength(4);
  });
});

describe('2つまとめてほめる', () => {
  const rig = buildRig(WALKER)!;

  it('keeps those who can do both, not those who can do one', { timeout: 90_000 }, () => {
    const learn = (praise: string) => {
      const school = createSchool(rig, COURSES[0], 3, null, praiseOf(praise));
      while (school.round < 12) school.tryOne();
      return school.best!;
    };
    const [far, jump, both] = ['far', 'jump', 'far+jump'].map(learn);
    expect(both.air).toBeGreaterThan(far.air);
    expect(both.m).toBeGreaterThan(jump.m);
    const { of } = praiseOf('far+jump');
    expect(of({ m: 8, air: 1, up: 1 })).toBeGreaterThan(Math.max(of({ m: 14, air: 0.3, up: 1 }), of({ m: 1, air: 1.6, up: 1 })));
  });

  it('has a name for every pair, except forward and backward together', () => {
    for (const [i, a] of PRAISES.entries()) for (const b of PRAISES.slice(i + 1)) {
      const mix = praiseOf(`${a.id}+${b.id}`);
      expect(mix).toBe(canMix(a, b) ? praiseOf(mix.id) : PRAISES[0]);
      if (canMix(a, b)) expect(mix.id).toBe(`${a.id}+${b.id}`);
    }
    expect(canMix(praiseOf('far'), praiseOf('back'))).toBe(false);
  });
});

describe('足のうらで感じる', () => {
  const rig = buildRig(WALKER)!;
  const inu = RESIDENTS.find((r) => r.id === 'inu')!;

  // 前の計算（2026-12-23 第196回）で歩いた長さ。1けたでも変われば、訪問者の子の歩きかたも変わっている
  it('leaves those who walked before exactly as they were', () => {
    const before: Record<string, number> = { hiroba: 14.156004243005544, saka: 7.8600963183727695, dekoboko: 8.04856953000379, kaidan: 5.256791041309671, kori: 12.87256953122127 };
    for (const [road, m] of Object.entries(before)) expect(run(buildRig(inu.strokes), genesOf('inu', road)!, courseOf(road)).m, road).toBe(m);
  });

  it('does nothing until it is learned', () => {
    const genes = genesOf('inu', 'kaidan')!;
    const body = buildRig(inu.strokes)!;
    const same = [...genes, ...Array(body.hinges.length).fill(0)];
    expect(same).toHaveLength(geneLength(body, 'touch'));
    expect(run(body, same, courseOf('kaidan'))).toEqual(run(body, genes, courseOf('kaidan')));
  });

  it('bends a joint only while its own foot is on the ground', () => {
    // 右足のつけ根だけが感じる。先の節は、その足の節
    const j = rig.hinges.findIndex((_: number[], i: number) => solesOf(rig)[i].length === 2);
    expect(j).toBeGreaterThanOrEqual(0);
    const genes = Array(geneLength(rig, 'touch')).fill(0);
    genes[0] = 1;
    genes[geneLength(rig) + j] = 0.5;
    const sim = createSim(rig, genes, COURSES[0]);
    expect(sim.felt()).toEqual([]);
    for (let i = 0; i < 12; i++) sim.step();
    expect(sim.felt()).toEqual([rig.hinges[j][1]]);
  });

  it('learns it by practice, starting from what somebody without it knew', { timeout: 90_000 }, () => {
    const plain = createSchool(rig, courseOf('kaidan'), 3);
    while (plain.round < 5) plain.tryOne();
    const school = createSchool(rig, courseOf('kaidan'), 4, plain.best!.genes, praiseOf('far'), plain.best!.score, 'touch');
    while (school.round < 8) school.tryOne();
    const { genes, score } = school.best!;
    expect(genes).toHaveLength(geneLength(rig, 'touch'));
    expect(score).toBeGreaterThanOrEqual(plain.best!.score);
    expect(school.last.some((k: { genes: number[] }) => k.genes.slice(geneLength(rig)).some((v) => v !== 0))).toBe(true);
    expect(run(rig, genes, courseOf('kaidan')).m).toBe(school.best!.m);
  });
});

describe('かたむきを感じる・つつく', () => {
  const inu = RESIDENTS.find((r) => r.id === 'inu')!;
  const body = buildRig(inu.strokes)!;
  const plain = genesOf('inu', 'hiroba')!;

  it('does nothing until it is learned, and is told from the other two by its length', () => {
    const same = [...plain, ...Array(body.hinges.length * 2).fill(0)];
    expect(same).toHaveLength(geneLength(body, 'tilt'));
    expect(run(body, same, COURSES[0])).toEqual(run(body, plain, COURSES[0]));
    expect(new Set(['', 'touch', 'tilt'].map((q) => geneLength(body, q))).size).toBe(3);
  });

  it('feels which way the body leans, and bends the joints by it', () => {
    const genes = [1, ...Array(geneLength(body, 'tilt') - 1).fill(0)];
    genes[geneLength(body)] = 1.2;
    const lean = (dir: number) => {
      const sim = createSim(body, genes, COURSES[0]);
      for (let i = 0; i < 20; i++) sim.step();
      sim.shove(dir * 500);
      for (let i = 0; i < 12; i++) sim.step();
      return sim;
    };
    expect(lean(1).lean()).toBeGreaterThan(0.05);
    expect(lean(-1).lean()).toBeLessThan(-0.05);
    expect(lean(1).felt().length).toBeLessThanOrEqual(1);
  });

  it('is pushed at other moments every round, but always the same way for the same number', () => {
    expect(shovesOf(3)).toEqual(shovesOf(3));
    expect(shovesOf(3)).not.toEqual(shovesOf(4));
    for (let k = 0; k < 40; k++) expect(shovesOf(k).at(-1)![0] + AFTER).toBeLessThan(600);
  });

  // 頭の高い鳥の絵。つつかれる練習をすると、試験の20回で立っている回数がふえる
  it('learns not to fall when it is pushed', { timeout: 60_000 }, () => {
    const rig = buildRig([ring(180, 70, 30), line([172, 98], [160, 170], [150, 250]), line([188, 98], [200, 170], [212, 250])])!;
    const school = createSchool(rig, COURSES[0], 77, null, STEADY, -Infinity, 'tilt');
    while (school.round < 1) school.tryOne();
    const first = school.best!.kept;
    while (school.round < 12) school.tryOne();
    expect(school.best!.kept).toBeGreaterThan(first);
    expect(measure(rig, school.best!.genes, COURSES[0], STEADY).kept).toBe(school.best!.kept);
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

  it('kept the roads of the days before the sixth one, and then takes all six in turn', () => {
    const roads = ['22', '23', '24', '25', '26', '27'].map((d) => raceOf(`2026-12-${d}`).course.id);
    expect(roads).toEqual(['saka', 'dekoboko', 'kaidan', 'kori', 'yama', 'hiroba']);
    expect(raceOf('2026-12-23').rivals).toEqual(['himo', 'hito', 'isu']);
    expect(new Set(Array.from({ length: 6 }, (_, i) => raceOf(`2027-01-1${i}`).course.id)).size).toBe(6);
  });

  it('has a hill that some get over and some do not', () => {
    const over = RESIDENTS.map((r) => run(buildRig(r.strokes), genesOf(r.id, 'yama')!, courseOf('yama')).m > 4.2);
    expect(over.filter(Boolean).length).toBeGreaterThanOrEqual(3);
    expect(over.filter((v) => !v).length).toBeGreaterThanOrEqual(3);
  });
});

describe('2ひきの子ども', () => {
  const elder = (id: string) => ({ strokes: RESIDENTS.find((r) => r.id === id)!.strokes, skills: { 'far:hiroba': genesOf(id, 'hiroba') } });

  it('gives a child lines of both parents, on paper, and the same three every time', { timeout: 90_000 }, () => {
    const kids = litter([elder('inu'), elder('kumo')], 7);
    expect(kids).toHaveLength(3);
    expect(litter([elder('inu'), elder('kumo')], 7)).toEqual(kids);
    for (const k of kids) {
      expect(k.lines[0]).toBeGreaterThan(0);
      expect(k.lines[1]).toBeGreaterThan(0);
      expect(k.strokes.length).toBeLessThanOrEqual(16);
      for (const p of k.strokes.flatMap((s: { pts: number[][] }) => s.pts)) expect(p[0] >= 0 && p[0] <= 360 && p[1] >= 0 && p[1] <= 300).toBe(true);
      const rig = buildRig(k.strokes)!;
      expect(k.g).toHaveLength(geneLength(rig));
      expect(k.m).toBeCloseTo(run(rig, k.g, COURSES[0]).m, 9);
    }
  });

  it('hands a joint what the same place of the same line had learned', () => {
    const strokes = RESIDENTS.find((r) => r.id === 'inu')!.strokes;
    const rig = buildRig(strokes)!;
    const g = genesOf('inu', 'hiroba') as number[];
    const same = strokes.map((_, s) => ({ of: 0, s }));
    const { genes, got } = handDown(rig, same, [{ rig, g }, { rig, g }], 0);
    expect(got).toBe(rig.hinges.length);
    expect(genes).toEqual(g);
  });

  it('turns the movement over where the joint of the child is the other way round', () => {
    const strokes = RESIDENTS.find((r) => r.id === 'yakan')!.strokes;
    const [rig, turned] = [buildRig(strokes)!, buildRig(strokes.slice().reverse())!];
    const g = genesOf('yakan', 'hiroba') as number[];
    expect(turned.whose.map((w: { mine: boolean }) => w.mine)).not.toEqual(rig.whose.map((w: { mine: boolean }) => w.mine));
    const { genes } = handDown(turned, strokes.map((_, s) => ({ of: 0, s })).reverse(), [{ rig, g }, { rig, g }], 0);
    expect(run(turned, genes, COURSES[0]).m).toBeCloseTo(run(rig, g, COURSES[0]).m, 1);
  });

  it('makes a tail or a head of a parent without legs, and never a child that cannot stand', { timeout: 90_000 }, () => {
    for (const k of litter([elder('himo'), elder('dai')], 3)) {
      expect(k.lines[0] + k.lines[1]).toBeGreaterThan(0);
      expect(buildRig(k.strokes)).not.toBeNull();
    }
    expect(litter([elder('himo'), { strokes: [line([10, 10], [12, 12])], skills: {} }], 3)).toEqual([]);
  });
});

describe('歩きかた集め', () => {
  const rig = buildRig(WALKER)!;
  const hunt = createHunt(rig, 7);
  while (hunt.tried < 200) hunt.tryOne();
  const found = Object.entries(hunt.found);

  it('keeps creatures that really move in different ways, each in its own place', () => {
    expect(found.length).toBeGreaterThanOrEqual(7);
    for (const [id, { g, m }] of found) {
      const r = watch(rig, g);
      expect(wayOf(r)).toBe(id);
      expect(r.m).toBeCloseTo(m, 2);
      expect(r.m).toBe(run(rig, g, COURSES[0]).m);
    }
  });

  it('never gives a place to one that goes less far, and goes on from what was found', () => {
    const more = createHunt(rig, 8, hunt.found);
    while (more.tried < 60) more.tryOne();
    for (const [id, { m }] of found) expect(Math.abs(more.found[id].m)).toBeGreaterThanOrEqual(Math.abs(m));
  });

  it('gives the same walls for the same number, and does not count standing still', () => {
    const twin = createHunt(rig, 7);
    while (twin.tried < 40) twin.tryOne();
    for (const [id, { m }] of Object.entries(twin.found)) expect(Math.abs(hunt.found[id].m)).toBeGreaterThanOrEqual(Math.abs(m));
    expect(wayOf({ m: 0.2, up: 1, fly: 0, turns: 0 })).toBe('');
    expect(wayOf({ m: -3, up: 1, fly: 0.5, turns: 4 })).toBe('back-hop');
  });

  it('drops broken records, and sorts anew when the drawing has changed', () => {
    const [id, way] = found[0];
    expect(okWays(rig, { [id]: way, 'up-fly': way, 'low-hop': { g: [1], m: 2 }, 'up-hop': { g: way.g, m: 'x' } })).toEqual({ [id]: way });
    for (const [k, { g }] of Object.entries(again(rig, hunt.found))) expect(wayOf(watch(rig, g))).toBe(k);
  });

  it('aims at an empty place, and says what the nearest one lacks', () => {
    for (const [id, { g }] of found) expect(awayFrom(watch(rig, g), id)).toBe(0);
    const near = { m: 4, up: 0.9, fly: 0.12, turns: 0.75 };
    expect(awayFrom(near, 'roll-stick')).toBeGreaterThan(awayFrom(near, 'up-stick'));
    expect(shortOf(near, 'roll-walk')).toBe('いちばん近い子は、0.75回転しました。1回転で入ります。');
    expect(shortOf(near, 'up-stick')).toContain('1.2秒');
    const empty = WAYS.find((w) => !hunt.found[w.id])!.id;
    const aimed = createHunt(rig, 3, hunt.found, [], empty);
    while (aimed.tried < 40) aimed.tryOne();
    expect(aimed.found[empty] || aimed.near).toBeTruthy();
  });

  it('says only what can be measured', () => {
    expect(factsOf({ m: 5, up: 0.3, fly: 0.4, turns: 3.25 })).toBe('10秒で、3回転しました。10秒のうち4.0秒は、どこも地面についていません。');
    for (const [, { g }] of found) expect(factsOf(watch(rig, g))).toMatch(/。$/);
  });
});
