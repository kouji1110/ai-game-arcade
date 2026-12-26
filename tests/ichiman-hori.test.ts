import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOST, answer, choose, place, survey, tellFind } from '../public/play/ichiman-nen/hori.js';
import { unpack } from '../public/play/ichiman-nen/keep.js';

type Creature = { id: number; mom: number | null; kind: number; home: string; gen: number; age?: number; strokes: { pts: number[][] }[]; h: number; w: number };
type Kind = { id: number; name: string; died: number | null; type: Creature; ends: Record<string, number> };
const leg = (n: number) => Array.from({ length: n }, (_, i) => ({ pts: [[i * 20, 0], [i * 20, 90]] }));
const one = (id: number, mom: number | null, kind: number, gen: number, legs = 2): Creature => ({ id, mom, kind, gen, home: 'hara', strokes: leg(legs), h: 60 + legs * 12, w: 80 });

/**
 * 0 (first) -> 1 (dead, but 3 comes from its second child) -> 3 (alive)
 *          \-> 2 (dead) -> 4 (dead later): nobody left
 */
function island(ends: Partial<Record<string, number>> = { ue: 3 }) {
  const all = [one(1, null, 0, 0), one(2, 1, 1, 5, 3), one(3, 2, 1, 9, 3), one(4, 3, 3, 20, 5), one(5, 1, 2, 10, 1), one(6, 5, 4, 30, 7)];
  const kind = (id: number, type: Creature, born: number, died: number | null, alive: number) => ({ id, from: null, root: 0, name: `K${id}`, known: true, born, died, alive, peak: 9 - id, type, home: 'hara', ends: { ue: 0, tabe: 0, toshi: 0, samusa: 0, jiko: 0, tori: 0, ...ends } });
  return {
    gen: 100, book: new Map(all.map((c) => [c.id, c])), folk: new Map([[4, { ...all[3]!, age: 2 }]]), lines: [{ type: 'event', event: 'inseki', gen: 39 }],
    kinds: [kind(0, all[0]!, 0, 30, 0), kind(1, all[1]!, 5, 40, 0), kind(2, all[4]!, 10, 25, 0), kind(3, all[3]!, 20, null, 1), kind(4, all[5]!, 30, 60, 0)],
  };
}

describe('地面を掘る', () => {
  it('buries only kinds that died out, at the year they did, over the first drawing', () => {
    const { finds } = survey(island());
    expect(finds.map((f) => [f.id, f.at])).toEqual([[4, 60], [1, 40], [2, 25], [0, 0]]);
    expect(finds.at(-1)!.first).toBe(true);
  });

  it('answers by the mothers of the living, not by looks: a grandmother, a dead end, and one whose children ended too', () => {
    const s = survey(island());
    const by = (id: number) => s.finds.find((f) => f.id === id)!;
    // The bones are those of the very one that became a grandmother.
    expect(by(1).one.id).toBe(3);
    expect(by(1).kin.map((q: { name: string }) => q.name)).toEqual(['K3']);
    expect(answer(by(1), s).text).toBe('この1ぴきはいまいる「K3」の先祖でした。子孫は1ぴきいます。');
    expect(answer(by(4), s).text).toBe('この子の線はここで終わりでした。');
    expect(answer(by(2), s).text).toBe('ここから分かれた「K4」も6,000年にいなくなりました。');
    expect(answer(by(0), s).text).toContain('ぜんぶ');
  });

  it('says why only when the record knows, and names the stone only right after it fell', () => {
    const why = (ends: Record<string, number>, id: number) => tellFind(survey(island(ends)).finds.find((f) => f.id === id)!);
    expect(why({ ue: 0 }, 1)).not.toContain('わけ');
    expect(why({ ue: 1, jiko: 5 }, 1)).toContain('いん石が落ちたあとに');
    expect(why({ ue: 1, jiko: 5 }, 4)).not.toContain('いん石');
  });

  it('chooses few out of many, spread through the depth, and keeps them inside and apart', () => {
    const dead = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, died: 3 + ((i * 37) % 95), peak: i % 9, type: one(i, null, i, 0, 1 + (i % 8)) })) as unknown as Kind[];
    const taken = choose(dead, MOST - 1, 100);
    expect(taken).toHaveLength(MOST - 1);
    const at = taken.map((k: Kind) => k.died!);
    expect(at).toEqual([...at].sort((a, b) => b - a));
    expect(at[0]! - at.at(-1)!).toBeGreaterThan(60);
    const spots = place(taken.map((k: Kind) => ({ at: k.died, first: false })), 100, { x0: 120, x1: 352, top: 110, bottom: 480 }, 76);
    for (const p of spots) expect(p.x > 120 && p.x < 352 && p.y > 110 && p.y < 480).toBe(true);
    for (const [i, p] of spots.entries()) for (const q of spots.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(38);
  });

  it('offers nothing to dig on an old island where nobody has died out', () => {
    const old = JSON.parse(readFileSync(new URL('fixtures/ichiman-island.json', import.meta.url), 'utf8'));
    expect(survey(unpack(old.island)).finds).toEqual([]);
  });
});
