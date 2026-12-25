import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAYS, RULES, decode, drawDuties, emptyState, encode, fitOf, futonLink, mineOf, sampleState, shopping, spread, sortedPlan, type Person } from '../src/lib/jikka-shiori';
import { SHEET, drawPage, toSvg, wrap } from '../src/lib/jikka-shiori-pages';
import { fromQuery } from '../src/lib/futon';

const person = (more: Partial<Person> = {}): Person => ({ name: '', kind: 'a', home: false, room: 0, duty: null, ...more });

describe('the link of 実家のしおり', () => {
  it('brings everything back, words of ours and of the visitor', () => {
    const s = sampleState();
    s.house = '佐々木家';
    s.people[1]!.duty = 'カニ係';
    s.rules.push('ねこのごはんは2回。');
    s.plan.push({ day: 4, at: -1, what: 'すごろく大会' });
    s.last = '駅で電話して';
    expect(decode(encode(s))).toEqual(s);
  });
  it('still opens a link sent on the first day', () => {
    const old = decode('WzEsIuS9kOOAheacqOWutiIsMSwzLDUsW1si6aKv5aSqIiwxLDAsNV1dLFtbIuS7j-mWkyIsNl1dLFtbMyw5MDAsMF1dLFswXSxbMF0sIiJd')!;
    expect(old.people).toEqual([{ name: '颯太', kind: 'k', home: false, room: 0, duty: 5 }]);
    expect([old.house, old.rooms[0]!.name, mineOf(old, 0)[1]]).toEqual(['佐々木家', '仏間', 'おこす係です。朝、全員を起こす。起こしかたは自由。']);
  });
  it('drops what was left blank and refuses what is no しおり', () => {
    const s = sampleState();
    const n = s.rules.length;
    s.rules.push(' ');
    expect(decode(encode(s))!.rules).toHaveLength(n);
    for (const bad of ['', 'top', 'a'.repeat(40), btoa('[2,"x","yyyyyyyyyyyyyyyyyy"]')]) expect(decode(bad)).toBeNull();
    // numbers from nowhere are not taken
    const odd = decode(btoa('[1,"",99,3,1,[["A",0,9,99]],[["",7]],[[3,9999,0]],[99],[],""]').replaceAll('=', ''))!;
    expect(odd).toMatchObject({ paper: 0, to: 3, bring: [], people: [{ room: -1, duty: null }], rooms: [{ jo: 0 }], plan: [{ at: -1 }] });
  });
});

describe('the family', () => {
  it('has the right weekdays', () => {
    expect(DAYS.map((d) => `${d.month}/${d.date}${d.week}`)).toEqual(['12/28月', '12/29火', '12/30水', '12/31木', '1/1金', '1/2土', '1/3日', '1/4月', '1/5火']);
  });
  it('draws duties without moving who does nothing, and none twice while there are enough', () => {
    const drawn = drawDuties(sampleState().people, () => 0.5);
    expect(drawn[0]!.duty).toBe(0);
    expect(drawn.at(-1)!.duty).toBe(1);
    expect(new Set(drawn.map((p) => p.duty)).size).toBe(drawn.length);
    expect(drawDuties(Array.from({ length: 16 }, () => person()), () => 0).every((p) => typeof p.duty === 'number' && p.duty > 1)).toBe(true);
  });
  it('measures a room with the futon tool and opens the same room there', () => {
    const s = { ...emptyState(), people: [person(), person()] };
    expect(fitOf(s, 0)).toBe('ok');
    s.people = Array.from({ length: 9 }, () => person());
    expect(fitOf(s, 0)).toBe('no');
    s.rooms = [{ name: '', jo: 0 }];
    expect(fitOf(s, 0)).toBe('unknown');
    const f = fromQuery(futonLink(sampleState(), 1));
    expect([f.jo, f.counts]).toEqual([8, { a: 2, k: 2, b: 0 }]);
  });
  it('spreads people over the rooms until the futons fit', () => {
    const s = spread({ ...emptyState(), people: [...Array.from({ length: 9 }, () => person()), person({ room: -1 })] });
    expect(s.rooms.length).toBeGreaterThan(1);
    expect(s.rooms.map((_, i) => fitOf(s, i)).filter((f) => f === 'no' || f === 'empty')).toEqual([]);
    expect(s.people.at(-1)!.room).toBe(-1);
  });
  it('counts what to buy', () => {
    const s = { ...emptyState(), people: [person(), person(), person({ kind: 'k' }), person({ kind: 'b', room: -1 })] };
    expect(shopping(s, { mochi: 2, mikan: 3 })).toMatchObject({ eaters: 3, futon: 3, mochi: 5, mikan: 27, days: 3 });
  });
  it('puts the plan in order', () => {
    const s = sampleState();
    s.plan.reverse();
    const at = sortedPlan(s).map((l) => l.day * 1440 + l.at);
    expect(at).toEqual(at.toSorted((a, b) => a - b));
  });
});

describe('the pages', () => {
  it('writes what a visitor typed as letters, never as markup', () => {
    const s = sampleState();
    s.house = '<b>"家';
    expect(toSvg(drawPage(s, 0))).not.toContain('<b>');
  });
  it('keeps every letter of a rule and never begins a line with a full stop', () => {
    for (const r of RULES) {
      const lines = wrap(r, 15);
      expect(lines.join('')).toBe(r);
      expect(lines.filter((l) => /^[、。」]/.test(l))).toEqual([]);
    }
  });
  it('stay inside the paper, also for sixteen people, eight long rules and no one at all', () => {
    const full = sampleState();
    full.people = Array.from({ length: 16 }, (_, i) => person({ name: 'おばあちゃん', room: i % 5, duty: 2 }));
    full.rooms = Array.from({ length: 5 }, () => ({ name: '二階のいちばん奥', jo: 6 as const }));
    full.rules = Array.from({ length: 8 }, () => 'あ'.repeat(44));
    full.bring = Array.from({ length: 14 }, (_, i) => i);
    for (const s of [full, emptyState()])
      for (let p = 0; p < 8; p++)
        for (const k of drawPage(s, p, 0)) if (k.k === 't') expect(k.y > 0 && k.y < 520 && k.x > 0 && k.x < 370, `page ${p}: ${k.v} ${k.y}`).toBe(true);
  });
  it('folds into a book: every page once, and pages that are read together side by side', () => {
    expect(SHEET.map((s) => s.page).toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    const at = (page: number) => SHEET.find((s) => s.page === page)!;
    for (const [l, r] of [[1, 2], [3, 4], [5, 6], [7, 0]] as const) {
      expect(at(l).turned).toBe(at(r).turned);
      expect(at(r).col - at(l).col).toBe(at(l).turned ? -1 : 1);
    }
  });
  it('has its letters', () => {
    for (const f of ['ji', 'ji-abc', 'ji-namae', 'midashi', 'midashi-abc']) expect(existsSync(`public/tools/jikka-shiori/${f}.woff2`)).toBe(true);
  });
});
