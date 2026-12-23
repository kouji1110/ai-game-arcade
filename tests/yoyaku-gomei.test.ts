import { describe, expect, it } from 'vitest';
import { N, WORLDS, YOU, add, autoplay, belief, firstNight, newGame, youSuspect } from '../public/play/yoyaku-gomei/logic.js';
import { PLACES, gist, say, thought } from '../public/play/yoyaku-gomei/words.js';

const seeds = Array.from({ length: 90 }, (_, i) => i * 131 + 7);
const EKI = { place: 'eki', minds: PLACES.eki.minds };

describe.each([['旅館', {}], ['雪の駅', EKI]])('予約は5名様です（%s）', (_name, setup) => {
  const played = { human: seeds.map((seed) => autoplay({ seed, want: 'human', ...setup })), tanuki: seeds.map((seed) => autoplay({ seed, want: 'tanuki', ...setup })) };
  const all = [...played.human, ...played.tanuki];
  const TICS = PLACES['place' in setup ? 'eki' : 'ryokan'].TICS;

  it('deals two tanuki, one nose, one watch, and the side that was asked for', () => {
    expect(WORLDS).toHaveLength(420);
    for (const g of all) expect(g.roles.toSorted()).toEqual(['nose', 'plain', 'plain', 'plain', 'tanuki', 'tanuki', 'watch']);
    expect(played.human.every((g) => g.roles[YOU] !== 'tanuki') && played.tanuki.every((g) => g.roles[YOU] === 'tanuki')).toBe(true);
  });

  it('hears only true things from おかみ, and nobody but a tanuki makes up a smell', () => {
    for (const g of all) for (const e of g.ev) {
      if (e.k === 'clue') {
        const n = e.set!.filter((x) => g.roles[x] === 'tanuki').length;
        expect(e.how === 'one' ? n === 1 : e.how === 'trio' ? n >= 1 : n <= 1).toBe(true);
      }
      if (e.k === 'nose' && g.roles[e.s!] !== 'tanuki') for (const r of e.res!) expect(g.roles[r.x] === 'tanuki').toBe(r.t);
    }
  });

  it('is a fair fight: neither side wins nearly always', () => {
    const people = (list: typeof all) => list.filter((g) => g.over === 'people').length / list.length;
    expect(people(played.human)).toBeGreaterThan(0.5);
    expect(people(played.human)).toBeLessThan(0.82);
    expect(people(played.tanuki)).toBeGreaterThan(0.4);
    expect(people(played.tanuki)).toBeLessThan(0.78);
  });

  it('lets nobody know what they could not know', () => {
    const g = newGame({ seed: 5, want: 'tanuki' });
    firstNight(g);
    // Before a word is said, a plain person has no reason to look at the tanuki more than at anyone.
    const plain = g.roles.indexOf('plain');
    const p = belief(g, plain).filter((_, x) => x !== plain);
    expect(Math.max(...p) - Math.min(...p)).toBeLessThan(0.45);
    // The same person, whatever the others really are, thinks the same.
    const before = belief(g, plain);
    [g.roles[YOU], g.roles[g.roles.lastIndexOf('plain')]] = ['plain', 'tanuki'];
    expect(belief(g, plain)).toEqual(before);
  });

  it('can be talked round: a reason moves the people who hear it', () => {
    const g = newGame({ seed: 11, want: 'human' });
    firstNight(g, g.roles[YOU] === 'nose' ? 1 : null);
    const [x, y] = [3, 4];
    const e = add(g, { k: 'cover', s: x, x: y });
    const listeners = [1, 2, 5, 6].filter((i) => g.roles[i] !== 'tanuki');
    const sum = () => listeners.reduce((s, i) => s + belief(g, i)[x], 0);
    const before = sum();
    youSuspect(g, x, e.id);
    expect(sum()).toBeGreaterThan(before);
  });

  it('has whole sentences for every line and every thought', () => {
    for (const g of all) for (const l of g.log) {
      const text = say(g, l);
      expect(text).not.toMatch(/undefined|null|NaN|\{|\}/);
      expect([...text].length, text).toBeLessThanOrEqual(110);
      expect(thought(g, l) + gist(g, l)).not.toMatch(/undefined|null|NaN|\{/);
      if ('place' in setup) expect(text + thought(g, l) + gist(g, l)).not.toMatch(/たぬき|おかみ|ゆうべ|きのう|寝ずの番|鼻が|匹/);
      if (l.tic !== undefined && l.tic >= 0) expect(TICS[l.s][l.tic]).toBeTruthy();
      expect(l.s).toBeLessThan(N);
    }
  });

  it('gives a liar away by a habit more often than an honest person', () => {
    const rate = (lie: boolean) => {
      const said = all.flatMap((g) => g.log).filter((l) => l.s !== YOU && l.lie === lie);
      return said.filter((l) => l.tic === 2).length / said.length;
    };
    expect(rate(true)).toBeGreaterThan(rate(false) * 2);
  });
});

describe('予約は5名様です: the places', () => {
  it('have the same words to fill in, so no line can be missing in one of them', () => {
    const shape = (o: unknown): unknown => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).toSorted(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, shape(v)])) : Array.isArray(o) ? 'list' : typeof o);
    const { ryokan, eki } = PLACES;
    for (const part of ['ui', 'mind', 'why'] as const) expect(shape(eki[part]), part).toEqual(shape(ryokan[part]));
    for (let i = 1; i < N; i++) expect(shape(eki.VOICE[i]), eki.NAMES[i]).toEqual(shape(ryokan.VOICE[i]));
  });
});
