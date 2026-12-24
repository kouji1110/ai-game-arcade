import { describe, expect, it } from 'vitest';
import {
  PRESETS,
  actuals,
  clockText,
  deadlineFor,
  isPractice,
  observation,
  parseMins,
  progress,
  readRun,
  remember,
  schedule,
  usual,
  type Run,
} from '../src/lib/gyakusan';

const MIN = 60_000;
const at = (d: number, h: number, m: number) => new Date(2026, 11, d, h, m).getTime();

describe('counting backwards', () => {
  it('gives the start of each step', () => {
    const starts = schedule(9 * 60 + 30, PRESETS.go.steps);
    expect(clockText(starts[0]!)).toEqual({ day: '', time: '7:44' });
    expect(clockText(starts.at(-1)!).time).toBe('9:20');
  });
  it('crosses midnight into the day before', () => {
    const [start] = schedule(20, [{ name: 'a', mins: 40 }]);
    expect(clockText(start!)).toEqual({ day: '前の日の', time: '23:40' });
  });
});

describe('the live run', () => {
  const run: Run = {
    preset: 'go',
    steps: [
      { name: '身じたく', mins: 25 },
      { name: '電車', mins: 30 },
    ],
    startedAt: at(23, 8, 0),
    deadline: at(23, 9, 0),
    stamps: [],
  };

  it('takes today when a little late, and tomorrow after midnight', () => {
    expect(deadlineFor(at(23, 10, 40), 10 * 60 + 30, 100)).toBe(at(23, 10, 30));
    expect(deadlineFor(at(23, 23, 50), 30, 20)).toBe(at(24, 0, 30));
    expect(deadlineFor(at(23, 20, 0), 9 * 60, 60)).toBe(at(24, 9, 0));
  });

  it('says how late you are from the wall clock', () => {
    // 8分すぎ: いま 8:33、電車の30分を足して 9:03
    expect(progress(run, at(23, 8, 33))).toMatchObject({ index: 0, leftMs: -8 * MIN, lateMin: 3 });
    expect(progress({ ...run, stamps: [at(23, 8, 20)] }, at(23, 8, 25))).toMatchObject({ index: 1, leftMs: 25 * MIN, lateMin: -10 });
  });

  it('remembers the last five, uses the median, and ignores mistaps', () => {
    const done = { ...run, stamps: [at(23, 8, 34), at(23, 8, 34) + 5000] };
    const list = actuals(done);
    expect(list.map((a) => [a.actual, a.counted])).toEqual([[34, true], [0, false]]);
    expect(observation(list)).toBe('「身じたく」は、思ったより9分長い人です');
    let history = { 身じたく: [90, 30, 31, 32, 33] };
    history = remember(history, list) as typeof history;
    expect(history.身じたく).toEqual([30, 31, 32, 33, 34]);
    expect(usual(history, ' 身じたく ')).toBe(32);
    expect(usual(history, '電車')).toBeNull();
    expect(usual(history, 'constructor')).toBeNull();
  });

  it('survives a reload but drops a run left for more than a day', () => {
    const saved = JSON.parse(JSON.stringify(run));
    expect(readRun(saved, at(23, 9, 0))).toMatchObject(run);
    expect(readRun(saved, at(25, 9, 0))).toBeNull();
    expect(readRun({ steps: 'x' }, 0)).toBeNull();
  });
});

describe('parseMins', () => {
  it('reads digits, full-width ones and a trailing 分', () => {
    expect(parseMins('15')).toBe(15);
    expect(parseMins('１５分')).toBe(15);
    expect(parseMins('0')).toBe(0);
  });

  it('says it cannot read anything else, instead of 0', () => {
    for (const text of ['abc', '', '1a', '-5', '分']) expect(parseMins(text)).toBeNull();
  });

  it('takes a start long before the time as practice', () => {
    const run = { preset: 'go' as const, steps: [{ name: 'a', mins: 30 }], startedAt: 0, stamps: [] };
    expect([3, 4].map((h) => isPractice({ ...run, deadline: h * 3_600_000 }))).toEqual([false, true]);
  });
});
