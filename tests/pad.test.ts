import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PENS, parsePad } from '../src/lib/pad';

const story = parsePad(readFileSync('src/content/stories/tameshigaki.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));

describe('a story on trial sheets', () => {
  it('takes pen, shaking and words apart', () => {
    expect(parsePad('## 1日\n\n黒6: 佐\n\n青: ~')).toEqual([{ date: '1日', lines: [{ pen: '黒', shake: 6, text: '佐' }, { pen: '青', shake: 0, text: '~' }] }]);
    expect(() => parsePad('黒: a')).toThrow();
    expect(() => parsePad('## 1日\n\n白: a')).toThrow();
  });
  it('試し書き: the black hand gets steadier, but for the lines where something happens to it', () => {
    const black = story.map((s) => s.lines.filter((l) => l.pen.endsWith('黒')).map((l) => l.shake));
    expect(Math.min(...black[0]!)).toBe(6);
    expect(Math.max(...black.at(-1)!)).toBe(1);
    expect(story[5]!.lines.find((l) => l.text === 'そうですか')!.shake).toBe(6);
  });
  it('試し書き: only the shop signs its lines, and each pen has its own hand', () => {
    for (const l of story.flatMap((s) => s.lines)) expect(l.text.endsWith('（店）')).toBe(l.pen === '赤');
    expect(Object.keys(PENS)).toHaveLength(9);
  });
});
