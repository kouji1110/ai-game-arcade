import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Phone { power: number; none?: boolean; start: string[]; next: Record<string, string[]>; people: { name: string; claim: string; yes?: string; no?: string }[]; right: number; way: string[]; call?: string[] }
const { OTOSHI, otoshiWords, otoshiLast } = new Function(`${readFileSync('public/play/yosoku-henkan/otoshi-logic.js', 'utf8')}; return { OTOSHI, otoshiWords, otoshiLast };`)() as {
  OTOSHI: Phone[]; otoshiWords: (p: Phone, line: string[]) => string[]; otoshiLast: (gave: number[]) => Phone;
};

describe('落とし物係（予測変換しか使えない）', () => {
  it.each(OTOSHI.map((p, i) => [i + 1, p] as const))('phone %i can be read before its battery is out', (_, p) => {
    // the way that settles it is on the buttons, with presses to spare for the other two first words
    p.way.forEach((w, i) => expect(otoshiWords(p, p.way.slice(0, i))).toContain(w));
    expect(p.way.length + 2).toBeLessThanOrEqual(p.power);
    const all = new Set([...p.start, ...Object.values(p.next).flat()]);
    for (const [w, to] of Object.entries(p.next)) {
      expect(all.has(w), `${w} is never offered`).toBe(true);
      expect(to.length).toBeLessThanOrEqual(3);
      expect(new Set(to).size).toBe(to.length);
    }
    // but never all of it: there is something to choose
    expect(Object.keys(p.next).length).toBeGreaterThan(p.power);
    expect(p.people).toHaveLength(3);
    p.people.forEach((m, i) => expect(i === p.right ? m.yes : m.no, m.name).toBeTruthy());
    if (p.right < 0) expect(p.none).toBe(true);
  });
  it('writes about a phone handed to the wrong person in the last one', () => {
    const right = OTOSHI.map((p) => p.right);
    expect(otoshiLast(right)).toBe(OTOSHI.at(-1));
    const wrong = otoshiLast([1, 2, 1, 1, 2, -1]);
    expect(wrong.next['まちがえた']).toContain('高校生に');
    expect(wrong.next['きょうは']).toContain('ねこの人');
  });
});
