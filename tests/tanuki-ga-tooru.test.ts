import { describe, expect, it } from 'vitest';
import { ART, SAY } from '../public/play/tanuki-ga-tooru/animals.js';
import { ANIMALS, after, build, dailyIndex, hiragana, pass, solve, touched } from '../public/play/tanuki-ga-tooru/logic.js';
import { CHAPTERS, DAILY, DAILY_SIZE } from '../public/play/tanuki-ga-tooru/stages.js';

describe('動物が通ると', () => {
  it('does what the name says', () => {
    const table: [string, string, string][] = [
      ['たぬき', 'わたし', 'わし'], ['かに', 'かかと', 'ににと'], ['うさぎ', 'うし', 'さぎし'], ['かえる', 'くるみ', 'みるく'],
      ['きつつき', 'つき', 'きつ'], ['しまうま', 'うし', 'まま'], ['にわとり', 'にわとり', 'とり'], ['ありくい', 'ありくい', 'くい'], ['ぞう', 'ばな', 'ばなな'],
    ];
    for (const [animal, from, to] of table) expect(after(animal, from), animal).toBe(to);
  });

  it('passes by when there is nothing to do, or nothing would be left', () => {
    expect(pass('たぬき', 'わし')).toBeNull();
    expect(pass('たぬき', 'たた')).toBeNull();
    expect(pass('かえる', 'しんぶんし')).toBeNull();
    expect(pass('とかげ', 'ととととと')).toBeNull();
  });

  it('marks the letters it looks at', () => {
    expect(touched('たぬき', 'わたし')).toEqual([1]);
    expect(touched('にわとり', 'わに')).toEqual([]);
    expect(touched('かえる', 'くるみ')).toEqual([0, 1, 2]);
  });

  it('has a picture and a line for every animal', () => {
    expect(Object.keys(ART).sort()).toEqual([...ANIMALS].sort());
    expect(Object.keys(SAY).sort()).toEqual([...ANIMALS].sort());
    expect(Object.values(ART).join('')).not.toMatch(/undefined|NaN/);
  });
});

type Stage = [string, string, string, string];
describe('問題', () => {
  const all: (readonly [Stage, number])[] = [...CHAPTERS.flatMap((c) => c.stages.map((s) => [s as Stage, c.size] as const)), ...DAILY.map((s) => [s as Stage, DAILY_SIZE] as const)];

  it('are each solved by their answer, and by nothing shorter among all the animals', () => {
    for (const [s, size] of all) {
      const g = build(s, size);
      expect(g.answer.reduce((w: string, a: string) => after(a, w) ?? '', g.word), s[0]).toBe(g.goal);
      expect(solve(g.word, g.goal, ANIMALS, g.steps)?.length, s[0]).toBe(g.steps);
      expect(g.hand, s[0]).toHaveLength(size);
      expect(build(s, size)).toEqual(g);
    }
  });

  it('are all different', () => {
    expect(new Set(all.map(([s]) => `${s[0]}${s[1]}`)).size).toBe(all.length);
  });

  it('give one a day, in turn', () => {
    expect(dailyIndex('2026-12-23', 66)).toBe(0);
    expect(dailyIndex('2026-12-24', 66)).toBe(1);
    expect(dailyIndex('2027-02-27', 66)).toBe(0);
  });

  it('takes a name in kana only', () => {
    expect(hiragana(' サトウ ハルカ')).toBe('さとうはるか');
    for (const bad of ['佐藤', '', 'abc', 'あいうえおかきくけ']) expect(hiragana(bad), bad).toBe('');
  });
});
