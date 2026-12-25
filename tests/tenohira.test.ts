import { describe, expect, it } from 'vitest';
import { HAND_FAR, POSES, RIGHT, TOWER, answer, distanceAt, fitOf, metresText, sendText, sizeOf, type PoseId, type Setting, type SubjectId } from '../src/lib/tenohira';

const set = (o: Partial<Setting> = {}): Setting => ({ subject: 'hito', pose: 'tenohira', cm: 170, child: 120, hand: 1.5, ...o });

describe('手のひらに乗る写真の撮り方', () => {
  it('170cmの人は、手まで1.5mなら、スマホから約13m', () => {
    const a = answer(set());
    expect(a.far).toBeCloseTo(12.75);
    expect(a.steps).toBe(16);
  });
  it('出た距離では、本当に手もとの大きさに写り、足は手のひらに乗る', () => {
    for (const pose of ['tenohira', 'cone'] as PoseId[]) {
      for (const subject of ['hito', 'bus', 'tou'] as SubjectId[]) {
        for (const hand of HAND_FAR) {
          const s = set({ pose, subject, hand });
          const a = answer(s);
          expect(sizeOf(s) / a.far!).toBeCloseTo(POSES[pose].size[subject] / hand);
          const phone = POSES[pose].height + a.above;
          expect(a.above / hand).toBeCloseTo(phone / a.far!);
        }
      }
    }
  });
  it('つまむときは、背の半分の所が指先とならぶ', () => {
    const a = answer(set({ pose: 'tsumamu' }));
    const phone = POSES.tsumamu.height + a.above;
    expect(a.above / 1.5).toBeCloseTo((phone - 0.85) / a.far!);
  });
  it('塔は何キロも、月は、スマホのほうが手からはなれる', () => {
    expect(answer(set({ subject: 'tou' })).far).toBeCloseTo((TOWER * 1.5) / 0.3);
    const moon = answer(set({ subject: 'tsuki', pose: 'tsumamu' }));
    expect(moon.far).toBeNull();
    expect(moon.hand).toBeGreaterThan(12);
    expect(moon.hand).toBeLessThan(14);
    expect(moon.zoom).toBeGreaterThan(8);
  });
  it('手を出す人の背が高いほど、スマホも高くかまえる', () => {
    expect(answer(set({ child: 160 })).above).toBeGreaterThan(answer(set()).above);
    expect(answer(set({ child: 160 })).far).toBe(answer(set()).far);
  });
  it('手が近すぎると、どちらかがぼける', () => {
    expect(answer(set({ hand: 0.6 })).sharp).toBe(false);
    expect(answer(set({ hand: 1.5 })).sharp).toBe(true);
  });
  it('つまみは、ちょうどの所で、ちょうど', () => {
    expect(distanceAt(RIGHT, 12)).toBeCloseTo(12);
    expect([0, RIGHT, 1].map((v) => fitOf(distanceAt(v, 12), 12))).toEqual(['big', 'right', 'small']);
  });
  it('読める数字と、送る文', () => {
    expect([3, 3.44, 28.4, 342, 1665].map(metresText)).toEqual(['3m', '3.4m', '28m', '340m', '1.7km']);
    expect(sendText(set())).toContain('手からその人まで 11m');
    expect(sendText(set({ subject: 'tsuki' }))).toContain('倍に拡大');
  });
});
