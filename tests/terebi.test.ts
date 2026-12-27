import { describe, expect, it } from 'vitest';
import { DAY, EVERY, NIGHT, passerAt } from '../src/lib/bus/sky';
import { TV_HOURS } from '../src/lib/bangumi';
import { SCENE } from '../public/play/terebi/draw.js';
import { EACH, SHOWS, TOTAL, WINDOW, at, bests, clean, firstOf, fresh, heardAt, nextShow, plan, seenOf, showDone, turnOn } from '../public/play/terebi/logic.js';
import { noise } from '../public/play/terebi/sound.js';
import { SHOW } from '../public/play/terebi/words.js';

type Item = { kind: string; ms: number; i?: number };

describe('テレビを切ると、休む人たち', () => {
  it('has a picture, a word, a sound and an excuse for every rest', () => {
    expect(TOTAL).toBe(25);
    for (const s of SHOWS as (keyof typeof SHOW)[]) {
      expect(SCENE[s].rest).toHaveLength(EACH);
      expect(SHOW[s].rests).toHaveLength(EACH);
      for (const word of [...SHOW[s].rests.map((r) => r.word), SHOW[s].work[0]]) expect(noise, word).toHaveProperty(word);
      for (const draw of [...(SCENE[s].rest as ((k: number, c: boolean) => string)[]), (k: number, _c: boolean) => SCENE[s].on(k, [0, 1, 2, 3, 4], false, false)]) expect(draw(0, true)).not.toMatch(/undefined|NaN/);
    }
  });

  it('opens on the programme the guide names for the hour', () => {
    for (let h = 0; h < 24; h += 1) {
      const guide = [...TV_HOURS].reverse().find(([from]) => from <= h) ?? TV_HOURS[0]!;
      expect(SHOW[firstOf(h) as keyof typeof SHOW].name, `${h}`).toBe(guide[1]);
    }
  });

  it('never lets one wait long for the next sound, and brings only what is still to be found', () => {
    const run = fresh(12);
    for (let nth = 0; nth < SHOWS.length; nth += 1) {
      run.nth = nth;
      let quiet = 0;
      for (const x of plan(run) as Item[]) {
        quiet = x.kind === 'rest' ? 0 : quiet + x.ms;
        expect(quiet).toBeLessThan(5500);
      }
    }
    run.nth = 0;
    Object.assign(run, { seen: ['ryouri:0', 'ryouri:2'] });
    expect((plan(run) as Item[]).filter((x) => x.kind === 'rest').map((x) => x.i)).toEqual([1, 3, 4]);
    expect(WINDOW).toHaveLength(SHOWS.length);
    expect(WINDOW).toEqual([...WINDOW].sort((a, b) => b - a));
  });

  it('begins again after the last sound, and is found from the first to the last', () => {
    const run = fresh(21);
    let guard = 0;
    do {
      while (!showDone(run) && guard++ < 60) {
        const items = plan(run) as Item[];
        const lap = items.reduce((n, x) => n + x.ms, 0);
        const first = items.findIndex((x) => x.kind === 'rest');
        const t = items.slice(0, first).reduce((n, x) => n + x.ms, 0) + 300;
        expect(at(items, t).kind).toBe('rest');
        expect(at(items, t + lap - items[0].ms)).toMatchObject({ kind: 'rest', i: items[first].i });
        expect(turnOn(run, at(items, 100), 100)).toBe(false);
        expect(turnOn(run, at(items, t), t)).toBe(true);
      }
    } while (nextShow(run));
    expect(run.seen).toHaveLength(TOTAL);
    expect(run).toMatchObject({ presses: 50, misses: 25, first: 'news:0' });
    expect(bests(run)).toHaveLength(4);
  });

  it('still counts while the sound is fading, not after', () => {
    const items = plan(fresh(12)) as Item[];
    const end = items.slice(0, 3).reduce((n, x) => n + x.ms, 0);
    expect(items[2].kind).toBe('rest');
    expect(heardAt(items, end + 200)).toMatchObject({ kind: 'rest', i: 0 });
    expect(heardAt(items, end + 500).kind).toBe('gap');
    expect(heardAt(items, 1100).kind).toBe('gap');
  });

  it('carries on a run saved when there were four programmes', () => {
    const order = ['news', 'taisou', 'ryouri', 'tenki'];
    const seen = order.flatMap((s) => [0, 1, 2, 3, 4].map((i) => `${s}:${i}`));
    expect(clean({ order, seen: seen.slice(0, 7) }, 2)).toMatchObject({ order: [...order, 'jidai'], nth: 1 });
    expect(clean({ order, seen }, 12)).toMatchObject({ order: [...order, 'jidai'], nth: 4 });
  });

  it('puts the four quickest of the five programmes in the picture, in their order', () => {
    const run = fresh(2);
    run.seen = run.order.map((s) => `${s}:0`) as never[];
    run.seen.forEach((id, i) => Object.assign(run.quick, { [id]: i === 1 ? 900 : 100 + i }));
    expect(bests(run)).toEqual(run.seen.filter((_, i) => i !== 1));
  });

  it('trusts nothing it reads back', () => {
    expect(clean(null, 8).order[0]).toBe('taisou');
    const back = clean({ order: ['x'], seen: ['news:1', 'news:9', 3], presses: 'a', quick: null, first: 'news:9' }, 22);
    expect(back).toMatchObject({ seen: ['news:1'], presses: 0, first: 'news:1', nth: 0 });
    const full = { ...fresh(22), seen: [0, 1, 2, 3, 4].map((i) => `news:${i}`) };
    expect(clean(full, 9).nth).toBe(1);
    expect(seenOf(full, 'news')).toHaveLength(5);
  });
});

describe('the sky over 3番バス', () => {
  it('shows everybody the same thing at the same minute, and the sky is empty in between', () => {
    const seen = new Set<string>();
    for (let n = 0; n < 10; n += 1) for (const night of [false, true]) seen.add(passerAt(n * EVERY + 1000, night)!.passer.id);
    expect(seen.size).toBe(DAY.length + NIGHT.length);
    expect(passerAt(EVERY - 1000, true)).toBeNull();
  });
});
