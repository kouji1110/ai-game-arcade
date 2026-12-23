/** 重箱づめ: what a row can still become, as written beside it. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Card {
  n: number;
  s: number;
}
interface Hand {
  name: string;
  pts: number;
  bonus: number;
  total: number;
}
const page = readFileSync('public/play/jubako-zume/index.html', 'utf8');
const judgeSource = page.slice(page.indexOf('function evalLine'), page.indexOf('const LINES = []'));
const { nerai, judge } = new Function(`${readFileSync('public/play/jubako-zume/nerai.js', 'utf8')}\n${judgeSource}\nreturn { nerai: jubakoNerai, judge: evalLine };`)() as {
  nerai: (cards: Card[], rest: Card[], judge: (c: Card[]) => Hand) => { left: number; name: string; pts: number };
  judge: (c: Card[]) => Hand;
};
const deck: Card[] = [0, 1, 2, 3].flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ n, s })));
const look = (...cards: [number, number][]) => {
  const own = cards.map(([n, s]) => deck.find((c) => c.n === n && c.s === s)!);
  return nerai(own, deck.filter((c) => !own.includes(c)), judge);
};

describe('まだ何になれるか', () => {
  it('names the best hand that is left, with the points of the table', () => {
    expect(look([4, 3], [5, 0])).toEqual({ left: 2, name: '順', pts: 50 });
    expect(look([4, 3], [5, 3])).toEqual({ left: 2, name: '彩りの順', pts: 150 });
    expect(look([4, 3], [9, 3])).toEqual({ left: 2, name: '同じ色', pts: 60 });
    expect(look([4, 3], [4, 0])).toEqual({ left: 2, name: '四つぞろい', pts: 160 });
    expect(look([1, 3], [9, 0], [5, 0])).toEqual({ left: 1, name: 'ひと組', pts: 10 });
    expect(look([1, 3])).toEqual({ left: 3, name: '', pts: 0 });
  });

  it('does not promise a card that is already lying in another row', () => {
    const own = [1, 2, 3].map((s) => ({ n: 7, s }));
    expect(nerai(own, deck.filter((c) => c.n !== 7), judge)).toEqual({ left: 1, name: '三つぞろい', pts: 35 });
  });

  it('says plainly what a full row is worth', () => {
    expect(look([1, 0], [3, 0], [5, 1], [7, 1])).toEqual({ left: 0, name: 'そろわず', pts: 0 });
    expect(look([1, 0], [3, 1], [5, 2], [7, 3])).toEqual({ left: 0, name: '四色', pts: 15 });
  });
});
