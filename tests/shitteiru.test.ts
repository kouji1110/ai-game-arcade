import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openedOf, parseHalves, stateOf, turnOfDay } from '../src/lib/shitteiru/keep';
import { SECRETS, bareLine, halfId, halfOf, secretsAt } from '../src/lib/shitteiru/secrets';
import { THINGS } from '../src/lib/shitteiru/things';

/** The lines of one year, straight from the file of a life. */
function lines(slug: string, age: number): string[] {
  const text = readFileSync(`src/content/lives/${slug}.md`, 'utf8');
  const year = text.split(/^ {2}- age: /m).find((part) => part.startsWith(`${age}\n`)) ?? '';
  return [...year.matchAll(/^ {6}- "(.*)"$/gm)].map((m) => m[1]!);
}

describe('あなただけが知っていること', () => {
  it('finds both halves of every secret in the lives, once each', () => {
    for (const s of SECRETS) {
      expect(s.halves[0].slug, s.id).not.toBe(s.halves[1].slug);
      for (const h of s.halves) expect(lines(h.slug, h.age).filter((l) => l.includes(h.line)), `${s.id} ${halfId(h)} 「${h.line}」`).toHaveLength(1);
      expect([...s.know].length, s.id).toBeLessThanOrEqual(90);
    }
    expect(new Set(SECRETS.map((s) => s.id)).size).toBe(SECRETS.length);
  });

  it('never gives two different lines of one year the same name', () => {
    const byId = new Map<string, string>();
    for (const h of SECRETS.flatMap((s) => s.halves)) {
      const line = lines(h.slug, h.age).find((l) => l.includes(h.line))!;
      expect(byId.get(halfId(h)) ?? line).toBe(line);
      byId.set(halfId(h), line);
      expect(halfOf(h.slug, h.age, line)).toBe(halfId(h));
    }
  });

  it('leads from a year to its other half, both ways', () => {
    const [a, b] = SECRETS[0]!.halves;
    expect(secretsAt(a.slug, a.age).map((x) => x.other)).toContain(b);
    expect(secretsAt(b.slug, b.age).map((x) => x.other)).toContain(a);
    expect(halfOf(a.slug, a.age, 'ほかの行')).toBeUndefined();
  });

  it('counts the opened ones', () => {
    expect(openedOf('a:1 b:2,a:1 c:3', new Set(['a:1', 'b:2']))).toBe(1);
    expect(openedOf('a:1 b:2', new Set())).toBe(0);
  });

  it('knows only what was read', () => {
    expect(parseHalves('nonsense')).toEqual([]);
    expect(parseHalves('["a:1",3,"<b>"]')).toEqual(['a:1']);
    expect(['', 'a:1', 'b:2', 'a:1 b:2'].map((r) => stateOf(['a:1', 'b:2'], new Set(r.split(' '))))).toEqual(['none', 0, 1, 'both']);
  });

  it('has a thing for every secret, that reaches over the cut in the middle', () => {
    expect(Object.keys(THINGS).sort()).toEqual(SECRETS.map((s) => s.id).sort());
    for (const { name } of Object.values(THINGS)) expect([...name].length, name).toBeLessThanOrEqual(7);
  });

  it('lets one a day be read on the page, all of them in turn, without naming the other person', () => {
    const days = SECRETS.map((_, i) => new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10));
    expect(new Set(days.map((d) => turnOfDay(d, SECRETS.length))).size).toBe(SECRETS.length);
    expect(turnOfDay('2026-12-24', 24)).toBe(23);
    for (const h of SECRETS.flatMap((s) => s.halves)) expect(bareLine(lines(h.slug, h.age).find((l) => l.includes(h.line))!)).not.toMatch(/[{}]/);
  });
});
