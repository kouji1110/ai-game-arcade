import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openFirst } from '../src/lib/open-first';

describe('what stands open on the page of a work (owner request 39)', () => {
  it('cuts after whole sentences and never inside a quotation', () => {
    expect(openFirst('「はい。いいえ。」と言う。二つめ。三つめ。', 2)).toEqual(['「はい。いいえ。」と言う。二つめ。', '三つめ。']);
    expect(openFirst('一つだけ', 1)).toEqual(['一つだけ', '']);
  });
  it('says in the first sentence what one can do with an artwork', () => {
    for (const slug of readdirSync('public/art')) {
      const { howTo } = JSON.parse(readFileSync(`public/art/${slug}/work.json`, 'utf8')) as { howTo?: string };
      if (howTo) expect(openFirst(howTo, 1)[0].length, slug).toBeLessThanOrEqual(48);
    }
  });
});
