import { describe, expect, it } from 'vitest';
import { HOMES, KNOCKS, ROOM, START, begin, papersOf, praise, roomOf, saysOf, show, spentPaper, stoneOf, unsaidOf, wayOf, type HomeId, type State } from '../src/lib/toda';

const run = (...steps: (HomeId | [Parameters<typeof show>[1], Parameters<typeof show>[2]])[]): State =>
  steps.reduce((s, x) => (typeof x === 'string' ? praise(s, x) : show(s, x[0], x[1])).state, begin());

describe('川に入ったのは私です', () => {
  it('lets him go when he is pressed first, and holds him when he was praised first', () => {
    const fled = show(begin(), 'dete', 'hikae');
    expect(fled).toMatchObject({ how: 'flee', state: { fled: ['hikae'], end: '' } });
    expect(() => show(fled.state, 'dete', 'hikae')).toThrow();
    expect(show(run('kichin'), 'dete', 'hikae')).toMatchObject({ how: 'fall', state: { fallen: ['dete'] } });
    // An excuse costs a line, never the paper: praised afterwards, he falls over it all the same (the first move of a tester once lost the whole game).
    expect(show(praise(fled.state, 'kichin').state, 'dete', 'hikae')).toMatchObject({ how: 'fall' });
    expect(KNOCKS.filter((k) => k.say !== 'ageta').map((k) => show(begin(), k.say, k.paper).state.end)).toEqual(['', '', '', '', '']);
    // The wrong praise leaves the way open, and he uses it.
    expect(show(run('reji'), 'dete', 'hikae')).toMatchObject({ how: 'flee', say: expect.stringContaining('言ったでしょう') });
  });
  it('comes to the end by its own way, and only true lines are left on the stone', () => {
    let s = begin();
    for (let i = 0; i < 12 && !s.end; i++) {
      const k = wayOf(s)![0]!;
      s = (s.homes.includes(k.door) ? show(s, k.say, k.paper) : praise(s, k.door)).state;
    }
    expect(s.end).toBe('win');
    expect(roomOf(s)).toBe(ROOM - 4);
    const left = stoneOf(s).filter((l) => !l.off).map((l) => l.text);
    expect(left).toContain('119番も かけた');
    expect(left).not.toContain('川に入り 子どもを助けた');
  });
  it('has an answer left for every praise nobody used', () => {
    const s = run('kichin', 'mono');
    expect(unsaidOf(s).map((u) => u.id)).toEqual(HOMES.map((h) => h.id).filter((id) => id !== 'kichin' && id !== 'mono'));
    // he does not say that the till runs fast to somebody who heard that it never does
    expect(unsaidOf(s).find((u) => u.id === 'reji')!.say).not.toContain('進む');
  });
  it('ends wherever one goes: never stuck, never more lines than there is room for, and blind pressing loses', () => {
    const memo = new Map<string, number>();
    /** How often somebody who presses anything that changes something wins. */
    const luck = (s: State): number => {
      if (s.end) return s.end === 'win' ? 1 : 0;
      const key = JSON.stringify([[...s.fallen].sort(), [...s.homes].sort(), [...s.fled].sort()]);
      const known = memo.get(key);
      if (known !== undefined) return known;
      expect(wayOf(s)).toBeTruthy();
      expect(roomOf(s)).toBeGreaterThanOrEqual(0);
      const next: State[] = roomOf(s) ? HOMES.filter((h) => !s.homes.includes(h.id)).map((h) => praise(s, h.id).state) : [];
      for (const a of saysOf(s)) for (const b of papersOf(s)) if (!spentPaper(s, b)) {
        const r = show(s, a, b);
        expect(r.say).toMatch(/\S/);
        if (r.how !== 'plain') next.push(r.state);
        else expect(r.state).toBe(s);
      }
      const p = next.reduce((n, x) => n + luck(x), 0) / next.length;
      memo.set(key, p);
      return p;
    };
    expect(luck(begin())).toBeLessThan(0.12);
    expect(memo.size).toBeGreaterThan(50);
    expect(new Set(KNOCKS.map((k) => k.say))).toEqual(new Set([...START.says, 'ageta']));
  });
});
