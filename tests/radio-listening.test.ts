import { afterEach, describe, expect, it, vi } from 'vitest';
import { throughElement } from '../src/lib/radio/speaker';
import { keepAwake } from '../src/scripts/awake';

describe('listening to the radio on a phone', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('leads the sound through an element on iPhones and iPads only', () => {
    expect(throughElement({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1', maxTouchPoints: 5 })).toBe(true);
    expect(throughElement({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', maxTouchPoints: 5 })).toBe(true);
    expect(throughElement({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', maxTouchPoints: 0 })).toBe(false);
    expect(throughElement({ userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/130 Mobile', maxTouchPoints: 5 })).toBe(false);
  });

  it('holds the screen while it is wanted, asks again after the page was hidden, and lets go at the end', async () => {
    let held = 0;
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    vi.stubGlobal('navigator', {
      wakeLock: {
        request: async () => {
          held++;
          let mine = true;
          const lock = new EventTarget();
          return Object.assign(lock, { release: async () => void (mine && (held--, (mine = false), lock.dispatchEvent(new Event('release')))) });
        },
      },
    });
    const settle = () => new Promise((done) => setTimeout(done));
    const leave = new AbortController();
    let wanted = false;
    const awake = keepAwake(() => wanted, leave.signal);
    awake.check();
    await settle();
    expect(held).toBe(0);
    wanted = true;
    awake.check();
    awake.check();
    await settle();
    expect(held).toBe(1);
    page.visibilityState = 'hidden';
    page.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(held).toBe(0);
    page.visibilityState = 'visible';
    page.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(held).toBe(1);
    leave.abort();
    await settle();
    expect(held).toBe(0);
  });
});
