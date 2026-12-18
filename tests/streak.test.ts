import { describe, expect, it } from 'vitest';
import { anyDays, daysBetween, monthCalendar, monthDay, runFigure, solvedOn, streakNote, welcome } from '../src/lib/streak';

const titles = new Map([
  ['daiya', 'ダイヤ'],
  ['otsuri', 'おつりぴったり'],
  ['hinata-neko', 'ひなたねこ'],
]);
const lives = new Map([['lucia', { name: 'ルシア', ages: [0, 1, 2, 3, 4, 5] }]]);

describe('anyDays / solvedOn', () => {
  it('joins the days of every game', () => {
    expect(anyDays({ a: ['2026-12-02', '2026-12-01'], b: ['2026-12-02', '2026-12-03'] })).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
  });
  it('lists the games of a day in the given order', () => {
    const s = { otsuri: ['2026-12-01'], daiya: ['2026-12-01'], zzz: ['2026-12-01'], hinata: [] };
    expect(solvedOn(s, '2026-12-01', ['daiya', 'otsuri'])).toEqual(['daiya', 'otsuri', 'zzz']);
  });
});

describe('monthCalendar', () => {
  it('starts on Sunday and marks the days', () => {
    const weeks = monthCalendar('2026-12-19', ['2026-12-01', '2026-12-19', '2026-11-30']);
    // 2026-12-01 is a Tuesday: two empty cells first.
    expect(weeks[0].slice(0, 3).map((c) => c.day)).toEqual([0, 0, 1]);
    const cells = weeks.flat().filter((c) => c.day);
    expect(cells).toHaveLength(31);
    expect(cells.filter((c) => c.done).map((c) => c.day)).toEqual([1, 19]);
    expect(cells.find((c) => c.today)?.day).toBe(19);
    expect(cells.find((c) => c.day === 20)?.future).toBe(true);
    expect(weeks.every((w) => w.length <= 7)).toBe(true);
  });
});

describe('dates', () => {
  it('counts days and names them', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(monthDay('2026-12-05')).toBe('12月5日');
  });
});

describe('welcome', () => {
  const today = '2026-12-19';
  it('is empty for a first-time visitor', () => {
    expect(welcome({}, {}, today, titles, lives)).toBeUndefined();
    expect(welcome({ unknown: ['2026-12-18'] }, { nobody: { read: 1, seen: 2, at: 1 } }, today, titles, lives)).toBeUndefined();
  });
  it('tells what was solved yesterday', () => {
    const w = welcome({ 'hinata-neko': ['2026-12-17', '2026-12-18'] }, {}, today, titles, lives)!;
    expect(w.head).toBe('おかえりなさい。今日の分はまだです');
    expect(w.last).toBe('きのうは「ひなたねこ」を解きました');
    expect(w.streak).toBe(2);
    expect(w.doneToday).toBe(0);
    expect(w.total).toBe(3);
  });
  it('welcomes back after a few days without scolding', () => {
    const w = welcome({ daiya: ['2026-12-15'], otsuri: ['2026-12-15'], 'hinata-neko': ['2026-12-15'] }, {}, today, titles, lives)!;
    expect(w.head).toBe('4日ぶりです。続きはここから');
    expect(w.last).toBe('12月15日は「ダイヤ」など3本を解きました');
    expect(w.streak).toBe(0);
  });
  it('counts today', () => {
    const w = welcome({ daiya: [today], otsuri: [today] }, {}, today, titles, lives)!;
    expect(w.head).toBe('今日は2本解きました');
    expect(w.last).toBe('解いたのは「ダイヤ」と「おつりぴったり」');
    const all = welcome({ daiya: [today], otsuri: [today], 'hinata-neko': [today] }, {}, today, titles, lives)!;
    expect(all.head).toBe('今日の問題は、ぜんぶ解きました');
  });
  it('ignores days after today (a wrong clock)', () => {
    expect(welcome({ daiya: ['2026-12-25'] }, {}, today, titles, lives)).toBeUndefined();
  });
  it('picks up a life where reading stopped, or where years were added', () => {
    const read = welcome({}, { lucia: { read: 2, seen: 5, at: 9 } }, today, titles, lives)!;
    expect(read.head).toBe('おかえりなさい');
    expect(read.life).toEqual({ slug: 'lucia', name: 'ルシア', age: 3, text: 'ルシアは3歳から続きがあります' });
    const added = welcome({}, { lucia: { read: 5, seen: 3, at: 9 } }, today, titles, lives)!;
    expect(added.life?.text).toBe('ルシアの一生が、前に来たときから2年ぶん増えています');
    expect(added.life?.age).toBe(4);
    const caughtUp = welcome({ daiya: ['2026-12-18'] }, { lucia: { read: 5, seen: 5, at: 9 } }, today, titles, lives)!;
    expect(caughtUp.life).toBeUndefined();
  });
});

describe('streakNote / runFigure', () => {
  it('never scolds', () => {
    expect(streakNote(5, true)).toBe('あしたも来ると6日になります');
    expect(streakNote(1, false)).toBe('今日解くとつながります');
    expect(streakNote(0, false)).toBe('どれか1本解いた日に、印がつきます');
  });
  it('shows the run, or this month\'s days when the run is over', () => {
    expect(runFigure(3, '2026-12-19', [])).toEqual({ n: 3, unit: '日続いています' });
    expect(runFigure(0, '2026-12-19', ['2026-11-30', '2026-12-02', '2026-12-10', '2026-12-25'])).toEqual({ n: 2, unit: '日 今月解いた日' });
  });
});
