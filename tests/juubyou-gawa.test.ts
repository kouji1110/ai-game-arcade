import { describe, expect, it } from 'vitest';
import * as rules from '../public/play/juubyou-damatte/gawa.js';
import * as stages from '../public/play/juubyou-damatte/gawa-stages.js';

const { solve, start, step, won, allDone } = rules as any;
const { STAGES, SAYS } = stages as any;
const play = (stage: any, plan: [string, number][]) => {
  let g = start(stage);
  while (!allDone(g) && g.t < 60) g = step(stage, g, plan.find(([, t]) => t === g.t + 1)?.[0] ?? null);
  return g;
};
const stage = (id: string) => STAGES.find((s: any) => s.id === id);

describe('10秒だけ、だまってて: the side that disturbs', () => {
  it('goes on from the number said last', () => {
    expect(play(stage('bus'), []).t).toBe(10);
    expect(play(stage('bus'), [['bus', 4]]).t).toBe(5);
    expect(play(stage('seito'), [['seito', 5]])).toMatchObject({ t: 11, used: [['seito', 5]] }); // he notices 300 and says 4 again
    expect(play(stage('seito'), [['ato', 8]]).t).toBe(15); // 7 → 3 he does not notice
    expect(play(stage('seito'), [['ato', 9]]).t).toBe(11); // 8 → 2 he does
    expect(play(stage('kake'), [['saka', 10]]).t).toBe(29); // 9…0…10
    expect(play(stage('jyoya'), []).all[0].n).toBe(0);
  });
  it('says 「…いや」 only in the second when somebody notices', () => {
    let g = start(stage('seito'));
    const caught: unknown[] = [];
    while (!allDone(g)) {
      g = step(stage('seito'), g, g.t === 4 ? 'seito' : null);
      caught.push(g.all[0].caught);
    }
    expect(caught).toEqual([null, null, null, null, 300, ...Array(6).fill(null)]);
  });
  it('loses a second to a sneeze after every six, and the turtle needs two for each number', () => {
    expect(play(stage('osoi'), []).all.map((x: any) => x.done)).toEqual([20, 11]);
  });
  it('is not heard by the cat from eight on, and the word is gone', () => {
    expect(play(stage('niboshi'), [['niboshi', 9]])).toMatchObject({ t: 10, used: [['niboshi', 9]] });
    expect(play(stage('niboshi'), [['niboshi', 8]]).t).toBe(15);
  });
  it('listens to nobody for three numbers after an answer', () => {
    const g = play(stage('tamago'), [['tamago', 4], ['ima', 6]]);
    expect(g.used).toEqual([['tamago', 4]]);
  });
  it('can be won everywhere, and not by silence or by most ways of talking', () => {
    for (const s of STAGES.filter((x: any) => x.goal !== 'free')) {
      const { ends, wins } = solve(s);
      const all = (Object.values(ends) as number[]).reduce((a, b) => a + b, 0);
      expect(wins.length, s.id).toBeGreaterThan(1);
      expect(wins.length / all, s.id).toBeLessThan(0.3);
      expect(won(s, play(s, [])), s.id).toBe(false);
    }
  });
  it('knows the best way of each, and has words for every card', () => {
    for (const s of STAGES) {
      if (!s.same) {
        const ends = Object.keys(solve(s).ends).map(Number);
        expect(s.goal === 'max' ? Math.min(...ends) : Math.max(...ends), s.id).toBe(s.top);
      }
      for (const c of s.cards) {
        expect(SAYS[c]).toBeTruthy();
        for (const w of s.who) if (!w.mute) expect(w.ans[c], `${s.id}/${c}`).toBeTruthy();
      }
    }
  });
});
