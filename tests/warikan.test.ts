import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  EXAMPLE,
  calculate,
  chatMessage,
  displayName,
  validate,
  yen,
  type Input,
  type Person,
  type Result,
} from '../src/lib/warikan';
import { cash, marksOf, seatHtml, settled } from '../src/scripts/warikan-bill';

const P = (name: string, drank = false, share: Person['share'] = 'normal'): Person => ({ name, drank, share });
const make = (over: Partial<Input>): Input => ({
  total: 10000,
  drinks: 0,
  people: [P('a'), P('b'), P('c')],
  organizer: -1,
  unit: 100,
  ...over,
});
const ok = (i: Input): Result => {
  const r = calculate(i);
  if (typeof r === 'string') throw new Error(r);
  return r;
};

describe('basics', () => {
  it('formats yen and names', () => {
    expect(yen(12340)).toBe('12,340円');
    expect(displayName('  ', 0)).toBe('A');
    expect(displayName('', 2)).toBe('C');
    expect(displayName('', 30)).toBe('31');
    expect(displayName(' たろう ', 0)).toBe('たろう');
  });

  it('splits evenly and gives the part under one unit to the first person', () => {
    const r = ok(make({ total: 10050 }));
    expect(r.lines.map((l) => l.amount)).toEqual([3450, 3300, 3300]);
    expect(r.leftover).toBe(50);
    expect(r.absorber).toBe(0);
    expect(r.absorberRole).toBe('first');
    expect(r.lines[0]!.reason).toContain('端数の50円を持つ');
    expect(r.lines[1]!.reason).toBe('100円単位にするため、ちょうどの3,350円より50円少ない');
  });

  it('exact split has no leftover', () => {
    const r = ok(make({ total: 9000 }));
    expect(r.leftover).toBe(0);
    expect(r.absorber).toBe(-1);
    expect(r.lines.every((l) => l.amount === 3000)).toBe(true);
  });
});

describe('absorber', () => {
  it('prefers the organizer, then the first "more", then the first person', () => {
    const people = [P('a'), P('b', false, 'more'), P('c', false, 'more')];
    const t = { total: 10007, unit: 1 as const };
    expect(ok(make({ ...t, people, organizer: 2 })).absorber).toBe(2);
    expect(ok(make({ ...t, people, organizer: 2 })).absorberRole).toBe('organizer');
    expect(ok(make({ ...t, people })).absorber).toBe(1);
    expect(ok(make({ ...t, people })).absorberRole).toBe('more');
    expect(ok(make({ ...t, people: [P('a'), P('b'), P('c')] })).absorber).toBe(0);
  });
  it('says so in the reason and the message', () => {
    const r = ok(make({ total: 10050, organizer: 1 }));
    expect(r.lines[1]!.reason).toContain('幹事として端数の50円');
    expect(chatMessage(r, make({}).people)).toContain('端数の50円は、幹事のbが持ちます');
  });
});

describe('drinks', () => {
  it('splits the drink part only among drinkers', () => {
    const people = [P('a', true), P('b', false), P('c', true)];
    const r = ok(make({ total: 12000, drinks: 6000, people, unit: 1 }));
    expect(r.drinkSplit).toBe(true);
    expect(r.lines.map((l) => l.amount)).toEqual([5000, 2000, 5000]);
    expect(r.lines[0]!.drink).toBe(3000);
    expect(r.lines[1]!.drink).toBe(0);
    expect(r.lines[1]!.reason).toBe('お酒を飲まなかったので、お酒の分はなし');
    expect(r.lines[0]!.reason).toContain('お酒の分3,000円');
  });
  it('treats drinks as normal when nobody drank', () => {
    const r = ok(make({ total: 9000, drinks: 3000 }));
    expect(r.drinkSplit).toBe(false);
    expect(r.lines.map((l) => l.amount)).toEqual([3000, 3000, 3000]);
  });
  it('handles drinks equal to the total', () => {
    const people = [P('a', true), P('b', false)];
    const r = ok(make({ total: 5000, drinks: 5000, people, unit: 100 }));
    expect(r.lines.map((l) => l.amount)).toEqual([5000, 0]);
    expect(r.lines[1]!.reason).toBe('お酒を飲まなかったので、お酒の分はなし');
  });
  it('shows "no drink share" when drinks are 0 yen but flagged', () => {
    const r = ok(make({ drinks: 0, people: [P('a', true), P('b')] }));
    expect(r.drinkSplit).toBe(false);
  });
});

