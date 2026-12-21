import { describe, expect, it } from 'vitest';
import { continueTarget, type Shiori } from '../src/lib/shiori';

const items = [{ id: 'a-01', next: 'a-02' }, { id: 'a-02' }, { id: 'short' }];

describe('continueTarget', () => {
  it('offers nothing to a new visitor or for unknown stories', () => {
    expect(continueTarget({}, items)).toBeUndefined();
    expect(continueTarget({ gone: { p: 0.5, done: false, at: 9 } }, items)).toBeUndefined();
    expect(continueTarget({ short: { p: 0.01, done: false, at: 9 } }, items)).toBeUndefined();
  });

  it('resumes the newest unfinished story', () => {
    const s: Shiori = { short: { p: 0.4, done: false, at: 5 }, 'a-01': { p: 0.3, done: false, at: 7 } };
    expect(continueTarget(s, items)).toEqual({ id: 'a-01', kind: 'resume' });
  });

  it('moves on to the next episode once one is finished', () => {
    expect(continueTarget({ 'a-01': { p: 1, done: true, at: 7 } }, items)).toEqual({ id: 'a-02', kind: 'next' });
  });

  it('skips finished work with nothing after it and falls back to older reading', () => {
    const s: Shiori = {
      'a-02': { p: 1, done: true, at: 9 },
      'a-01': { p: 1, done: true, at: 8 },
      short: { p: 0.5, done: false, at: 2 },
    };
    expect(continueTarget(s, items)).toEqual({ id: 'short', kind: 'resume' });
    expect(continueTarget({ 'a-02': { p: 1, done: true, at: 9 } }, items)).toBeUndefined();
  });
});
