import { describe, expect, it } from 'vitest';
import { contrast, skyAt, skyInk } from '../src/lib/gyakusan-sky';

describe('the sky of the hour', () => {
  it('is dark at night, light by day, and wraps over midnight', () => {
    expect(skyInk(skyAt(180))).toBe('#ffffff');
    expect(skyInk(skyAt(720))).toBe('#000000');
    expect(skyAt(-60)).toBe(skyAt(1380));
    expect(skyAt(1440)).toBe(skyAt(0));
  });

  it('can be read on at every minute', () => {
    for (let m = 0; m < 1440; m++) expect(contrast(skyAt(m), skyInk(skyAt(m)))).toBeGreaterThanOrEqual(4.5);
  });
});