describe('weights', () => {
  it('more pays 1.3x and less pays 0.7x', () => {
    const people = [P('a', false, 'more'), P('b'), P('c', false, 'less')];
    const r = ok(make({ total: 10000, people, unit: 1 }));
    expect(r.lines.map((l) => l.amount)).toEqual([4334, 3333, 2333]);
    expect(r.lines[0]!.reason).toContain('多めに出す');
    expect(r.lines[2]!.reason).toContain('少なめにする');
  });
  it('everyone less still sums to the total', () => {
    const r = ok(make({ people: [P('a', false, 'less'), P('b', false, 'less')], total: 777, unit: 10 }));
    expect(r.lines.reduce((a, l) => a + l.amount, 0)).toBe(777);
  });
});

describe('edge cases', () => {
  it('one person pays everything', () => {
    const r = ok(make({ people: [P('solo')], total: 1234 }));
    expect(r.lines[0]!.amount).toBe(1234);
    expect(r.lines[0]!.reason).toContain('端数');
  });
  it('one person with exact total', () => {
    const r = ok(make({ people: [P('solo')], total: 1000 }));
    expect(r.lines[0]!.reason).toBe('ひとりで全部');
  });
  it('a unit bigger than the shares leaves the absorber paying most, never negative', () => {
    const r = ok(make({ total: 300, unit: 500, organizer: 0 }));
    expect(r.lines.map((l) => l.amount)).toEqual([300, 0, 0]);
    expect(r.lines.every((l) => l.amount >= 0)).toBe(true);
  });
  it('always sums to the total', () => {
    for (const unit of [1, 10, 100, 500] as const) {
      for (let total = 1; total < 4000; total += 137) {
        const people = [P('a', true, 'more'), P('b', false, 'less'), P('c', true), P('d')];
        const r = ok(make({ total, drinks: Math.floor(total / 3), people, unit, organizer: total % 5 === 0 ? -1 : total % 4 }));
        expect(r.lines.reduce((a, l) => a + l.amount, 0)).toBe(total);
        expect(r.lines.every((l) => l.amount >= 0)).toBe(true);
        expect(r.leftover).toBe(r.lines.reduce((a, l) => a + l.extra, 0));
      }
    }
  });
});

describe('rounding to a unit (review 2026-12-22)', () => {
  const sum = (r: Result) => r.lines.reduce((a, l) => a + l.amount, 0);
  it('does not pile whole units on one person', () => {
    const people = Array.from({ length: 20 }, (_, i) => P(String(i)));
    const r = ok(make({ total: 19999, people, unit: 500, organizer: 0 }));
    expect(sum(r)).toBe(19999);
    // 19,999円 / 20人 = 999.95円。500円単位なら 1,000円の人と 500円の人がほぼ半々、幹事だけ端数を足す。
    const amounts = r.lines.map((l) => l.amount);
    expect(Math.max(...amounts)).toBeLessThan(1500);
    expect(r.leftover).toBeLessThan(500);
  });
  it('3,000円・4人・500円単位は 1,000円と500円が2人ずつ', () => {
    const r = ok(make({ total: 3000, people: [P('a'), P('b'), P('c'), P('d')], unit: 500, organizer: 0 }));
    expect(r.lines.map((l) => l.amount).sort()).toEqual([1000, 1000, 500, 500]);
    expect(r.lines[0]!.amount).toBe(1000);
  });
  it('keeps everyone within one unit of the exact share', () => {
    for (const unit of [10, 100, 500] as const) {
      for (let total = 1000; total < 40000; total += 911) {
        const people = [P('a', true, 'more'), P('b'), P('c', true), P('d', false, 'less'), P('e')];
        const r = ok(make({ total, drinks: Math.floor(total / 4), people, unit, organizer: -1 }));
        expect(sum(r)).toBe(total);
        r.lines.forEach((l) => expect((l.amount - l.extra) % unit).toBe(0));
        // b と e は同じ条件。ちがっても1単位まで。
        const [b, e] = [r.lines[1]!, r.lines[4]!];
        expect(Math.abs(b.amount - b.extra - (e.amount - e.extra))).toBeLessThanOrEqual(unit);
        expect(r.leftover).toBeLessThan(unit);
      }
    }
  });
  it('never says an amount that does not match the result', () => {
    const r = ok({ ...EXAMPLE });
    for (const l of r.lines) {
      const m = l.reason.match(/ちょうどの([\d,]+)円より([\d,]+)円(多い|少ない)/);
      if (!m) continue;
      const exact = Number(m[1]!.replace(/,/g, ''));
      const d = Number(m[2]!.replace(/,/g, ''));
      expect(l.amount - l.extra).toBe(m[3] === '多い' ? exact + d : exact - d);
    }
  });
});

