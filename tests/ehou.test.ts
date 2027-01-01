import { describe, expect, it } from 'vitest';
import { BITES, HOMES, NEAR, ROUND, SPOTS, along, courseOf, distance, ehouOf, setsubunOf, sideOf, turnTo, westOf } from '../src/lib/ehou';
import { FILLINGS } from '../src/scripts/ehou-fillings';
import { readingOf } from '../src/scripts/ehou-compass';
import { sunAt } from '../src/scripts/ehou-scene';

const at = (name: string) => HOMES.find((h) => h.name === name)!;

describe('the lucky direction', () => {
  it('goes by the last figure of the year', () => {
    expect([2024, 2025, 2026, 2027, 2028].map((y) => ehouOf(y).name)).toEqual(['東北東', '西南西', '南南東', '北北西', '南南東']);
  });
  it('knows the years in which setsubun is a day early', () => {
    expect([2025, 2026, 2027, 2028, 2029].map(setsubunOf)).toEqual(['2025-02-02', '2026-02-03', '2027-02-03', '2028-02-03', '2029-02-02']);
  });
});

describe('straight on', () => {
  it('comes back to where it began, by way of the other side of the earth', () => {
    for (const home of HOMES) {
      expect(distance(home, along(home, 345, ROUND))).toBeLessThan(1);
      const half = along(home, 345, ROUND / 2);
      expect(half.lat).toBeCloseTo(-home.lat, 5);
      expect(half.lon).toBeCloseTo(home.lon - 180, 5);
    }
  });
  it('tells the right hand from the left, going north and going south', () => {
    expect(sideOf({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }, { lat: 0, lon: 5 })).toBe('右');
    expect(sideOf({ lat: 0, lon: 0 }, { lat: -1, lon: 0 }, { lat: 0, lon: 5 })).toBe('左');
  });
});

describe('twelve bites', () => {
  it.each(HOMES)('from $name pass eleven different places, none of them far away', (home) => {
    const course = courseOf(home, 345);
    expect(course).toHaveLength(BITES);
    const spots = course.slice(0, -1).map((s) => s.spot?.name);
    expect(spots).not.toContain(undefined);
    expect(new Set(spots).size).toBe(BITES - 1);
    expect(Math.max(...course.slice(0, -1).map((s) => s.away!))).toBeLessThan(NEAR);
    expect(course.at(-1)!.spot).toBeUndefined();
  });
  it('has 47 homes, no spot nobody comes by, and zones a browser knows', () => {
    expect(HOMES).toHaveLength(47);
    const met = new Set(HOMES.flatMap((h) => courseOf(h, 345).map((s) => s.spot?.name)));
    expect(SPOTS.filter((s) => !met.has(s.name))).toEqual([]);
    for (const { tz } of SPOTS) if (tz) expect(() => new Intl.DateTimeFormat('ja', { timeZone: tz })).not.toThrow();
  });
  it('has a filling for every place, and for no other', () => {
    expect(Object.keys(FILLINGS).toSorted()).toEqual(SPOTS.map((s) => s.name).toSorted());
  });
  it('from Tokyo goes almost through the base where a child was born', () => {
    expect(courseOf(at('東京'), 345)[6]).toMatchObject({ spot: { name: 'エスペランサ基地' }, away: 50, side: '右' });
  });
});

describe('the sun', () => {
  it('is up in Tokyo at noon and down at seven in the evening of setsubun', () => {
    expect(sunAt(Date.parse('2027-02-03T12:00:00+09:00'), at('東京'))).toBeGreaterThan(0.5);
    expect(sunAt(Date.parse('2027-02-03T19:00:00+09:00'), at('東京'))).toBeLessThan(-0.2);
  });
});

describe('the compass', () => {
  it('points some degrees west of north, more in the north of Japan', () => {
    expect(westOf(at('東京'))).toBeCloseTo(7.6, 0);
    expect(westOf(at('北海道'))).toBeGreaterThan(westOf(at('沖縄')) + 2);
  });
  it('says how far to turn, the short way round', () => {
    const tokyo = at('東京');
    expect(turnTo(345, 345 + westOf(tokyo), tokyo)).toBeCloseTo(0);
    expect(turnTo(345, 0, tokyo)).toBeCloseTo(-15 + westOf(tokyo));
    expect(turnTo(345, 300, tokyo)).toBeGreaterThan(0);
  });
  it('reads an iPhone, a phone that counts the other way round, and one that does not know north', () => {
    expect(readingOf({ alpha: 10, absolute: false, webkitCompassHeading: 90 }, 0)).toBe(90);
    expect(readingOf({ alpha: 90, absolute: true }, 0)).toBe(270);
    expect(readingOf({ alpha: 90, absolute: true }, 90)).toBe(0);
    expect(readingOf({ alpha: 90, absolute: false }, 0)).toBeUndefined();
    expect(readingOf({ alpha: 0, absolute: false, webkitCompassHeading: -1 }, 0)).toBeUndefined();
  });
});
