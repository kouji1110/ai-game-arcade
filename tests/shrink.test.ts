import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clampReading, linesAt, parseShrink } from '../src/lib/shrink';

describe('a story that loses a line at every reading', () => {
  const gone = [3, 1];
  it('starts whole, loses one line a time, and keeps the last', () => {
    expect(linesAt(gone, 1)).toEqual([1, 2, 3]);
    expect(linesAt(gone, 2)).toEqual([1, 2]);
    expect(linesAt(gone, 3)).toEqual([2]);
    expect(linesAt(gone, 9)).toEqual([2]);
    expect(clampReading(gone, 0)).toBe(1);
    expect(clampReading(gone, NaN)).toBe(1);
  });

  it('reads only sound notes from the browser', () => {
    expect(parseShrink('{"a":3,"b":"4","c":0,"d":1.5}')).toEqual({ a: 3 });
    for (const bad of [null, '', '[]', 'null', '{']) expect(parseShrink(bad)).toEqual({});
  });

  it('has as many paragraphs in the file as the order names, and ends by greeting the reader', () => {
    const dir = 'src/content/stories/';
    const files = readdirSync(dir).filter((f) => /\nshrink:/.test(readFileSync(dir + f, 'utf8')));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const text = readFileSync(dir + f, 'utf8');
      const order = [...text.match(/gone: \[([^\]]+)\]/)![1]!.matchAll(/\d+/g)].map((m) => Number(m[0]));
      const lines = text.replace(/^---\n[\s\S]*?\n---\n/, '').trim().split(/\n\s*\n/);
      expect(lines, f).toHaveLength(order.length + 1);
      const last = linesAt(order, lines.length);
      expect(last).toHaveLength(1);
      if (f.startsWith('yomu-tabi')) expect(lines[last[0]! - 1]).toBe('「おかえり」');
    }
  });
});
