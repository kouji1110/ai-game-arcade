import { describe, expect, it } from 'vitest';
import { drawSerial } from '../src/lib/radio/draw-serial';
import { SLOTS_PER_HOUR, jst, slotNumber, slotOf, whoSays } from '../src/lib/radio/schedule';
import { SERIAL_SLOT, isKnock, startAt } from '../src/lib/radio/serial';
import { UE, sceneAt } from '../src/lib/radio/ue';
import { nameOf } from '../src/lib/radio/who';

const at = (iso: string) => Date.parse(`${iso}+09:00`) / 1000;
const { episodes: EPISODES, title: SERIAL_TITLE, on: episodeOn, out: episodesOut, opensAt, script: episodeScript } = UE;
const all = EPISODES.map((_, i) => i + 1);

describe('つづきの電話', () => {
  it('brings out one episode a day, from midnight in Japan', () => {
    expect(episodeOn('2026-12-23')).toBe(0);
    expect(episodeOn('2026-12-24')).toBe(1);
    expect(episodeOn('2027-01-02')).toBe(10);
    expect(episodeOn('2027-01-03')).toBe(0);
    expect(episodesOut(at('2026-12-23T23:59:59'))).toBe(0);
    expect(episodesOut(at('2026-12-25T00:00:00'))).toBe(2);
    expect(episodesOut(at('2027-05-01T00:00:00'))).toBe(10);
    expect(jst(opensAt(9)).ymd).toBe('2027-01-01');
  });

  it('is on the air at 48 past every hour of its ten days, and leaves room for a tune', () => {
    for (const n of all)
      for (const h of [0, 13, 23]) {
        const s = slotOf(slotNumber(opensAt(n)) + h * SLOTS_PER_HOUR + SERIAL_SLOT);
        expect(jst(s.start).minute).toBe(48);
        expect([s.kind, s.episode, s.title]).toEqual(['serial', n, `${SERIAL_TITLE}（${n}）`]);
        expect(s.tune.len, `第${n}回`).toBeGreaterThan(25);
      }
    expect(slotOf(slotNumber(at('2027-01-03T10:48:00'))).kind).toBe('talk');
    expect(slotOf(slotNumber(at('2026-12-23T10:48:00'))).kind).toBe('talk');
  });

  it('keeps its captions short enough to read', () => {
    for (const l of all.flatMap(episodeScript)) expect(whoSays(l).text.length, l).toBeLessThanOrEqual(42);
  });

  it('moves slider 2 by lines that are really said, and carries it over to the next day', () => {
    EPISODES.forEach((e, i) => {
      const script = episodeScript(i + 1);
      for (const [words] of e.moves ?? []) expect(script.some((l) => l.startsWith(words)), words).toBe(true);
      if (e.opens) expect(script).toContain(e.opens);
      expect(sceneAt(i + 1, -1).knob).toBe(e.knob);
    });
    // The 当直 lets go of it only for his two minutes off, and in the end.
    expect(all.filter((n) => sceneAt(n, 99).knob === 0)).toEqual([4, 9, 10]);
    expect(sceneAt(5, 99).knob).toBe(sceneAt(6, 0).knob);
  });

  it('does not say what stands on the 2nd floor before the 9th day', () => {
    for (const n of all.slice(0, 8)) expect(episodeScript(n).join()).not.toMatch(/スピーカー|借り/);
  });

  it('opens at the first episode not heard yet', () => {
    expect([startAt(null, 6), startAt('3', 6), startAt('6', 6), startAt('x', 6), startAt(null, 0)]).toEqual([1, 4, 6, 1, 0]);
  });

  it('names the speakers', () => {
    expect(nameOf('kohaku', 'serial')).toBe('下の階の人');
    expect(nameOf('akashi', 'call')).toBe('電話のむこう');
    expect(nameOf('akashi', 'live')).toBe('解説・元部長');
    expect(isKnock('（どん。どん。）')).toBe(true);
  });

  it('draws every line of every episode without leaving the numbers', () => {
    const bad: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, key) => (...args: unknown[]) => {
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) bad.push(String(key));
        return String(key).endsWith('Gradient') ? { addColorStop: () => undefined } : undefined;
      },
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    for (const n of all)
      episodeScript(n).forEach((_, said) => drawSerial(ctx, 390, 304, opensAt(n) + said * 3000, { n, said: said - 1, since: 0.5, voice: 'kohaku' }));
    expect(bad).toEqual([]);
  });
});
