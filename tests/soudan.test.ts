import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/lib/machi';
import { ALWAYS, ASKED, TOWNSPEOPLE, talkOf } from '../src/lib/soudan';
import { drawnOf } from '../src/lib/soudan-bodies';

/** 「だれかに相談」 at the end of every page (src/scripts/soudan.ts). */
describe('the people in the street', () => {
  it('each live in a house of the map, have a body and speak briefly', () => {
    const houses = new Set<string>(PLACES.map((p) => p.ref));
    expect(new Set(TOWNSPEOPLE.map((p) => p.id)).size).toBe(TOWNSPEOPLE.length);
    expect(new Set(TOWNSPEOPLE.map((p) => p.ref)).size, 'one to a house').toBe(TOWNSPEOPLE.length);
    for (const p of TOWNSPEOPLE) {
      expect(houses.has(p.ref), p.ref).toBe(true);
      expect(drawnOf(p.id), p.id).toMatch(/^</);
      for (const words of [p.ask, p.say, p.done]) expect([...words].length, words).toBeLessThanOrEqual(40);
    }
  });

  it('stay in while no house of theirs has been opened', () => {
    expect(talkOf(undefined, new Set(), 'x')).toBeNull();
    expect(talkOf(undefined, new Set(['page:log/']), 'x')).toBeNull();
  });

  it('ask three others, the last from a house nobody has been to', () => {
    const all = TOWNSPEOPLE.map((p) => p.ref);
    for (const n of [1, 2, 3, 10, all.length - 1, all.length]) {
      // The AI is the first of the list, and always up.
      const met = new Set(all.slice(1, n + 1));
      for (let day = 0; day < 40; day++) {
        const talk = talkOf(all[1], met, `${day}`)!;
        expect(talk.who.ref).toBe(all[1]);
        expect(talk.answers).toHaveLength(ASKED);
        expect(new Set([talk.who, ...talk.answers.map((a) => a.who)]).size).toBe(ASKED + 1);
        for (const a of talk.answers) expect(a.stranger).toBe(!met.has(a.who.ref) && a.who.id !== ALWAYS);
        if (met.size < all.length - 1) expect(talk.answers.at(-1)!.stranger).toBe(true);
      }
    }
  });

  it('do not repeat themselves while others are left', () => {
    const met = new Set(TOWNSPEOPLE.slice(1, 5).map((p) => p.ref));
    const heard = new Set<string>();
    for (let turn = 0; turn < 12; turn++) {
      for (const { who } of talkOf(undefined, met, 'x', turn, heard)!.answers) {
        expect(heard.has(who.id)).toBe(false);
        heard.add(who.id);
      }
    }
  });
});
