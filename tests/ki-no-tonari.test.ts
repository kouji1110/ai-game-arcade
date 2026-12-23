import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NAMES, PAIRS, PARTS, RECIPES, TOTAL, apart, hueOf, meet, recipeOf } from '../public/play/ki-no-tonari/kanji.js';
import { MOST, createGarden } from '../public/play/ki-no-tonari/world.js';

type Recipe = [string, string, string, string, string, string];
const recipes = RECIPES as unknown as Recipe[];
/** The same numbers every time. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
interface Thing {
  ch: string;
  x: number;
  y: number;
  fake?: string;
}
interface Garden {
  shy: boolean;
  ground: number;
  things: Thing[];
  found: Set<string>;
  onFound: (ch: string) => void;
  add(ch: string, x: number, y: number, extra?: object): Thing | null;
  over(o: Thing): Thing | null;
  drop(o: Thing): Thing | null;
  split(o: Thing): Thing[];
  step(dt: number): void;
  save(): unknown[];
  load(list: unknown[]): void;
}
const garden = (had: string[] = []) => (createGarden as unknown as (o: object) => Garden)({ w: 7, h: 9, rnd: dice(11), had });
/** Where the second part has to stand, seen from the first. */
const SPOT: Record<string, [number, number]> = { L: [0.9, 0], T: [0, 0.8], O: [0, 0.1], X: [0, 0], 3: [0.4, 0.4] };

describe('木のとなりに、人をおくと: 字引', () => {
  it('has no character twice, and a reading and a line for each', () => {
    expect(new Set(recipes.map((r) => r[0])).size).toBe(TOTAL);
    for (const [ch, a, b, how, yomi, say] of recipes) {
      expect('LTOX3', ch).toContain(how);
      expect(yomi.length, ch).toBeGreaterThan(0);
      expect(say.length, ch).toBeLessThanOrEqual(32);
      for (const part of [a, b]) expect(NAMES[part] ?? PAIRS.has(part), `${ch}: ${part}`).toBeTruthy();
      expect(hueOf(ch), ch).toMatch(/^(ink|red|green|blue|gold)$/);
    }
  });

  it('makes every character when its two parts meet, and takes it apart again', () => {
    for (const [ch, a, b, how] of recipes) {
      if (ch === '旦') continue; // only the sun itself, coming out of the ground
      const [dx, dy] = SPOT[how]!;
      expect(meet(a, b, dx, dy), ch).toBe(ch);
      expect(apart(ch), ch).toEqual([a, b]);
    }
    expect(apart('旦')).toEqual(['日']);
    expect(meet('門', '魚')).toBeNull();
  });

  it('can be finished: new parts always come before the last character that can be made runs out', () => {
    const found = new Set<string>();
    for (let more = true; more; ) {
      const have = new Set<string>([...(PARTS as [number, string, string][]).filter(([n]) => n <= found.size).map(([, ch]) => ch), ...found, '一']);
      if (have.has('火')) have.add('灰');
      const next = recipes.find((r) => !found.has(r[0]) && (have.has(r[1]) || (PAIRS.has(r[1]) && have.has(r[1][0]!))) && have.has(r[2]));
      more = !!next;
      if (next) found.add(next[0]);
    }
    expect(found.size).toBe(TOTAL);
  });

  it('has its own letters in the font it brings along', () => {
    const cut = readFileSync('scripts/ki-font.mjs', 'utf8');
    expect(cut).toContain('Object.keys(NAMES)');
    expect(readFileSync('public/play/ki-no-tonari/kaisei-LICENSE.txt', 'utf8')).toContain('SIL Open Font License');
  });
});

