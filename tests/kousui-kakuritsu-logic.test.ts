/** 降水確率: しるしの決まり・計算した確率・点・正直さの記録。 */
import { describe, expect, it } from 'vitest';
import {
  SIGNS,
  SIGNS_PER_DAY,
  addHist,
  cleanHist,
  dailyRound,
  dayScore,
  effectTag,
  effectWord,
  expectedScore,
  readWord,
  readSummary,
  histRows,
  makeRound,
  mulberry32,
  makeDay,
  snap,
  trueChance,
} from '../public/play/kousui-kakuritsu/logic.js';

describe('kousui-kakuritsu signs', () => {
  it('has likelihoods that add up to 1 on both sides', () => {
    for (const sign of SIGNS) {
      const f = sign.states.reduce((a, s) => a + s.f, 0);
      const n = sign.states.reduce((a, s) => a + s.n, 0);
      expect(f, sign.id).toBeCloseTo(1, 9);
      expect(n, sign.id).toBeCloseTo(1, 9);
    }
  });

  it('marks the cat and the tea as unrelated, and a cap cloud as strong', () => {
    expect(effectWord('cat', 0).dir).toBe(0);
    expect(effectWord('tea', 0).word).toBe('関係なし');
    expect(effectWord('kasagumo', 0).dir).toBe(2);
    expect(effectWord('sunset', 0).dir).toBeLessThan(0);
  });
});

describe('kousui-kakuritsu chance', () => {
  it('stays at the base rate with no signs, and moves with the signs', () => {
    const base = trueChance([]);
    expect(base).toBeCloseTo(0.4 * 0.85 + 0.6 * 0.08, 9);
    expect(trueChance([{ id: 'cat', s: 0 }])).toBeCloseTo(base, 9);
    expect(trueChance([{ id: 'baro', s: 0 }])).toBeGreaterThan(base);
    expect(trueChance([{ id: 'baro', s: 2 }])).toBeLessThan(base);
    const wet = trueChance([
      { id: 'baro', s: 0 },
      { id: 'kasagumo', s: 0 },
      { id: 'moon', s: 0 },
    ]);
    expect(wet).toBeGreaterThan(0.8);
    expect(wet).toBeLessThanOrEqual(0.85);
  });

  it('makes five different signs a day', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 50; i++) {
      const d = makeDay(rng);
      expect(new Set(d.obs.map((o) => o.id)).size).toBe(SIGNS_PER_DAY);
    }
  });

  it('gives everyone the same week on the same day, and a mix of wet and dry days', () => {
    const a = dailyRound('2026-12-19');
    expect(dailyRound('2026-12-19')).toEqual(a);
    expect(dailyRound('2026-12-20')).not.toEqual(a);
    for (const ymd of ['2026-12-19', '2026-12-20', '2026-12-21', '2027-01-01']) {
      const wet = dailyRound(ymd).filter((d) => d.rained).length;
      expect(wet).toBeGreaterThanOrEqual(2);
      expect(wet).toBeLessThanOrEqual(5);
    }
  });

  it('rewards the computed chance over always saying 50%', () => {
    let expert = 0;
    let half = 0;
    for (let seed = 1; seed <= 200; seed++) {
      for (const d of makeRound(seed, 14)) {
        expert += dayScore(Math.round(d.chance * 100), d.rained);
        half += dayScore(50, d.rained);
      }
    }
    expect(expert).toBeGreaterThan(half * 1.08);
  });
});

describe('kousui-kakuritsu score and record', () => {
  it('scores honesty, not hits', () => {
    expect(dayScore(100, true)).toBe(100);
    expect(dayScore(0, true)).toBe(0);
    expect(dayScore(50, false)).toBe(75);
    expect(dayScore(90, true)).toBe(99);
    expect(dayScore(90, false)).toBe(19);
  });

  it('snaps to steps of ten', () => {
    expect(snap(44)).toBe(40);
    expect(snap(-3)).toBe(0);
    expect(snap(130)).toBe(100);
    expect(snap('x')).toBe(50);
  });

  it('keeps a clean record of what was said and what happened', () => {
    let h = addHist(null, 70, true);
    h = addHist(h, 70, false);
    h = addHist(h, 20, false);
    expect(histRows(h)).toEqual([
      { p: 20, n: 1, wet: 0, rate: 0 },
      { p: 70, n: 2, wet: 1, rate: 50 },
    ]);
    expect(cleanHist({ '70': [2, 9], '35': [1, 1], '10': 'x' })).toEqual({ '70': [2, 2] });
  });
});

describe('kousui-kakuritsu luck-free score', () => {
  it('is the average of the two outcomes and peaks at the true chance', () => {
    expect(expectedScore(70, 0.7)).toBeCloseTo(0.7 * dayScore(70, true) + 0.3 * dayScore(70, false), 0);
    expect(expectedScore(50, 0.2)).toBe(75);
    expect(expectedScore(20, 0.2)).toBeGreaterThan(expectedScore(30, 0.2));
    expect(expectedScore(20, 0.2)).toBeGreaterThan(expectedScore(10, 0.2));
  });

  it('does not change with the weather, and the calculated % is never beaten', () => {
    const days = dailyRound('2026-12-20');
    const calc = days.map((d) => Math.round(d.chance * 100));
    const r = readSummary(calc, days);
    expect(r.gap).toBe(0);
    expect(r.mine).toBe(r.best);
    expect(r.best).toBeGreaterThanOrEqual(r.half);
    const flipped = days.map((d) => ({ ...d, rained: !d.rained }));
    const ps = days.map(() => 80);
    expect(readSummary(ps, flipped)).toEqual(readSummary(ps, days));
    expect(readSummary(ps, days).mine).toBeLessThanOrEqual(r.best);
  });

  it('says how well the sky was read, and does not praise a run of 50%', () => {
    const rd = { mine: 528, half: 525, best: 600, gap: 26 };
    expect(readWord([50, 50, 50, 50, 50, 50, 70], rd)).toContain('7日のうち6日が50%');
    const ps = [10, 80, 60, 30, 20, 90, 40];
    expect(readWord(ps, rd)).toContain('ほとんど同じ点');
    expect(readWord(ps, { ...rd, mine: 480 })).toContain('低い点');
    expect(readWord(ps, { ...rd, mine: 560 })).toContain('はっきり上');
    expect(readWord(ps, { ...rd, mine: 585 })).toContain('よく読めています');
    expect(readWord(ps, { ...rd, mine: 600 })).toContain('この町の空が読めています');
    expect(readSummary([], []).gap).toBe(0);
  });
});

describe('しるしに付ける札', () => {
  it('says the same as the table at the end, short enough for the corner of a card', () => {
    expect(effectTag('moon', 1)).toEqual({ dir: -1, word: '少し晴れへ' });
    expect(effectTag('baro', 0)).toEqual({ dir: 2, word: '強く雨へ' });
    expect(effectTag('cat', 0)).toEqual({ dir: 0, word: '関係なし' });
    for (const { id, states } of SIGNS)
      states.forEach((_: unknown, s: number) => {
        expect(effectTag(id, s).dir).toBe(effectWord(id, s).dir);
        expect(effectTag(id, s).word.length).toBeLessThanOrEqual(5);
      });
  });
});
