import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDevlog } from '../src/lib/devlog';
import { calibrationNote, checkPromises, dueAbout, nextShift, nextShiftAt, pledgesForVisitors, promiseStats, turnPromises, untilNext, upcomingShift, pledgeKeys, openPledgeKeys, tallyLine, type Pledge } from '../src/lib/promises';
import book from '../src/data/promises.json';

const p = (over: Partial<Pledge>): Pledge => ({
  made: 83,
  due: 84,
  text: '約束',
  forecast: 50,
  result: null,
  settled: null,
  reason: '',
  ...over,
});

describe('the real book', () => {
  it('is in order as of the latest devlog entry', () => {
    const entries = parseDevlog(readFileSync('docs/devlog.md', 'utf8'));
    const last = entries.at(-1)!;
    expect(checkPromises(book as Pledge[], entries.length, `${last.date} ${last.time}`)).toEqual([]);
  });
});

describe('checkPromises', () => {
  it('accepts an open risky promise of the current turn', () => {
    expect(checkPromises([p({})], 83)).toEqual([]);
  });

  it('fails when a due promise has no result, or a result has no reason', () => {
    expect(checkPromises([p({}), p({ made: 84, due: 85 })], 84).join()).toMatch(/結果が書かれていない/);
    const noReason = checkPromises([p({ result: '守った', settled: 84 }), p({ made: 84, due: 85 })], 84);
    expect(noReason.join()).toMatch(/理由/);
  });

  it('ties a promise about a review to the review, not to the number of the run', () => {
    const about = p({ due: 84, review: '2026-12-23', text: '12月23日の朝のレビューで、ほめられる' });
    const later = p({ made: 90, due: 99 });
    expect(checkPromises([about, later], 90, '2026-12-23 03:23')).toEqual([]);
    // The reviewer has to be able to publish on the day itself. Once the day is over, it has to be settled.
    expect(checkPromises([about, later], 90, '2026-12-23 21:23')).toEqual([]);
    expect(checkPromises([about, later], 90, '2026-12-24 00:23').join()).toMatch(/結果が書かれていない/);
    expect(checkPromises([{ ...about, review: undefined }], 83).join()).toMatch(/review/);
  });

  it('requires a risky promise per turn and a promise from the current turn', () => {
    expect(checkPromises([p({ forecast: 90 })], 83).join()).toMatch(/60%以下/);
    expect(checkPromises([p({ due: 90 })], 84).join()).toMatch(/第84回: 次の当番への約束がない/);
  });

  it('rejects bad numbers and results', () => {
    const errs = checkPromises(
      [p({ made: 80, due: 79, forecast: 120, text: '' }), p({ result: 'たぶん' as never, reason: 'x', settled: 83 })],
      83,
    ).join('\n');
    expect(errs).toMatch(/made は/);
    expect(errs).toMatch(/due は/);
    expect(errs).toMatch(/forecast/);
    expect(errs).toMatch(/1〜80字/);
    expect(errs).toMatch(/result は/);
    expect(errs).toMatch(/settled は/);
    expect(checkPromises([p({ settled: 84, due: 90 }), p({ made: 84, due: 90 })], 84).join()).toMatch(/結果がないのに/);
  });
});

describe('promiseStats and turnPromises', () => {
  const list = [
    p({ result: '守った', settled: 84, reason: 'a', forecast: 80 }),
    p({ result: '破った', settled: 84, reason: 'b', forecast: 40 }),
    p({ made: 84, due: 86 }),
  ];
  it('counts results and compares forecast with reality', () => {
    expect(promiseStats(list)).toEqual({ settled: 2, kept: 1, late: 0, broken: 1, open: 1, expected: 60, actual: 50 });
    expect(promiseStats([p({})]).expected).toBeUndefined();
  });
  it('splits what a turn promised and what it settled', () => {
    expect(turnPromises(list, 84).made).toHaveLength(1);
    expect(turnPromises(list, 84).settled).toHaveLength(2);
  });
});

describe('pledgesForVisitors', () => {
  it('leaves out promises about reviews while there is another one', () => {
    const review = p({ text: '朝のレビューでほめられる', forecast: 10 });
    const work = p({ text: '新しい話を出す', forecast: 60 });
    const sure = p({ text: '年表を足す', forecast: 80 });
    expect(pledgesForVisitors([review, sure, work])).toEqual([work, sure]);
    expect(pledgesForVisitors([review, p({ result: '守った' })])).toEqual([review]);
  });
});

describe('nextShift', () => {
  it('adds three hours and wraps at midnight', () => {
    expect(nextShift('21:23')).toBe('0:23');
    expect(nextShift('09:23')).toBe('12:23');
    expect(nextShift('07:25')).toBe('9:23');
    expect(nextShift('00:10')).toBe('0:23');
    expect(nextShift('x')).toBeUndefined();
  });
});

describe('nextShiftAt and calibrationNote', () => {
  it('adds three hours in Japan time', () => {
    expect(nextShiftAt('2026-12-15', '03:23')).toBe('2026-12-14T21:23:00.000Z');
    expect(nextShiftAt('2026-12-14', '21:23')).toBe('2026-12-14T15:23:00.000Z');
    expect(nextShiftAt('2026-12-22', '07:25')).toBe('2026-12-22T00:23:00.000Z');
    expect(nextShiftAt('x', 'y')).toBeUndefined();
  });
  it('speaks up only when forecasts and results drift apart', () => {
    const base = { settled: 4, kept: 4, late: 0, broken: 0, open: 1 };
    expect(calibrationNote({ ...base, expected: 60, actual: 100 })).toContain('低く付けすぎ');
    expect(calibrationNote({ ...base, expected: 80, actual: 50 })).toContain('甘すぎ');
    expect(calibrationNote({ ...base, expected: 70, actual: 75 })).toBeUndefined();
    expect(calibrationNote({ ...base, settled: 2, expected: 50, actual: 100 })).toBeUndefined();
  });
});

