import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AGAIN, CLOSET, parseCrowd } from '../src/lib/crowd';
import { PEOPLE } from '../src/lib/crowd-people';

const parts = parseCrowd(readFileSync('src/content/stories/oshiire-manin.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
const all = (s: (typeof CLOSET)[number]) => [...s.left, ...s.right];

describe('押し入れ、満員', () => {
  it('has words for every picture of the closet', () => {
    for (const p of parts) expect(p.lines.length, p.count).toBeGreaterThan(0);
    expect(() => parseCrowd('一行め')).toThrow();
    expect(() => parseCrowd('## いち\n\n一行め')).toThrow();
  });
  it('nobody leaves before the door falls, and whoever comes in takes room from the words', () => {
    for (const [i, s] of CLOSET.entries()) {
      const was = CLOSET[i - 1];
      expect(new Set(all(s)).size).toBe(all(s).length);
      if (!was) continue;
      for (const w of all(was)) expect(all(s)).toContain(w);
      if (all(s).length > all(was).length) expect(s.gap).toBeLessThan(was.gap);
    }
    // The heap in the corner was there first.
    expect(CLOSET.every((s) => s.left[0] === 'futon')).toBe(true);
    // Six fall out, and the child counts seven; five run back.
    expect(all(CLOSET.at(-1)!).length).toBe(7);
    expect(all(AGAIN)).toHaveLength(5);
    expect(Object.keys(PEOPLE)).toEqual(expect.arrayContaining([...all(CLOSET.at(-1)!), ...all(AGAIN)]));
  });
});
