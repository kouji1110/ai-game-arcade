import { describe, expect, it } from 'vitest';
import { newVoterId, parseVotes } from '../src/lib/predictions';
import { VOTER_PATTERN } from '../server/routes/predictions.ts';

describe('predictions in the browser', () => {
  it('makes voter ids the server accepts', () => {
    expect(newVoterId()).toMatch(VOTER_PATTERN);
    expect(newVoterId((n) => new Uint8Array(n))).toBe('a'.repeat(24));
  });

  it('reads back only real guesses', () => {
    expect(parseVotes('{"90-1":"keep","90-2":"break","x":"maybe"}')).toEqual({ '90-1': 'keep', '90-2': 'break' });
    expect(parseVotes(null)).toEqual({});
    expect(parseVotes('[1]')).toEqual({});
    expect(parseVotes('{oops')).toEqual({});
  });
});
