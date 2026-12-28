import { describe, expect, it } from 'vitest';
import { markPosition, parseShiori, resumePosition, shioriState } from '../src/lib/shiori';

describe('parseShiori', () => {
  it('keeps valid entries and drops broken ones', () => {
    const raw = JSON.stringify({
      a: { p: 0.5, done: false, at: 10 },
      b: { p: 2, done: true },
      c: { p: 'x' },
      d: null,
    });
    expect(parseShiori(raw)).toEqual({ a: { p: 0.5, done: false, at: 10 }, b: { p: 1, done: true, at: 0 } });
  });

  it('returns an empty object for missing or invalid data', () => {
    expect(parseShiori(null)).toEqual({});
    expect(parseShiori('{oops')).toEqual({});
    expect(parseShiori('[1,2]')).toEqual({});
  });
});

describe('markPosition', () => {
  it('remembers the book until somebody reads on in the page', () => {
    let s = markPosition({}, 'a', 0.4, 1, true);
    expect(parseShiori(JSON.stringify(s)).a.b).toBe(true);
    s = markPosition(s, 'a', 0.41, 2);
    expect(s.a.b).toBe(true);
    s = markPosition(s, 'a', 0.6, 3);
    expect(s.a.b).toBeUndefined();
  });

  it('stays done after reaching the end, even when scrolled back up', () => {
    let s = markPosition({}, 'a', 0.97, 1);
    expect(s.a.done).toBe(true);
    s = markPosition(s, 'a', 0.1, 2);
    expect(s.a).toEqual({ p: 0.1, done: true, at: 2 });
  });

  it('clamps the position and keeps only the newest entries', () => {
    expect(markPosition({}, 'a', -3, 1).a.p).toBe(0);
    expect(markPosition({}, 'a', Number.NaN, 1).a.p).toBe(0);
    let s = {};
    for (let i = 0; i < 205; i++) s = markPosition(s, `s${i}`, 0.5, i);
    expect(Object.keys(s)).toHaveLength(200);
    expect(s).not.toHaveProperty('s0');
    expect(s).toHaveProperty('s204');
  });
});

describe('shioriState / resumePosition', () => {
  it('tells unread, reading and done apart', () => {
    expect(shioriState(undefined)).toBe('unread');
    expect(shioriState({ p: 0.01, done: false, at: 0 })).toBe('unread');
    expect(shioriState({ p: 0.4, done: false, at: 0 })).toBe('reading');
    expect(shioriState({ p: 0.2, done: true, at: 0 })).toBe('done');
  });

  it('offers to resume only from the middle', () => {
    expect(resumePosition(undefined)).toBeUndefined();
    expect(resumePosition({ p: 0.01, done: false, at: 0 })).toBeUndefined();
    expect(resumePosition({ p: 0.6, done: false, at: 0 })).toBe(0.6);
    expect(resumePosition({ p: 0.99, done: true, at: 0 })).toBeUndefined();
  });
});
