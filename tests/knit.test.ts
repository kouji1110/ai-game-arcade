import { describe, expect, it } from 'vitest';
import { CHART, MODELS, chartRows, decodeKnit, encodeKnit, linesOf, modelChart } from '../src/lib/knit';

const chart = (...rows: string[]) => Array.from({ length: CHART.rows }, (_, y) => (rows[y] ?? '').padEnd(CHART.cols, '.')).join('');

describe('words for the wool', () => {
  it('breaks lines where the writer did, and long ones in the middle', () => {
    expect(linesOf('おかあさん\nいつも\nありがとう')).toEqual(['おかあさん', 'いつも', 'ありがとう']);
    expect(linesOf('お誕生日おめでとう')).toEqual(['お誕生日', 'おめでとう']);
    expect(linesOf('さんじゅう　に')).toEqual(['さんじゅう', 'に']);
    expect(linesOf('HAPPY 2027')).toEqual(['HAPPY', '2027']);
    expect(linesOf('いつもありがとう')).toEqual(['いつも', 'ありがとう']);
    expect(linesOf('  \n ')).toEqual([]);
    expect(linesOf('ねこ🐈だ2027')).toEqual(['ねこだ2027']);
  });
  it('refuses more than three lines', () => {
    expect(linesOf('一\n二\n三\n四')).toBeNull();
    expect(linesOf('あ'.repeat(16))).toBeNull();
    expect(linesOf('あ'.repeat(15))).toHaveLength(3);
  });
  it('cuts the empty cells round a picture', () => {
    expect(chartRows(chart())).toBeNull();
    expect(chartRows(chart('', '...#.o', '....#'))).toEqual(['#.o', '.#.']);
  });
  it('comes out of the link as it went in', () => {
    for (const k of [{ text: 'おかあさん\nいつも', chart: '' }, { text: '', chart: chart('#o#', '', 'o') }, { text: 'A', chart: chart('', '......#') }]) expect(decodeKnit(encodeKnit(k))).toEqual(k);
    expect(encodeKnit({ text: 'あ', chart: chart() })).toBe(encodeKnit({ text: 'あ', chart: '' }));
  });
  it('has pictures to begin from that fit the cells and go into the link', () => {
    for (const [name, rows] of Object.entries(MODELS)) {
      expect(rows.length, name).toBeLessThanOrEqual(CHART.rows);
      const k = { text: '', chart: modelChart(name) };
      expect(k.chart, name).toHaveLength(CHART.cols * CHART.rows);
      expect(decodeKnit(encodeKnit(k)), name).toEqual(k);
    }
  });
  it('takes nothing that is broken, empty or too long', () => {
    const good = encodeKnit({ text: '', chart: chart('#') });
    for (const bad of ['', 'a', 'b' + good.slice(1), good.slice(0, 20), encodeKnit({ text: '', chart: '' }), encodeKnit({ text: 'あ'.repeat(16), chart: '' }), 'a<script>']) expect(decodeKnit(bad)).toBeNull();
  });
});