describe('validation', () => {
  it('rejects bad input with a message', () => {
    expect(calculate(make({ total: 0 }))).toMatch('1円以上');
    expect(calculate(make({ total: 1.5 }))).toMatch('整数');
    expect(calculate(make({ total: NaN }))).toMatch('整数');
    expect(calculate(make({ total: 2e9 }))).toMatch('大きすぎ');
    expect(calculate(make({ drinks: -1 }))).toMatch('0円以上');
    expect(calculate(make({ drinks: 20000 }))).toMatch('合計より');
    expect(calculate(make({ people: [] }))).toMatch('1人以上');
    expect(calculate(make({ people: Array.from({ length: 21 }, () => P('x')) }))).toMatch('20人');
    expect(calculate(make({ people: [{ name: 'a', drank: false, share: 'x' as never }] }))).toMatch('出す量');
    expect(calculate(make({ organizer: 3 }))).toMatch('幹事');
    expect(calculate(make({ organizer: -2 }))).toMatch('幹事');
    expect(calculate(make({ unit: 7 as never }))).toMatch('単位');
    expect(validate(make({}))).toBeNull();
  });
});

describe('chatMessage', () => {
  it('writes a friendly short message', () => {
    const r = ok(EXAMPLE);
    const msg = chatMessage(r, EXAMPLE.people);
    expect(msg.startsWith('割り勘です（合計 18,340円）')).toBe(true);
    expect(msg).toContain('はなこ');
    expect(msg).toContain('お酒なし');
    expect(msg).toContain('多め');
    expect(msg).toContain('少なめ');
    expect(msg).toContain('は、幹事のたろうが持ちます');
    expect(msg.length).toBeLessThan(400);
  });
  it('omits the leftover line when there is none and uses plain names otherwise', () => {
    const r = ok(make({ total: 9000 }));
    expect(chatMessage(r, make({}).people)).not.toContain('端数');
    const r2 = ok(make({ people: [P('a'), P('b', false, 'more')], total: 1001, unit: 100 }));
    expect(chatMessage(r2, [P('a'), P('b', false, 'more')])).toContain('は、bが持ちます');
  });
});

describe('the bill', () => {
  const page = readFileSync('src/pages/tools/warikan.astro', 'utf8');
  const r = ok(EXAMPLE);
  const row = { ...EXAMPLE.people[0]!, id: 7, name: '', ghost: 'たろう', paid: 0 };

  it('opens with the example worked out, and every field empty', () => {
    const html = seatHtml(row, 0, { line: r.lines[0], organizer: true, open: false });
    expect(html).toContain('7,740円');
    expect(html).toContain('<b data-name>たろう</b>');
    for (const id of ['wk-total', 'wk-drinks']) expect(page.match(new RegExp(`<input id="${id}"[^]*?/>`))![0]).not.toMatch(/\bvalue=/);
  });
  it('says under a name only what is not as usual', () => {
    expect(marksOf(row, r.lines[0], true).replace(/\u200b/g, '')).toBe('幹事・多め・端数\u00a040円');
    expect(marksOf({ ...row, share: 'normal' }, r.lines[1], false)).toBe('');
  });
  it('shows a typed name as it was typed', () => {
    const html = seatHtml({ ...row, name: '<b>"さとう"&' }, 0, { organizer: false, open: true });
    expect(html).toContain('&lt;b&gt;&quot;さとう&quot;&amp;');
    expect(html).not.toContain('<b>"');
    expect(html).toContain('—');
  });
  it('lays out exactly the money that is owed', () => {
    for (const n of [1, 40, 1999, 7740, 28_888]) expect(cash(n).reduce((a, b) => a + b, 0)).toBe(n);
    expect(cash(7740)).toEqual([5000, 1000, 1000, 500, 100, 100, 10, 10, 10, 10]);
  });
  it('does not count somebody as done whose share has changed since they paid', () => {
    const paid = { ...row, paid: 7740 };
    expect(settled(paid, r.lines[0])).toBe(true);
    expect(settled(row, r.lines[0])).toBe(false);
    const now = { ...r.lines[0]!, amount: 8000 };
    expect(settled(paid, now)).toBe(false);
    expect(marksOf(paid, now, false)).toContain('前に7,740円受けとった');
  });
  it('tells the group who has paid', () => {
    const text = chatMessage(r, EXAMPLE.people, [false, true, false, false]);
    expect(text).toContain('はなこ 2,800円（お酒なし・受けとりました）');
    expect(text).not.toContain('けん 5,900円（');
    expect(text).toContain('まだの人: たろう、けん、ミキ');
    expect(chatMessage(r, EXAMPLE.people)).not.toContain('まだの人');
    expect(chatMessage(r, EXAMPLE.people, [true, true, true, true])).toContain('全員ぶん、受けとりました');
  });
});
