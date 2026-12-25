import { describe, expect, it } from 'vitest';
import { CAST, PLACES, atTheEnd, foamLeft, latest, posesAt, type Place } from '../src/lib/koe-hall';
import { SAMPLES, TRIAL } from '../src/lib/koe-samples';
import { buildTimeline, paceFrom } from '../src/lib/speech-pace';
import { drawHall } from '../src/scripts/koe-scene';

const places = Object.keys(PLACES) as Place[];
const people: string[] = Object.values(CAST).flat();

describe('the people who listen', () => {
  it('every happening is in order and is about somebody who is still there', () => {
    for (const place of places) {
      const { events } = PLACES[place];
      expect(events.map((e) => e.t)).toEqual([...events.map((e) => e.t)].sort((a, b) => a - b));
      for (const e of events) for (const who of e.who) {
        expect(people).toContain(who);
        expect(posesAt(place, e.t - 1).get(who), `${place} ${e.text}`).not.toBe('gone');
      }
    }
  });
  it('says the newest thing, and the foam only goes down', () => {
    expect(latest('enkai', 0)).toBe(PLACES.enkai.start);
    expect(latest('enkai', 24)).toContain('飲みほした');
    expect([0, 60, 200, 600].map((t) => Math.round(foamLeft(t) * 100))).toEqual([100, 74, 37, 5]);
    expect(atTheEnd('enkai', 60)).toContain('泡は、のこり74%');
    expect(atTheEnd('shokuba', 60)).not.toContain('泡');
  });
  it('nobody is left out before the front of the shop but the three in front', () => {
    const left = people.filter((p) => posesAt('mise', 300).get(p) !== 'gone');
    expect(left).toEqual([...CAST.f]);
  });
  it('draws every place at every length without a broken number', () => {
    for (const place of places) for (const t of [0, 42, 300, 900]) for (const cheer of [false, true]) {
      const svg = drawHall({ w: 390, h: 700, fit: { x: 0, y: 200, w: 390, h: 320 }, place, t, cheer, toast: t > 50, board: { text: 'あと5秒', over: false } });
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});

describe('one’s own speed', () => {
  it('gives back the speed at which the sentence was read', () => {
    for (const cpm of [250, 300, 420]) expect(paceFrom(TRIAL, buildTimeline(TRIAL, cpm).total)).toBe(cpm);
    expect(paceFrom(TRIAL, 1)).toBeUndefined();
    expect(paceFrom(TRIAL, 500)).toBeUndefined();
  });
  it('has a sample for every place', () => {
    expect(Object.keys(SAMPLES).sort()).toEqual([...places].sort());
  });
});
