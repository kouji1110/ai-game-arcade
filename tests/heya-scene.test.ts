import { describe, expect, it } from 'vitest';
import type { Room } from '../src/lib/heya';
import { drawRoom, EMPTY_ROOM, hasMochi, PIECE_IDS, PIECES, piecesIn, PLANS } from '../src/lib/heya-scene';

const t = (id: string) => ({ id, href: `/${id}/`, title: id, pic: `/${id}.jpg` });
const full: Room = {
  desk: [{ ...t('hon'), title: '「A」<b>', kind: '小説', far: '', go: '続きを読む', at: 1 }],
  posters: [{ ...t('neko'), note: '', fav: false }], shelf: Array.from({ length: 40 }, (_, i) => t(`b${i}`)), frames: [{ ...t('mulu'), note: '', hue: 3 }],
  solved: [t('jiken')], tools: [t('dougu')], shots: [{ id: 's', slug: 'neko', day: '2026-12-28', text: '' }], lab: { tried: 1, right: 1, kame: 0 }, days: ['2026-12-28'],
};
const draw = (room: Room, day = '2026-12-28', busy = false) => PLANS.map((p) => drawRoom(p, room, day, 11, (path) => `/${path}`, busy));

describe('the room of あなたの部屋', () => {
  it('shows a new visitor every thing standing empty, with its name and what fills it', () => {
    for (const svg of draw(EMPTY_ROOM)) for (const id of PIECE_IDS) expect(svg).toContain(`href="/${PIECES[id].from}" aria-label="${PIECES[id].name}はまだ空です`);
  });

  it('puts in what has come, each leading to its part of the page, with the book on the table', () => {
    expect(piecesIn(full)).toEqual(PIECE_IDS);
    for (const svg of draw(full)) {
      expect(svg).not.toContain('is-yet');
      for (const id of PIECE_IDS) expect(svg).toContain(`href="#${PIECES[id].to}"`);
      expect(svg).toContain('href="/hon/"');
      expect(svg).not.toContain('<b>');
      // Not every cover of a long shelf is fetched.
      expect(svg.match(/href="\/b\d+\.jpg"/g)!.length).toBeLessThanOrEqual(15);
    }
  });

  it('keeps every thing inside its room, and none on top of another', () => {
    for (const p of PLANS) {
      const boxes = [...PIECE_IDS.map((id) => p.at[id]), p.window];
      for (const [i, a] of boxes.entries()) {
        expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= p.w && a.y + a.h <= p.h).toBe(true);
        for (const b of boxes.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
      }
    }
  });

  it('follows the year', () => {
    expect(['2026-12-27', '2026-12-28', '2027-01-11', '2027-01-12'].map(hasMochi)).toEqual([false, true, true, false]);
    const sleeper = '<ellipse cx="9" cy="-8"';
    expect(draw(full)[0]).toContain(sleeper);
    expect(draw(full, '2026-12-28', true)[0]).not.toContain(sleeper);
    expect(draw(full, '2027-06-20')[0]).not.toContain(sleeper);
  });
});
