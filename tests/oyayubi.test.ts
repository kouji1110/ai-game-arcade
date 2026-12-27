import { describe, expect, it } from 'vitest';
import { DAYS, hidden, live, under } from '../public/play/oyayubi/books.js';
import { look, peeked, start, thumbOf, tick } from '../public/play/oyayubi/logic.js';

type Page = { no: number; cols: string[]; alt?: string[]; a: [number, number]; b: [number, number] };
type Day = { id: string; ask?: string; hit?: string; picks?: string[]; pages: Page[]; last?: { cols: string[] }; order: { p: number }[]; lines?: string[] };
const days = DAYS as unknown as Day[];
const same = (p: Page) => p.a[0] === p.b[0] && p.a[1] === p.b[1];

describe('親指で犯人が見えない', () => {
  it('every line stands on its page', () => {
    for (const d of days)
      for (const p of [...d.pages, ...(d.last ? [d.last as Page] : [])])
        for (const cols of [p.cols, p.alt ?? []]) {
          expect(cols.length).toBeLessThanOrEqual(8);
          for (const c of live(cols, { secs: 999, left: 5 })) {
            expect([...c].length, c).toBeLessThanOrEqual(14);
            expect(c).not.toMatch(/^[、。」？！ーっゃゅょ…]/);
          }
        }
  });
  it('the thumb hides something, and never the same letter in both places', () => {
    for (const d of days)
      for (const p of d.pages) {
        expect(hidden(p).join(''), `${d.id} ${p.no}`).not.toBe('');
        if (same(p)) continue;
        p.cols.forEach((line, c) => [...line].forEach((_, r) => expect(under(p.a, c, r) && under(p.b, c, r), `${d.id} ${p.no} ${line}`).toBe(false)));
      }
  });
  it('every page is opened once, and the answer is one of the four', () => {
    for (const d of days) {
      expect([...new Set(d.order.map((o) => o.p))]).toHaveLength(d.pages.length);
      if (d.ask) expect(d.picks).toContain(d.hit);
    }
  });
  it('looking on moves the thumb, then the eyes meet; looking away calms', () => {
    const s = start(DAYS[0]!);
    const got: string[] = [];
    for (let i = 0; i < 40; i += 1) got.push(...tick(s, 0.1, true));
    expect(got).toEqual(['shift']);
    expect(thumbOf(s)).toBe(DAYS[0]!.pages[0]!.b);
    for (let i = 0; i < 30; i += 1) got.push(...tick(s, 0.1, true));
    expect(got).toContain('caught');
    for (let i = 0; i < 40; i += 1) got.push(...tick(s, 0.1, false));
    expect(s.sus).toBeLessThan(0.1);
    expect(got.at(-1)).toBe('back');
  });
  it('on Friday whoever meets the eyes is shown what lies under the thumb, for that page', () => {
    const fri = DAYS.find((d) => d.id === 'fri')!;
    const s = start(fri);
    const got: string[] = [];
    while (!got.includes('show')) got.push(...tick(s, 0.1, true));
    expect(got).not.toContain('caught');
    expect(s.hide).toBe(0);
    fri.pages[0]!.cols.forEach((line, c) => [...line].forEach((_, r) => expect(under(thumbOf(s), c, r)).toBe(false)));
    while (!got.includes('turn')) got.push(...tick(s, 0.1, true));
    expect(s.show).toBe(false);
    expect(thumbOf(s)).toBe(fri.pages[1]!.a);
  });
  it('without the hidden words of Friday nobody can tell the crow from the frog', () => {
    const fri = days.find((d) => d.id === 'fri')!;
    const open = fri.pages.map((p) => p.cols.map((line, c) => [...line].filter((_, r) => !under(p.a, c, r)).join('')).join('')).slice(1).join('');
    expect(open).not.toContain('かえる');
    expect(fri.pages.map((p) => hidden(p).join('')).join('')).toMatch(/かえる.*かえる.*とまと.*りぼん/);
  });
  it('a careful reader can see every hidden word before the station', () => {
    for (const day of DAYS) {
      const s = start(day);
      let on = true;
      for (let i = 0; i < 4000 && !s.over; i += 1) {
        if (s.sus > 0.9) on = false;
        if (s.sus < 0.35) on = true;
        tick(s, 0.1, on);
        if (on && !s.hide && !s.over) look(s, (i * 0.09) % 8, 3 + ((i * 0.5) % 9));
      }
      expect(s.over).toBe(true);
      expect(s.caught).toBe(0);
      const p = peeked(day, s.seen);
      expect(p.got, `${day.id}`).toBeGreaterThanOrEqual(p.all - 1);
    }
  });
});
