import { describe, expect, it } from 'vitest';
import { DRAWN, face, good, joined, sack } from '../public/play/uri-nokori/draw.js';
import { GOODS, PAIRS, PEOPLE, byId } from '../public/play/uri-nokori/goods.js';
import { broken, joy, make, nameOf, open, pack, rng, solve, unpack } from '../public/play/uri-nokori/logic.js';
import { STAGES } from '../public/play/uri-nokori/stages.js';

const why = (bag: string[], who = 'hito') => open(bag, who).map((s: { why: string }) => s.why);

describe('売れ残りで、福袋', () => {
  it('compares each thing with the one before it, in the eyes of whoever pulls it out', () => {
    expect(why(['manju', 'zabuton', 'radio'])).toEqual(['first', 'up', 'up']);
    expect(why(['radio', 'zabuton', 'manju'])).toEqual(['first', 'down', 'down']);
    expect(why(['radio', 'zabuton', 'manju'], 'kane')).toEqual(['first', 'up', 'up']);
    expect(why(['radio', 'koma'], 'ko')).toEqual(['first', 'up']);
    expect(why(['nagaL', 'nagaR'])).toEqual(['first', 'pair']);
    // The cat cannot read a price and cares for no pair.
    expect(why(['nagaL', 'nagaR', 'kuma'], 'cat')).toEqual(['first', 'same', 'up']);
  });
  it('something heavy breaks what lies under it, unless something soft is between them', () => {
    expect(broken(['ishi', 'cake'])).toEqual([1]);
    expect(broken(['ishi', 'tawashi', 'cake'])).toEqual([2]);
    expect(broken(['ishi', 'zabuton', 'cake'])).toEqual([]);
    expect(broken(['cake', 'ishi'])).toEqual([]);
    expect(why(['ishi', 'cake', 'tawashi'])).toEqual(['first', 'broken', 'up']);
  });
  it('only somebody in an unlucky year is glad of a thing that broke', () => {
    expect(why(['ishi', 'yunomi', 'tawashi'], 'yaku')).toEqual(['first', 'smash', 'up']);
    expect(joy(['ishi', 'yunomi', 'tawashi'], 'yaku')).toBe(3);
    expect(joy(['ishi', 'yunomi', 'tawashi'], 'hito')).toBe(0);
    // Whoever packs with care cannot please them.
    for (const s of STAGES) for (const w of s.who) if (w.id === 'yaku') expect(w.want).toBeGreaterThan(s.size - 1);
  });
  it('counts the same with the quick sum as with the one that is shown', () => {
    const r = rng(3);
    const who = Object.keys(PEOPLE);
    for (let i = 0; i < 3000; i++) {
      const rest = GOODS.map((g) => g.id);
      const bag = Array.from({ length: 4 }, () => rest.splice(Math.floor(r() * rest.length), 1)[0]!);
      const w = who[i % who.length]!;
      expect(joy(bag, w)).toBe(open(bag, w).reduce((n: number, s: { gain: number }) => n + s.gain, 0));
    }
  });
  it('every round can be done, later ones in few ways only, and who likes a thing finds one in the shop', () => {
    expect(STAGES).toHaveLength(14);
    STAGES.forEach((s, i) => {
      expect(s.goods).toHaveLength(s.size * s.who.length);
      const { ways, all, one } = solve(s) as { ways: number; all: number; one: string[][] | null };
      expect(one, `${i + 1}`).not.toBeNull();
      one!.forEach((b, w) => expect(joy(b, s.who[w]!.id)).toBeGreaterThanOrEqual(s.who[w]!.want));
      // The thirteenth is where somebody new is met: easy again.
      if (i > 5 && i !== 12) expect(ways / all, `${i + 1}`).toBeLessThan(0.12);
      for (const w of s.who) {
        const like = (PEOPLE as Record<string, { like?: string }>)[w.id]!.like;
        if (like) expect(s.goods.some((g) => byId[g]!.kind === like), `${i + 1} ${w.id}`).toBe(true);
      }
    });
    const m = make(5000, { people: { pool: Object.keys(PEOPLE), n: 3 }, size: 3, low: 0.004, high: 0.03 });
    expect(solve(m!).ways).toBeGreaterThan(0);
  });
  it('from the second round on, what one does without thinking does not work', () => {
    const price = (a: string, b: string) => byId[a]!.yen - byId[b]!.yen;
    for (const [i, s] of STAGES.slice(1, 3).entries()) {
      const cut = (l: string[]) => s.who.map((_, w) => l.slice(w * s.size, (w + 1) * s.size));
      const smiles = (bags: string[][]) => bags.every((b, w) => joy(b, s.who[w]!.id) >= s.who[w]!.want);
      // as pressed, as shown, dearest at the bottom (of what is shown, or of the whole shelf)
      for (const bags of [cut(s.goods).map((b) => [...b].reverse()), cut(s.goods), cut(s.goods).map((b) => [...b].sort(price)), cut([...s.goods].sort(price))]) expect(smiles(bags), `${i + 2}`).toBe(false);
    }
  });
  it('a bag that was sent opens as it was packed; people keep these links', () => {
    expect(unpack('#fukubukuro=10q050m0r09yqsh')).toEqual({ bag: ['kagi', 'ishi', 'neko', 'kinko'], day: 358 });
    const bag = ['mikan', 'mochi', 'koyomi', 'nagaL'];
    expect(unpack(`#${pack(bag, 400)}`)).toEqual({ bag, day: 400 });
    // Long enough for the page to load the game at once (games/[slug].astro).
    expect(`#${pack(bag, 0)}`.length).toBeGreaterThan(20);
    for (const bad of ['', '#fukubukuro=10q050m0r09yqsi', '#fukubukuro=1zzzzzzzzzzzzzz', '#fukubukuro=<b>']) expect(unpack(bad)).toBeNull();
    expect(nameOf(bag)).toBe(PAIRS[0]!.name);
  });
  it('draws every thing and every pair, and says something short about each', () => {
    expect(DRAWN.sort()).toEqual(GOODS.map((g) => g.id).sort());
    for (const p of PAIRS) expect(joined(p)).not.toContain('undefined');
    // Drawn into a picture (the result, the cover of a gift) they are XML: no attribute may come twice.
    const pics = [...GOODS.map((g) => good(g.id, true)), ...PAIRS.map((p) => joined(p)), ...Object.keys(PEOPLE).flatMap((id) => [-2, 0, 2].map((m) => face(id, m))), sack(1)];
    for (const svg of pics) for (const [tag] of svg.matchAll(/<[a-z][^>]*>/g)) {
      const names = [...tag.matchAll(/ ([a-zA-Z-]+)="/g)].map((m) => m[1]);
      expect(new Set(names).size, tag).toBe(names.length);
    }
    for (const g of GOODS) for (const line of [g.first, g.up, g.down]) expect(line.length, line).toBeLessThanOrEqual(16);
  });
});
