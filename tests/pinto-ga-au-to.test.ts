import { describe, expect, it } from 'vitest';
import onajiWays from './fixtures/pinto-onaji-ways.json';
import ways from './fixtures/pinto-ways.json';
import { follow } from '../public/play/pinto-ga-au-to/follow.js';
import { DEEP, beatOf, begin, going, hit, judge, metres, onFilm, place, scaleOf, step } from '../public/play/pinto-ga-au-to/logic.js';
import { SAMPLES, TITLES, match, pack, stageOf, unpack, untouched } from '../public/play/pinto-ga-au-to/onaji.js';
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

  it('11枚めからは、輪にさわらなくても、1つを見続けても撮れない', () => {
    expect(STAGES).toHaveLength(14);
    for (const st of STAGES.slice(10)) {
      // null は、輪にさわらない
      for (const i of [null, ...st.things.keys()]) {
        let s = begin(st);
        let solved = false;
        for (let k = 0; k < 40 * 60 && !solved; k += 1) {
          s = step(st, i === null ? s : { ...s, aim: place(st.things[i]!, s.t[i]!).u }, 1 / 60);
          solved = k % 3 === 0 && judge(st, s).ok;
        }
        expect(solved, `${st.id} ${i}`).toBe(false);
      }
    }
  });

  it('しおは、高くふいている間だけ数える', () => {
    expect(beatOf(3.1 * 2.5, 3.1)).toBeCloseTo(0.5);
    const st = stage('shiofuki');
    const { state } = follow(st, (ways as Record<string, number[][]>).shiofuki!);
    expect(judge(st, state).ok).toBe(true);
    // クジラの場所を変えずに拍子だけ見る
    const early = { ...st, needs: [{ ...st.needs[0]!, beat: [3.1, 2, 3] }] };
    expect(judge(early, state).miss[0]?.phase).toBe(-1);
  });

  it('はらなかった写真は、どれも同じに撮れる。始まったままや、アルバムの写真とはちがう', () => {
    for (const x of SAMPLES) {
      const st = stageOf(x.id)!;
      const { state } = follow(st, (onajiWays as Record<string, number[][]>)[x.id]!);
      expect(match(st, state.t, x.t).fine, x.id).toBe(true);
      expect(untouched(st, x.t), x.id).toBe(false);
      expect(judge(st, { f: 0, aim: 0, t: x.t }).ok, x.id).toBe(false);
      const album = follow(st, (ways as Record<string, number[][]>)[x.id]!).state.t;
      expect(match(st, album, x.t).miss.length, x.id).toBeGreaterThan(0);
    }
  });

  it('友だちのリンクには数だけが入り、おかしなリンクは開かない', () => {
    for (const [i, st] of STAGES.entries()) {
      const t = st.things.map((_, k) => 1.234 + k * 7);
      const link = pack(st.id, t, i % TITLES.length);
      expect(link).toMatch(/^#onaji-shashin=[a-z]+(\.\d+)+$/);
      expect(unpack(link)).toEqual({ id: st.id, t, title: TITLES[i % TITLES.length] });
    }
    for (const bad of ['', '#onaji-shashin=', '#onaji-shashin=tsuki.1.2.99', '#onaji-shashin=tsuki.1.2.3.4', '#onaji-shashin=nai.1.2.3', '#onaji-shashin=tsuki.1.-2.3', null]) expect(unpack(bad), String(bad)).toBeNull();
  });

  it('写真の外にいる物は、どこにいても同じ', () => {
    const st = stageOf('hige')!;
    const t = [...SAMPLES.find((x) => x.id === 'hige')!.t];
    // つばめだけを、写真の外と中に
    const xs = Array.from({ length: 460 }, (_, k) => k / 100).map((v) => ({ v, x: onFilm(st, st.things[0]!, v).x }));
    const out = xs.filter((p) => p.x < -140 || p.x > 1140).map((p) => p.v);
    expect(match(st, [out[0]!, t[1]!, t[2]!], [out.at(-1)!, t[1]!, t[2]!]).percent).toBe(100);
    expect(match(st, [xs.find((p) => p.x > 480)!.v, t[1]!, t[2]!], [out[0]!, t[1]!, t[2]!]).miss[0]?.a).toBe('tsubame');
  });
});
