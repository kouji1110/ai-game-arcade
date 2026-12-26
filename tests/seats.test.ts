import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { START, parseSeats, planOf, seatsText } from '../src/lib/seats';

const drafts = parseSeats(readFileSync('src/content/stories/kido-san-no-seki.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
const groom = new Set(Object.entries(START).filter(([t]) => t.startsWith('新郎')).flatMap(([, who]) => who.filter(Boolean)));

describe('木戸さんの席', () => {
  it('has a plan for every draft, and somebody moves on each', () => {
    expect(drafts).toHaveLength(9);
    for (const d of drafts) {
      expect(planOf(d), d.no).not.toMatch(/NaN|undefined/);
      expect(d.moves.length, d.no).toBeGreaterThan(0);
      for (const m of d.moves) expect(m.from, `${d.no} ${m.who}`).not.toBe(m.to);
    }
  });
  it('counts the guests as the planner does', () => {
    const start = Object.values(START).flat().filter(Boolean);
    expect([groom.size, start.length - groom.size]).toEqual([15, 16]);
    const guests = (i: number) => [...drafts[i]!.seats.keys()].filter((who) => groom.has(who) || who === '佐伯' || (i < 6 && who === '木戸') || (i === 8 && who === '遠山')).length;
    expect(guests(0)).toBe(16);
    // One has cancelled; with the one just added they are even again.
    expect(guests(8)).toBe(16);
  });
  it('gives the last one the chair of the first', () => {
    const at = (i: number, who: string) => drafts[i]!.seats.get(who);
    expect(at(8, '佐伯')).toBe(at(0, '木戸'));
    expect(at(5, '遠山')).toBe(at(0, '木戸'));
// The same questions, and the same answers.
    const asked = drafts[0]!.said.map((x) => x.text);
    for (const { who, text } of drafts[8]!.said.slice(-4)) expect(asked.some((x) => x.startsWith(text)), who).toBe(true);
  });
  it('leaves the words without their marks', () => {
    expect(seatsText('## 第1稿　4月12日　40分\n\n木戸: どこでもいいです。\n\n直し: 木戸 → 高砂').trim()).toBe('第1稿　4月12日　40分\n\nどこでもいいです。');
    expect(() => parseSeats('動きます。')).toThrow();
  });
});
