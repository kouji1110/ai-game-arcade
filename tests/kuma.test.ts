import { describe, expect, it } from 'vitest';
import { DAYS, THINGS, dayAfter, parseLaid, parseMine, phaseOf } from '../src/lib/kuma/days';
import { PICTURES, PLACES, room } from '../src/lib/kuma/draw';
import { MORNINGS, dreamOf } from '../src/lib/kuma/dreams';

const ids = THINGS.map((t) => t.id);

describe('くまの夢', () => {
  it('lasts ten mornings and has a dream of its own for every thing on each', () => {
    expect(DAYS).toHaveLength(10);
    expect(MORNINGS).toHaveLength(9);
    const said = MORNINGS.flatMap((m) => ids.map((id) => m.lines[id]));
    expect(new Set(said).size).toBe(said.length);
    for (const s of said) expect(s.length, s).toBeLessThanOrEqual(62);
    // Papers and lists on three mornings at most: the three who read the samples asked for it.
    expect(MORNINGS.filter((m) => !['夢', '寝言', 'くま、起きる'].includes(m.form))).toHaveLength(3);
  });

  it('dreams of exactly what lay there the day before', () => {
    for (const day of DAYS.slice(1)) {
      const dream = dreamOf(day, { [dayAfter(day, -1)]: ['botan', 'futa'], [day]: ['mikan'] })!;
      expect(dream.lines.map((l) => l.thing)).toEqual(['futa', 'botan']);
    }
    expect(dreamOf('2027-01-02', {})!.lines[0].thing).toBe('futa');
    expect(dreamOf('2027-01-05', {})).toMatchObject({ none: true, lines: [] });
    // It wakes up whether anybody came or not.
    expect(dreamOf('2027-01-11', {})!.close).toBeTruthy();
    expect(dreamOf('2027-01-01', {})).toBeUndefined();
    expect(dreamOf('2027-01-12', {})).toBeUndefined();
  });

  it('is shut before, and over on the 11th', () => {
    expect(['2027-01-01', '2027-01-02', '2027-01-10', '2027-01-11', '2027-03-01'].map(phaseOf)).toEqual(['before', 'asleep', 'asleep', 'awake', 'awake']);
  });

  it('survives bad data', () => {
    expect(parseMine('{')).toEqual({});
    expect(parseMine('{"2027-01-02":"mikan","2027-01-03":"x","2020-01-01":"mikan"}')).toEqual({ '2027-01-02': 'mikan' });
    expect(parseLaid({ days: { '2027-01-02': ['taiko', 'mikan', '<b>'], x: ['mikan'] } })).toEqual({ '2027-01-02': ['mikan', 'taiko'] });
    expect(parseLaid(null)).toEqual({});
  });

  it('draws each thing and has a place for all twelve in both rooms', () => {
    for (const id of ids) expect(PICTURES[id]).not.toMatch(/NaN|undefined/);
    for (const shape of ['tall', 'wide'] as const) {
      expect(PLACES[shape]).toHaveLength(ids.length);
      expect(room(shape, true)).not.toMatch(/NaN|undefined/);
    }
  });
});
