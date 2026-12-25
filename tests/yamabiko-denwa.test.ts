import { describe, expect, it } from 'vitest';
import { answer, begin, canSay, echoes, free, heard, inOrder, lost, own, replay, shout, solve, wait, won } from '../public/play/yamabiko-denwa/logic.js';
import { LAST, STAGES, reply } from '../public/play/yamabiko-denwa/stages.js';

describe('やまびこ電話', () => {
  it('can carry every word, and never to somebody who shouts it in order at once', () => {
    for (const s of STAGES) {
      const w = solve(s, { long: 12 })[0];
      expect(w, s.say).toBeTruthy();
      expect(won(replay(s, w!)) || heard(replay(s, w!).lands) === s.say, s.say).toBe(true);
      expect(inOrder(s), s.say).toBe(false);
    }
  });
  it('has an answer of its own only for what can really be heard', () => {
    for (const s of STAGES) for (const h of Object.keys(s.miss)) expect(solve({ ...s, say: h }, { long: 12 }).length, `${s.say}: ${h}`).toBeGreaterThan(0);
  });
  it('lets a mountain answer one voice at a time', () => {
    const g = begin(STAGES[0]!);
    expect(shout(g, 0, 0)).toBe(true);
    expect(free(g, 0)).toBe(false);
    expect(shout(g, 0, 0)).toBe(false);
    for (let i = 0; i < 3; i++) wait(g);
    expect(free(g, 0)).toBe(true);
  });
  it('changes a letter as its kind says', () => {
    expect(answer({ kind: 'gara' }, 'か')).toBe('が');
    expect(answer({ kind: 'gara' }, 'ま')).toBe('ま');
    expect(answer({ kind: 'saki' }, 'か')).toBe('き');
    expect(answer({}, 'か')).toBe('か');
    expect(answer({ kind: 'kogoe' }, 'つ')).toBe('っ');
    expect(echoes({ kind: 'nobi', d: 3 }, 'も').map((e) => [e.in, e.ch])).toEqual([[3, 'も'], [4, 'ー']]);
    expect(echoes({ kind: 'nido', d: 3 }, 'も').map((e) => [e.in, e.ch])).toEqual([[3, 'も'], [5, 'も']]);
  });
  it('hears gaps and voices that run into each other', () => {
    expect(heard([{ at: 3, ch: 'お' }, { at: 5, ch: 'い' }])).toBe('お…い');
    expect(heard([{ at: 3, ch: 'お' }, { at: 3, ch: 'い' }])).toBe('※');
    expect(reply(STAGES[0]!, 'お…い')).toContain('「お」');
  });
  it('finds mountains for a word of one\'s own', () => {
    for (const w of ['ありがとう', 'ねむい', 'おなかすいた']) expect(own(w)?.say).toBe(w);
    for (const w of ['きょう', 'らーめん', 'ばーちゃん', 'いってきます']) expect(own(w)?.say).toBe(w);
    expect(canSay('っき')).toBe(false);
    expect(canSay('カニ')).toBe(false);
    expect(canSay('ばなな')).toBe(true);
  });
  it('says that it is too late only when it is', () => {
    // Never on any way that arrives.
    for (const s of STAGES) for (const w of solve(s, { limit: 200, long: 12 })) for (let n = 0; n <= w.length; n++) expect(lost(replay(s, w.slice(0, n))), `${s.say} ${JSON.stringify(w)} ${n}`).toBe(false);
    // A tester waited until 「お」 had arrived, with 「い」 still in hand, and nothing told them (2026-12-26).
    const g = begin(STAGES[0]!);
    shout(g, 0, 0);
    expect(lost(g)).toBe(false);
    while (g.t < g.lands[0]!.at) wait(g);
    expect(lost(g)).toBe(true);
  });
  it('ends on the same letters in another order', () => {
    expect([...LAST.heard].toSorted()).toEqual([...LAST.say].toSorted());
  });
});
