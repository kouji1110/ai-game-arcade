import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dayOf, hourOf, minuteInJapan, namesOf } from '../src/lib/machi-1440';

const read = (file: string) => readFileSync(`public/art/machi-1440/${file}`, 'utf8');
const day = dayOf(read('day.js'));
const names = namesOf(read('who.js'));

describe('1440分の町', () => {
  it('has one line for every minute, none of them twice', () => {
    expect(day).toHaveLength(1440);
    expect(Array.from(day).findIndex((d) => !d)).toBe(-1);
    expect(new Set(day.map((d) => d.text)).size).toBe(1440);
    expect(day.filter((d) => [...d.text].length > 34).map((d) => d.text)).toEqual([]);
  });

  it('knows everybody in it, and gives everybody a day', () => {
    const met = new Map<string, number>();
    for (const { who } of day) for (const k of who) met.set(k, (met.get(k) ?? 0) + 1);
    expect([...met.keys()].filter((k) => !names.has(k))).toEqual([]);
    expect([...names.keys()].filter((k) => (met.get(k) ?? 0) < 10)).toEqual([]);
  });

  it('has a name for everybody that fits the button 「▶ ○○の1日」', () => {
    const said = [...read('who.js').matchAll(/ n: '([^']+)'(?:, s: '([^']+)')?/g)].map((m) => m[2] ?? m[1]!);
    expect(said).toHaveLength(names.size);
    expect(said.filter((n) => [...n].length > 6)).toEqual([]);
    expect(new Set(said).size).toBe(said.length);
  });

  it('has a station clock that strikes three minutes early, but for the last one of the day', () => {
    const at = (h: number, m: number) => day[h * 60 + m]!;
    for (let h = 5; h < 23; h++) expect(at(h, 57).who, `${h}:57`).toContain('駅');
    expect(at(23, 57).text).toContain('正しい');
  });

  it('hands the foot of a page one hour at a time, by the clock of Japan', () => {
    const hour = hourOf(day, names, 2);
    expect(hour).toHaveLength(60);
    expect(hour[22]).toEqual(['まんが家とコンビニの店員', day[142]!.text]);
    expect(minuteInJapan(Date.parse('2026-12-27T15:05:00Z'))).toEqual({ h: 0, m: 5 });
  });
});
