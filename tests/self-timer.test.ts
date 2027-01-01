import { describe, expect, it } from 'vitest';
import { ASKS, placeOf } from '../public/play/self-timer/asks.js';
import { FAILS, STAGES, begin, failsOf, granted, passed, play, send, spareOf, tick } from '../public/play/self-timer/logic.js';
import { LEAVE, askReason, noteOf, reason, tagOf, titleOf } from '../public/play/self-timer/words.js';
import { HEADS, YEARS, beginYear, effect, headsOf, lineOf, lostOf, summary, yearOf } from '../public/play/self-timer/years.js';
import { ends } from '../scripts/self-timer-years.mjs';
import { asked, runner } from '../scripts/self-timer-ways.mjs';

type Way = [number, number | string][];
const leaves = [6.5, 7, 7.5, 8, 8.5, 8.8];

describe('セルフタイマー10秒', () => {
  it('has a way for every place in which everybody is right, with time to stand still', () => {
    for (const st of STAGES) {
      const g = play(st, st.way);
      expect(g.shot.full, st.name).toBe(true);
      expect(g.you.since, st.name).toBeGreaterThan(0.4);
      // … and still when every press comes a little late
      expect(play(st, st.way.map(([t, id]: [number, number | string]) => [t + 0.05, id]) as Way).shot.full, `${st.name}, late`).toBe(true);
    }
  });
  it('is not won by running to whoever went wrong last, nor by doing nothing', () => {
    for (const st of STAGES) {
      for (const at of leaves) expect(runner(st, at).shot.full, `${st.name} ${at}`).toBe(false);
      expect(passed(play(st, []).shot), st.name).toBe(false);
      expect(passed(play(st, [[0, 'me']]).shot), st.name).toBe(false);
    }
  });
  it('tells beforehand how many seconds are left after the whole round', () => {
    const g = begin(0);
    for (const id of [0, 1]) send(g, id);
    const said = spareOf(g);
    expect(g.t).toBe(0);
    send(g, 'me');
    while (!g.you.there) tick(g, 1 / 60);
    expect(said).toBeCloseTo(10 - g.t, 0);
    const late = begin(0);
    while (late.t < 9.6) tick(late, 1 / 60);
    send(late, 0);
    expect(spareOf(late)).toBe(-1);
  });
  it('lets a beginner through the first place', () => {
    expect(leaves.some((at) => passed(runner(STAGES[0], at, 0.6).shot))).toBe(true);
  });
  it('keeps everybody and everything inside an upright picture', () => {
    for (const st of STAGES)
      for (const p of [...st.people, st.me, ...st.people.flatMap((q: { to?: { x: number; z: number } }) => (q.to ? [q.to] : []))]) expect(Math.abs(p.x) / p.z, `${st.name} ${p.who ?? ''}`).toBeLessThan(0.45);
  });
  it('can really take each of the failed pictures', () => {
    const seen = new Set<string>();
    let a = 5;
    const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 1600 && seen.size < FAILS.length; n++) {
      const st = STAGES[n % STAGES.length];
      const ids = [...st.people.map((_: unknown, i: number) => i), 'me', 'cam'];
      const way = Array.from({ length: Math.floor(rnd() * 5) }, () => [rnd() * 10, ids[Math.floor(rnd() * ids.length)]]).sort((p, q) => Number(p[0]) - Number(q[0])) as Way;
      const g = play(st, way);
      for (const id of failsOf(g)) seen.add(id);
      if (!g.shot.full) expect(reason(g).length + titleOf(g, undefined).length).toBeGreaterThan(8);
      expect(`${reason(g)}${titleOf(g, undefined)}`).not.toMatch(/undefined|NaN/);
    }
    expect(FAILS.map((f: { id: string }) => f.id).filter((id: string) => !seen.has(id))).toEqual([]);
  });
  it('says of everybody what they do, in the numbers that stand in the sky', () => {
    expect(tagOf(STAGES[2].people[0])).toBe('8と4で鳴る');
    for (const st of STAGES) for (const p of st.people) expect(noteOf(p)).toContain(p.kind === 'hat' ? '風' : p.kind === 'chat' ? 'おしゃべり' : p.who);
    const g = begin(1);
    // the own place always comes last
    send(g, 'me');
    send(g, 0);
    expect(g.you.queue).toEqual([0, 'me']);
    tick(g, 0.02);
    expect(g.you.job.id).toBe(0);
  });
  it('lets a yawn go on to those near by, but not to somebody who was just put right', () => {
    const st = STAGES.find((q) => q.id === 'ima')!;
    const at = (way: Way, sec: number) => {
      const g = begin(st);
      const list = [...way];
      while (g.t < sec) {
        while (list.length && list[0]![0] <= g.t) send(g, list.shift()![1]);
        tick(g, 1 / 60);
      }
      return g.all.filter((q: { kind: string; bad: boolean }) => q.kind === 'yawn' && q.bad).map((q: { i: number }) => q.i);
    };
    expect(at([], 1.6)).toEqual([0]);
    expect(at([], 2.8)).toEqual([0, 1, 3]);
    expect(at([], 4.1)).toEqual([0, 1, 2, 3]);
    // put right before it comes, the mother keeps it from the cousin for a while
    expect(at([[0.6, 1]], 4.1)).toEqual([0, 3]);
  });
  it('sets the uncle off by running near him, and lets him stop by himself', () => {
    const st = {
      ...STAGES[0],
      me: { x: -0.9, z: 4.4 },
      people: [{ kind: 'warau', who: 'おじさん', x: 1.1, z: 3, hold: 2 }],
    };
    // at the start the own place is far from him: the way there passes clear
    const g = begin(st);
    send(g, 'me');
    while (!g.over) tick(g, 1 / 60);
    expect(g.all[0].badAt).toBe(-1);
    const near = begin({ ...st, me: { x: 1.1, z: 2.5 } });
    expect(send(near, 0)).toBe(false);
    send(near, 'me');
    while (near.t < 0.5) tick(near, 1 / 60);
    expect(near.all[0].bad).toBe(true);
    while (near.t < 4) tick(near, 1 / 60);
    expect(near.all[0].bad).toBe(false);
  });
  it('is asked for one more picture at every place, and it can be taken, but not by the way of before nor by running after the rest', () => {
    expect(ASKS.filter((k) => !k.at).map((k) => k.id)).toEqual(STAGES.map((st) => st.id));
    expect(new Set(ASKS.map((k) => k.id)).size).toBe(ASKS.length);
    for (const k of ASKS.filter((x) => x.at)) expect(k.bad, k.id).not.toEqual(ASKS.find((x) => x.id === k.at).bad);
    for (const ask of ASKS) {
      const st = STAGES.find((q) => q.id === placeOf(ask))!;
      for (const late of [0, 0.05, 0.15]) expect(granted(play(st, ask.way.map(([t, id]: [number, number | string]) => [t + late, id]) as Way).shot, ask), `${ask.id} ${late}`).toEqual({ wrong: [], yes: true });
      expect(granted(play(st, st.way).shot, ask).yes, ask.id).toBe(false);
      expect(granted(play(st, [[0, 'me']]).shot, ask).yes, ask.id).toBe(false);
      expect([5.5, 6, 6.5, 7, 7.5, 8].filter((at) => granted(asked(ask, at).shot, ask).yes), ask.id).toEqual([]);
      for (const i of ask.bad) expect(LEAVE[st.people[i].kind as keyof typeof LEAVE], ask.id).toBeTruthy();
      for (const way of [[], [[0, 'me']], [[5, 'me']], st.way] as Way[]) {
        const g = play(st, way);
        const { wrong } = granted(g.shot, ask);
        expect(askReason(g, ask, wrong), ask.id).toMatch(/^(?!.*(undefined|NaN)).{8,}$/);
      }
    }
  });

  describe('4年に1枚', () => {
    const fewest = (n: number, last: string[]) => ends(n, last)[0]!.lost.length;
    it('lets everybody be right in the first photograph, and never again without somebody who was given up before', () => {
      expect(fewest(0, [])).toBe(0);
      for (let n = 1; n < YEARS.length; n++) expect(fewest(n, []), `${n}`).toBe(1);
    });
    it('pays for giving up the right one: the next photograph can have everybody', () => {
      for (const [n, who] of [[1, '弟'], [3, 'いとこ'], [4, 'じいちゃん'], [5, 'じいちゃん'], [6, 'わたし']] as [number, string][]) expect(fewest(n, [who]), `${n} ${who}`).toBe(0);
    });
    it('keeps whoever was out of order in the last photograph in order in this one', () => {
      const g = beginYear(1, ['弟', 'わたし']);
      while (!g.over) tick(g, 1 / 60);
      expect(lostOf(g)).not.toContain('弟');
      expect(lostOf(g)).toContain('ばあちゃん');
      expect(tagOf(yearOf(1, ['弟']).people[2])).toBe('きょうはまじめ');
      // one of two who talk is enough: nobody talks alone
      expect(yearOf(5, ['赤いおばさん']).people.filter((p: { calm?: string }) => p.calm)).toHaveLength(2);
    });
    it('has a line for everybody who can be lost, and says whole seconds for what the clock does', () => {
      YEARS.forEach((y, n) => {
        for (const p of y.people) {
          expect(lineOf(n, [p.who]), `${n} ${p.who}`).toBeTruthy();
          for (const s of [...(p.pings ?? []), ...(p.gusts ?? [])]) expect(Number.isInteger(s)).toBe(true);
          expect(Math.abs(p.x) / p.z).toBeLessThan(0.45);
        }
        expect(lineOf(n, [y.by?.who ?? 'わたし'])).toBeTruthy();
        expect(lineOf(n, [])).toBeTruthy();
      });
      expect(HEADS).toBe(YEARS.reduce((s, _, n) => s + headsOf(n), 0));
      expect(effect(1, ['ばあちゃん'])).toBe('ばあちゃんは、つぎの写真に来ない');
      expect(effect(5, ['わたし'])).toBe('わたしは、こりたので つぎはくずれない');
      expect(effect(2, ['いとこ', 'じいちゃん', '弟', 'お父さん', 'わたし']).split('\n')).toEqual(['いとこ・じいちゃん・弟は、こりたので つぎはくずれない', 'お父さんは、つぎの写真に来ない', 'わたしは、つぎは速く走る']);
      // who runs in the last one does come, and the baby comes under another name
      expect(effect(5, ['赤ちゃん', 'じいちゃん', 'ねこ'])).toBe('ねこは、つぎの写真に来ない');
      expect(effect(6, ['弟'])).toBe('');
      expect(summary([[], ['弟'], ['弟']])).toContain('弟');
      expect(summary([[], []])).toContain('だれも');
    });
  });
});
