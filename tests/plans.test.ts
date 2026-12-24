import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SECOND, parsePlans, planAt } from '../src/lib/plans';

const jobs = parsePlans(readFileSync('src/content/stories/rokujou-wo-hanbun.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
const text = (i: number) => planAt(i).replace(/<text[^>]*>/g, '').replace(/<[^>]+>/g, '|');
const red = (i: number) => planAt(i).split('<g class="red">')[1]!;

describe('a story in a builder’s book', () => {
  it('takes jobs and lines apart, and refuses what is not in the book', () => {
    expect(parsePlans('## 1971年4月　建てる\n\n注文: 窓を。\n\n覚え: 広げた。')).toEqual([{ when: '1971年4月', what: '建てる', lines: [{ head: '注文', text: '窓を。' }, { head: '覚え', text: '広げた。' }] }]);
    expect(() => parsePlans('注文: 窓を。')).toThrow();
    expect(() => parsePlans('## 1971年4月　建てる\n\n窓を。')).toThrow();
  });
  it('六畳を半分に: jobs are in order of time, each with an order and its work', () => {
    const when = jobs.map((j) => { const [, y, m] = /^(\d+)年(\d+)月$/.exec(j.when)!; return Number(y) * 12 + Number(m); });
    expect(when).toEqual(when.toSorted((a, b) => a - b));
    expect(jobs).toHaveLength(13);
    for (const j of jobs) for (const head of ['注文', '工事', '覚え']) expect(j.lines.some((l) => l.head === head), `${j.when} ${head}`).toBe(true);
  });
  it('the plan changes with the words: red shows what a job did', () => {
    expect(red(0)).toBe('</g>');
    expect(text(1)).toContain('子ども部屋');
    expect(text(2)).toMatch(/上の子.*下の子/);
    expect(text(3)).toContain('鍵');
    // The hatch is 36 cm wide, then 90; when the wall goes, so do the hatch, the lock and the name of the room.
    expect(text(9)).not.toMatch(/鍵|上の子/);
    expect(red(9)).toContain('class="gone"');
    expect(red(9)).toContain('class="post"');
    expect(text(12)).toMatch(/三畳.*鍵/);
    expect(planAt(12).match(/class="pencil"/g)).toHaveLength(2);
    expect(planAt(11)).not.toContain('pencil');
  });
  it('whoever keeps the book calls the house as they know it', () => {
    jobs.forEach((j, i) => {
      const all = j.lines.map((l) => l.text).join('');
      if (i < SECOND) expect(all).not.toMatch(/（母）|父の|親方/);
      else expect(all).not.toMatch(/奥さん|だんなさん|上の子|下の子/);
    });
  });
});
