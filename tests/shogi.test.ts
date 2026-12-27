import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mayGo, parseShogi, shogiText, startBoard } from '../src/lib/shogi';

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
