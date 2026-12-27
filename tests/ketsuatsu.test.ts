import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { farOut, handLetters, isDay, ketsuatsuText, parseKetsuatsu } from '../src/lib/ketsuatsu';

const body = readFileSync('src/content/stories/tokuni-nashi.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
const months = parseKetsuatsu(body);
const days = months.flatMap((m) => m.entries.filter(isDay).filter((d) => d.week).map((d) => ({ month: Number.parseInt(m.name, 10), day: Number(d.label), ...d })));

describe('とくになし', () => {
  it('has weekdays that are those of 2026, in order', () => {
    const at = days.map((d) => Date.UTC(2026, d.month - 1, d.day));
    expect(days.map((d) => d.week)).toEqual(at.map((t) => '日月火水木金土'[new Date(t).getUTCDay()]));
    expect(at).toEqual(at.toSorted((a, b) => a - b));
  });
  it('lets the numbers tell what the words hide', () => {
    const on = (month: number, day: number) => days.find((d) => d.month === month && d.day === day)!;
    // The teapot goes from him to her; the envelope from her to him; both go down on the day he comes along, before the result.
    expect(on(4, 9).he.upper! - on(4, 8).he.upper!).toBeGreaterThan(20);
    expect([on(4, 13), on(4, 14)].map((d) => d.he.upper! > d.she.upper!)).toEqual([true, false]);
    expect(on(6, 9).she.upper!).toBeGreaterThan(on(6, 9).he.upper! + 20);
    expect(on(6, 17).he.upper!).toBeLessThan(on(6, 16).he.upper! - 20);
    expect(on(7, 3).he.upper!).toBeGreaterThan(160);
    // Nobody reaches the number at which the clinic wants to be called.
    expect(Math.max(...days.flatMap((d) => [d.he.upper!, d.she.upper!]))).toBeLessThan(180);
  });
  it('draws the calm near the middle and a line from every day to the next', () => {
    expect(farOut(117)).toBe(0);
    expect(farOut(200)).toBe(1);
    for (const m of months) {
      const d = m.entries.filter(isDay);
      d.slice(0, -1).forEach((x, i) => expect(x.he.next).toBe(d[i + 1]!.he.at));
      expect(d.at(-1)!.he.next).toBeUndefined();
    }
  });
  it('gives the search the words without numbers, the fonts their letters, and refuses a line it does not know', () => {
    expect(ketsuatsuText('## 4月\n\n医: はい。\n1 水: 138/84 とくになし　／　128/76 はい。')).toBe('4月\n\nはい。\nとくになし\nはい。');
    expect(handLetters(months, 'she')).toContain('桜');
    for (const bad of ['## 4月\n1 水: とくになし　／　128/76 はい', '## 4月\n？', '## 4月\n〜4: a　／　b']) expect(() => parseKetsuatsu(bad)).toThrow();
  });
});
