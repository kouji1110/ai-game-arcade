import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { START, emaText, parseEma, step, undo, type At } from '../src/lib/ema';

const body = readFileSync('src/content/stories/kamisama-wa-ue-kara.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
const all = parseEma(body);

describe('神さまは、上から読む', () => {
  it('hangs newest first, and the one hung today comes last in the file', () => {
    const era = { 平成: 1988, 令和: 2018 } as Record<string, number>;
    const num = (s: string) => [...s].reduce((n, c) => (c === '十' ? (n || 1) * 10 : c === '元' ? 1 : n + '一二三四五六七八九'.indexOf(c) + 1), 0);
    const day = (w: string) => {
      const m = /^(平成|令和)([元一二三四五六七八九十]+)年 (?:(元日)|([一二三四五六七八九十]+)月(?:([一二三四五六七八九十]+)日)?)$/.exec(w)!;
      return (era[m[1]!]! + num(m[2]!)) * 10000 + (m[3] ? 101 : num(m[4]!) * 100 + num(m[5] ?? ''));
    };
    const days = all.slice(0, -1).map((e) => day(e.when));
    expect(days).toEqual(days.toSorted((a, b) => b - a));
    expect(all.at(-1)!.when).toBe('きょう');
  });
  it('ends the longest wish before its last words, which is what comes true', () => {
    const long = all.reduce((a, b) => (b.wish.length > a.wish.length ? b : a));
    expect(long.wish.endsWith('来')).toBe(true);
  });
  it('goes down to the lowest, back, up in the order of writing, and begins again; back again by 「もどす」', () => {
    const n = all.length;
    const seen: At[] = [START];
    for (let i = 0; i < 2 * n; i += 1) seen.push(step(seen.at(-1)!, n));
    expect(seen.map((s) => s.top)).toEqual([...Array.from({ length: n }, (_, i) => (i + 1) % n), ...Array.from({ length: n }, (_, i) => n - 1 - i), 1]);
    expect(undo({ way: 'down', top: 1 }, n).top).toBe(1);
    expect(undo({ way: 'down', top: 4 }, n).top).toBe(3);
    expect(undo({ way: 'up', top: 4 }, n).top).toBe(5);
    expect(undo({ way: 'back', top: 0 }, n)).toEqual({ way: 'back', top: 0 });
  });
  it('refuses what is no plaque, and gives the words without marks', () => {
    expect(() => parseEma('## きょう　だれか　tori\n\n願: x')).toThrow('だれか');
    expect(emaText(body)).not.toMatch(/願: |kemuri/);
  });
});
