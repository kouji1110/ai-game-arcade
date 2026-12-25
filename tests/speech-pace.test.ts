import { describe, expect, it } from 'vitest';
import {
  SPEEDS,
  buildTimeline,
  charCount,
  clock,
  compareTarget,
  cutIndex,
  estimateSeconds,
  formatDuration,
  markPositions,
  snapIndex,
  readCount,
} from '../src/lib/speech-pace';

describe('charCount', () => {
  it('ignores spaces and line breaks', () => {
    expect(charCount('あ い\nう　え\n\n')).toBe(4);
    expect(charCount('')).toBe(0);
  });
});

describe('estimateSeconds', () => {
  it('is zero for empty text', () => {
    expect(estimateSeconds('', 300)).toBe(0);
  });

  it('reads plain characters at the given speed', () => {
    // 300字/分 = 0.2秒/字
    expect(estimateSeconds('あ'.repeat(300), 300)).toBeCloseTo(60);
    expect(estimateSeconds('あ'.repeat(250), 250)).toBeCloseTo(60);
  });

  it('adds pauses for punctuation and line breaks', () => {
    expect(estimateSeconds('あ、', 300)).toBeCloseTo(0.2 + 0.2 + 0.3);
    expect(estimateSeconds('あ。', 300)).toBeCloseTo(0.2 + 0.2 + 0.7);
    expect(estimateSeconds('あ！', 300)).toBeCloseTo(0.2 + 0.2 + 0.7);
    expect(estimateSeconds('あ\nい', 300)).toBeCloseTo(0.4 + 0.5);
  });

  it('counts a blank line as one second in all', () => {
    expect(estimateSeconds('あ\n\nい', 300)).toBeCloseTo(0.4 + 1.0);
  });

  it('is slower for the slow speed and faster for the fast one', () => {
    const t = 'あいうえお、かきくけこ。';
    expect(estimateSeconds(t, 250)).toBeGreaterThan(estimateSeconds(t, 300));
    expect(estimateSeconds(t, 350)).toBeLessThan(estimateSeconds(t, 300));
    expect(SPEEDS.rapid.cpm).toBeGreaterThan(SPEEDS.fast.cpm);
    expect(SPEEDS.fast.cpm).toBeGreaterThanOrEqual(400);
  });
});

describe('buildTimeline', () => {
  it('gives each character a start time; spaces share the next start', () => {
    const tl = buildTimeline('あ い', 300);
    expect(tl.at).toHaveLength(3);
    expect(tl.at[0]).toBe(0);
    expect(tl.at[1]).toBeCloseTo(0.2);
    expect(tl.at[2]).toBeCloseTo(0.2);
    expect(tl.total).toBeCloseTo(0.4);
  });

  it('starts after a pause once the punctuation is read', () => {
    const tl = buildTimeline('あ。い', 300);
    expect(tl.at[2]).toBeCloseTo(0.4 + 0.7);
  });
});

describe('formatDuration and clock', () => {
  it('formats seconds in plain Japanese', () => {
    expect(formatDuration(0)).toBe('0秒');
    expect(formatDuration(45)).toBe('45秒');
    expect(formatDuration(72)).toBe('1分12秒');
    expect(formatDuration(120)).toBe('2分');
    expect(formatDuration(59.6)).toBe('1分');
    expect(formatDuration(-3)).toBe('0秒');
  });

  it('formats a clock', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(75.9)).toBe('1:15');
  });
});

describe('markPositions', () => {
  const tl = buildTimeline('あ'.repeat(300), 300); // 60秒
  it('puts a mark before the first character at or after each 30s', () => {
    const marks = markPositions(tl);
    expect(marks).toEqual([{ seconds: 30, index: 150 }]);
  });

  it('adds no mark at or past the end', () => {
    expect(markPositions(buildTimeline('あ'.repeat(100), 300))).toEqual([]);
  });

  it('uses a wider step for long scripts', () => {
    const long = buildTimeline('あ'.repeat(3600), 300); // 12分
    const marks = markPositions(long);
    expect(marks[0].seconds).toBe(60);
    expect(marks).toHaveLength(11);
  });
});

describe('cutIndex', () => {
  const tl = buildTimeline('あ'.repeat(300), 300);
  it('finds where the target time runs out', () => {
    expect(cutIndex(tl, 30)).toBe(150);
  });
  it('is undefined when the script fits or no target is set', () => {
    expect(cutIndex(tl, 60)).toBeUndefined();
    expect(cutIndex(tl, 90)).toBeUndefined();
    expect(cutIndex(tl, 0)).toBeUndefined();
  });
});

describe('compareTarget', () => {
  it('says how much more can be written', () => {
    expect(compareTarget(42, 60)).toEqual({ kind: 'under', message: 'あと18秒ぶん話せます' });
  });
  it('says how much is over', () => {
    expect(compareTarget(84, 60)).toEqual({ kind: 'over', message: '持ち時間より24秒長いです' });
  });
  it('says when it matches', () => {
    expect(compareTarget(60.2, 60).kind).toBe('even');
  });
});

describe('readCount', () => {
  const tl = buildTimeline('あいうえお', 300); // 0, .2, .4, .6, .8
  it('counts the characters started by a given time', () => {
    expect(readCount(tl, -1)).toBe(0);
    expect(readCount(tl, 0)).toBe(1);
    expect(readCount(tl, 0.45)).toBe(3);
    expect(readCount(tl, 99)).toBe(5);
  });
});

describe('snapIndex', () => {
  it('moves a mark out of the middle of a word to the nearest break', () => {
    const text = '助けてくれる人でした。次の日';
    // 「けてくれ|る人」の位置（5）から、「。」のうしろ（11）か、かな→漢字の所へ
    expect(snapIndex(text, 5)).toBe(11);
    expect(snapIndex('あいうえお漢字かきくけこさしすせそ', 3)).toBe(5);
  });

  it('keeps the index when no break is near', () => {
    expect(snapIndex('あ'.repeat(40), 20)).toBe(20);
  });
});
