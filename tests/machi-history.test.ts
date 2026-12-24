import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDevlog } from '../src/lib/devlog';
import { DISTRICTS, PLACES } from '../src/lib/machi';
import { drawDistrict, lotsOf } from '../src/lib/machi-art';
import { headline, historyOf, holdOf, runOf } from '../src/lib/machi-history';

const log = `---
## 2026-12-11 サイト立ち上げ
- やったこと: はじめた
- 次にやること: 「せっけんすべり」を作る
## 2026-12-11 ゲーム作成「せっけんすべり」（sekken-suberi）
- やったこと: 作った
## 2026-12-12 03:23 サイト改善（夜の集中運営）
- 3行でいうと:
  - 直しました。
- やったこと:
  - 「下足番」を公開
`;
const entries = parseDevlog(log);

describe('町ができるまで', () => {
  it('finds the run that opened a work, not the one that planned it', () => {
    expect(runOf(entries, 'せっけんすべり', '2026-12-11')).toBe(2);
    expect(runOf(entries, '下足番', '2026-12-12')).toBe(3);
    // Named by nobody: the first run of its day.
    expect(runOf(entries, '名前なし', '2026-12-12')).toBe(3);
    expect(runOf([], 'x')).toBe(1);
  });

  it('tells each run in one line', () => {
    expect(entries.map(headline)).toEqual(['サイト立ち上げ', 'ゲーム作成「せっけんすべり」', '直しました。']);
    const runs = historyOf(entries, new Map([['game:gesokuban', { title: '下足番', day: '2026-12-12' }]]), { 3: { kind: 'mita', what: '切れた', then: '直した' } });
    expect(runs[2]).toMatchObject({ no: 3, hour: 3, built: expect.arrayContaining(['game:gesokuban']), slip: '切れた' });
    expect(holdOf(runs[2])).toBeGreaterThan(holdOf({ built: [] }));
  });

  it('opens every page of the town in some run of the real log', () => {
    const runs = historyOf(parseDevlog(readFileSync('docs/devlog.md', 'utf8')), new Map());
    expect(runs.flatMap((r) => r.built).filter((r) => r.startsWith('page:')).toSorted()).toEqual(PLACES.map((p) => p.ref).filter((r) => r.startsWith('page:')).toSorted());
  });

  it('marks what belongs to each place in the drawing, and gives each a plot', () => {
    for (const d of DISTRICTS) {
      const { base, lights } = drawDistrict(d.id);
      const marked = [...base.matchAll(/data-b="([^"]+)"/g)].flatMap((m) => m[1].split(' '));
      expect(new Set(marked), d.id).toEqual(new Set(d.places.map((p) => p.ref)));
      for (const art of [base, lights]) expect(art.match(/<g[ >]/g)?.length, d.id).toBe(art.match(/<\/g>/g)?.length);
      expect(lotsOf(d.places).match(/data-lot/g) ?? []).toHaveLength(d.sea ? 0 : d.places.length - ({ kawa: 2, umi: 4 }[d.id] ?? 0));
    }
  });
});
