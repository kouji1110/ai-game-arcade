import { describe, expect, it } from 'vitest';
import { parseDevlog } from '../src/lib/devlog';
import { chiefOf, hoursOf, lampAt, minutesOf, namedIn, paceOf, pasteUp } from '../src/lib/log-hours';

const runs = parseDevlog(`---
## 2026-12-24 03:10 ポイの直し（集中運営）
- やったこと: 直した
- 次にやること: 「影ふみ」を作る
## 2026-12-24 03:41 影ふみ・小説「最初の、拍手」（集中運営）
- やったこと:
  - 影ふみ: 作った
## 2026-12-24 15:02 直し
- まちがえたこと: 「ゼロを消しに」の題を落とした
- やったこと:
  - 新しい「ゼロを消しに」
`);
const work = (words: string) => ({ words });

describe('one day of the log by the hour', () => {
  it('puts a work into the hour of the run that made it, not of the one that planned it', () => {
    const { hours, loose } = hoursOf(runs, [work('影ふみ'), work('最初の拍手'), work('ゼロを消しに'), work('どこにもない')]);
    expect(hours.map((h) => [h.hour, h.runs.length, h.works.map((w) => w.words)])).toEqual([[3, 2, ['影ふみ', '最初の拍手']], [15, 1, ['ゼロを消しに']]]);
    expect(loose).toEqual([work('どこにもない')]);
    expect(chiefOf(hours[0]!).time).toBe('03:41');
  });

  it('hangs beside a run what its heading and three lines name, not what it plans', () => {
    const works = [work('最初の拍手'), work('影ふみ'), work('ゼロを消しに')];
    expect(namedIn(runs[1]!, works)).toEqual([work('影ふみ'), work('最初の拍手')]);
    expect(namedIn(runs[0]!, works)).toEqual([]);
  });

  it('keeps the runs of the first days, which have no time, in one place', () => {
    const { hours } = hoursOf(parseDevlog('---\n## 2026-12-11 はじめ\n- やったこと: a\n## 2026-12-11 つぎ\n- やったこと: b\n'), []);
    expect(hours).toHaveLength(1);
    expect(hours[0]!.hour).toBeUndefined();
  });

  it('moves the sun and the moon from one side to the other', () => {
    expect(lampAt(6)).toEqual({ sun: true, way: 0.5 / 12 });
    expect(lampAt(17)).toEqual({ sun: true, way: 11.5 / 12 });
    expect(lampAt(18).sun).toBe(false);
    expect(lampAt(5).way).toBeCloseTo(11.5 / 12);
  });

  it('puts every work of the day on the wall, none over another, however many there are', () => {
    for (const n of [1, 2, 5, 25, 70])
      for (const wide of [1.15, 3.1]) {
        const ratios = Array.from({ length: n }, (_, i) => [0.75, 1.6, 0.667, 1.333][i % 4]!);
        const sheets = pasteUp(ratios, wide).map((s, i) => ({ ...s, h: (s.w * wide) / ratios[i]! }));
        expect(sheets).toHaveLength(n);
        for (const [i, a] of sheets.entries()) {
          expect(Math.min(a.x, a.y)).toBeGreaterThan(-0.01);
          expect(Math.max(a.x + a.w, a.y + a.h)).toBeLessThan(100.01);
          for (const b of sheets.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
        }
      }
    expect(pasteUp([], 3)).toEqual([]);
  });

  it('knows the minute of every run, and shows the fullest day in about a minute', () => {
    expect([...minutesOf(runs).values()]).toEqual([190, 221, 902]);
    expect([...minutesOf(parseDevlog('---\n## 2026-12-11 はじめ\n- やったこと: a\n')).values()]).toEqual([720]);
    const full = paceOf(new Map(Array.from({ length: 24 }, (_, h) => [h, '「町の地図」が軽くなりました'.repeat(3)])));
    expect(full).toHaveLength(24);
    expect(full.reduce((a, b) => a + b)).toBeLessThan(85);
    expect(paceOf(new Map(), 9)).toHaveLength(9);
  });
});
