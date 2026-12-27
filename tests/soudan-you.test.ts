import { describe, expect, it } from 'vitest';
import { ASKED, TOWNSPEOPLE } from '../src/lib/soudan';
import { MAX_TROUBLE, ROUNDS, SAMPLES, THEN, cleanTrouble, fromHash, isGrave, letter, panel, toHash } from '../src/lib/soudan-you';

/** 「町の人に相談する」 (src/scripts/soudan-you.ts). */
describe('the visitor before the people in the street', () => {
  it('hears what came of everybody’s advice, briefly', () => {
    expect(Object.keys(THEN).sort()).toEqual(TOWNSPEOPLE.map((p) => p.id).sort());
    for (const words of Object.values(THEN)) expect([...words].length, words).toBeLessThanOrEqual(40);
    for (const s of SAMPLES) expect(cleanTrouble(s)).toBe(s);
  });

  it('meets three each time, and nobody twice', () => {
    for (const trouble of [...SAMPLES, 'あ', '仕事で部長に返事をするのを忘れて寝た']) {
      const all = Array.from({ length: ROUNDS }, (_, r) => panel(trouble, r));
      for (const three of all) expect(three).toHaveLength(ASKED);
      expect(new Set(all.flat()).size).toBe(ROUNDS * ASKED);
    }
    expect(panel('ねむい')).toEqual(panel('ねむい'));
  });

  it('takes one short line and no addresses', () => {
    expect(cleanTrouble('  ねむい\n。 ')).toBe('ねむい');
    expect(cleanTrouble('あ'.repeat(99))).toHaveLength(MAX_TROUBLE);
    for (const bad of ['', '。', 'https://a.b', 'evil.com を見て', '090-1234-5678', '09012345678', 'a@b']) expect(cleanTrouble(bad), bad).toBeUndefined();
  });

  it('steps back when it is no joke', () => {
    for (const s of ['死にたい', '消えたい', 'もう生きていたくない', '夫に殴られる', '学校でいじめられている']) expect(isGrave(s), s).toBe(true);
    for (const s of [...SAMPLES, 'がんばっても続かない', '生きのいい魚が買えない', '雪が消えない']) expect(isGrave(s), s).toBe(false);
  });

  it('travels in a link and comes back', () => {
    const who = panel('ねむい&だるい');
    const talk = { trouble: 'ねむい&だるい', who, took: who[1], friend: '寝なさい' };
    expect(fromHash(toHash(talk))).toEqual(talk);
    expect(toHash({ trouble: 'あ'.repeat(MAX_TROUBLE), who, took: who[0] }).length).toBeLessThan(150);
    expect(fromHash('#soudan?t=44Gt44KA44GE&p=x.y.z&k=x')).toEqual({ trouble: 'ねむい', who: panel('ねむい'), took: undefined, friend: undefined });
    for (const bad of ['', '#soudan', '#soudan?p=ai', '#soudan?t=https://x.jp', '#soudan?t=aHR0cHM6Ly94Lmpw']) expect(fromHash(bad)).toBeUndefined();
    expect(letter({ ...talk, friend: undefined })).toContain(THEN[who[1].id]);
  });
});
