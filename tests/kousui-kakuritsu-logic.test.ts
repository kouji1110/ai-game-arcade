/** 降水確率: しるしの決まり・計算した確率・点・正直さの記録。 */
import { describe, expect, it } from 'vitest';
import {
  SIGNS,
  SIGNS_PER_DAY,
  addHist,
  addNotes,
  cleanHist,
  cleanNotes,
  NOTE_KEEP,
  noteRows,
  dailyRound,
  dayScore,
  EASY_SIGNS,
  easier,
  effectTag,
  effectWord,
  expectedScore,
  fromOldScore,
  histRows,
  makeRound,
  minus,
  mulberry32,
  makeDay,
  review,
  reviewWord,
  signed,
  snap,
  steps,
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
    expect(base).toBeCloseTo(0.4 * 0.95 + 0.6 * 0.03, 9);
    expect(trueChance([{ id: 'cat', s: 0 }])).toBeCloseTo(base, 9);
    expect(trueChance([{ id: 'baro', s: 0 }])).toBeGreaterThan(base);
    expect(trueChance([{ id: 'baro', s: 2 }])).toBeLessThan(base);
    const wet = trueChance([
      { id: 'baro', s: 0 },
      { id: 'kasagumo', s: 0 },
      { id: 'moon', s: 0 },
    ]);
    expect(wet).toBeGreaterThan(0.9);
    expect(wet).toBeLessThanOrEqual(0.95);
  });

  it('shows the way from no sign to the last one, which is the chance of that day', () => {
    for (const d of makeRound(7, 14)) {
      const way = steps(d.obs);
      expect(way).toHaveLength(SIGNS_PER_DAY + 1);
      expect([way[0], way.at(-1)]).toEqual([40, Math.round(d.chance * 100)]);
      // Each step goes the way its label says, and an unrelated sign does not move it.
      d.obs.forEach((o: any, i: number) => {
        const { dir } = effectTag(o.id, o.s);
        if (dir > 0) expect(way[i + 1]).toBeGreaterThanOrEqual(way[i]!);
        else if (dir < 0) expect(way[i + 1]).toBeLessThanOrEqual(way[i]!);
        else expect(way[i + 1]).toBe(way[i]);
      });
    }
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

  it('pays for reading the sky, and nothing for saying 50% or anything at random', () => {
    const rng = mulberry32(7);
    // 札のとおりに、40% から 10% ずつ動かすだけの人
    const reader = (d: { obs: { id: string; s: number }[] }) =>
      Math.max(10, Math.min(90, 40 + 10 * d.obs.reduce((a, o) => a + effectWord(o.id, o.s).dir, 0)));
    const sum = { calc: 0, reader: 0, half: 0, random: 0, coin: 0 };
    const N = 400;
    for (let seed = 1; seed <= N; seed++) {
      for (const d of makeRound(seed * 31, 7)) {
        sum.calc += dayScore(snap(d.chance * 100), d.rained);
        sum.reader += dayScore(reader(d), d.rained);
        sum.half += dayScore(50, d.rained);
        sum.random += dayScore(Math.floor(rng() * 11) * 10, d.rained);
        sum.coin += dayScore(rng() < 0.5 ? 0 : 100, d.rained);
      }
    }
    expect(sum.half).toBe(0);
    expect(sum.calc / N).toBeGreaterThan(240);
    expect(sum.reader / N).toBeGreaterThan(180);
    expect(sum.random / N).toBeLessThan(-200);
    expect(sum.coin / N).toBeLessThan(sum.random / N);
  });
});

