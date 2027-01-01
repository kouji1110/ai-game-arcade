import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hourInJapan, isShut, turnOf } from '../src/lib/gallery-clock';
import { GUARD, ROOMS, TEN_WALL, arrivals, hungIn } from '../src/lib/gallery-rooms';
import { bodyOf } from '../src/lib/bus/people';

describe('the rooms of the gallery', () => {
  const hung = ROOMS.flatMap(hungIn);

  it('hang only works that exist, each once, and every one that is out has a room', () => {
    const out = readdirSync('public/art').filter((id) => existsSync(`public/art/${id}/work.json`) && !JSON.parse(readFileSync(`public/art/${id}/work.json`, 'utf8')).draft);
    // A new work hangs under 「届いたばかり」 until it is put here: at most two may wait.
    expect(hung.map((h) => h.id).filter((id) => !out.includes(id))).toEqual([]);
    expect(new Set(hung.map((h) => h.id)).size).toBe(hung.length);
    expect(out.length - hung.length).toBeLessThanOrEqual(2);
  });

  it('begin with ten that are out', () => {
    const ten = hungIn(TEN_WALL);
    expect(new Set(ten.map((h) => h.id)).size).toBe(10);
    for (const { id } of ten) expect(JSON.parse(readFileSync(`public/art/${id}/work.json`, 'utf8')).draft, id).not.toBe(true);
  });

  it('hang a new work by itself until its room is chosen', () => {
    const wall = arrivals([{ id: 'kirikabu', data: { aspectRatio: '1:1' } }, { id: 'atarashii', data: { aspectRatio: '3:2' } }]);
    expect(hungIn(wall).map((h) => [h.id, h.ratio])).toEqual([['atarashii', 1.5]]);
  });

  it('are visited by people who are drawn and say little', () => {
    for (const { who, says } of [...hung, ...hungIn(TEN_WALL), GUARD]) {
      expect(bodyOf(who), who).not.toBe('');
      expect([...says].length, says).toBeLessThanOrEqual(22);
    }
  });

  it('go by the clock of Japan: somebody else every hour, and dark from ten to six', () => {
    const at = (iso: string) => Date.parse(iso);
    expect(hourInJapan(at('2026-12-24T22:00:00+09:00'))).toBe(22);
    expect([21, 22, 0, 5, 6].map(isShut)).toEqual([false, true, true, true, false]);
    const seen = [0, 1, 2, 3].map((h) => turnOf(1, at('2026-12-24T10:00:00+09:00') + h * 3_600_000, 4));
    expect(new Set(seen).size).toBe(4);
  });
});
