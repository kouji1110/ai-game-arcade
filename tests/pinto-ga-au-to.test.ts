import { describe, expect, it } from 'vitest';
import ways from './fixtures/pinto-ways.json';
import { follow } from '../public/play/pinto-ga-au-to/follow.js';
import { DEEP, begin, going, hit, judge, metres, onFilm, place, scaleOf, step } from '../public/play/pinto-ga-au-to/logic.js';
import { STAGES } from '../public/play/pinto-ga-au-to/stages.js';

const stage = (id: string) => STAGES.find((s) => s.id === id)!;

describe('ピントが合うと動く', () => {
  it('どの写真も撮れる（撮りかたのとおりにすると、ぴったり）', () => {
    for (const st of STAGES) {
      const { result, seconds } = follow(st, (ways as Record<string, number[][]>)[st.id]!);
      expect(result.fine, st.id).toBe(true);
      expect(seconds, st.id).toBeLessThan(25);
    }
  });

  it('始まったままでは撮れない。めちゃくちゃに押しても、めったに撮れない', () => {
    let seed = 5;
    const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const st of STAGES) {
      expect(judge(st, begin(st)).ok, st.id).toBe(false);
      let lucky = 0;
      for (let k = 0; k < 40; k += 1) {
        const way = Array.from({ length: 4 }, () => [Math.floor(R() * st.things.length), 0.3 + R() * 2.5]);
        if (follow(st, way).result.ok) lucky += 1;
      }
      expect(lucky, st.id).toBeLessThanOrEqual(10);
    }
  });

  it('ピントの外では止まり、カメだけはあべこべ', () => {
    for (const st of STAGES) {
      let s = begin(st);
      for (let i = 0; i < 60; i += 1) s = step(st, s, 1 / 60);
      st.things.forEach((th, i) => {
        const off = Math.abs(place(th, begin(st).t[i]!).u - st.f) > DEEP * 1.3;
        const moved = s.t[i] !== begin(st).t[i];
        expect(moved, `${st.id} ${th.id}`).toBe('shy' in th ? off : !off);
      });
    }
    const kame = stage('bus').things[1]!;
    expect(going(kame, 0, kame.u)).toBe(0);
    expect(going(kame, 0, 1)).toBe(1);
  });

  it('人の大きさは、本物のレンズと同じ（距離が2倍なら、半分）', () => {
    for (const u of [0.1, 0.4, 0.8]) expect(scaleOf(u) * metres(u)).toBeCloseTo(1000);
    expect(metres(1)).toBe(Infinity);
  });

  it('写っている物は、押すと当たる。題と、外れたときの言葉がある', () => {
    for (const st of STAGES) {
      const s = begin(st);
      const names = new Set(st.things.map((th) => th.id));
      for (const need of st.needs) {
        expect(names.has(need.a) && names.has(need.b)).toBe(true);
        expect((st.miss as Record<string, string | undefined>)[need.a], st.id).toBeTruthy();
      }
      for (const c of st.clear ?? []) expect((st.hide as Record<string, string | undefined>)[c.by]).toBeTruthy();
      st.things.forEach((th, i) => {
        const [x, y] = th.touch[0]!;
        const p = onFilm(st, th, s.t[i]!, [x!, y!]);
        expect(hit(st, s, p.x, p.y), `${st.id} ${th.id}`).toBeTruthy();
      });
      expect(st.goal.length).toBeLessThanOrEqual(16);
      expect(st.note.length).toBeLessThanOrEqual(34);
    }
  });

  it('船は遠くなるだけで、もどらない', () => {
    const fune = stage('te').things[0]!;
    expect(place(fune, 50).u).toBe(0.965);
    expect(place(fune, 0).u).toBeLessThan(place(fune, 5).u);
  });
});
