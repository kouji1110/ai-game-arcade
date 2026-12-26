import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trickOf } from '../src/lib/damashie/list';
import { VIEWS, VIEW_HOURS, viewAt, viewSlot } from '../src/lib/home-view';
import { experimentOf } from '../src/lib/lab/list';
import { ITEMS } from '../src/lib/zukan/items';
import { MICRO } from '../src/lib/zukan/mikuro';
import { SEA } from '../src/lib/zukan/umi';

const at = (iso: string) => viewSlot(Date.parse(iso));

describe('the four small pictures of 見る', () => {
  it('turns every three hours of Japan time', () => {
    expect(VIEW_HOURS).toBe(3);
    expect(at('2026-12-27T00:00:00+09:00')).toBe(at('2026-12-27T02:59:59+09:00'));
    expect(at('2026-12-27T03:00:00+09:00')).toBe(at('2026-12-27T00:00:00+09:00') + 1);
  });

  it('shows every work, also to somebody who comes at the same hour every day', () => {
    for (const list of Object.values(VIEWS)) {
      const seen = new Set(Array.from({ length: list.length }, (_, day) => viewAt(at('2026-12-27T21:00:00+09:00') + day * 8, list.length)));
      expect(seen.size).toBe(list.length);
    }
  });

  it('changes all four from one three hours to the next', () => {
    for (const list of Object.values(VIEWS)) expect(viewAt(100, list.length)).not.toBe(viewAt(101, list.length));
    expect(viewAt(-1, 7)).toBe(6);
    expect(viewAt(3, 0)).toBe(0);
  });

  it('names only works that are there, each with its picture', () => {
    const volumes: Record<string, readonly { slug: string }[]> = { '': ITEMS, umi: SEA, mikuro: MICRO };
    for (const [vol, slug] of VIEWS.zukan) {
      expect(volumes[vol]?.some((i) => i.slug === slug), slug).toBe(true);
      expect(existsSync(`public/zukan/${vol ? `${vol}/` : ''}${slug}.jpg`), slug).toBe(true);
    }
    for (const slug of VIEWS.lab) expect(experimentOf(slug), slug).toBeDefined();
    for (const slug of VIEWS.damashie) {
      expect(trickOf(slug), slug).toBeDefined();
      expect(existsSync(`public/damashie/${slug}.jpg`), slug).toBe(true);
    }
    for (const [slug] of VIEWS.art) expect(existsSync(`public/art/${slug}/thumbnail.jpg`), slug).toBe(true);
  });
});
