import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { furiganaText } from '../src/lib/furigana';
import { ketsuatsuText } from '../src/lib/ketsuatsu';
import { FIRST_READS, OPENINGS, columnPieces, inkOn, openingOf, standOrder } from '../src/lib/openings';

const dir = 'src/content/stories/';
const bodyOf = (id: string) => readFileSync(`${dir}${id}.md`, 'utf8').split('---').slice(2).join('---').replace(/<[^>]+>|\*\*|^Q\. |^A\. /gm, '');

describe('立ち読み', () => {
  it('shows every published book once, the serials by their first episode', () => {
    const books = readdirSync(dir)
      .map((f) => f.slice(0, -3))
      .filter((id) => !/-(0[2-9]|[1-9]\d)$/.test(id) && !/^draft: true/m.test(readFileSync(`${dir}${id}.md`, 'utf8')));
    expect(OPENINGS.map((o) => o.id).sort()).toEqual(books.sort());
  });
  it('quotes the story itself, from its first pages, in order', () => {
    for (const { id, lines } of OPENINGS) {
      expect(lines.join('').length, id).toBeLessThanOrEqual(72);
      const body = ketsuatsuText(furiganaText(bodyOf(id)));
      if (!body.trim()) continue; // a story in pictures only
      let from = 0;
      for (const line of lines) {
        const at = body.indexOf(line, from);
        expect(at, `${id}: ${line}`).toBeGreaterThanOrEqual(0);
        expect(at, `${id}: ${line}`).toBeLessThan(700);
        from = at + line.length;
      }
    }
  });
  it('takes the next book every day and begins again', () => {
    expect(openingOf('2026-12-24')).toBe(0);
    expect(openingOf('2026-12-25')).toBe(1);
    expect(openingOf('2026-12-23')).toBe(OPENINGS.length - 1);
    expect(new Set(OPENINGS.map((_, i) => openingOf(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)))).size).toBe(OPENINGS.length);
  });
  it('puts the three first reads in front until they are read, and loses no book', () => {
    for (const { id, why } of FIRST_READS) {
      expect(OPENINGS.some((o) => o.id === id), id).toBe(true);
      expect(why.length, id).toBeLessThanOrEqual(30);
    }
    const day = OPENINGS[openingOf('2026-12-28')]!.id;
    expect(standOrder('2026-12-28').slice(0, 4)).toEqual([...FIRST_READS.map((f) => f.id), day]);
    expect(standOrder('2026-12-28', ['tokuni-nashi'])[0]).toBe(FIRST_READS[1].id);
    expect(standOrder('2026-12-28', FIRST_READS.map((f) => f.id))[0]).toBe(day);
    expect(standOrder('2026-12-28').toSorted()).toEqual(OPENINGS.map((o) => o.id).toSorted());
  });
  it('chooses the letters that stand out', () => {
    expect(inkOn('#121212')).toBe('light');
    expect(inkOn('#f6d212')).toBe('dark');
  });

  it('turns no upright line so that a letter or two stands alone', () => {
    for (const line of OPENINGS.flatMap((o) => o.lines)) {
      const pieces = columnPieces(line);
      expect(pieces.join('')).toBe(line);
      if (pieces.length < 2) continue;
      // 「はい、」 may: it is a pause of its own.
      for (const piece of pieces.filter((x) => !x.endsWith('、'))) expect(piece.replace(/[\s、。？！「」]/g, '').length, `${piece} in ${line}`).toBeGreaterThan(2);
    }
    expect(columnPieces('うちの寺の除夜の鐘には数える係がいる。').at(-1)).toBe('係がいる。');
    // Nor may a piece longer than the column spill its last letter or its 」.
    for (const line of OPENINGS.flatMap((o) => o.lines)) for (const piece of columnPieces(line)) expect(piece.replace(/[、。]$/, '').length, piece).toBeLessThanOrEqual(12);
  });
});
