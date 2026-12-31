import { describe, expect, it } from 'vitest';
import { LONGEST, OWN, SCENES, addMine, bestHash, bestScene, clean, dropMine, fromBestHash, fromHash, hashOf, inside, left, markOf, read, sceneOf, seasonOf, toggleGood, topicAt, turn } from '../src/lib/wadai';

const nomi = sceneOf('nomi')!;

describe('トークテーマのガチャ', () => {
  it('has forty short topics for each scene, every one with a push and none twice', () => {
    const all = SCENES.flatMap((s) => s.topics.map((_, i) => topicAt(s, i)!));
    expect(SCENES.every((s) => s.topics.length >= 40 && s.who.length >= 5)).toBe(true);
    expect(all.filter((t) => !t.more || t.topic.length > 26 || t.more.length > 26)).toEqual([]);
    expect(new Set(all.map((t) => t.topic)).size).toBe(all.length);
  });
  it('opens on the scene of the days around New Year', () => {
    expect([[12, 29], [12, 30], [1, 7], [1, 8]].map(([m, d]) => seasonOf(m!, d!))).toEqual(['hajimete', 'shougatsu', 'shougatsu', 'hajimete']);
  });
  it('gives every capsule once before any comes again', () => {
    let kept = addMine(clean(null), 'わたしのお題');
    const came: number[] = [];
    for (let i = 0; i < nomi.topics.length + 1; i += 1) {
      const t = turn(nomi, kept);
      came.push(t.at);
      kept = t.kept;
    }
    expect(new Set(came)).toEqual(new Set(inside(nomi, kept)));
    expect(left(nomi, kept)).toEqual([]);
    const again = turn(nomi, kept, () => 0.999);
    expect(again.at).not.toBe(came.at(-1));
    expect(again.kept.came.nomi).toEqual([again.at]);
  });
  it('keeps one’s own topics, and the marks with them when one is taken out', () => {
    let kept = ['あ', 'い', 'い', '  ', 'う'].reduce(addMine, clean(null));
    expect(kept.mine).toEqual(['あ', 'い', 'う']);
    kept = dropMine({ ...kept, came: { nomi: [3, OWN, OWN + 2] } }, 0);
    expect(kept).toMatchObject({ mine: ['い', 'う'], came: { nomi: [3, OWN + 1] } });
    expect(read(nomi, kept, OWN + 1)).toEqual({ at: -1, topic: 'う', more: '' });
    expect([...addMine(kept, '長'.repeat(90)).mine.at(-1)!]).toHaveLength(LONGEST);
  });
  it('opens the same topic from a link, and mends what is broken', () => {
    expect(fromHash(hashOf(nomi, 0))).toEqual({ scene: nomi, at: 0 });
    for (const bad of ['', '#nomi', '#nomi-0', '#nomi-999', '#dare-3']) expect(fromHash(bad)).toBeNull();
    expect(clean('{"came":{"nomi":[1,1,"x",500]},"mine":[3,"ある"],"scene":"dare"}')).toEqual({ came: { nomi: [1] }, mine: ['ある'], scene: 'hajimete', good: [] });
    expect(clean('{{')).toEqual({ came: {}, mine: [], scene: 'hajimete', good: [] });
  });
  it('fills a machine with what went well, and sends it without one’s own words', () => {
    let kept = addMine(clean(null), 'うちだけの話');
    for (const mark of [markOf(nomi, kept, 11), markOf(nomi, kept, OWN), 'kazoku-3', 'kazoku-4', 'kazoku-4']) kept = toggleGood(kept, mark);
    expect(kept.good).toEqual(['nomi-12', '=うちだけの話', 'kazoku-3']);
    const best = bestScene(kept.good, kept.mine, 'x');
    expect(best.topics).toEqual([nomi.topics[11], 'うちだけの話|', sceneOf('kazoku')!.topics[2]]);
    expect(bestHash(kept.good)).toBe('#best=nomi-12.kazoku-3');
    expect(fromBestHash('#best=nomi-12.kazoku-3.nomi-12.nomi-999.dare-1.=x')).toEqual(['nomi-12', 'kazoku-3']);
    expect(fromBestHash('#nomi-12')).toEqual([]);
    expect(clean(JSON.stringify(kept)).good).toEqual(kept.good);
    expect(clean('{"good":["nomi-12",4,"=ない","nomi-0"]}').good).toEqual(['nomi-12']);
    expect(dropMine(kept, 0).good).toEqual(['nomi-12', 'kazoku-3']);
  });
});