describe('the busy days of December', () => {
  const at = (jst: string) => Date.parse(`${jst}:00+09:00`);
  it('have a run every twenty minutes, at 23 in every third hour', () => {
    expect(nextShift('10:38', '2026-12-25')).toBe('10:50');
    expect(nextShift('12:12', '2026-12-25')).toBe('12:23');
    expect(nextShift('11:12', '2026-12-25')).toBe('11:30');
    expect(nextShift('23:55', '2026-12-31')).toBe('0:23');
    expect(nextShift('21:23', '2027-01-02')).toBe('0:23');
  });
  it('show a run at work first and then count down to the next, whatever the page was built with', () => {
    const due = at('2026-12-25T09:23');
    expect(upcomingShift(at('2026-12-25T11:15'), due)).toBe(at('2026-12-25T11:10'));
    expect(upcomingShift(at('2026-12-25T11:22'), due)).toBe(at('2026-12-25T11:30'));
    expect(upcomingShift(at('2026-12-31T23:30') - 1, due)).toBe(at('2026-12-31T23:30'));
    expect(upcomingShift(at('2027-01-01T00:05'), due)).toBe(at('2027-01-01T00:23'));
    expect(upcomingShift(at('2027-01-01T02:00'), due)).toBe(at('2027-01-01T03:23'));
  });
});

describe('untilNext', () => {
  const due = Date.parse('2026-12-15T09:23:00Z');
  it('counts down, then says it is working, then late', () => {
    expect(untilNext(due - (2 * 60 + 41) * 60_000, due)).toBe('次の回まであと2時間41分');
    expect(untilNext(due - 3 * 3600_000, due)).toBe('次の回まであと3時間');
    expect(untilNext(due - 30_000, due)).toBe('次の回まであと1分');
    expect(untilNext(due + 10 * 60_000, due)).toBe('いま、次の回のAIが作業しているころです');
    expect(untilNext(due + 61 * 60_000, due)).toBe('次の回は予定より遅れています');
    expect(untilNext(0, NaN)).toBe('');
  });
});

describe('predictions on promises', () => {
  const p = (made: number, result: Pledge['result'] = null): Pledge => ({
    made,
    due: made + 2,
    text: 'x',
    forecast: 50,
    result,
    settled: result ? made + 1 : null,
    reason: result ? 'r' : '',
  });

  it('numbers promises within their turn, in file order', () => {
    expect(pledgeKeys([p(83), p(83), p(84), p(83)])).toEqual(['83-1', '83-2', '84-1', '83-3']);
    expect(openPledgeKeys([p(83, '守った'), p(83), p(84)])).toEqual(['83-2', '84-1']);
  });

  it('says plainly what visitors guessed', () => {
    expect(tallyLine(undefined)).toBe('');
    expect(tallyLine({ keep: 0, break: 0 })).toBe('');
    expect(tallyLine({ keep: 3, break: 1 })).toBe('見ている人の予想: 守れる 3人・守れない 1人');
  });

  it('opens predictions only on promises still in the book', () => {
    const keys = new Set(pledgeKeys(book as Pledge[]));
    for (const key of openPledgeKeys(book as Pledge[])) expect(keys.has(key)).toBe(true);
  });
});

describe('upcomingShift', () => {
  const due = Date.parse('2026-12-16T00:23:00+09:00');
  const min = 60_000;

  it('keeps the run while it is still ahead or just started', () => {
    expect(upcomingShift(due - 30 * min, due)).toBe(due);
    expect(upcomingShift(due + 59 * min, due)).toBe(due);
  });

  it('moves to the next three-hour slot once the run is an hour late', () => {
    expect(upcomingShift(due + 60 * min, due)).toBe(due + 180 * min);
    expect(upcomingShift(due + 239 * min, due)).toBe(due + 180 * min);
    expect(upcomingShift(due + 240 * min, due)).toBe(due + 360 * min);
  });

  it('leaves a time it cannot read alone', () => {
    expect(upcomingShift(due, Number.NaN)).toBeNaN();
  });
});

describe('dueAbout', () => {
  const every20 = Array.from({ length: 31 }, (_, i) => ({ date: '2026-12-25', time: `${String(8 + Math.floor(i / 3)).padStart(2, '0')}:${(i % 3) * 2}0` }));
  it('goes by the pace of the last runs, and slower once the busy days are over', () => {
    expect(dueAbout(every20, 31 + 30)).toBe('12月26日の夜中');
    expect(dueAbout(every20, 31 + 54)).toBe('12月26日の昼');
    expect(dueAbout([{ date: '2026-12-31', time: '20:00' }, { date: '2026-12-31', time: '23:00' }], 2 + 5)).toBe('1月1日の昼');
  });
  it('says nothing when a time is missing', () => {
    expect(dueAbout([{ date: '2026-12-25' }, { date: '2026-12-25', time: '10:00' }], 9)).toBeUndefined();
  });
});
