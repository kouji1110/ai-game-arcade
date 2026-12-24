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
const page = readFileSync('public/play/jubako-zume/game.js', 'utf8');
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
    expect(look([4, 3], [5, 0])).toEqual({ left: 2, name: '順', pts: 60 });
    expect(look([4, 3], [5, 3])).toEqual({ left: 2, name: '彩りの順', pts: 150 });
    expect(look([4, 3], [9, 3])).toEqual({ left: 2, name: '三つぞろい', pts: 50 });
    expect(look([4, 3], [4, 0])).toEqual({ left: 2, name: '四つぞろい', pts: 160 });
    expect(look([1, 3], [9, 0], [5, 0])).toEqual({ left: 1, name: 'ひと組', pts: 10 });
    expect(look([1, 3])).toEqual({ left: 3, name: '', pts: 0 });
  });

  it('does not promise a card that is already lying in another row', () => {
    const own = [1, 2, 3].map((s) => ({ n: 7, s }));
    expect(nerai(own, deck.filter((c) => c.n !== 7), judge)).toEqual({ left: 1, name: '三つぞろい', pts: 50 });
  });

  it('says plainly what a full row is worth', () => {
    expect(look([1, 0], [3, 0], [5, 1], [7, 1])).toEqual({ left: 0, name: 'そろわず', pts: 0 });
    expect(look([1, 0], [3, 1], [5, 2], [7, 3])).toEqual({ left: 0, name: 'そろわず', pts: 0 });
  });
});

describe('そろった列が、札の上で光る（はじめての人の3枚）', () => {
  type Pair = [number, number];
  const lead = new Function('window', `${readFileSync('public/play/jubako-zume/lead.js', 'utf8')}\nreturn { counted: jubakoCounted, say: jubakoSay, first: JUBAKO_FIRST };`)({}) as {
    counted: (c: Card[], r: Hand, num: string[], suits: { kanji: string }[]) => { cells: number[]; by: string };
    say: (c: Card[], r: Hand, num: string[], suits: { kanji: string }[]) => string[];
    first: { board: (Pair | null)[]; deck: Pair[] };
  };
  const num = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const suits = ['紅', '金', '黒', '緑'].map((kanji) => ({ kanji }));
  const row = (...cards: Pair[]) => cards.map(([n, s]) => ({ n, s }));
  const tell = (...cards: Pair[]) => {
    const c = row(...cards);
    return { ...lead.counted(c, judge(c), num, suits), say: lead.say(c, judge(c), num, suits) };
  };

  it('rings only the cards that count, and says why in one line', () => {
    // The table of hands was read by nobody; now the cards themselves show what matched (2026-12-24).
    expect(tell([5, 0], [8, 1], [5, 2], [2, 0])).toMatchObject({ cells: [0, 2], by: 'n', say: ['五が2枚＝ひと組 10点'] });
    expect(tell([6, 0], [3, 1], [5, 3], [4, 2])).toMatchObject({ cells: [1, 3, 2, 0], by: 'n', say: ['三四五六＝順 60点', '4枚とも色ちがいで +10点'] });
    expect(tell([2, 0], [7, 0], [4, 0], [9, 0])).toMatchObject({ cells: [0, 1, 2, 3], by: 's', say: ['紅が4枚＝同じ色 20点'] });
    expect(tell([3, 1], [4, 1], [6, 1], [5, 1])).toMatchObject({ by: 'ns', say: ['金で三四五六＝彩りの順 150点'] });
    expect(tell([3, 1], [8, 1], [3, 2], [8, 3]).say).toEqual(['三と八が2枚ずつ＝二つぞろい×2 35点']);
    expect(tell([7, 0], [7, 1], [7, 2], [7, 3]).say[0]).toBe('七が4枚＝四つぞろい 160点');
    expect(tell([1, 0], [3, 1], [5, 2], [7, 3])).toMatchObject({ cells: [], say: ['そろわず 0点'] });
    expect(tell([1, 0], [3, 0], [5, 1], [7, 1])).toMatchObject({ cells: [], say: ['そろわず 0点'] });
  });

  it('shows three different hands in the three first cards, whichever five goes where', () => {
    const { board, deck: hand } = lead.first;
    const used = [...board.filter((c): c is Pair => !!c), ...hand];
    expect(new Set(used.map(String)).size).toBe(16);
    const empty = board.flatMap((c, i) => (c ? [] : [i]));
    expect(empty).toEqual([3, 7, 11]);
    for (const [a, b] of [[1, 2], [2, 1]] as [number, number][]) {
      const put = board.slice();
      put[3] = hand[0]!;
      put[7] = hand[a]!;
      put[11] = hand[b]!;
      const hands = [0, 4, 8].map((r) => judge(row(...(put.slice(r, r + 4) as Pair[]))).name);
      expect(hands).toEqual(['同じ色', '順', '三つぞろい']);
      expect(judge(row(...([3, 7, 11, 15].map((i) => put[i]) as Pair[])))).toMatchObject({ name: 'ひと組', bonus: 10 });
    }
  });
});

describe('考える人が、色で分けるだけの人に勝つ（2026-12-24 の点のつけ方）', () => {
  const lines = [0, 1, 2, 3].flatMap((i) => [[0, 1, 2, 3].map((c) => i * 4 + c), [0, 1, 2, 3].map((r) => r * 4 + i)]).sort((a, b) => a[1]! - a[0]! - (b[1]! - b[0]!) || a[0]! - b[0]!);
  const ai = new Function(`${readFileSync('public/play/jubako-zume/ai.js', 'utf8')}\nreturn jubakoAi;`)() as (deck: Card[], lines: number[][], judge: (c: Card[]) => Hand) => { board: Card[]; total: number };
  const shuffled = (seed: number) => {
    let x = seed * 7919 + 1;
    const d = deck.slice();
    for (let i = d.length - 1; i > 0; i--) {
      x = (x * 48271) % 2147483647;
      const j = x % (i + 1);
      [d[i], d[j]] = [d[j]!, d[i]!];
    }
    return d;
  };
  /** One column a colour, whatever the number; what does not fit goes into the first empty place. */
  const byColour = (cards: Card[]) => {
    const board: (Card | null)[] = Array(16).fill(null);
    for (const c of cards.slice(0, 16)) {
      const own = board.findIndex((b, i) => !b && i % 4 === c.s);
      board[own >= 0 ? own : board.indexOf(null)] = c;
    }
    return lines.reduce((s, l) => s + judge(l.map((i) => board[i]!)).total, 0);
  };
  const middle = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!;

  it('keeps the colour sorter below まずまず and the AI, who sees no more than the player, well above', () => {
    const decks = Array.from({ length: 40 }, (_, i) => shuffled(i + 1));
    const played = decks.map((d) => ai(d, lines, judge));
    expect(played.every((p) => new Set(p.board).size === 16)).toBe(true);
    expect(middle(decks.map(byColour))).toBeLessThan(130);
    expect(middle(played.map((p) => p.total))).toBeGreaterThan(180);
  });
});
