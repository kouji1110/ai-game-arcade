import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { addMark, compareLine, markBefore, markText, parseDayMark, parseMarks, weekCells, type DayMark } from '../src/lib/day-marks';

const pts = (date: string, value: number): DayMark => ({ date, game: 'mannaka-no-ji', value, unit: '点', hints: 0 });
const sec = (date: string, value: number, hints = 0): DayMark => ({ date, game: 'hinata-neko', value, unit: '秒', hints });

describe('きのうの自分とくらべる', () => {
  it('takes only a whole mark out of a message', () => {
    expect(parseDayMark({ day: { date: '2026-12-26', value: 14, unit: '点' } }, 'mannaka-no-ji')).toEqual(pts('2026-12-26', 14));
    for (const day of [undefined, null, { date: '12/26', value: 1, unit: '点' }, { date: '2026-12-26', value: NaN, unit: '点' }, { date: '2026-12-26', value: 1, unit: '匹' }])
      expect(parseDayMark({ day }, 'x')).toBeNull();
    expect(parseDayMark(null, 'x')).toBeNull();
  });

  it('reads back what it wrote and nothing else', () => {
    expect(parseMarks(JSON.stringify([pts('2026-12-26', 14), { date: 'x' }, 3]))).toEqual([pts('2026-12-26', 14)]);
    expect(parseMarks('{')).toEqual([]);
    expect(parseMarks(null)).toEqual([]);
  });

  it('keeps the first result of a day, for each game', () => {
    let list = addMark([], pts('2026-12-27', 9));
    list = addMark(list, pts('2026-12-27', 20));
    list = addMark(list, sec('2026-12-27', 100));
    list = addMark(list, pts('2026-12-26', 14));
    expect(list.map((m) => m.value)).toEqual([14, 9, 100]);
    expect(markBefore(list, 'mannaka-no-ji', '2026-12-27')?.value).toBe(14);
    expect(markBefore(list, 'hinata-neko', '2026-12-27')).toBeUndefined();
  });

  it('says what got better and by how much, and only shows what did not', () => {
    expect(compareLine(pts('2026-12-27', 16), pts('2026-12-26', 14))).toBe('きのうより2点高い');
    expect(compareLine(pts('2026-12-29', 9), pts('2026-12-26', 14))).toBe('12月26日は 14点');
    expect(compareLine(pts('2026-12-27', 14), pts('2026-12-26', 14))).toBe('きのうとぴったり同じ');
    expect(compareLine(pts('2027-01-01', -40), pts('2026-12-31', -120))).toBe('きのうより80点高い');
    expect(compareLine(sec('2026-12-27', 128), sec('2026-12-26', 160))).toBe('きのうより32秒はやい');
    // Faster, but with a hint.
    expect(compareLine(sec('2026-12-27', 60, 1), sec('2026-12-26', 160))).toBe('きのうは 2分40秒');
    expect(markText(sec('2026-12-27', 120, 2))).toBe('2分・ヒント2回');
    expect(markText(pts('2026-12-27', -5))).toBe('−5点');
  });
});

describe('結果といっしょに、きょうの点や時間を送るゲーム', () => {
  it('sends `day` with the result of its daily puzzle', () => {
    for (const slug of ['hinata-neko', 'ichijiya', 'kousui-kakuritsu', 'mannaka-no-ji', 'kairanban', 'nagashi-somen', 'yuki-no-ashiato', 'jubako-zume', 'oshiire']) {
      const dir = join('public/play', slug);
      const source = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
      expect(source, slug).toMatch(/unit: '(点|秒)'/);
    }
  });

  it('lays the last seven days beside each other, the best one marked', () => {
    expect(weekCells([pts('2026-12-26', 14)], 'mannaka-no-ji', '2026-12-26')).toEqual([]);
    const row = weekCells([pts('2026-12-10', 20), pts('2026-12-24', 16), pts('2026-12-26', -14)], 'mannaka-no-ji', '2026-12-26');
    expect(row.map((c) => c.day).join('')).toBe('日月火水木金土');
    expect(row.map((c) => c.text)).toEqual(['', '', '', '', '16', '', '−14']);
    expect(row.map((c) => c.best).indexOf(true)).toBe(4);
    // Quick with hints is not the best.
    const quick = weekCells([sec('2026-12-25', 160), sec('2026-12-26', 65, 1)], 'hinata-neko', '2026-12-26');
    expect(quick.slice(5)).toEqual([{ day: '金', text: '2:40', best: true, today: false }, { day: '土', text: '1:05', best: false, today: true }]);
  });
});
