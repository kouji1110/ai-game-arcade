import { describe, expect, it } from 'vitest';
import { best, room, SIGNS } from '../public/play/sawaranaide/logic.js';
import { FINALE, KEPT, morning, routes, plans, ROPED, SHORT, spare, SUNDAY, ways, WEEKS } from '../public/play/sawaranaide/rope.js';

describe('さわらないでください: ロープの週', () => {
  it.each(WEEKS.filter((w: any) => !w.kept).map((w: unknown, i: number) => [i + 1, w]))('%i週めは、さわる物の分けかたが1つか2つだけ', (_n, week: any) => {
    const all = plans(week);
    expect(all.length).toBeGreaterThan(0);
    expect(all.length).toBeLessThanOrEqual(2);
    // 今夜だけ見れば正しくても、先で足りなくなる手が、1日めにある
    expect(ways(week.items, week.nights[0]).length).toBeGreaterThan(new Set(all.map((p: string[][]) => p[0].join())).size);
    // 分けかたのとおりなら、画面の「もうやぶれない」は出ない
    for (const plan of all) {
      const roped: string[] = [];
      plan.forEach((touch: string[], day: number) => {
        expect(best(room(week.items), week.nights[day], 6, roped)).not.toBeNull();
        roped.push(...touch);
      });
      expect(new Set(roped).size).toBe(roped.length);
    }
  });
  it.each(WEEKS.flatMap((w: any, i: number) => (w.kept ? [[i + 1, w]] : [])))('%i週めは部屋が片づかず、1日めから先を考えないと終わらない', (_n: any, week: any) => {
    const all = plans(week);
    expect(all.length).toBeGreaterThan(0);
    expect(all.length).toBeLessThanOrEqual(2);
    expect(week.think).toHaveLength(week.nights.length);
    // ヒントの手で進めば、終わる
    const go = (pick: (s: any, day: number, roped: string[]) => string[] | null) => {
      const done: string[][] = [];
      for (let day = 0; day < week.nights.length; day += 1) {
        const way = pick(morning(week, done), day, done.flat());
        if (!way) return day;
        done.push(way);
      }
      return week.nights.length;
    };
    expect(go((s, day, roped) => routes(week, day, roped, s)[0]?.way ?? null)).toBe(week.nights.length);
  });
  it('片づけない1つめの週は、言われたことだけをすると、3日めに割る物がない', () => {
    const week = WEEKS[3] as any;
    const done = [['pic', 'pic'], ['win']];
    expect(best(morning(week, done), week.nights[2], 6, done.flat())).toBeNull();
    expect(best(morning(week, [['cat', 'pic', 'pic'], ['win']]), week.nights[2], 6, ['cat', 'pic', 'win'])).not.toBeNull();
  });
  it('1週めは、起こすだけの夜にねこをさわると、つぎの夜ができなくなる', () => {
    expect(plans(WEEKS[0], 1, ['cat'])).toEqual([]);
    expect(best(room(WEEKS[0].items), WEEKS[0].nights[1], 6, ['cat'])).toBeNull();
    expect(spare(WEEKS[0], 0, [])).toMatchObject({ day: 1 });
    expect(spare(WEEKS[0], 1, ['cat'])).toBeNull();
  });
  it('どの週にも日曜の日誌があり、どの物にもロープの1行がある', () => {
    expect(SUNDAY).toHaveLength(WEEKS.length);
    expect(Object.keys(ROPED).sort()).toEqual([...FINALE].sort());
    expect(Object.keys(KEPT).sort()).toEqual([...FINALE].sort());
    expect(Object.keys(SHORT).sort()).toEqual(Object.keys(SIGNS).sort());
  });
});
