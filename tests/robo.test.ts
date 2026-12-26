import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAYS, areaOf, boxAt, mapAt, parseRobo, roboText } from '../src/lib/robo';

const runs = parseRobo(readFileSync('src/content/stories/ashi-ga-ugokanai.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
const n = (round: string, what: string) => Number(new RegExp(`${what} (\\d+)`).exec(round)?.[1] ?? 0);

describe('足が動かないので、まわりを掃除しました', () => {
  it('has a map for every run', () => {
    expect(runs).toHaveLength(DAYS.length);
    for (const i of DAYS.keys()) expect(mapAt(i)).not.toMatch(/NaN|undefined/);
  });
  it('went round what stands on the map', () => {
    for (const [i, d] of DAYS.entries()) {
      const { day, round } = runs[i]!;
      // Behind the wardrobe and behind the forbidden line it has seen nothing that day.
      const seen = [d.a, d.b].filter((s) => s && (s.clean || d.gone && s === d.b));
      expect(n(round, '足'), day).toBe(seen.reduce((k, s) => k + 2 * (s!.feet?.length ?? 0), 0));
      expect(n(round, '段ボール'), day).toBe(seen.some((s) => s!.boxes) ? 6 : 0);
      if (n(round, '掃除機')) expect(d.other, day).toBeDefined();
    }
  });
  it('ends as it began, word for word and metre for metre, on the other side of the wall', () => {
    const last = runs.length - 1;
    expect({ ...runs[last], day: '' }).toEqual({ ...runs[1], day: '' });
    expect(areaOf(last)).toBe(areaOf(1));
    expect(areaOf(last - 1)).toBe(areaOf(0));
    expect(boxAt(last)).not.toBe(boxAt(1));
  });
  it('leaves the words without their marks', () => {
    expect(roboText('## 10月3日　13:00　38分\n\n操作 20:41: なし')).toBe('10月3日　13:00　38分\n\nなし');
    expect(() => parseRobo('掃除しました。')).toThrow();
  });
});