describe('kousui-kakuritsu score and record', () => {
  it('gives nothing for 50%, a lot for a sure hit, and takes more for a sure miss', () => {
    expect([dayScore(50, true), dayScore(50, false)]).toEqual([0, 0]);
    expect(dayScore(100, true)).toBe(100);
    expect(dayScore(0, true)).toBe(-300);
    expect(dayScore(90, true)).toBe(96);
    expect(dayScore(90, false)).toBe(-224);
    for (let p = 60; p <= 100; p += 10) expect(-dayScore(p, false)).toBeGreaterThan(dayScore(p, true));
  });

  it('is a proper score: whatever one believes, saying it is the best on average', () => {
    for (let belief = 0; belief <= 100; belief++) {
      const mean = (p: number) => (belief * dayScore(p, true) + (100 - belief) * dayScore(p, false)) / 100;
      const all = Array.from({ length: 11 }, (_, i) => i * 10);
      const best = Math.max(...all.map(mean));
      // 10きざみで、いちばん近い%が、いちばん高い（まん中なら、どちらでも同じ）
      for (const p of all) {
        if (Math.abs(p - belief) <= 5) expect(mean(p), `${belief} -> ${p}`).toBeCloseTo(best, 9);
        else expect(mean(p), `${belief} -> ${p}`).toBeLessThan(best);
      }
      expect(best).toBeGreaterThanOrEqual(-1e-9); // 正直に言って、0点より悪い見こみになることはない
    }
  });

  it('turns totals of the old rule (75 for 50%) into exactly what the new rule gives', () => {
    const old = (p: number, rained: boolean) => 100 - (p / 10 - (rained ? 10 : 0)) ** 2;
    const days = makeRound(3, 14);
    const ps = days.map((_, i) => ((i * 7) % 11) * 10);
    const before = days.reduce((a, d, i) => a + old(ps[i], d.rained), 0);
    const now = days.reduce((a, d, i) => a + dayScore(ps[i], d.rained), 0);
    expect(fromOldScore(before, 14)).toBe(now);
    expect(fromOldScore(75 * 7, 7)).toBe(0);
  });

  it('writes the numbers with a sign where they are added or taken', () => {
    expect([signed(96), signed(0), signed(-224), signed(dayScore(50, true))]).toEqual(['+96', '0', '−224', '0']);
    expect([minus(348), minus(-120), minus(0)]).toEqual(['348', '−120', '0']);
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

describe('kousui-kakuritsu look back', () => {
  it('knows the average of a call, which is highest at the true chance', () => {
    expect(expectedScore(70, 0.7)).toBeCloseTo(0.7 * dayScore(70, true) + 0.3 * dayScore(70, false), 9);
    expect(expectedScore(50, 0.2)).toBe(0);
    expect(expectedScore(20, 0.2)).toBeGreaterThan(expectedScore(30, 0.2));
    expect(expectedScore(20, 0.2)).toBeGreaterThan(expectedScore(10, 0.2));
  });

  it('judges the reading without the weather, and finds the call farthest from the signs', () => {
    const days = dailyRound('2026-12-20');
    const calc = days.map((d) => Math.round(d.chance * 100));
    const good = review(calc.map(snap), days);
    expect(good.read).toBeCloseTo(1, 9);
    expect(good.mine).toBe(good.calc);
    expect(Math.abs((good.miss?.p ?? 0) - (good.miss?.calc ?? 0))).toBeLessThanOrEqual(5);
    const ps = days.map(() => 80);
    const flipped = days.map((d) => ({ ...d, rained: !d.rained }));
    expect(review(ps, flipped).read).toBeCloseTo(review(ps, days).read, 9);
    const r = review(ps, days);
    const gaps = calc.map((c) => Math.abs(80 - c));
    expect(r.miss?.i).toBe(gaps.indexOf(Math.max(...gaps)));
    expect(r.read).toBeLessThan(1);
    expect(review(days.map(() => 50), days)).toMatchObject({ mine: 0, read: 0 });
    expect(review([], [])).toMatchObject({ mine: 0, calc: 0, luck: 0 });
  });

  it('says it in plain words, and speaks of luck only when there was much of it', () => {
    const r = { mine: 120, calc: 260, luck: 20, read: 0.3, miss: { i: 2, p: 90, calc: 30 } };
    expect(reviewWord([50, 50, 50, 50, 50, 50, 70], r)).toBe('7日のうち6日が50%でした。50%は何も言わないのと同じで、0点です。');
    const ps = [10, 80, 90, 30, 20, 90, 40];
    expect(reviewWord(ps, r)).toBe('大きく離れた日があって、読めた日の点が消えました。いちばん離れたのは3日目。90%と言った空は計算すると30%でした。');
    expect(reviewWord([40, 60, 40, 40, 60, 60, 40], { ...r, miss: { i: 1, p: 60, calc: 91 } })).toContain('もっと言い切れる空');
    expect(reviewWord(ps, { ...r, read: -0.4 })).toContain('空と合わない日が多め');
    expect(reviewWord(ps, { ...r, read: 0.7 })).toContain('よく読めています');
    expect(reviewWord(ps, { ...r, read: 0.95, miss: null })).toBe('この町の空が読めています。');
    expect(reviewWord(ps, { ...r, luck: 203 })).toContain('運で200点ほど得をしました。');
    expect(reviewWord(ps, { ...r, luck: -188 })).toContain('あと190点ほど高い点でした。');
    for (const read of [-1, 0.2, 0.6, 0.95]) expect(reviewWord(ps, { ...r, read, luck: 400 })).not.toMatch(/undefined|NaN|null/);
  });
});

describe('しるしに付ける札', () => {
  it('says the same as the table at the end, short enough for the corner of a card', () => {
    expect(effectTag('moon', 1)).toEqual({ dir: -1, word: 'やや晴れ' });
    expect(effectTag('baro', 0)).toEqual({ dir: 2, word: 'たぶん雨' });
    expect(effectTag('cat', 0)).toEqual({ dir: 0, word: '関係なし' });
    for (const { id, states } of SIGNS)
      states.forEach((_: unknown, s: number) => {
        expect(effectTag(id, s).dir).toBe(effectWord(id, s).dir);
        expect(effectTag(id, s).word.length).toBeLessThanOrEqual(5);
      });
  });
});

describe('はじめての人の、しるしをへらした日', () => {
  it('shows a few signs that point the way the whole sky does, and never changes the weather', () => {
    for (let k = 0; k < 120; k++)
      dailyRound(new Date(Date.UTC(2027, 0, 1 + k)).toISOString().slice(0, 10)).forEach((day) => {
        for (const n of EASY_SIGNS) {
          const easy = easier(day, n);
          expect(easy.obs).toHaveLength(n);
          expect(easy.obs).toEqual(day.obs.filter((o) => easy.obs.includes(o)));
          expect(easy.rained).toBe(day.rained);
          expect(easy.chance).toBeCloseTo(trueChance(easy.obs), 10);
          expect(easy.chance >= 0.4).toBe(day.chance >= 0.5);
        }
      });
  });
});

describe('空の覚え帳', () => {
  it('counts what the visitor saw, and the weather of the next morning', () => {
    let notes = addNotes(null, [{ id: 'baro', s: 0 }, { id: 'cat', s: 1 }], true);
    notes = addNotes(notes, [{ id: 'baro', s: 0 }], false);
    expect(notes).toEqual({ 'baro:0': [2, 1, '10'], 'cat:1': [1, 1, '1'] });
    const rows = noteRows(notes);
    expect(rows).toHaveLength(SIGNS.reduce((a: number, s: { states: unknown[] }) => a + s.states.length, 0));
    expect(rows.find((r) => r.id === 'baro' && r.s === 0)).toMatchObject({ n: 2, wet: 1, last: '10', name: '玄関の気圧計' });
    expect(rows.filter((r) => r.n)).toHaveLength(2);
  });

  it('keeps the whole count but only the latest marks, and throws broken entries away', () => {
    let notes: unknown = {};
    for (let i = 0; i < 40; i++) notes = addNotes(notes, [{ id: 'moon', s: 2 }], i % 4 === 0);
    expect(cleanNotes(notes)['moon:2'].slice(0, 2)).toEqual([40, 10]);
    expect(cleanNotes(notes)['moon:2'][2]).toHaveLength(NOTE_KEEP);
    expect(cleanNotes({ 'baro:9': [1, 1, '1'], 'baro:0': [1, 5, '0'], 'cat:0': 'x', 'tea:0': [3, 1, '1a'] })).toEqual({ 'baro:0': [1, 0, '0'] });
  });
});
