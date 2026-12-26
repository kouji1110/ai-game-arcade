import { describe, expect, it } from 'vitest';
import { PEOPLE, WANT, cardWord, granted, run, solve, wins } from '../public/play/imouto-sugoroku/logic.js';
import { STAGES } from '../public/play/imouto-sugoroku/stages.js';
import { MORE } from '../public/play/imouto-sugoroku/more.js';
import { DAYS } from '../public/play/imouto-sugoroku/days.js';
import { NEXT_YEAR } from '../public/play/imouto-sugoroku/next-year.js';
import { AFTER, AFTER_MORE, CRY, SAD } from '../public/play/imouto-sugoroku/words.js';
import { CELLS, EACH, SEATS, awards, begin, cardOn, choose, hand, landing, lay, layAll, move, over } from '../public/play/imouto-sugoroku/minna-logic.js';
import { mulberry } from '../public/play/imouto-sugoroku/logic.js';

const two = (over = {}) => ({ n: 10, who: ['imo', 'ani'], rolls: [[2, 2, 2, 2, 2, 2], [5, 5, 5, 5]], cards: [], wants: [['imo', 'rank', 1]], ...over });

describe('妹が勝つすごろく: the rules', () => {
  it('goes up without an exact number, in the order of the throws', () => {
    const r = run(two({ rolls: [[4, 4, 4], [5, 6]] }), {});
    expect(r.rank).toEqual([2, 1]);
    expect(r.over).toBe(true);
  });
  it('a card moves, and a card where one lands works too, each once a turn', () => {
    const r = run(two(), { 5: 'b3', 2: 'f3' });
    // 兄: 5 → back to 2 → on to 5, whose card has already worked
    expect(r.log[1].steps.map((s: { to: number }) => s.to)).toEqual([5, 2, 5]);
  });
  it('resting costs a turn but no throw', () => {
    const r = run(two(), { 5: 'z' });
    expect(r.log.filter((l: { i: number }) => l.i === 1).map((l: { roll: number }) => l.roll)).toEqual([5, 0, 5]);
    expect(r.used[1]).toBe(2);
  });
  it('changing places takes the first one still on the way, and nobody when one is first', () => {
    const r = run(two(), { 4: 'x' });
    expect(r.rank[1]).toBe(1);
    const s = run(two({ n: 20 }), { 2: 'x' });
    expect(s.log[0].steps[1].other).toBe(-1);
    const t = run(two({ n: 20 }), { 4: 'x' });
    expect(t.log[2].at).toBe(5);
    expect(t.log[3].steps[0].from).toBe(4);
  });
  it('「みんな、ここへ」 brings everybody who is still on the way, and nobody who is home', () => {
    const r = run(two({ n: 20, who: ['imo', 'ani', 'jii'], rolls: [[6, 1], [3, 1], [20]] }), { 3: 'w' });
    // 兄が3で呼ぶ: 妹は6からもどされ、じいちゃんは、ふりだしから来る
    expect(r.log[1].steps[1]).toMatchObject({ by: 'w', to: 3, came: [[0, 6], [2, 0]] });
    expect(r.stat[0].backs).toBe(1);
    expect(r.stat[2].backs).toBe(0);
    const s = run(two({ rolls: [[2, 2, 2], [10]] }), { 4: 'w' });
    expect(s.log.at(-1)?.i).toBe(0);
    expect(s.rank[1]).toBe(1);
  });
  it('quick and slow give the same result', () => {
    for (const q of [...STAGES, ...MORE, ...DAYS]) {
      const [a, b] = [run(q, q.a), run(q, q.a, true)];
      expect(b.rank).toEqual(a.rank);
      expect(b.stat).toEqual(a.stat);
    }
  });
});

describe('妹が勝つすごろく: the sheets', () => {
  const all = [...STAGES, ...MORE, ...DAYS];
  it('every sheet is won with the answer the tortoise knows, and not by leaving it empty', () => {
    for (const q of all) {
      expect(Object.values(q.a).sort()).toEqual([...q.cards].sort());
      expect(wins(q, run(q, q.a))).toBe(true);
      expect(run(q, {}).rank[0]).not.toBe(1);
      expect(q.who[0]).toBe('imo');
      expect(q.n).toBeLessThanOrEqual(20);
      for (const s of Object.keys(q.a)) expect((q as { fixed?: Record<string, string> }).fixed?.[s]).toBeUndefined();
    }
  });
  it('the number of ways is counted, and cards stuck anywhere hardly ever win after the first sheet', () => {
    for (const q of [...STAGES.slice(0, 9), ...MORE.slice(0, 3), ...DAYS.slice(0, 12)]) {
      const { all: of, found } = solve(q);
      expect([found.length, of]).toEqual([q.ways, q.of]);
    }
    for (const q of all.slice(2)) expect(q.ways / q.of).toBeLessThan(0.03);
    expect(DAYS.length).toBeGreaterThanOrEqual(120);
  });
  it('no 「ごはんだよ」 sheet is won without calling somebody', () => {
    for (const q of MORE) for (const put of solve(q).found) expect(run(q, put).log.some((l: any) => l.steps.some((s: any) => s.by === 'w' && s.came.length))).toBe(true);
  });
  it('a year later the sheet was made by the sister: you win, she is last', () => {
    const r = run(NEXT_YEAR, {});
    expect(r.over).toBe(true);
    expect([r.rank[3], r.rank[0]]).toEqual([1, 4]);
  });
  it('has words for every card, wish and person', () => {
    expect(AFTER).toHaveLength(STAGES.length);
    expect(AFTER_MORE).toHaveLength(MORE.length);
    for (const q of all) {
      for (const c of q.cards) expect(cardWord(c)).not.toMatch(/undefined|NaN/);
      for (const w of q.wants) {
        const [who, kind] = w;
        expect(PEOPLE).toHaveProperty(who as string);
        expect(WANT).toHaveProperty(kind as string);
        expect(SAD).toHaveProperty(kind as string);
        expect(typeof granted(q, run(q, q.a), w as [string, string, number])).toBe('boolean');
      }
      for (const w of q.who) for (const k of ['f', 'b', 'z', 's', 'x', 'w', 'up']) expect(CRY[w as 'imo']).toHaveProperty(k);
    }
  });
});

