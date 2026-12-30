import { describe, expect, it } from 'vitest';
import { askOf, readLink } from '../src/lib/saigo/mon';
import { KINDS, firstFree, hide, named, ownSeconds, pairSeconds, pairWords, read, readAt, roundSeconds, roundWords, tidy, write, yearWord } from '../src/lib/saigo/uchi';

describe('うちの数字', () => {
  it('goes through a link and back, and takes nothing else out of one', () => {
    const mine = [{ id: 'a', n: 5 }, { id: 'b', n: 23 }];
    expect(write(mine)).toBe('a5b23');
    expect(read('a5b23')).toEqual(mine);
    expect(read('a0b61z7c3')).toEqual([{ id: 'c', n: 3 }]);
    expect(read('a5a6')).toEqual([{ id: 'a', n: 5 }]);
    for (const bad of ['', '<b>5', 'a5 b6', 'こんにちは', 'a555']) expect(read(bad), bad).toEqual([]);
    expect(tidy('abcdefg'.split('').map((id, i) => ({ id, n: i + 1 })))).toHaveLength(5);
  });

  it('puts two into one second and never a third', () => {
    const three = [{ id: 'a', n: 5 }, { id: 'h', n: 5 }, { id: 'g', n: 5 }];
    expect(tidy(three)).toHaveLength(2);
    expect(ownSeconds(three).get(5)!.say).toBe('うちの家族、5人。うちは5階');
    expect(firstFree(three.slice(0, 2), 5)).toBe(6);
  });

  it('can be read in a second, and draws as many things as it says', () => {
    const thing: Record<string, RegExp> = { b: /stroke="#a9713d"/g, d: /width="60" height="84"/g, e: /#ff9d2e/g, f: /#8ed3e6/g, g: /M-6 13H6/g, i: /rx="11"/g, j: /rx="43" ry="27"/g, n: /M-28-28/g };
    expect(new Set(KINDS.map((k) => k.id)).size).toBe(KINDS.length);
    for (const k of KINDS) {
      for (const n of [1, 2, 13, 37, 60]) {
        expect([...k.say(n)].length, k.say(n)).toBeLessThanOrEqual(15);
        const art = k.art(n);
        expect(art, k.ask).not.toMatch(/undefined|NaN|id="/);
        if (thing[k.id]) expect(art.match(thing[k.id]!), `${k.ask} ${n}`).toHaveLength(n);
      }
    }
  });

  it('puts two people into one minute, each number with whose it is, and brings both back through a link', () => {
    const them = [{ id: 'g', n: 2 }, { id: 'a', n: 4 }, { id: 'h', n: 4 }];
    const me = [{ id: 'g', n: 2 }, { id: 'j', n: 4 }, { id: 'a', n: 5 }];
    const both = pairSeconds(them, me);
    expect([...both.keys()].sort()).toEqual([2, 4, 5]);
    expect(both.get(2)!.say).toBe('ふたりとも、うちのねこ、2匹');
    expect(both.get(4)!.art.match(/友だち/g)).toHaveLength(2);
    expect(both.get(4)!.art.match(/わたし/g)).toHaveLength(1);
    expect(both.get(5)!.say).toBe('わたし「うちの家族、5人」');
    expect(pairWords(them, me)).toBe('ねこの数は、ふたりとも2匹。家族の人数は、友だち4人、わたし5人。');
    expect(readLink(`#m=${hide(them)}&w=${hide(me)}`)).toEqual({ own: them, with: me });
    expect(readLink('#m=zz9&w=<b>')).toEqual({});
  });

  it('goes from hand to hand: up to five people in one minute, told apart by their order', () => {
    const round = [[{ id: 'g', n: 2 }], [{ id: 'g', n: 3 }, { id: 'a', n: 2 }], [{ id: 'g', n: 2 }]];
    expect(readLink(`#g=${round.map(hide).join('.')}`)).toEqual({ round });
    expect(readLink(`#g=${Array(7).fill(hide(round[0]!)).join('.')}`).round).toHaveLength(5);
    expect(readLink('#g=<b>.zz')).toEqual({});
    expect(named(round, 2).map((p) => p.who)).toEqual(['1人め', '2人め', 'わたし']);
    expect(roundSeconds(round, 2).get(2)!.say).toBe('1人め、2人め、わたしが、2');
    expect(roundWords(round, 2)).toBe('ねこの数は、1人め2匹、2人め3匹、わたし2匹。');
    const same = Array(5).fill([{ id: 'j', n: 4 }]);
    expect(roundSeconds(same, -1).get(4)!.say).toBe('みんな、正月のもち、4個');
    expect(roundSeconds(same, -1).get(4)!.art).not.toMatch(/NaN|undefined/);
    expect(roundWords(same, -1)).toBe('もちを食べる数は、全員4個。');
  });
});

it('asks about the year that is over for the whole of January', () => {
  expect(['2026-12-31T23:59:59', '2027-01-01T00:00:00', '2027-01-31T23:59:00', '2027-02-01T00:00:00'].map((t) => yearWord(Date.parse(`${t}+09:00`)))).toEqual(['今年', '去年', '去年', '今年']);
  readAt(Date.parse('2027-01-02T12:00:00+09:00'));
  expect(askOf('c')).toBe('あなたと去年、会えた回数');
  expect(KINDS.find((k) => k.id === 'k')!.say(2)).toBe('去年、2回あやまった');
  readAt(Date.parse('2026-12-30T12:00:00+09:00'));
  expect(askOf('c')).toBe('あなたと今年、会えた回数');
});
