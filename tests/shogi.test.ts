import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mayGo, parseShogi, shogiText, startBoard } from '../src/lib/shogi';
import { SAID, fatherEntry, itteRow, motherEntry, newYear, parseKept, tookWords, turnsOf, untilTurn } from '../src/lib/shogi-itte';

const body = readFileSync('src/content/stories/shogatsu-ni-itte.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
const years = parseShogi(body);

describe('正月に1手だけ', () => {
  it('has a New Year for every year, with the age of the son', () => {
    years.forEach((y, i) => {
      expect(y.year).toBe(`${1998 + i}年`);
      if (i < 29) expect(y.who).toBe(`航 ${10 + i}歳`);
    });
    expect(years).toHaveLength(30);
  });
  it('lets the two of them move in turn, and nobody move in the years they do not', () => {
    const moves = years.map((y) => y.move).filter(Boolean);
    moves.forEach((m, i) => expect(m[0], m).toBe(i % 2 ? '△' : '▲'));
    expect(moves).toHaveLength(26);
    expect(years.filter((y) => !y.move).map((y) => y.year)).toEqual(['2007年', '2009年', '2026年', '2027年']);
  });
  it('has one piece that moved without a move, a year in which the board was cleaned', () => {
    const slip = years.filter((y) => y.step?.slipped);
    expect(slip.map((y) => y.year)).toEqual(['2009年']);
    // The silver stands on 5七 only because of it, and goes forward from there.
    expect(years.find((y) => y.year === '2024年')!.step).toMatchObject({ id: slip[0]!.step!.id, from: [5, 7], slipped: false });
  });
  it('sets up the board and refuses what no piece can do', () => {
    const board = startBoard();
    expect(board).toHaveLength(40);
    expect(new Set(board.map((p) => `${p.file}${p.rank}`)).size).toBe(40);
    const bishop = board.find((p) => p.kind === '角' && p.side === 'sente')!;
    expect([bishop.file, bishop.rank]).toEqual([8, 8]);
    expect(mayGo(bishop, [6, 6], board)).toBe(false);
    for (const bad of ['7775歩', '7776銀', '2832飛']) expect(() => parseShogi(`## 1998年　航 10歳\n\n指し手: ${bad}`)).toThrow();
    expect(() => parseShogi('きょうは晴れた。')).toThrow();
  });
  it('leaves the words without the marks', () => {
    expect(shogiText('## 2009年　航 21歳\n\nずれ: 4857銀\n\n大掃除をした。').replace(/\s+/g, ' ')).toBe('2009年 航 21歳 大掃除をした。');
  });
});

describe('母のかわりに1手', () => {
  const board = startBoard();
  for (const y of years) if (y.step) [board[y.step.id]!.file, board[y.step.id]!.rank] = y.step.to;
  const jan = (year: number, day = 1) => newYear(year) + (day - 1) * 86_400_000;

  it('has words for every move she can make, and for no other', () => {
    expect(turnsOf(board).toSorted()).toEqual(Object.keys(SAID).toSorted());
  });
  it('lets the father answer each of them a New Year later, by a move he may make', () => {
    for (const move of turnsOf(board)) {
      const kept = { since: jan(2026, 364), at: jan(2027, 3), move };
      const after = board.map((p) => (`${p.file}${p.rank}` === move.slice(0, 2) ? { ...p, file: Number(move[2]), rank: Number(move[3]) } : p));
      expect(fatherEntry(kept, jan(2028) - 1)).toBeUndefined();
      const his = fatherEntry(kept, jan(2028))!;
      const [f1, r1, f2, r2] = [...his.move].map(Number);
      const pawn = after.find((p) => p.file === f1 && p.rank === r1)!;
      expect(pawn, move).toMatchObject({ side: 'gote', kind: '歩' });
      expect(f2 === f1 && r2 === r1! + 1).toBe(true);
      // He takes whatever stands before one of his pawns, and says so only then.
      const taken = after.find((p) => p.file === f2 && p.rank === r2);
      const offered = after.some((p) => p.side === 'sente' && after.some((q) => q.side === 'gote' && q.kind === '歩' && q.file === p.file && q.rank === p.rank - 1));
      expect(!!taken, move).toBe(offered);
      expect(his.words.join('').includes('取')).toBe(offered);
    }
  });
  it('counts how long she thought from the day the end was read', () => {
    const e = motherEntry('歩', { since: jan(2027) - 2 * 86_400_000, at: jan(2027), move: '5655' });
    expect(e).toMatchObject({ head: '2027年1月1日', who: '記録 文 9歳', took: '2日', name: '▲5五歩' });
    expect(e.words.join('')).toContain('22年かかった');
    expect([tookWords(400), tookWords(61_000), tookWords(7_300_000)]).toEqual(['1秒', '1分', '2時間']);
  });
  it('opens with the New Year and calls the reader back twice', () => {
    expect(untilTurn(jan(2027) - 28 * 3_600_000)).toBe('あと1日と4時間');
    expect([untilTurn(jan(2027) - 60_000), untilTurn(jan(2027))]).toEqual(['あと1分', undefined]);
    const waiting = JSON.stringify({ since: 5 });
    expect(itteRow(waiting, jan(2027) - 1, [])).toBeUndefined();
    expect(itteRow(waiting, jan(2027), [])?.line).toBe('母の番になりました');
    const moved = JSON.stringify({ since: 5, at: jan(2027, 3), move: '4657' });
    expect(itteRow(moved, jan(2027, 9), [])).toBeUndefined();
    const row = itteRow(moved, jan(2028), [])!;
    expect(row.line).toBe('父が指しました');
    expect(itteRow(moved, jan(2028), [row.told!])).toBeUndefined();
    for (const bad of [null, '{', '{}', '[]']) expect(parseKept(bad)).toBeUndefined();
    expect(parseKept('{"since":5,"at":6,"move":"1111"}')).toEqual({ since: 5 });
  });
});
