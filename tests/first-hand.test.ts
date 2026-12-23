import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

// 「はじめる」のあとに説明を読ませず、最初の小さな1問を、手で見せて教えるゲーム。
const PLAY = join(import.meta.dirname, '../public/play');
const read = (path: string) => readFileSync(join(PLAY, path), 'utf8');
const hand = readFileSync(join(import.meta.dirname, '../templates/hand.js'), 'utf8');
const slugs = readdirSync(PLAY).filter((slug) => existsSync(join(PLAY, slug, 'hand.js')));

describe.each(slugs)('hand.js in %s', (slug) => {
  it('is the shared script as it is, and is loaded', () => {
    expect(read(`${slug}/hand.js`)).toBe(hand);
    expect(read(`${slug}/index.html`)).toContain('<script src="hand.js"></script>');
  });
});

describe('回覧板: the small towns that teach one thing each', () => {
  type Town = { n: number; half: number; start: number; solution: number[]; kind: number[] };
  type Logic = { tryMove(p: Town, path: number[], to: number): { ok: boolean; why?: string }; stranded(p: Town, path: number[]): number[] };
  const box: { KairanLogic?: Logic; KairanFirst?: { town(type: string): Town; types: string[] } } = {};
  runInNewContext(read('kairanban/logic.js'), box);
  runInNewContext(read('kairanban/first.js'), box);
  const { KairanLogic: G, KairanFirst: F } = box as Required<typeof box>;

  it.each(F.types)('%s can be done as its solution says', (type) => {
    const p = F.town(type);
    const path = [p.start];
    for (const to of p.solution.slice(1)) {
      expect(G.tryMove(p, path, to).ok, `${path} → ${to}`).toBe(true);
      path.push(to);
    }
    expect(path).toHaveLength(p.n);
  });

  it('answers a first wrong step with the rule the town is about', () => {
    const wrong = (type: string, to: number) => G.tryMove(F.town(type), [F.town(type).start], to).why;
    expect(wrong('chatty', 1)).toBe('chatty');
    expect(wrong('slope', 2)).toBe('slope');
    expect(wrong('absent', 2)).toBe('absent');
    // 早寝の家は、あとまわしにすると寝てしまう
    expect([...G.stranded(F.town('early'), [1, 3, 2])]).toEqual([0]);
  });
});

describe('おつりぴったり: the first purchase', () => {
  type Pay = { valid: boolean; change: number; coinsLeft: number };
  type Puzzle = { price: number; wallet: number[]; tray: number; best: number; answer: number[] };
  type Logic = { DENOMS: number[]; evaluate(p: Puzzle, pay: number[]): Pay; solve(w: number[], price: number, tray: number): { best: number } };
  const box: Record<string, unknown> = { document: {} };
  box.window = box;
  runInNewContext(read('otsuri/logic.js'), box);
  runInNewContext(read('otsuri/first.js'), box);
  const L = box.OtsuriLogic as Logic;
  const { PUZZLE } = box.OtsuriFirst as { PUZZLE: Puzzle };

  it('leaves five coins one way and one coin the other way', () => {
    const only100 = L.DENOMS.map((d) => (d === 100 ? 1 : 0));
    expect(L.evaluate(PUZZLE, only100)).toMatchObject({ valid: true, change: 40, coinsLeft: 5 });
    expect(L.evaluate(PUZZLE, PUZZLE.answer)).toMatchObject({ valid: true, change: 50, coinsLeft: 1 });
    expect(L.solve(PUZZLE.wallet, PUZZLE.price, PUZZLE.tray).best).toBe(PUZZLE.best);
  });
});

describe('たてに読むと: the first letter', () => {
  const html = read('tateyomi/index.html');
  const [, text] = html.match(/const LESSON = \{[^}]*?text: '([^']+)'/s)!;
  const [, word, width, from] = html.match(/const LESSON = \{.*?w: '([^']+)', width: (\d+) \}\],\s*from: (\d+)/s)!;

  it('says it down the first column at its width, and nowhere before', () => {
    const chars = [...text];
    const down = (w: number, c: number) => chars.filter((_, i) => i % w === c).join('');
    expect(down(+width, 0)).toBe(word);
    for (let w = +from; w > +width; w--) for (let c = 0; c < w; c++) expect(down(w, c)).not.toContain(word);
  });
});
