import { describe, expect, it } from 'vitest';
import * as rules from '../public/play/aiaigasa/rules.js';
import { WALKS as walks } from '../public/play/aiaigasa/walks.js';

const R = rules as any;
const WALKS = walks as any[];

/** Plays one walk: `brain` says where the finger wants the umbrella, thirty times a second and `late` seconds late. */
function walk(stage: any, brain: (st: any, wind: number, you: any) => number, late = 0.25) {
  const st = R.begin(stage);
  const dt = 1 / 60;
  const queue: number[] = [];
  let ended = false;
  while (!ended && st.t < 90) {
    queue.push(brain(st, R.windAt(stage, st.t), R.partnerAt(stage, st)));
    const want = queue.length > late / dt ? queue.shift()! : 0;
    ended = R.step(stage, st, dt, want).includes('end');
  }
  return st;
}
const played = WALKS.filter((w: any) => !w.last);
/** Somebody who has seen through the habit: over the other one, back to the middle when the sign comes. */
const knows = (stage: any) => (st: any, wind: number, you: any) => {
  const soon = st.looks.find((l: any) => st.t > l.at - 0.75 && st.t < l.to);
  const car = (stage.cars ?? []).some((c: number) => st.t > c - 1 && st.t < c + 0.3);
  if (stage.likes) return soon ? 0 : -30;
  if (stage.eyes === 'quarrel') return R.over(wind, you);
  if (car) return 60;
  if (soon && !stage.blind) return 0;
  const goal = R.over(wind, you);
  if (stage.eyes === 'move') return st.next ? 0 : st.u + Math.max(-7, Math.min(7, goal - st.u));
  return goal;
};

describe('相合傘', () => {
  it('leaves nobody bare under an umbrella straight above, and the wind moves the dry place', () => {
    const child = { x: 30, w: 17, h: 88 };
    expect(R.bare(30, 0, child)).toBe(0);
    expect(R.bare(30, 0.4, child)).toBeGreaterThan(0.3);
    expect(R.bare(R.over(0.4, child), 0.4, child)).toBeCloseTo(0);
    expect(R.bare(0, 0, R.ME)).toBeGreaterThan(0.2);
  });
  it('can be done by somebody who knows the habit', () => {
    const table = played.map((w: any) => {
      const st = walk(w, knows(w));
      return [w.id, +st.you.toFixed(2), +st.me.toFixed(2), st.seen, R.marks(w, st)];
    });
    if (process.env.SHOW) console.table(table.map((r: any) => [...r.slice(0, 4), r[4].kept, r[4].hid]));
    for (const [id, , , , m] of table) expect([id, m]).toEqual([id, { kept: true, hid: true }]);
  });
  it('is not done by holding still, in the middle or over one of the two', () => {
    for (const w of played)
      for (const u of [-34, 0, 30]) {
        // In a quarrel it is enough to hold it over the other one: being seen is what makes it up.
        if (w.eyes === 'quarrel' && u > 0) continue;
        const m = R.marks(w, walk(w, () => u));
        if (process.env.SHOW) console.log(w.id, u, m, walk(w, () => u).you.toFixed(2), walk(w, () => u).seen);
        expect([w.id, u, m.kept && m.hid]).toEqual([w.id, u, false]);
      }
  });
  it('tells what somebody looks for only by a sign the player can see beforehand', () => {
    for (const w of played) for (const l of R.looksOf(w)) expect(l.at - l.warn).toBeGreaterThanOrEqual(0.6);
  });
  it('keeps the order of the people, for links that were sent', () => {
    expect(WALKS.map((w: any) => w.id)).toEqual(['imouto', 'senpai', 'baachan', 'inu', 'tomodachi', 'buchou', 'ano-hito', 'saigo']);
  });
  it('last of all: she lets the umbrella go to the middle whenever she is looked at, and can be found out at the window', () => {
    const last = WALKS.at(-1);
    const st = R.beginLast();
    let mid = 99;
    const seen: string[] = [];
    while (st.t < last.len) {
      const look = (st.t > 10 && st.t < 11.5) || (st.t > 26 && st.t < 28);
      seen.push(...R.stepLast(last, st, 1 / 60, look, null));
      if (st.t > 11 && st.t < 11.4) mid = Math.abs(st.u);
    }
    expect(mid).toBeLessThan(5);
    expect(seen).toContain('found');
    expect(st.me).toBeGreaterThan(0.45);
    expect(st.you).toBeLessThan(0.12);
  });
});
