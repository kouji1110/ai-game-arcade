import { describe, expect, it } from 'vitest';
import { parseBorn } from '../src/lib/lives-narabe';

describe('parseBorn', () => {
  it('takes a four-digit year between 1911 and this year, full-width digits too', () => {
    expect(parseBorn('1990', 2026)).toBe(1990);
    expect(parseBorn(' １９９０ ', 2026)).toBe(1990);
    expect(parseBorn('2026', 2026)).toBe(2026);
  });
  it('rejects the rest', () => {
    for (const raw of [null, undefined, '', '90', '1910', '2027', '1990年', 'abcd']) expect(parseBorn(raw, 2026)).toBeUndefined();
  });
});
