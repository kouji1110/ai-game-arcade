import { describe, expect, it } from 'vitest';
import { IDS, THINGS, act, best, room } from '../public/play/sawaranaide/logic.js';
import { NIGHTS } from '../public/play/sawaranaide/nights.js';

type Room = ReturnType<typeof room>;
const ids = (r: ReturnType<typeof act>) => r.log.map((e) => e.id);
const can = (s: Room, k: string) => (k === 'man' ? s.man === 'out' : !!(s as unknown as Record<string, string>)[k]);

describe('さわらないでください', () => {
  it('tears every sign of every night, in as few touches as the night says', () => {
    expect(NIGHTS).toHaveLength(11); // the records are kept by number
    for (const [i, n] of NIGHTS.slice(0, 9).entries()) expect(best(room(n.items), n.signs)?.length, `${i + 1}`).toBe(n.least);
  });
  it('one touch leads to the next: the wind drops the picture, the noise wakes the cat, the cat breaks the vase', () => {
    expect(ids(act(room(['win', 'pic', 'cat', 'vase']), 'win'))).toEqual(['open', 'drop', 'wake', 'smash']);
    expect(ids(act(room(['pic', 'cat', 'fire']), 'fire'))).toEqual(['blow', 'leave', 'petby', 'wake']);
  });
  it('the order matters: a cat woken by a noise never goes into the vase, and this is said', () => {
    const quiet = act(room(['button', 'cat', 'vase']), 'cat').s;
    expect(quiet.cat).toBe('vase');
    expect(ids(act(quiet, 'button'))).toEqual(['press', 'smash', 'catvase']);
    const loud = act(room(['button', 'cat', 'vase']), 'button').s;
    expect(best(loud, ['invase'])).toBeNull();
  });
  it('everything that can happen happens in some night, and nothing else is pasted up', () => {
    const got = new Set(NIGHTS.slice(0, 9).flatMap((n) => n.signs));
    expect([...got].sort()).toEqual([...IDS].sort());
  });
  it('three touches in the full room: 16 signs at the most, as the game says, and only one way', () => {
    const ends: number[] = [];
    const go = (s: Room, n: number, seen: string[]) => {
      if (!n) return void ends.push(new Set(seen).size);
      for (const k of THINGS) {
        if (!can(s, k)) continue;
        const r = act(s, k);
        go(r.s as Room, n - 1, [...seen, ...ids(r)]);
      }
    };
    go(room(NIGHTS[10]!.items), 3, []);
    expect(Math.max(...ends)).toBe(16);
    expect(ends.filter((n) => n === 16)).toHaveLength(1);
  });
});