describe('木のとなりに、人をおくと: 庭', () => {
  it('lets a person walk to a tree and rest there, with nobody helping', () => {
    const g = garden();
    const seen: string[] = [];
    g.onFound = (ch: string) => void seen.push(ch);
    g.add('木', 3.5, g.ground - 0.62);
    g.add('人', 1.5, 0.4);
    for (let i = 0; i < 60 * 40 && !seen.length; i++) g.step(1 / 60);
    expect(seen).toEqual(['休']);
  });

  it('joins what is put on top of each other, and says so when it is no character', () => {
    const g = garden();
    const [a, b] = [g.add('口', 2, 5)!, g.add('口', 2.1, 5.2)!];
    expect(g.over(b)).toBe(a);
    expect(g.drop(b)?.ch).toBe('呂');
    const [c, d] = [g.add('犬', 5, 5)!, g.add('山', 5.1, 5)!];
    expect(g.over(d)).toBeNull();
    const no = g.drop(d)!;
    expect(no.fake).toBeTruthy();
    for (let i = 0; i < 120; i++) g.step(1 / 60);
    expect(g.things.map((o) => o.ch).sort()).toEqual(['呂', '犬', '山'].sort());
    expect(g.found.has('呂')).toBe(true);
    expect(c.ch).toBe('犬');
  });

  it('waits for the finger while the first drag is being shown', () => {
    // A tree and a tree do nothing side by side: nobody said they have to be laid on each other (2026-12-23).
    const g = garden(['休']);
    g.shy = true;
    const [, tree] = [g.add('人', 2.4, g.ground - 0.5)!, g.add('木', 3, g.ground - 0.62)!, g.add('木', 5.5, g.ground - 0.62)!];
    for (let i = 0; i < 60 * 20; i++) g.step(1 / 60);
    expect(g.things.map((o) => o.ch).sort()).toEqual(['人', '木', '木'].sort());
    tree.x = g.things.find((o) => o.ch === '木' && o !== tree)!.x;
    tree.y = g.ground - 0.62;
    expect(g.drop(tree)?.ch).toBe('林');
  });

  it('burns trees to ash and puts fires out', () => {
    const g = garden();
    g.add('木', 3, 7);
    g.add('火', 3.6, 7);
    for (let i = 0; i < 60 * 12; i++) g.step(1 / 60);
    expect(g.things.some((o) => o.ch === '灰')).toBe(true);
    g.add('水', g.things.find((o) => o.ch === '火')!.x, 7);
    for (let i = 0; i < 60 * 3; i++) g.step(1 / 60);
    expect(g.things.some((o) => o.ch === '火')).toBe(false);
  });

  it('stays in the picture for ten minutes, however full it is', () => {
    const g = garden(recipes.map((r) => r[0]));
    for (const [, ch] of (PARTS as [number, string, string][]).slice(0, MOST)) g.add(ch, 0.6 + ((ch.codePointAt(0)! * 7) % 58) / 10, 3);
    expect(g.add('木', 1, 1)).toBeNull();
    for (let i = 0; i < 30 * 600; i++) g.step(1 / 30);
    expect(g.things.length).toBeGreaterThan(3);
    for (const o of g.things) {
      expect(Number.isFinite(o.x) && Number.isFinite(o.y), o.ch).toBe(true);
      expect(o.x, o.ch).toBeGreaterThan(-0.5);
      expect(o.x, o.ch).toBeLessThan(7.5);
    }
  });

  it('keeps a garden and opens it again, with what each character is made of', () => {
    const g = garden();
    g.add('森', 3, 5, { parts: [{ ch: '林', parts: [{ ch: '木' }, { ch: '木' }] }, { ch: '木' }] });
    g.add('鳥', 2, 2);
    const again = garden();
    again.load(JSON.parse(JSON.stringify(g.save())));
    expect(again.things.map((o) => o.ch)).toEqual(['森', '鳥']);
    const wood = again.split(again.things[0]!).find((o) => o.ch === '林')!;
    expect(again.split(wood).map((o) => o.ch)).toEqual(['木', '木']);
    expect(recipeOf('森')?.yomi).toBe('もり');
  });
});
