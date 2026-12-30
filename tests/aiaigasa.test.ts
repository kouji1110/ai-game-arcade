import { describe, expect, it } from 'vitest';
import * as rules from '../public/play/aiaigasa/rules.js';
import * as kaeri from '../public/play/aiaigasa/kaeri.js';
import { ORDER, WALKS as walks, after } from '../public/play/aiaigasa/walks.js';

const R = rules as any;
const K = kaeri as any;
const WALKS = walks as any[];

/** Plays one walk: `brain` says where the finger wants the umbrella, thirty times a second and `late` seconds late. */
function walk(stage: any, brain: (st: any, wind: number, you: any) => number | [number, number], late = 0.25) {
  const st = R.begin(stage);
  const dt = 1 / 60;
  const queue: [number, number][] = [];
  let ended = false;
  while (!ended && st.t < 90) {
    const hand = brain(st, R.windAt(stage, st.t), R.partnerAt(stage, st));
    queue.push(Array.isArray(hand) ? hand : [hand, R.TOP]);
    const [want, lift] = queue.length > late / dt ? queue.shift()! : [stage.eyes === 'tall' ? -34 : 0, R.TOP];
    ended = R.step(stage, st, dt, want, lift).includes('end');
  }
  return st;
}
const played = WALKS.filter((w: any) => !w.last);
/** Somebody who has seen through the habit: over the other one, back to the middle when the sign comes. */
const knows = (stage: any) => (st: any, wind: number, you: any) => {
  const soon = st.looks.find((l: any) => st.t > l.at - 0.75 && st.t < l.to);
  const car = (stage.cars ?? []).some((c: number) => st.t > c - 1 && st.t < c + 0.3);
  if (stage.eyes === 'tall') {
    // Down and to the middle when his head goes down; up as soon as it comes back.
    const bowing = st.looks.find((l: any) => st.t > l.at - 0.75 && st.t < l.to - 0.2);
    if (bowing) return [0, R.TOP];
    // Not sideways until the umbrella is above the head.
    return [st.rim > R.HEAD ? R.over(wind, you) : -30, R.HIGH];
  }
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
  it('asks for both hands of the finger with the tall one: no one height will do', () => {
    const w = WALKS.find((x: any) => x.id === 'itoko');
    for (const u of [-34, -20, 0, 30])
      for (const rim of [R.TOP, 200, R.HIGH]) {
        const st = walk(w, () => [u, rim]);
        const m = R.marks(w, st);
        if (process.env.SHOW) console.log('tall', u, rim, st.you.toFixed(2), st.seen, m);
        expect([u, rim, m.kept && m.hid]).toEqual([u, rim, false]);
      }
    // Somebody a little slower still gets there.
    expect(R.marks(w, walk(w, knows(w), 0.35))).toEqual({ kept: true, hid: true });
  });
  it('tells what somebody looks for only by a sign the player can see beforehand', () => {
    for (const w of played) for (const l of R.looksOf(w)) expect(l.at - l.warn).toBeGreaterThanOrEqual(0.6);
  });
  it('keeps the order of the people, for links that were sent', () => {
    expect(WALKS.map((w: any) => w.id)).toEqual(['imouto', 'senpai', 'baachan', 'inu', 'tomodachi', 'buchou', 'ano-hito', 'saigo', 'itoko', 'ani']);
  });
  it('brings her fourth, and everybody once', () => {
    expect([...ORDER].sort((a, b) => a - b)).toEqual(WALKS.map((_: any, i: number) => i));
    expect(WALKS[ORDER[3]!].last).toBe(true);
    expect([after(2), after(7), after(9)]).toEqual([7, 3, -1]);
  });
  it('she lets the umbrella go to the middle whenever she is looked at, and can be found out at the window', () => {
    const last = WALKS.find((w: any) => w.last);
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

describe('傘を忘れた日', () => {
  const run = (st: any, seconds: number) => { const out: any[] = []; for (let i = 0; i < seconds * 60; i++) out.push(...K.stepKaeri(st, 1 / 60)); return out; };
  it('brings all ten by themselves, sooner when asked, and ends only when each was looked at', () => {
    const st = K.gather();
    expect(K.lookAt(st, 0)).toBe(false);
    run(st, 24);
    expect(K.here(st)).toBe(true);
    expect(st.all.map((p: any) => p.kind).toSorted()).toEqual(WALKS.map((w: any) => (w.last ? 'mother' : w.id)).toSorted());
    expect(run(st, 30).some(([what]) => what === 'end')).toBe(false);
    const after: any[] = [];
    for (let i = 0; i < 10; i++) {
      expect(st.all[i].lean).toBe(1);
      K.lookAt(st, i);
      run(st, 0.5);
      // Caught looking, everybody holds the umbrella upright over themselves.
      expect(st.all[i].lean).toBe(0);
      after.push(...run(st, i < 9 ? 2 : 6));
    }
    expect(after.filter(([what]) => what === 'end')).toHaveLength(1);
    expect(st.all.every((p: any) => p.wet > 0.3)).toBe(true);
    const quick = K.gather();
    for (let i = 0; i < 40; i++) { K.hurry(quick); run(quick, 0.2); }
    expect(K.here(quick)).toBe(true);
  });
});
