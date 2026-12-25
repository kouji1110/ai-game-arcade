import { describe, expect, it } from 'vitest';
import { actOf, BOOTS, keyOf, waterAt, type ActId } from '../src/lib/radio/hall/acts';
import { runner } from '../src/lib/radio/hall/draw';
import { captionAt, concertOf, momentAt, partAt, programmeOf } from '../src/lib/radio/hall/show';
import { DOORS, FIRST_NIGHT, LASTS, hallNews, lastStart, nextStart, startsOn } from '../src/lib/radio/hall/times';
import { everyHallLine } from '../src/lib/radio/hall/words';
import { recordedLength } from '../src/lib/radio/cast';
import { whoSays } from '../src/lib/radio/schedule';
import { shiftYmd } from '../src/lib/daily';

const at = (iso: string) => Date.parse(`${iso}+09:00`) / 1000;
const days = Array.from({ length: 14 }, (_, i) => shiftYmd('2026-12-25', i));
const ALL: ActId[] = ['haydn', 'bucho', 'piano', 'boots', 'phone', 'kaeru', 'uta', 'yoru', 'hotaru', 'toshi'];

describe('町の音楽会', () => {
  it('opens at its hours, for the first time on the evening of 25 December', () => {
    expect(startsOn('2026-12-24')).toEqual([]);
    expect(startsOn('2026-12-25')).toMatchObject([{ house: 'night', at: FIRST_NIGHT }]);
    expect(startsOn('2026-12-31').map((s) => s.house)).toEqual(['noon', 'night', 'eve']);
    expect(nextStart(at('2026-12-25T20:00:00')).at).toBe(at('2026-12-26T12:10:00'));
    expect(lastStart(at('2026-12-25T19:59:59'))).toBeUndefined();
    expect(hallNews(at('2026-12-26T19:49:59'))).toBeUndefined();
    expect(hallNews(at('2026-12-26T19:57:30'))?.words).toBe('音楽会まであと3分');
    expect(hallNews(at('2026-12-26T20:02:00'))?.words).toContain('上演中');
    expect(hallNews(at('2026-12-26T20:09:00'))).toBeUndefined();
  });

  it('lasts as long as the pages say, plays other pieces every day and the same ones twice a day', () => {
    for (const ymd of days) {
      const starts = startsOn(ymd);
      for (const s of starts) {
        const c = concertOf(s);
        const minutes = c.len / 60;
        if (s.house !== 'eve') expect(Math.abs(minutes - LASTS)).toBeLessThan(1);
        c.parts.reduce((end, p) => {
          expect(p.at).toBeGreaterThanOrEqual(end);
          return p.at + p.len;
        }, 0);
      }
      if (starts.length > 1) expect(programmeOf(starts[0])).toEqual(programmeOf(starts[1]));
      expect(programmeOf({ ymd, house: 'night' })).not.toEqual(programmeOf({ ymd: shiftYmd(ymd, 1), house: 'night' }));
    }
    // Nobody who comes on the first two evenings hears a piece twice.
    expect(new Set([...programmeOf({ ymd: days[0], house: 'night' }), ...programmeOf({ ymd: days[1], house: 'night' })]).size).toBe(8);
  });

  it('lets the tortoise strike his one note at 0:00 of the new year', () => {
    const c = concertOf(startsOn('2026-12-31')[2]);
    const p = c.parts.find((x) => x.id === 'toshi')!;
    const ting = p.act!.cues.find((x) => x.kind === 'ting')!.at;
    expect(c.at + p.at + p.music + ting).toBeCloseTo(at('2027-01-01T00:00:00'), 3);
    // Before it nobody waits behind the curtain for long.
    const before = c.parts[c.parts.indexOf(p) - 1];
    expect(p.at - before.at - before.len).toBeLessThan(45);
  });

  it('has pieces one can play: in order, inside their time, no note missing its place', () => {
    for (const id of ALL) {
      const act = actOf(id);
      expect(act.notes.length, id).toBeGreaterThan(80);
      let last = 0;
      for (const n of act.notes) {
        expect(Number.isFinite(n.key) && n.gain > 0 && n.len > 0, id).toBe(true);
        expect(n.at, id).toBeGreaterThanOrEqual(last);
        last = n.at;
      }
      expect(last, id).toBeLessThan(act.len);
      for (const w of act.words) expect([...w.text].length, w.text).toBeLessThanOrEqual(26);
    }
  });

  it('keeps the tortoise waiting for his one note, and everybody else silent just before it', () => {
    const act = actOf('bucho');
    const stop = act.cues.find((c) => c.kind === 'stop')!.at;
    const ting = act.cues.find((c) => c.kind === 'ting')!.at;
    expect(act.notes.filter((n) => n.at > stop && n.at < ting)).toEqual([]);
    expect(ting - stop).toBeGreaterThan(5);
  });

  it('brings the pianist to every key in time, and says how fast that is', () => {
    const act = actOf('piano');
    const own = act.notes.filter((n) => n.at < act.cues.find((c) => c.kind === 'ting')!.at);
    const top = own.slice(1).map((n, i) => runner(act, (own[i].at + n.at) / 2).kmh);
    const said = act.words.flatMap((w) => /時速(\d+)キロ/.exec(w.text)?.[1] ?? []).map(Number);
    expect(said).toHaveLength(3);
    expect(Math.round(Math.max(...top))).toBe(said[2]);
    expect(said[1]).toBeGreaterThan(40);
    // He stands still while he strikes; only the last run over all the keys never stops.
    for (const [i, n] of own.entries()) if ((own[i + 1]?.at ?? 99) - n.at > 0.1) expect(Math.abs(runner(act, n.at + 0.001).x - runner(act, n.at + 0.02).x)).toBeLessThan(3);
  });

  it('lets one boot leak: higher and higher, then too low, and at last a kettle in tune', () => {
    const act = actOf('boots');
    const spill = act.cues.find((c) => c.kind === 'spill')!.at;
    const mi = act.notes.filter((n) => n.inst === 'marimba' && n.key > 73 && n.key < 78.9 && !BOOTS.includes(n.key));
    const [pour] = act.cues.filter((c) => c.kind === 'refill').map((c) => c.at);
    expect(mi.filter((n) => n.at < pour).every((n, i, l) => !i || n.key >= l[i - 1].key)).toBe(true);
    expect(mi.find((n) => n.at > pour)!.key).toBeLessThan(keyOf('E5') - 0.5);
    expect(waterAt(spill + 1, act.cues)).toBe(0);
    expect(act.notes.filter((n) => n.inst === 'vibes').every((n) => n.key === keyOf('E5') && n.at > spill)).toBe(true);
  });

  it('knows at every moment what is going on', () => {
    expect(momentAt(at('2026-12-25T18:00:00')).phase).toBe('ghost');
    expect(momentAt(at('2026-12-25T20:00:00') - DOORS + 1).phase).toBe('doors');
    const c = concertOf(startsOn('2026-12-25')[0]);
    for (let t = 0; t < c.len; t += 7) {
      const m = momentAt(c.at + t);
      expect(m.phase).toBe('show');
      const p = partAt(m.concert, t);
      if (p) captionAt(p, t - p.at);
    }
    expect(momentAt(c.at + c.len + 5).phase).toBe('leaving');
    expect(momentAt(c.at + c.len + 400).phase).toBe('ghost');
  });

  it('says nothing before the curtain without a recorded voice', () => {
    for (const raw of everyHallLine()) {
      const { voice, text } = whoSays(raw);
      expect([...text].length, text).toBeLessThanOrEqual(42);
      expect(recordedLength(voice, text), text).toBeGreaterThan(0.5);
    }
  });
});
