import { describe, expect, it } from 'vitest';
import { firstFront, secondFront } from '../src/lib/shinbun/gougai';
import { breakLines, emOf, fitBody, groupsOf, sentences } from '../src/lib/shinbun/tate';

const words = (lines: ReturnType<typeof breakLines>) => lines.map((l) => l.cells.map((c) => c.t).join(''));

describe('upright lines of the picture of a 号外', () => {
  it('turns brackets and ー, moves 、。 and small kana', () => {
    const how = groupsOf('「コー」、っ').map((g) => g[0]!.how);
    expect(how).toEqual(['turn', 'up', 'long', 'turn', 'point', 'small']);
  });

  it('sets two digits side by side and longer numbers one by one', () => {
    expect(groupsOf('42').flat().map((c) => c.t)).toEqual(['42']);
    expect(groupsOf('4000枚').flat().map((c) => c.t).join('')).toBe('４０００枚');
    expect(groupsOf('4000枚')).toHaveLength(1);
    expect(groupsOf('OKです')[0]![0]).toMatchObject({ t: 'OK', how: 'turn' });
  });

  it('never starts a line with 。」っ nor ends one with 「', () => {
    const lines = words(breakLines('ああああ。いい「うう」えっと、ほら', 4, 0));
    for (const l of lines) {
      expect(l).not.toMatch(/^[。、」っ]/);
      expect(l).not.toMatch(/「$/);
    }
    expect(lines.join('')).toBe('ああああ。いい「うう」えっと、ほら');
    for (const l of breakLines('ああああ。いい「うう」えっと、ほら', 4)) expect(emOf(l.cells) + l.indent).toBeLessThanOrEqual(4);
  });

  it('cuts sentences, never inside what was said', () => {
    expect(sentences('「やった。」と言った。次。')).toEqual(['「やった。」と言った。', '次。']);
  });

  it('leaves out whole sentences when the place is too small', () => {
    const told = ['あいうえおかきくけこ。さしすせそたちつてと。', 'なにぬねのはひふへほ。'];
    const body = fitBody(told, 150, 300, [30]);
    expect(words(body.lines).join('')).toBe('あいうえおかきくけこ。');
    expect(body.lines.length).toBeLessThanOrEqual(body.rows * Math.floor(150 / (30 * 1.75)));
    expect(fitBody(told, 900, 500, [34, 30]).size).toBe(34);
  });

  it('tells the whole story of every 号外 in the room the picture has', () => {
    const what = '冷蔵庫の前で何を出すか忘れて三回戻った';
    for (let place = 0; place < 6; place++)
      for (let seen = 0; seen < 4; seen++)
        for (let mood = 0; mood < 4; mood++)
          for (const make of [firstFront, secondFront]) {
            const { body } = make({ what, place, seen, mood, at: Date.parse('2026-12-28T12:34:00+09:00') });
            expect(words(fitBody(body, 1008, 454, [34, 32, 30, 29, 28, 27, 26, 25, 24, 22]).lines).join('').length).toBeGreaterThanOrEqual(body.join('').length - 6);
          }
  });
});
