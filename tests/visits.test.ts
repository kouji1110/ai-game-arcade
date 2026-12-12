import { describe, expect, it } from 'vitest';
import { mergeSeen, newSince, parseSeen } from '../src/lib/visits';

describe('visits', () => {
  it('parses the stored list and rejects junk', () => {
    expect(parseSeen('["g:a","s:b",3]')).toEqual(['g:a', 's:b']);
    expect(parseSeen(null)).toBeNull();
    expect(parseSeen('')).toBeNull();
    expect(parseSeen('{')).toBeNull();
    expect(parseSeen('{"a":1}')).toBeNull();
  });

  it('marks only what the previous visit had not seen', () => {
    expect(newSince(['g:a'], ['g:a', 'g:b', 's:c'])).toEqual(['g:b', 's:c']);
    expect(newSince(null, ['g:a'])).toEqual([]);
  });

  it('remembers old and new ids without duplicates', () => {
    expect(JSON.parse(mergeSeen(['g:a', 'g:x'], ['g:a', 'g:b']))).toEqual(['g:a', 'g:x', 'g:b']);
    expect(JSON.parse(mergeSeen(null, ['g:a']))).toEqual(['g:a']);
  });
});
