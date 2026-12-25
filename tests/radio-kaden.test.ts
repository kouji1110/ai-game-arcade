import { describe, expect, it } from 'vitest';
import { recordedLength } from '../src/lib/radio/cast';
import { kadenAt, kadenName, scriptOfKaden } from '../src/lib/radio/kaden/plan';
import { applianceTune, isSound, soundBits } from '../src/lib/radio/kaden/sound';
import { EDITIONS, RIGHT, SIGNS } from '../src/lib/radio/kaden/words';
import { SLOT, everyLine, kadenSlotOf, slotNumber } from '../src/lib/radio/schedule';

const from = (at: string) => slotNumber(Date.parse(`${at}:00+09:00`) / 1000);
const hour = (at: string) => Array.from({ length: 30 }, (_, i) => kadenSlotOf(from(at) + i));

describe('家電の局', () => {
  it('has short lines, each with a voice, and a recording for all of them', () => {
    for (const l of [...EDITIONS.map((e) => e.lines), ...RIGHT].flatMap(scriptOfKaden)) {
      if (isSound(l)) continue;
      const [voice, text] = l.split(': ') as [keyof typeof SIGNS, string];
      expect(kadenName(voice as never), l).not.toBe('');
      expect(text.length, l).toBeLessThanOrEqual(42);
      expect(recordedLength(voice as never, text), l).toBeGreaterThan(0.2);
    }
  });
  it('gives every programme room for a tune in its two minutes', () => {
    for (const day of ['2026-12-26', '2026-12-30', '2027-01-02', '2027-05-01'])
      for (let i = 0; i < 720; i++) {
        const s = kadenSlotOf(from(`${day}T00:00`) + i);
        expect(s.tune.len, s.title).toBeGreaterThan(25);
        expect(s.tune.at + s.tune.len).toBeLessThan(SLOT);
      }
  });
  it('repeats nothing within an hour by day, and has at least ten kinds of programme in it', () => {
    for (const at of ['2026-12-26T08:00', '2026-12-26T14:00', '2026-12-27T20:00', '2026-12-29T12:00']) {
      const said = hour(at).filter((s) => s.kaden!.show !== 'song').map((s) => s.title);
      expect(new Set(said).size, at).toBe(said.length);
      expect(new Set(hour(at).map((s) => s.corner)).size).toBeGreaterThanOrEqual(10);
    }
  });
  it('lets everything be heard within a few days', () => {
    const heard = new Set(Array.from({ length: 720 * 7 }, (_, i) => kadenAt(from('2026-12-26T00:00') + i).title));
    for (const e of EDITIONS) expect(heard.has(e.title), e.title).toBe(true);
  });
  it('says at 10:08, morning and evening, that the clock is right', () => {
    expect(kadenAt(from('2026-12-26T10:08')).show).toBe('right');
    expect(kadenAt(from('2026-12-26T22:08')).show).toBe('right');
    expect(kadenAt(from('2026-12-26T11:08')).show).not.toBe('right');
  });
  it('never finds the remote control', () => {
    const all = EDITIONS.map((e) => e.lines).join('');
    expect(all).not.toMatch(/リモコンが見つか|リモコンがありました|リモコンはソファ/);
    // The fan leaves the closet in spring.
    expect(Array.from({ length: 720 }, (_, i) => kadenAt(from('2027-06-01T00:00') + i)).some((k) => k.show === 'gym')).toBe(false);
  });
  it('ends a tune when its time is up, the same for everybody', () => {
    for (const t of ['お湯がわいたワルツ', '紙がない行進曲', '予約したサンバ', '電池が切れるブギ', '予約した子守歌']) {
      const notes = applianceTune(t, 60, 5);
      expect(notes).toEqual(applianceTune(t, 60, 5));
      expect(notes.at(-1)!.at + 0.8).toBeLessThanOrEqual(60);
      expect(notes.at(-1)!.at).toBeGreaterThan(55);
      expect(notes.every((n) => n.at >= 0 && n.from > 40 && n.to > 40 && n.from < 11000 && n.gain < 1)).toBe(true);
    }
    expect(soundBits('（チン）').length).toBeGreaterThan(0);
  });
  it('is recorded line by line with the rest of the radio, without the sounds', () => {
    expect(everyLine().some((l) => isSound(l.text))).toBe(false);
  });
});
