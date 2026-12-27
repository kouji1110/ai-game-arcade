import { describe, expect, it } from 'vitest';
import { fitLines, wrapLines } from '../src/lib/soudan-picture';
import { MAX_TROUBLE, SAMPLES } from '../src/lib/soudan-you';

// Every letter as wide as the type is high.
const at = (size: number) => (text: string) => [...text].length * size;

describe('the lines of the picture of a talk', () => {
  it('turns between phrases, not in a word', () => {
    const { lines, cut } = wrapLines('部屋がかたづかない', 7, at(1));
    expect(lines).toEqual(['部屋が', 'かたづかない']);
    expect(cut).toBe(false);
  });

  it('keeps every line inside the width and never leaves one letter alone', () => {
    for (const text of [...SAMPLES, 'あ'.repeat(MAX_TROUBLE), '2027年の年賀状を31日の23時にまだ1枚も書いていない'.slice(0, MAX_TROUBLE)]) {
      for (let width = 4; width <= 14; width++) {
        const { lines } = wrapLines(text, width, at(1));
        expect(lines.join('').replace(/\s/g, ''), text).toBe(text.replace(/\s/g, ''));
        for (const line of lines) {
          expect([...line].length, `${text} ${width}: ${line}`).toBeGreaterThan(1);
          expect([...line].length, `${text} ${width}: ${line}`).toBeLessThanOrEqual(width);
          expect(line).not.toMatch(/^[、。っゃゅょー」』）]/);
        }
      }
    }
  });

  it('takes the largest type at which the words fit', () => {
    expect(fitLines('ねむい朝', [100, 80, 60], 400, 3, at).size).toBe(100);
    const long = fitLines('ねむいのに、ねむれない', [100, 80, 60], 400, 2, at);
    expect(long.size).toBe(60);
    expect(long.lines.length).toBeLessThanOrEqual(2);
  });
});
