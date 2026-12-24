import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import list from '../src/data/lives-who.json';
import { castAt, splitNames } from '../src/lib/lives-who';

describe('わき役がだれか', () => {
  const nan = [{ name: 'ナン', who: '祖母', from: 0 }];

  it('lifts names out of a line, and sees when the line says it itself', () => {
    expect(splitNames('祖母のナンは、ナンバーを見る。ナンだ。', nan)).toEqual(['祖母の', { name: 'ナン', who: '祖母', said: true }, 'は、ナンバーを見る。', { name: 'ナン', who: '祖母', said: false }, 'だ。']);
    expect(splitNames('だれもいない。', nan)).toEqual(['だれもいない。']);
    expect(splitNames('ナンの通りに出る。', nan)).toEqual(['ナンの通りに出る。']);
  });

  it('says what somebody is by then, never what they become later', () => {
    const all = { a: [{ name: 'リナ', who: '友だち', from: 20 }, { name: 'リナ', who: '妻', from: 27 }] };
    expect(castAt('a', 19, all)).toEqual([]);
    expect(castAt('a', 26, all)[0]!.who).toBe('友だち');
    expect(castAt('a', 27, all)[0]!.who).toBe('妻');
    expect(castAt('nobody', 5, all)).toEqual([]);
  });

  it('names only people who are in that life', () => {
    for (const [slug, people] of Object.entries(list)) {
      const life = readFileSync(join(import.meta.dirname, `../src/content/lives/${slug}.md`), 'utf8');
      for (const { name, who } of people) {
        expect(life, slug).toContain(name);
        expect(who.length, `${slug} ${name}`).toBeLessThanOrEqual(10);
      }
    }
  });
});
