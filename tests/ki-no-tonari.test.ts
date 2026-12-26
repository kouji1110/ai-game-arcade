import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NAMES, PAIRS, PARTS, RECIPES, TOTAL, apart, fits, hueOf, meet, recipeOf } from '../public/play/ki-no-tonari/kanji.js';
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
  held: boolean;
  near: Thing | null;
  lean: number;
  blown?: number | null;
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
const garden = (had: string[] = [], bag: () => string[] = () => [], seed = 11) => (createGarden as unknown as (o: object) => Garden)({ w: 7, h: 9, rnd: dice(seed), had, bag });
const run = (g: Garden, seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) g.step(1 / 20);
};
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

  it('knows for any two characters all that they can become', () => {
    for (const [ch, a, b] of recipes) expect(fits(a, b), ch).toContain(ch);
    expect([...fits('木', '日')].sort()).toEqual(['東', '杲', '杳'].sort());
    expect(fits('水', '水')).toEqual(['淼']); // two of three
    expect(fits('門', '魚')).toEqual([]);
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

  it('stays in the picture for ten minutes, however full it is', { timeout: 30_000 }, () => {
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

  it('becomes terraces on a tall screen, and the wind carries away what is too much', () => {
    const tall = (had: string[]) => (createGarden as unknown as (o: object) => Garden & { floors: number[]; foot(o: Thing): number })({ w: 6.3, h: 11, rnd: dice(3), had, steps: true });
    expect(tall([]).floors).toHaveLength(1); // the first tree and the first person stand on one ground
    expect(tall(['休', '林', '森', '東']).floors).toHaveLength(2);
    const g = tall(recipes.map((r) => r[0]));
    expect(g.floors).toHaveLength(3);
    const up = g.add('石', 3, g.floors[2]! - 1.5)!;
    run(g, 3);
    expect(g.foot(up)).toBe(g.floors[2]);
    g.load(Array.from({ length: 22 }, (_, i) => [i * 45, 100, '山']));
    expect(new Set(g.things.map((o) => g.foot(o))).size).toBe(3); // an old garden is shared out
    run(g, 150);
    const wide = g.things.filter((o) => o.blown == null).length * 1.7;
    expect(wide).toBeLessThan(6.3 * 3 * 1.2);
    expect(g.things.length).toBeGreaterThan(5);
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

  it('lets characters lean towards one they can become something new with, and only then', () => {
    const at = (had: string[], a: string, b: string, gap = 2.2) => {
      const g = garden(had);
      const [p, q] = [g.add(a, 2, g.ground - 0.8, { cool: 99 })!, g.add(b, 2 + gap, g.ground - 0.6, { cool: 99 })!];
      run(g, 1.5);
      return [g, p, q] as const;
    };
    const [, hill, stone] = at([], '山', '石');
    expect(hill.near).toBe(stone);
    expect(hill.lean).toBeGreaterThan(0.3);
    expect(stone.lean).toBeLessThan(-0.3);
    for (const [had, a, b, gap] of [[['岩'], '山', '石', 2.2], [[], '山', '口', 2.2], [[], '山', '石', 4.6]] as [string[], string, string, number][]) {
      const [, p, q] = at(had, a, b, gap);
      expect([p.near, q.near, Math.round(p.lean * 50)], a + b + gap).toEqual([null, null, 0]);
    }
    // What a finger holds is noticed from farther off
    const [g, far, held] = at([], '山', '石', 3.6);
    expect(far.near).toBeNull();
    held.held = true;
    run(g, 0.5);
    expect(far.near).toBe(held);
    expect(far.lean).toBeGreaterThan(0.2);
  });

  it('sends one character in on the wind when nobody has a partner near, and takes it away again if nobody touches it', () => {
    const g = garden(['休'], () => ['石', '魚']);
    const hill = g.add('山', 2, g.ground - 0.85)!;
    run(g, 14);
    expect(g.things).toHaveLength(1);
    run(g, 8);
    const guest = g.things.find((o) => o !== hill)!;
    expect(guest.ch).toBe('石'); // not the fish: a hill has nothing to do with it
    expect(guest.near).toBe(hill);
    expect(hill.lean).toBeGreaterThan(0.2);
    run(g, 45);
    expect(g.things).toEqual([hill]);
    // Taken in the hand once, it stays
    run(g, 20);
    const again = g.things.find((o) => o !== hill)!;
    again.held = true;
    run(g, 0.2);
    again.x = 5.8;
    g.drop(again);
    run(g, 60);
    expect(g.things).toContain(again);
    // No visitors while the first drag is being shown, nor when everything has been found
    for (const quiet of [garden([], () => ['石']), garden(recipes.map((r) => r[0]), () => ['石'])]) {
      quiet.shy = quiet.found.size === 0;
      quiet.add('山', 2, 5);
      run(quiet, 60);
      expect(quiet.things).toHaveLength(1);
    }
  });

  it('pays for watching: who follows the leaning finds far more than who puts anything on anything', { timeout: 30_000 }, () => {
    const play = (watching: boolean, seed: number) => {
      const rnd = dice(seed * 7919);
      const g: Garden = garden([], () => (PARTS as [number, string, string][]).filter(([n]) => n <= g.found.size).map(([, ch]) => ch), seed * 101);
      const any = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)]!;
      g.add('木', 3.5, g.ground - 0.62);
      for (let turn = 0; turn < 120; turn++) {
        const free = g.things.filter((o) => !o.fake && o.y < g.ground + 1);
        const eager = watching ? free.find((o) => o.near && !o.near.fake) : null;
        if (eager || (free.length > 1 && rnd() < 0.5)) {
          const a = eager ?? any(free);
          const b = eager?.near ?? any(free);
          if (a !== b) {
            [a.x, a.y] = [b.x + rnd() * 0.5 - 0.25, b.y + rnd() * 0.5 - 0.25];
            g.drop(a);
          }
        } else {
          if (g.things.length >= MOST) g.things = [];
          g.add(any((PARTS as [number, string, string][]).filter(([n]) => n <= g.found.size))[1], 0.7 + rnd() * 5.6, 0.4);
        }
        run(g, 2.5);
      }
      return g.found.size;
    };
    const [seen, blind] = [true, false].map((watching) => [1, 2, 3, 4].reduce((sum, seed) => sum + play(watching, seed), 0) / 4);
    expect(seen).toBeGreaterThan(20);
    expect(seen).toBeGreaterThan(blind! * 1.35);
  });
});
