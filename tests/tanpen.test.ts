import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TANPEN, parseRead, tanpenChapter, tanpenId } from '../src/lib/tanpen';
import { TANPEN_DOOR, tanpenBooks } from '../src/lib/tanpen-shelf';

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

  it('puts three of them on other pages, in the order of the list, and stops when a scene is gone', () => {
    const people = TANPEN.map((t) => ({ id: t.slug, data: { born: 1950, country: '国' } }));
    const chapters = TANPEN.map((t) => ({ id: tanpenChapter(t), body: 'あ'.repeat(1500), data: { title: `題 ${t.slug}`, draft: false } }));
    expect(tanpenBooks(people, chapters)).toHaveLength(TANPEN.length);
    const three = tanpenBooks(people, chapters, TANPEN_DOOR);
    expect(three.map((b) => b.t.slug)).toEqual(TANPEN.map((t) => t.slug).filter((s) => TANPEN_DOOR.includes(s)));
    expect(three[0]!.minutes).toBeGreaterThan(0);
    expect(() => tanpenBooks(people, chapters.slice(1))).toThrow('がない');
  });
});
