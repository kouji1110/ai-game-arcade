import { describe, expect, it } from 'vitest';
import { DAYS, hidden, live, under } from '../public/play/oyayubi/books.js';
import { gotUnder, look, nap, peeked, start, thumbOf, tick } from '../public/play/oyayubi/logic.js';

type Page = { no: number; cols: string[]; alt?: string[]; a: [number, number]; b: [number, number] };
type Day = { id: string; ask?: string; hit?: string; picks?: string[]; pages: Page[]; last?: { cols: string[] }; order: { p: number }[]; key?: [number, number][]; lines?: string[] };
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
  it('the answer never stands on the same button on two mornings', () => {
    const at = days.filter((d) => d.ask).map((d) => d.picks!.indexOf(d.hit!));
    expect(new Set(at).size).toBe(at.length);
  });
  it('what settles it lies under the thumb, on the page the neighbour opens with', () => {
    for (const d of days) for (const [p, c] of (d.key ?? []).slice(0, 1)) expect([...d.pages[p]!.cols[c]!].some((_, r) => under(d.pages[p]!.a, c, r)), `${d.id} ${p} ${c}`).toBe(true);
    expect(days.filter((d) => d.ask && !d.key?.length)).toEqual([]);
  });
  it('on Tuesday the thumb is lifted for whoever looks away, and covers again under a long look', () => {
    const s = start(DAYS[1]!);
    s.at = 1;
    const got: string[] = [];
    for (let i = 0; i < 20; i += 1) got.push(...tick(s, 0.1, false));
    expect(got).toEqual(['ease']);
    expect(thumbOf(s)).toBe(DAYS[1]!.pages[0]!.b);
    for (let i = 0; i < 20; i += 1) got.push(...tick(s, 0.1, true));
    expect(got).toEqual(['ease', 'cover']);
  });
  it('on Wednesday only her own sleep moves the thumb, and whoever still looks when she wakes is seen', () => {
    const wed = DAYS.find((d) => d.id === 'wed')!;
    const page = wed.pages[0]!;
    const until = (looking: (n: string) => boolean) => {
      const s = start(wed);
      const got: string[] = [];
      while (!got.includes('turn')) {
        const n = nap(s);
        got.push(...tick(s, 0.1, looking(n)));
        if (!got.includes('turn')) expect(thumbOf(s)).toBe(['nap', 'stir'].includes(nap(s)) ? page.b : page.a);
      }
      return got.filter((e) => e !== 'turn');
    };
    const nap1 = ['nod', 'shift', 'stir', 'back'];
    expect(until(() => false)).toEqual([...nap1, ...nap1]);
    expect(until((n) => n === 'nap')).toEqual([...nap1, ...nap1]);
    expect(until((n) => n !== '' && n !== 'droop')).toEqual([...nap1, 'caught']);
    const s = start(wed);
    s.at = 1;
    s.t = 10.9;
    const deep: string[] = [];
    while (!deep.includes('turn')) deep.push(...tick(s, 0.1, true));
    expect(deep).toEqual(['nod', 'shift', 'turn']);
  });
  it('whoever is caught loses the rest of the page', () => {
    const s = start(DAYS[0]!);
    const got: string[] = [];
    let t = 0;
    while (!got.includes('turn')) {
      got.push(...tick(s, 0.1, true));
      t += 0.1;
    }
    expect(got.filter((e) => e !== 'back')).toEqual(['shift', 'caught', 'turn']);
    expect(t).toBeLessThan(9);
  });
  it('a glance is enough for what stands beside the thumb; what lies under it waits for the thumb', () => {
    const s = start(DAYS[0]!);
    for (let i = 0; i < 10; i += 1) {
      tick(s, 0.1, true);
      look(s);
    }
    expect(gotUnder(s)).toBe(false);
    for (let i = 0; i < 40; i += 1) {
      tick(s, 0.1, true);
      look(s);
    }
    expect(gotUnder(s)).toBe(true);
    expect(s.caught).toBe(0);
  });
  it('looking on moves the thumb, then the eyes meet; looking away calms', () => {
    const s = start(DAYS[0]!);
    const got: string[] = [];
    for (let i = 0; i < 42; i += 1) got.push(...tick(s, 0.1, true));
    expect(got).toEqual(['shift']);
    const calm = structuredClone(s);
    expect(Array.from({ length: 40 }, () => tick(calm, 0.1, false)).flat()).toEqual(['back']);
    expect(calm.sus).toBeLessThan(0.1);
    expect(thumbOf(s)).toBe(DAYS[0]!.pages[0]!.b);
    for (let i = 0; i < 30; i += 1) got.push(...tick(s, 0.1, true));
    expect(got).toContain('caught');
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
        if (nap(s) === 'stir') on = false;
        tick(s, 0.1, on);
        if (on && !s.hide && !s.over) look(s);
      }
      expect(s.over).toBe(true);
      expect(s.caught).toBe(0);
      const p = peeked(day, s.seen);
      expect(p.got, `${day.id}`).toBeGreaterThanOrEqual(p.all - 1);
    }
  });
  it('waits on Tuesday until the thumb was seen to move once, and says how', () => {
    const tue = days.find((d) => d.id === 'tue')!;
    const s = start(tue as never);
    const run = (secs: number, looking: boolean) => Array.from({ length: Math.round(secs * 20) }, () => tick(s, 0.05, looking)).flat();
    // The last page comes first: its thumb never moves, so nothing says that it did.
    expect(run(6.5, false)).toEqual([]);
    run(1, false);
    expect(s.at).toBe(1);
    expect(run(3.5, true)).toContain('ask');
    // Whoever never looks away for long is not turned past the page, and one look away shows it.
    for (let i = 0; i < 40; i++) run(1.5, true), run(1, false);
    expect(s.at).toBe(1);
    expect(run(2, false)).toContain('ease');
    run(8, false);
    expect(s.at).toBe(2);
  });
});