describe('妹が勝つすごろく: みんなで', () => {
  const play = (who: string[], seed: number) => {
    const rnd = mulberry(seed);
    const g = begin(who);
    who.forEach((_, i) => layAll(g, i, hand(EACH[who.length as 2], rnd), rnd));
    let turns = 0;
    for (let i = 0; !over(g) && turns < 200; i = (i + 1) % who.length) {
      if (g.rank[i]) continue;
      if (g.rest[i]) {
        g.rest[i] = false;
        continue;
      }
      const dice = [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)];
      const k = choose(g, i, dice);
      if (who[i] === 'bucho') expect(dice[k]).toBe(Math.min(...dice));
      if (who[i] === 'imo') expect(dice[k]).toBe(Math.max(...dice));
      const back = dice.map((d) => Boolean(cardOn(g, landing(g, i, d)) && !cardOn(g, landing(g, i, d)).open));
      // What the screen says of them holds every time, but for the last step home
      if (!dice.some((d) => landing(g, i, d) === CELLS) && back[0] !== back[1]) {
        if (who[i] === 'ani') expect(back[k]).toBe(false);
        if (who[i] === 'jii') expect(back[k]).toBe(true);
      }
      move(g, i, dice[k]);
      turns++;
    }
    return { g, turns };
  };
  it('always ends, soon enough to play again, with everybody in a place of their own', () => {
    for (const who of [['imo', 'bucho'], ['imo', 'ani', 'bucho'], ['ani', 'jii', 'haha', 'imo'], SEATS])
      for (let seed = 0; seed < 150; seed++) {
        const { g, turns } = play(who, seed);
        expect(turns).toBeLessThan(90);
        expect([...g.rank].sort()).toEqual(who.map((_, i) => i + 1));
        expect(awards(g, (i: number) => who[i], cardWord).length).toBeGreaterThan(0);
      }
  });
  it('gives everybody one good card, one bad one and a strange one, and only one way back to the start', () => {
    for (let seed = 0; seed < 200; seed++) {
      const cards = hand(5, mulberry(seed));
      expect(cards[0][0]).toBe('f');
      expect('bszq').toContain(cards[1][0]);
      expect('xwm').toContain(cards[2]);
      expect(cards.filter((c: string) => c === 's').length).toBeLessThan(2);
    }
  });
  it('turns a card over with the name of whoever stuck it, and takes it off after the second time', () => {
    const g = begin(['imo', 'ani', 'jii']);
    expect(lay(g, 0, 'b3', 4)).toBe(true);
    expect(lay(g, 1, 'f3', 4)).toBe(false);
    const steps = move(g, 1, 4);
    expect(steps[1]).toMatchObject({ by: 'b3', from: 4, to: 1, fresh: true, card: { by: 0, open: true } });
    move(g, 2, 4);
    expect(cardOn(g, 4)).toBeUndefined();
    move(g, 0, 4);
    expect(g.at).toEqual([4, 1, 1]);
    expect(awards(g, (i: number) => ['妹', '兄', 'じいちゃん'][i], cardWord)[0]).toBe('いちばんのいじわるは妹。2回ひっかけた。');
  });
  it('turns every card over, and sends back whoever stuck the card, not whoever stepped on it', () => {
    const g = begin(['imo', 'ani', 'jii']);
    lay(g, 0, 'm', 4);
    lay(g, 1, 's', 9);
    lay(g, 0, 'q', 6);
    move(g, 0, 5);
    expect(move(g, 1, 4)[1]).toMatchObject({ by: 'm', turned: 2 });
    expect(cardOn(g, 9).open).toBe(true);
    expect(move(g, 2, 6)[1]).toMatchObject({ by: 'q', sticker: 0 });
    expect(g.at).toEqual([1, 4, 6]);
    // whoever stuck it steps on it: back they go themselves
    expect(move(g, 0, 5)[1]).toMatchObject({ by: 'q', sticker: 0, to: 2 });
    expect(g.at[0]).toBe(2);
    expect(['m', 'q'].every((k) => Object.keys(CRY).every((w) => w === 'ana' || k in CRY[w as 'imo']))).toBe(true);
  });
});
