import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/kabe-don/logic.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const { ALL, NIGHTS, begin, dots, fromCode, hear, meaning, nudge, push, talkLine, toAsk, toCode, canShow, packShow, unpackShow } = logic as Any;

/** One way through each night: numbers are what is knocked, words are things pushed through the hatch. */
const WAY = [
  [[3], [2]],
  [[1], [1], [1], [2], 'daikon'],
  [[1, 2], [2, 1]],
  [[1], 'cat', [3, 1]],
  [[1], [1], [1, 2], [2], [5, 1], [4, 1]],
  [[6, 3], [4, 3], 'mikan', 'cat'],
  [[1], 'daikon', [5, 3, 1], [1], [4], [2], [6, 1]],
];
const go = (s: Any, x: Any) => (typeof x === 'string' ? push(s, x) : hear(s, x));
const ends = (r: Any) => r.a.some((a: Any) => a.t === 'end');

describe('壁ドンに、返事がきた', () => {
  it('can be played from the first night to the last, and every night ends exactly once', () => {
    let carry: Any = null;
    for (const [i, way] of WAY.entries()) {
      let s: Any = begin(carry, i);
      const over = way.map((x) => {
        const r = go(s, x);
        s = r.s;
        return ends(r);
      });
      expect(over, `night ${i}`).toEqual(way.map((_, k) => k === way.length - 1));
      expect(s.done.length).toBe(NIGHTS[i].goals.length);
      carry = { daikon: s.daikon, mikan: s.mikan, all: s.all };
    }
  });

  it('never leaves anybody stuck: after any 300 knocks the way through still works', () => {
    let seed = 5;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    const things = ['daikon', 'cat', 'mikan', 'pot'];
    for (const i of [0, 1, 2, 3, 4, 5]) {
      let s = begin({ daikon: 2, mikan: 3 }, i);
      let over = false;
      for (let k = 0; k < 300 && !over; k += 1) {
        const r = rnd(5) === 0 ? push(s, things[rnd(4)]) : hear(s, rnd(2) ? [1 + rnd(2)] : [1 + rnd(6), 1 + rnd(3)]);
        s = r.s;
        over = ends(r);
        expect(s.daikon).toBeGreaterThanOrEqual(0);
        expect(s.mikan).toBeGreaterThanOrEqual(0);
      }
      expect(over, `night ${i}`).toBe(true);
    }
  });

  it('shows on the first night what one knock does before it asks anything', () => {
    const acts = hear(begin(null, 0), [4]).a.filter((a: Any) => a.t === 'knock' || a.t === 'tv');
    expect(acts).toEqual([{ t: 'tv', v: 0 }, { t: 'knock', g: [1] }, { t: 'tv', v: 1 }, { t: 'knock', g: [1, 3] }]);
  });

  it('asks again whenever an answer is still wanted', () => {
    for (const [i, n] of NIGHTS.entries()) if (n.set.asked) expect(nudge(begin(null, i))).toContainEqual({ t: 'knock', g: [n.set.asked, 3] });
  });

  it('answers each of the eighteen sentences on a free night', () => {
    for (const word of ALL) {
      const r = hear(begin(null, -1), word.split('-').map(Number));
      expect(r.word).toBe(word);
      expect(r.a.some((a: Any) => a.t === 'knock' || a.t === 'tv'), word).toBe(true);
      expect(meaning(word.split('-').map(Number))).not.toBe('');
    }
  });

  it('needs a sentence of one\'s own on the last night, in either order, and nothing simpler finds the cat', () => {
    let s = push(hear(begin({ daikon: 2, mikan: 3 }, 6), [1]).s, 'daikon').s;
    expect(s.lost).toBe(true);
    for (const g of [[1], [2], ...ALL.map((w: string) => w.split('-').map(Number)), [3, 4, 1], [5, 3, 2]]) {
      s = hear(s, g).s;
      expect(s.lost, g.join()).toBe(true);
      expect(nudge(s)).toEqual([{ t: 'knock', g: [3, 3] }]);
    }
    for (const g of [[5, 3, 1], [3, 5, 1], [3, 5, 3]]) expect(hear(s, g).s).toMatchObject({ lost: false, asked: 6, cat: 'here' });
  });

  it('does not let 「うん」 alone through the day of the cold', () => {
    let s = begin({ daikon: 2, mikan: 0 }, 4);
    for (let k = 0; k < 12; k += 1) s = hear(s, [1]).s;
    expect(s).toMatchObject({ asked: 0, tv: 1 });
    expect(s.pot).not.toBe('here');
    s = hear(s, [1, 2]).s;
    expect(nudge(s)[0]).toEqual({ t: 'knock', g: [2, 3] });
    s = hear(s, [2]).s;
    expect(nudge(s)[0]).toEqual({ t: 'knock', g: [5, 1] }); // 「ここにある」
    for (const g of [[1], [2], [1]]) s = hear(s, g).s;
    expect(s.pot).not.toBe('here');
    expect(hear(s, [5, 1]).s.pot).toBe('here'); // 同じ音で「ほしい」
  });

  it('lets two things be said at once, once the form has been heard on the 30th', () => {
    const r = push(push(begin(null, 5), 'mikan').s, 'cat');
    expect(r.a).toContainEqual({ t: 'knock', g: [3, 4, 1] });
    expect(hear(begin(null, 4), [5, 4, 1]).s).toMatchObject({ pot: 'here', gotMikan: true });
    expect(hear(begin(null, -1), [2, 2, 1]).s.daikon).toBe(2);
    expect(meaning([5, 3, 1])).toBe('なべ、ねこ、いる');
  });

  it('says nothing of the meaning before the end', () => {
    const told = NIGHTS.flatMap((n: Any) => [n.open, ...n.goals]).join('');
    for (const word of ['いる？', '「いる」']) expect(told).not.toContain(word);
  });

  it('sends a knock as a link and refuses one that was changed', () => {
    for (const g of [[2, 3], [6, 1], [1], [2, 5, 1]]) expect(fromCode(`#tonton=${toCode(g)}`)).toEqual(g);
    expect(fromCode('#tonton=ton23z')).toBeNull();
    expect(fromCode('#tonton=<b>')).toBeNull();
    expect(dots([1, 3])).toBe('●　●●●');
  });

  it('asks at the end of a night for the sound of the neighbour heard most that has no words yet', () => {
    let l: Any;
    for (const [who, g] of [[0, [2, 3]], [0, [2, 3]], [1, [1]], [0, [2, 1]], [0, [2, 3]], [1, [6, 3]]] as Any) l = talkLine(l, who, g);
    expect(l).toHaveLength(5); // the same sound twice in a row is one line
    const book: Any = { '2-3': { m: [], w: '' }, '2-1': { m: [], w: '' }, '6-3': { m: [], w: '' } };
    expect(toAsk(l, book)).toBe('2-3');
    book['2-3'].w = '大根？';
    expect(toAsk(l, book)).toBe('2-1');
    book['2-1'].w = 'はい';
    expect(toAsk(l, book)).toBe(''); // never one's own
  });

  it('carries one night with my subtitles to a friend, never the last one, and nothing broken', () => {
    const talk = [[0, '2-3'], [1, '1'], [0, '2-1'], [1, '2-5-1']];
    const book: Any = { '2-3': { w: '大根は好き？' }, '1': { w: ' はい ' }, '2-1': { w: '' }, '3-3': { w: '言っていない音' } };
    expect(canShow(1, talk, book)).toBe(true);
    expect(canShow(6, talk, book)).toBe(false);
    expect(canShow(1, talk, { '1': { w: 'はい' } })).toBe(false);
    const link = `#jimaku=${packShow(1, talk, book)}`;
    expect(unpackShow(link)).toEqual({ night: 1, list: [[0, [2, 3]], [1, [1]], [0, [2, 1]], [1, [2, 5, 1]]], words: { '2-3': '大根は好き？', '1': 'はい' } });
    const words = (w: string) => ({ ...book, '2-3': { w } });
    expect(canShow(1, talk, words('http://a.b'))).toBe(false);
    const raw = (x: unknown) => `#jimaku=${Buffer.from(JSON.stringify(x)).toString('base64url')}`;
    for (const bad of ['', '#jimaku=abc', link.slice(0, -5), raw([6, '023.11', {}]), raw([1, '023.11', { '2-3': 'www.a.com' }]), raw([1, '023.11', { '2-3': '<b>' }]), raw([1, '923.11', {}]), raw([1, '023.11', { '4-4': 'x' }]), raw([1, '023.11', { '2-3': 'あ'.repeat(13) }]), raw({ a: 1 })]) expect(unpackShow(bad), bad).toBeNull();
  });
});
