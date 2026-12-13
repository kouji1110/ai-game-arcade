import { describe, expect, it, vi } from 'vitest';
import { registerPage } from '../src/lib/page-life';

const load = (t: EventTarget) => t.dispatchEvent(new Event('astro:page-load'));
const swap = (t: EventTarget) => t.dispatchEvent(new Event('astro:before-swap'));

describe('registerPage', () => {
  it('runs every init on each page load and aborts the signal before the swap', () => {
    const target = new EventTarget();
    const store = {};
    const signals: AbortSignal[] = [];
    const other = vi.fn();
    registerPage('a', (s) => signals.push(s), target, store);
    registerPage('b', other, target, store);

    load(target);
    expect(signals).toHaveLength(1);
    expect(other).toHaveBeenCalledTimes(1);
    expect(signals[0].aborted).toBe(false);

    swap(target);
    expect(signals[0].aborted).toBe(true);

    load(target);
    expect(signals).toHaveLength(2);
    expect(signals[1].aborted).toBe(false);
    expect(other).toHaveBeenCalledTimes(2);
  });

  it('replaces an init registered again under the same name', () => {
    const target = new EventTarget();
    const store = {};
    const first = vi.fn();
    const second = vi.fn();
    registerPage('x', first, target, store);
    registerPage('x', second, target, store);
    load(target);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('aborts the old signal if a page loads without a swap, and keeps going past errors', () => {
    const target = new EventTarget();
    const store = {};
    const report = vi.fn();
    const signals: AbortSignal[] = [];
    registerPage('bad', () => {
      throw new Error('boom');
    }, target, store, report);
    registerPage('good', (s) => signals.push(s), target, store, report);
    load(target);
    load(target);
    expect(report).toHaveBeenCalledTimes(2);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
  });
});
