import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const DIR = 'public/play/jidou-door/';
/** 休みの日の動きだけを、画面なしで動かす */
function boot() {
  const box: Record<string, unknown> = { console };
  createContext(box);
  runInContext(`${readFileSync(`${DIR}yasumi-logic.js`, 'utf8')}\n;${readFileSync(`${DIR}yasumi-words.js`, 'utf8')}
  ;function play(n, hand, secs) {
    const S = newStage(n);
    const mem = {};
    while (!S.done && S.t < secs) {
      const h = hand(S, mem) || {};
      if (h.tap) paka(S);
      stepStage(S, 1 / 60, h.go, h.press);
      S.events.length = 0;
    }
    return { done: S.done, t: S.t, bumps: S.bumps, shift: S.relieved, hato: S.me.hato };
  }
  const IN = { x: MID, y: -70 };
  const to = (x, y) => ({ go: { x, y } });
  const HANDS = {
    // ただドアへ歩きつづける
    straight: (S) => ({ go: S.me.y > 60 ? { x: MID, y: 40 } : IN }),
    mart: (S) => (S.folk.some((f) => Math.abs(f.x - MID) < 8 && f.y < 10 && f.y > -60) && S.door.open > 0.6 ? { go: IN } : to(MID, 44)),
    pan: (S, m) => {
      if (S.door.open > 0.5) return { go: IN };
      if (!m.near) { m.near = S.me.y < 26; return to(MID, 24); }
      if (S.me.y > 48) m.near = false;
      return to(MID, 60);
    },
    hon: (S) => (S.door.open > 0.7 ? { go: IN } : Math.hypot(S.me.x - MID, S.me.y - 40) < 3 ? {} : to(MID, 40)),
    hato: (S) => (S.me.hato ? { go: S.door.open > 0.7 ? IN : { x: MID, y: 30 } } : Math.hypot(S.me.x - 200, S.me.y - 116) > 4 ? to(200, 116) : { tap: S.me.paka < 0.1 }),
    yado: (S, m) => (S.door.open > 0.7 ? { go: IN } : Math.hypot(S.me.x - MID, S.me.y - 40) > 3 ? to(MID, 40) : { tap: S.t - (m.at ?? -9) > 0.5 && ((m.at = S.t), true) }),
    eki: (S) => {
      if (S.relieved) return { go: IN };
      if (!S.shift) return to(MID, S.me.y > 60 ? 50 : 0);
      const q = S.folk.filter((f) => Math.hypot(f.x - MID, f.y) < 34);
      return { press: q.some((f) => f.kind !== 'hato' && ['door', 'out'].includes(f.steps[f.i]?.[0])) };
    },
    ekiHold: (S) => (S.relieved ? { go: IN } : !S.shift ? to(MID, S.me.y > 60 ? 50 : 0) : { press: true }),
  };`, box);
  return (code: string) => runInContext(code, box);
}
type End = { done: boolean; t: number; bumps: number; shift?: { through: number; hit: number; hato: number }; hato: boolean | null };

describe('わたしは自動ドア: 休みの日', () => {
  const run = boot();
  const ids = [...(run('DOORS.map((d) => d.id)') as string[])];

  it('lets nobody through who only walks at the door, except where that is the answer or somebody else opens', () => {
    for (const [n, id] of ids.entries()) {
      const end = run(`play(${n}, HANDS.straight, 60)`) as End;
      if (['yubin', 'uchi'].includes(id)) expect(end.done, id).toBe(true);
      else if (['hato', 'eki'].includes(id)) expect(end.done, id).toBe(false);
      else expect(end.bumps, id).toBeGreaterThan(1); // だれかが開けたすきに入れることはある。おでこは痛い
    }
  });

  it('opens to whoever has seen what each door wants', () => {
    for (const [n, id] of ids.entries()) {
      if (['yubin', 'uchi'].includes(id)) continue;
      const end = run(`play(${n}, HANDS.${id}, 60)`) as End;
      expect(end.done, `${id} ${JSON.stringify(end)}`).toBe(true);
      expect(end.t, id).toBeLessThan(45);
    }
  });

  it('makes the shift at the station a real one: standing open lets the pigeon in', () => {
    const good = run('play(6, HANDS.eki, 60)') as End;
    expect(good.shift).toMatchObject({ through: 5, hit: 0, hato: 0 });
    const lazy = run('play(6, HANDS.ekiHold, 60)') as End;
    expect(lazy.shift!.hato).toBe(1);
  });

  it('has a shop front, a diary and two answers from the bench for every door', () => {
    const shops = run('SHOPS') as Record<string, { diary: string; ask: string[] }>;
    expect(Object.keys(shops)).toEqual(ids);
    for (const s of Object.values(shops)) {
      expect(s.ask).toHaveLength(2);
      expect(s.diary.length).toBeLessThan(46);
    }
  });
});
