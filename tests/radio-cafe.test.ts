import { describe, expect, it } from 'vitest';
import { CAFE_BANDS, HALF, REST_CALLS, REST_WORDS, SEATED, SEATED_WORDS, SEAT_CALLS, SKY_WORDS_CAFE, cafeAt, cafeNoises, cafeNotes, partsOf, sideAt } from '../src/lib/radio/cafe';
import { cafeLeft, cafeSlotOf, jst, slotNumber } from '../src/lib/radio/schedule';
import { recordedLength } from '../src/lib/radio/cast';

const FROM = slotNumber(Date.parse('2026-12-24T00:00:00+09:00') / 1000);
const DAY = Array.from({ length: 720 }, (_, i) => FROM + i);

describe('喫茶: the seat belt sign', () => {
  it('is on for 24 minutes from the hour and the half hour, then off for 6', () => {
    for (const n of DAY) {
      const slot = cafeSlotOf(n);
      const minute = jst(slot.start).minute % 30;
      expect(slot.cafe!.seated).toBe(minute < 24);
      expect(cafeLeft(slot, slot.start)).toBe(minute < 24 ? 24 - minute : 30 - minute);
      expect(slot.lines.length, `${minute}`).toBe(minute === 0 || minute === 24 ? 1 : 0);
    }
  });

  it('has a recording for every call, and captions short enough to read', () => {
    for (const l of [...REST_CALLS, ...SEAT_CALLS]) expect(recordedLength('cul', l), l).toBeGreaterThan(1);
    for (const l of [...REST_CALLS, ...SEAT_CALLS, ...REST_WORDS, ...SEATED_WORDS, ...Object.values(SKY_WORDS_CAFE).flat()]) expect(l.length, l).toBeLessThanOrEqual(42);
  });
});

describe('喫茶: the records', () => {
  it('fills two minutes with whole parts of eight bars, so that nothing is cut at the edge of a slot', () => {
    for (const [name, b] of Object.entries(CAFE_BANDS)) {
      const parts = 120 / ((8 * b.beats * 60) / b.bpm);
      expect(Number.isInteger(parts), name).toBe(true);
      const slots = name === 'rest' ? HALF - SEATED : 4;
      expect(partsOf(parts * slots), name).toHaveLength(parts * slots);
      expect(partsOf(parts * slots).at(-1)!.part).toBe('end');
    }
  });

  it('is quiet while the sign is on (owner request 30)', () => {
    const drums = ['brush', 'swish', 'shaker', 'hat', 'rim', 'kick'];
    const minutes = DAY.filter((n) => sideAt(n).at > 0).map((n) => ({ seated: cafeAt(n).seated, band: sideAt(n).band, notes: cafeNotes(n) }));
    const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    const seated = minutes.filter((m) => m.seated);
    expect(mean(seated.map((m) => m.notes.length / 2))).toBeLessThan(190);
    expect(mean(seated.map((m) => m.notes.filter((x) => drums.includes(x.inst)).length / 2))).toBeLessThan(60);
    // Slow, and no bossa nova: that is for the six minutes on one's feet.
    expect(seated.every((m) => CAFE_BANDS[m.band].bpm <= 80 && (CAFE_BANDS[m.band].comp as string) !== 'bossa')).toBe(true);
  });

  it('never plays the same band twice running, and keeps one title to a side', () => {
    let last = sideAt(FROM);
    for (const n of DAY.slice(1)) {
      const side = sideAt(n);
      if (side.id !== last.id) expect(side.band, `${n - FROM}`).not.toBe(last.band);
      else expect(cafeSlotOf(n).title).toBe(cafeSlotOf(n - 1).title);
      last = side;
    }
  });

  it('is the same for everybody, plays on without a silence, and leaves the owner room to speak', () => {
    for (const n of DAY.filter((_, i) => i % 7 === 0 || i < 30)) {
      const notes = cafeNotes(n);
      expect(notes).toEqual(cafeNotes(n));
      expect(notes.every((x, i) => x.at >= 0 && x.at < 120 && x.gain > 0 && x.gain < 0.6 && x.key < 100 && (!i || x.at >= notes[i - 1].at))).toBe(true);
      expect(notes.length).toBeLessThan(2400);
      const { at } = sideAt(n);
      const first = notes[0].at;
      if (at) expect(first).toBeLessThan(1);
      else if (cafeSlotOf(n).lines.length) expect(first).toBeGreaterThan(6);
      for (let i = 1; i < notes.length; i++) expect(notes[i].at - notes[i - 1].at, `${n - FROM}`).toBeLessThan(5);
      const noises = cafeNoises(n, 'rain');
      expect(noises.every((x) => x.gain > 0 && x.from > 40 && x.to > 40 && x.from < 9000)).toBe(true);
    }
    expect(cafeAt(FROM).seated).toBe(true);
  });
});
