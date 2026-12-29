import { describe, expect, it } from 'vitest';
import { CARVES, DODGES, FULL, HITS, PAPERS, SAYS, START, begin, hintOf, show, stoneOf, type State } from '../src/lib/toda';

const say = (id: string) => SAYS.find((s) => s.id === id);
const paper = (id: string) => PAPERS.find((p) => p.id === id);

describe('川に入ったのは私です', () => {
  it('names only things that exist, and every excuse is given by some hit', () => {
    const [says, papers] = [[...START.says, 'denwa', ...HITS.flatMap((h) => [...h.add, ...h.drop])], [...START.papers, 'shoubou']];
    for (const [a, b] of [...HITS.flatMap((h) => h.on), ...Object.keys(DODGES).map((k) => k.split(' ') as [string, string])]) {
      expect(say(a), a).toBeTruthy();
      expect(paper(b), b).toBeTruthy();
    }
    expect(new Set(says)).toEqual(new Set(SAYS.map((s) => s.id)));
    expect(new Set(papers)).toEqual(new Set(PAPERS.map((p) => p.id)));
  });
  it('comes to the end by the hints alone, without a doubt that misses', () => {
    let s = begin();
    for (let i = 0; i < 12 && !s.end; i++) {
      const r = show(s, ...hintOf(s));
      expect(r.how).toBe('hit');
      s = r.state;
    }
    expect(s).toMatchObject({ end: 'win', day: 1, carved: [] });
    // Nobody missed, and still the stone has filled; what is left standing on it is the one true line.
    expect(stoneOf(s)).toHaveLength(7);
    expect(stoneOf(s).filter((l) => !l.off).map((l) => l.text)).toEqual(['119番も かけた']);
  });
  it('answers every pair that can be laid out, never gets stuck, and the stone is full after four misses', () => {
    const seen = new Set<string>();
    const go = (s: State): void => {
      const key = JSON.stringify([s.says, s.papers, s.carved.length]);
      if (seen.has(key) || s.end) return;
      seen.add(key);
      expect(hintOf(s)).toBeTruthy();
      // The record of the call comes only when nothing else is left standing.
      expect(s.papers.includes('shoubou')).toBe(s.says.join() === 'mita,denwa');
      expect(new Set(s.carved).size).toBe(s.carved.length);
      for (const a of s.says) for (const b of s.papers) {
        const r = show(s, a, b);
        expect(r.say, `${a} ${b}`).toMatch(/\S/);
        expect(r.state.carved.length - s.carved.length).toBe(r.how === 'miss' ? 1 : 0);
        expect(r.state.end === 'lose').toBe(r.state.carved.length === FULL);
        go(r.state);
      }
    };
    go(begin());
    expect(seen.size).toBeGreaterThan(20);
    expect(CARVES).toHaveLength(FULL);
  });
});
