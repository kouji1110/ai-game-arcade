import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TANPEN, parseRead, tanpenChapter, tanpenId } from '../src/lib/tanpen';

const scene = (id: string) => readFileSync(`src/content/lives/${id}.md`, 'utf8');

describe('1編だけ読むなら', () => {
  it.each(TANPEN.map((t) => [tanpenId(t), t] as const))('%s is a published scene with a short hook', (_, t) => {
    const text = scene(tanpenChapter(t));
    expect(text).toContain(`age: ${t.age}\n`);
    expect(text).not.toMatch(/^draft: true/m);
    expect([...t.hook].length).toBeLessThanOrEqual(42);
    expect([...t.before].length).toBeLessThanOrEqual(90);
    // The list must not give the title away twice, nor the last line of the story.
    const title = text.match(/^title: (.+)$/m)![1]!;
    expect(t.hook).not.toContain(title);
    expect(existsSync(`public/og/pages/lives-tanpen-${tanpenId(t)}.png`)).toBe(true);
  });

  it('keeps the two scenes that lean on each other in their order, and takes nobody more than twice', () => {
    const ids = TANPEN.map(tanpenId);
    expect(ids.indexOf('sevim-arslan-21')).toBeLessThan(ids.indexOf('hanna-kowalska-46'));
    expect(new Set(ids).size).toBe(ids.length);
    for (const { slug } of TANPEN) expect(TANPEN.filter((t) => t.slug === slug).length).toBeLessThanOrEqual(2);
  });

  it('remembers only scenes that are on the list', () => {
    expect(parseRead(JSON.stringify(['toribio-condori-23', 'x', 'olafur-bjarnason-33']))).toEqual(['olafur-bjarnason-33', 'toribio-condori-23']);
    for (const raw of [null, 'nope', '{}', '7']) expect(parseRead(raw)).toEqual([]);
  });
});
