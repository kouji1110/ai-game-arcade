/** 校庭の雪合戦: what the button under 「投げる」 says, so that nobody throws at somebody out of reach without knowing why. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Say {
  sub: string;
  say: string;
}
const { yukiThrow, yukiMove } = new Function(`${readFileSync('public/play/kotei-yukigassen/why.js', 'utf8')}\nreturn { yukiThrow, yukiMove };`)() as {
  yukiThrow: (o: { ammo: number; reach: number; near: number; walls: number }) => Say;
  yukiMove: (hit: boolean, risk: boolean) => string;
};

describe('投げる', () => {
  it('names who can be hit, or why nobody can', () => {
    expect(yukiThrow({ ammo: 3, reach: 2, near: 2, walls: 0 }).sub).toBe('相手2人に当たる');
    expect(yukiThrow({ ammo: 0, reach: 0, near: 1, walls: 0 }).sub).toBe('雪玉がない');
    expect(yukiThrow({ ammo: 1, reach: 0, near: 0, walls: 0 })).toEqual({ sub: '相手が遠い', say: '相手が遠い。雪玉は4マスまで' });
    expect(yukiThrow({ ammo: 1, reach: 0, near: 1, walls: 0 }).say).toContain('かげ');
    // The button used to be white whenever a wall could be hit, and said nothing about the people (2026-12-24).
    expect(yukiThrow({ ammo: 1, reach: 0, near: 0, walls: 2 }).sub).toBe('相手が遠い・壁だけ');
    expect(yukiThrow({ ammo: 1, reach: 0, near: 1, walls: 2 }).sub).toBe('相手はかげ・壁だけ');
  });

  it('keeps to one line of the button and of the yellow strip', () => {
    for (const ammo of [0, 1]) for (const reach of [0, 1]) for (const near of [0, 1]) for (const walls of [0, 1]) {
      const { sub, say } = yukiThrow({ ammo, reach, near, walls });
      expect(sub.length).toBeLessThanOrEqual(10);
      expect(say.length).toBeLessThanOrEqual(22);
    }
    for (const hit of [true, false]) for (const risk of [true, false]) expect(yukiMove(hit, risk).length).toBeLessThanOrEqual(26);
    expect(yukiMove(false, false)).toContain('まだ遠い');
    expect(yukiMove(true, false)).toContain('黄色');
  });
});
