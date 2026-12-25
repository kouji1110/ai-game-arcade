import { existsSync, readFileSync } from 'node:fs';
import { cellOf, placeAt } from '../src/scripts/calendar/sheet';
import { describe, expect, it } from 'vitest';
import { HOLIDAYS, YEAR, daysIn, daysOf, holidayOf, openMonth, rowsOf, weekdayOf } from '../src/lib/calendar/year';
import { fullMonths, marksOf, notesOf, walksUntil } from '../src/lib/calendar/story';
import { jpegPdf } from '../src/lib/calendar/pdf';

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const all = MONTHS.flatMap((m) => notesOf(m).map((n) => ({ ...n, month: m })));

describe('2027年', () => {
  it('starts on a Friday and has 365 days', () => {
    expect(weekdayOf(1, 1)).toBe(5);
    expect(MONTHS.reduce((n, m) => n + daysIn(m), 0)).toBe(365);
  });

  it('puts the holidays where the law puts them', () => {
    expect(Object.keys(HOLIDAYS)).toHaveLength(17);
    const nth = (m: number, n: number) => daysOf(m).filter((d) => weekdayOf(m, d.day) === 1)[n - 1]!.day;
    expect(holidayOf(1, nth(1, 2))).toBe('成人の日');
    expect(holidayOf(7, nth(7, 3))).toBe('海の日');
    expect(holidayOf(9, nth(9, 3))).toBe('敬老の日');
    expect(holidayOf(10, nth(10, 2))).toBe('スポーツの日');
    // 春分の日が日曜なので、次の月曜も休み。ほかに日曜と重なる祝日はない
    const sundays = Object.keys(HOLIDAYS).filter((k) => weekdayOf(...(k.split('-').map(Number) as [number, number])) === 0);
    expect(sundays).toEqual(['3-21']);
    expect(holidayOf(3, 22)).toBe('休日');
  });

  it('lays every day in its own place, whichever day the week begins', () => {
    for (const first of [0, 1] as const) {
      for (const m of MONTHS) {
        const days = daysOf(m, first);
        expect(new Set(days.map((d) => `${d.row}/${d.col}`)).size).toBe(daysIn(m));
        for (const d of days) expect(d.col).toBe((weekdayOf(m, d.day) - first + 7) % 7);
        expect(rowsOf(m, first)).toBeLessThanOrEqual(6);
      }
    }
  });

  it('opens a month on screen only when it has come, in Japan', () => {
    expect(openMonth(1, new Date('2026-12-24T00:00:00Z'))).toBe(true);
    expect(openMonth(2, new Date('2027-01-31T14:59:00Z'))).toBe(false);
    expect(openMonth(2, new Date('2027-01-31T15:01:00Z'))).toBe(true);
    expect(openMonth(12, new Date(`${YEAR + 1}-01-02T00:00:00Z`))).toBe(true);
  });
});

describe('よその家の書きこみ', () => {
  it('has one mark for every day, and notes on days that exist, one a day', () => {
    expect(fullMonths()).toBe(true);
    for (const m of MONTHS) {
      const days = notesOf(m).map((n) => n.day);
      expect(new Set(days).size, `${m}月`).toBe(days.length);
      expect([...days].sort((a, b) => a - b), `${m}月`).toEqual(days);
      expect(Math.max(...days)).toBeLessThanOrEqual(daysIn(m));
      expect(marksOf(m)).toMatch(/^[opcx-]+$/);
    }
  });

  it('leaves the next day free where a note runs on into it, and never runs off the paper', () => {
    for (const n of all.filter((q) => q.wide)) {
      expect(all.some((q) => q.month === n.month && q.day === n.day + 1), `${n.month}/${n.day}`).toBe(false);
      expect([0, 6], `${n.month}/${n.day}`).not.toContain(weekdayOf(n.month, n.day));
    }
  });

  it('counts the mornings it says it counts', () => {
    expect(notesOf(1).at(-1)!.text).toBe(`${walksUntil(1, 31)}回`);
    expect(notesOf(12).find((n) => n.text.includes('回 歩いた'))!.text).toBe(`${walksUntil(12, 26)}回 歩いた`);
    expect(all.some((n) => n.text.includes('{'))).toBe(false);
  });

  it('lets the child write only the characters she has learned at school by then', () => {
    // 学年別漢字配当表の1年・2年のうち、ここで使うもの。3年の字は、3年生になった4月から
    const second = new Set('本当犬目月日手水見足耳左右中年青正生出入学校分半会行名前回母父来作文同内帰園公角自毎体引家風黒道何食元気光長時金土今歩朝夜一二三四五六七八九十');
    const third = new Set('氷式礼薬院庭');
    for (const m of MONTHS) {
      for (const n of notesOf(m).filter((q) => q.who === 'n')) {
        for (const ch of n.text.match(/[一-龥]/g) ?? []) expect(second.has(ch) || (m >= 4 && third.has(ch)), `${m}/${n.day} ${ch}`).toBe(true);
      }
    }
  });

  it('has its handwritings, cut to the words that are there', () => {
    for (const f of ['yomogi', 'klee-one', 'yusei-magic', 'yuji-syuku']) for (const end of ['.woff2', '-LICENSE.txt']) expect(existsSync(`public/tools/calendar/${f}${end}`)).toBe(true);
    expect(readFileSync('public/tools/calendar/yomogi-LICENSE.txt', 'utf8')).toContain('SIL Open Font License');
  });
});

describe('台所の壁のカレンダー', () => {
  it('finds the same day in the square it goes near to, and nothing beside the paper', () => {
    for (const first of [0, 1] as const)
      for (const m of MONTHS)
        for (let day = 1; day <= daysIn(m); day++) {
          const cell = cellOf(m, first, day);
          expect(placeAt(m, first, cell.x + cell.w / 2, cell.y + cell.h / 2)).toBe(day);
        }
    expect(placeAt(1, 0, -5, 20)).toBeNull();
    expect(placeAt(1, 0, 20, 20)).toBe('picture');
  });
});

describe('PDF', () => {
  it('is one JPEG a page, with every object where the table says', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
    const pdf = jpegPdf([{ jpeg, width: 10, height: 14 }, { jpeg, width: 10, height: 14 }], '2027年');
    const text = Buffer.from(pdf).toString('latin1');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.match(/\/Type \/Page /g)).toHaveLength(2);
    const start = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(start, start + 4)).toBe('xref');
    const rows = [...text.slice(start).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    expect(rows).toHaveLength(9);
    rows.forEach((at, i) => expect(text.slice(at).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });
});
