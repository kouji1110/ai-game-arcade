import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMarks } from '../src/lib/pillar';

describe('a story read down a pillar', () => {
  it('takes the marks apart and measures from one to the next', () => {
    expect(parseMarks('## 120.5 母 昭和\n\nあ\n\nい\n\n## 100 穴\n\nう')).toEqual([
      { cm: 120.5, who: '母', when: '昭和', lines: ['あ', 'い'], down: 20.5 },
      { cm: 100, who: '穴', when: '', lines: ['う'], down: 0 },
    ]);
    expect(() => parseMarks('## 100 a\n\n## 101 b')).toThrow();
    expect(() => parseMarks('あ')).toThrow();
  });

  it('120センチまで: the elder brother is named at 118 first, and never above it', () => {
    const marks = parseMarks(readFileSync('src/content/stories/hyakunijuu-made.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
    const says = marks.filter((m) => `${m.who}${m.lines.join('')}`.includes('一也')).map((m) => m.cm);
    expect(says[0]).toBe(118);
    expect(marks.filter((m) => m.cm > 118).map((m) => m.lines.join('')).join('')).not.toMatch(/兄/);
    expect(marks.at(-1)).toMatchObject({ cm: 0, who: '床' });
  });
});
