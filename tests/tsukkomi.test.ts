import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/tsukkomi/logic.js';
import * as kotoba from '../public/play/tsukkomi/kotoba.js';
import { ORDER, TURTLE_AT, hall } from '../public/play/tsukkomi/draw.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const { HALL, NETA, NEVER, PRE, TOTAL, beatAt, best, ending, endsOf, found, fromCode, hit, letter, line, noses, open, softly, toCode } = logic as Any;

describe('つっこみは1回だけ', () => {
  it('gives every line of every act its own word, answer and laughs, and one best place', () => {
    const words = new Set<string>();
    for (const x of NETA) {
      const tops = x.beats.filter((b: Any) => b[3] === best(x));
      expect(tops, x.id).toHaveLength(1);
      expect(best(x)).toBe(HALL);
      expect([...x.nobody].length).toBeLessThanOrEqual(80);
      x.beats.forEach(([s, t, r, n]: Any, k: number) => {
        expect(line(x, k).text.length, s).toBeLessThanOrEqual(36);
        expect(t.length, t).toBeLessThanOrEqual(20);
        expect(r.length, r).toBeLessThanOrEqual(28);
        expect(n).toBeGreaterThan(0);
        expect(n).toBeLessThanOrEqual(HALL);
        words.add(x.id + t);
      });
    }
    expect(words.size).toBe(NETA.reduce((n: number, x: Any) => n + x.beats.length, 0));
  });
  it('does not always put the best place at the same point of an act', () => {
    const where = NETA.map((x: Any) => x.beats.findIndex((b: Any) => b[3] === best(x)) / (x.beats.length - 1));
    expect(Math.min(...where)).toBeLessThan(0.4);
    expect(Math.max(...where)).toBe(1);
    expect(new Set(where).size).toBeGreaterThanOrEqual(5);
  });
  it('lets the whole hall look before, or after, the best place: the noses never say which line it is', () => {
    for (const x of NETA) {
      const full = x.beats.map((_: Any, i: number) => i + 1).filter((b: number) => noses(x, b) === HALL);
      expect(full.length, x.id).toBeGreaterThanOrEqual(3);
      expect(full.some((b: number) => hit(x, b).n === best(x)), x.id).toBe(true);
    }
  });
  it('belongs to the line before until the odd word has been said', () => {
    const x = NETA[0];
    const { at } = line(x, 1);
    expect(at).toBeGreaterThan(0);
    expect(beatAt(x, -1, 5)).toBe(PRE);
    expect(beatAt(x, 1, at)).toBe(1);
    expect(beatAt(x, 1, at + 1)).toBe(2);
    expect(hit(x, PRE).n).toBeLessThan(10);
  });
  it('ends in a way of its own wherever the one press was, and never without an ending', () => {
    const all = new Set<string>();
    for (const x of NETA) {
      expect(x.ends[0][0], x.id).toBe(0);
      expect(x.ends.length, x.id).toBeGreaterThanOrEqual(3);
      const seen = new Set([NEVER, PRE, ...x.beats.map((_: Any, i: number) => i + 1)].map((b) => ending(x, b)));
      expect(seen.size, x.id).toBe(endsOf(x));
      for (const t of seen) {
        expect([...(t as string)].length, t as string).toBeLessThanOrEqual(80);
        all.add(t as string);
      }
    }
    expect(all.size).toBe(TOTAL);
    expect(softly('テレビはいい！ 床！')).toBe('テレビはいい……床……');
    expect(softly('犬！！')).toBe('犬……');
  });
  it('carries only the act and the line to a friend', () => {
    NETA.forEach((x: Any, k: number) => {
      for (const b of [PRE, ...x.beats.keys(), x.beats.length, NEVER]) {
        const hash = `#pashin=${toCode(k, b)}`;
        expect(hash).toMatch(/^#[a-z][a-z-]{2,40}=[0-9a-z-]{4,280}$/);
        expect(fromCode(hash)).toEqual({ k, b });
        const text = letter(k, b);
        for (const [, t] of x.beats) expect(text).not.toContain(t);
        expect(text.split('\n').length).toBeLessThanOrEqual(4);
      }
    });
    for (const bad of ['', '#pashin=108', '#pashin=1zzq', '#pashin=950a', `#pashin=${toCode(0, 40)}`]) expect(fromCode(bad)).toBeNull();
  });
  it('opens the next act when one has been heard', () => {
    expect(NETA.map((_: Any, k: number) => open({}, k)).filter(Boolean)).toHaveLength(1);
    const log = { [NETA[0].id]: [NEVER, 0, 5] };
    expect(open(log, 1)).toBe(true);
    expect(open(log, 2)).toBe(false);
    expect(found(log)).toBe(3);
  });
  it('seats forty in every shape of the hall, the tortoise among them', () => {
    for (const [w, h] of [[390, 420], [360, 300], [1100, 400], [700, 600]]) {
      expect(hall(w, h).match(/data-i=/g)).toHaveLength(HALL);
    }
    expect([...ORDER].sort((a, b) => a - b)).toEqual([...Array(HALL).keys()]);
    expect(ORDER).toContain(TURTLE_AT);
  });
  it('tells how two stages stand to each other, from either side', () => {
    const { laughs, pressed, versus } = logic as Any;
    expect(laughs(NETA[0], NEVER)).toBe(0);
    expect(pressed(NETA[0], NEVER)).toBe('さいごまでつっこめませんでした');
    expect(pressed(NETA[0], PRE)).toMatch(/^話の前につっこんで、\d+人でした$/);
    expect(pressed(NETA[0], 2)).toBe(`2行めでつっこんで、${hit(NETA[0], 2).n}人でした`);
    expect([versus(5, 5), versus(9, 4), versus(4, 9)]).toEqual(['引き分けです。', 'あなたの勝ち、5人ちがいです。', '5人、負けました。']);
  });
  it('carries own words to a friend and their laughs back, and nothing broken', () => {
    const { pack, unpack, clean, fine, LONGEST } = kotoba as Any;
    for (const words of ['それ、犬！', 'え？', '🐢かよ！', 'あ'.repeat(LONGEST)]) {
      for (const n of [null, 0, 23, HALL]) {
        const code = pack(1, 3, words, n);
        expect(`#jibun-de=${code}`).toMatch(/^#[a-z][a-z-]{2,40}=[0-9a-z-]{4,280}$/);
        expect(unpack(`#jibun-de=${code}`)).toEqual({ k: 1, b: 3, words, n });
      }
    }
    const good = pack(1, 3, 'それ、犬！');
    const swapped = good.replace(/^2/, '3');
    for (const bad of ['', '#jibun-de=203', `#jibun-de=${good.slice(0, -1)}`, `#jibun-de=${swapped}`, `#jibun-de=${pack(1, 99, 'あい')}`, `#jibun-de=${pack(1, 3, 'http://a.b')}`]) expect(unpack(bad)).toBeNull();
    expect(clean('  なに\nそれ  ')).toBe('なに それ');
    expect([...clean('🐢'.repeat(30))]).toHaveLength(LONGEST);
    expect(['！！', '', 'www.a'].map(fine)).toEqual([false, false, false]);
  });
  it('sets the words of two friends for one line side by side in a link, and nothing broken', () => {
    const { packPair, unpackPair, gap, pairText } = kotoba as Any;
    for (const [w1, w2] of [['それ、犬！', 'え？'], [`あ${'🐢'.repeat(13)}`, 'あ'.repeat(14)]]) {
      for (const n2 of [null, 0, HALL]) {
        const two = { k: 1, b: 3, w1, n1: 23, w2, n2 };
        const link = `#kurabe=${packPair(two)}`;
        expect(link).toMatch(/^#[a-z][a-z-]{2,40}=[0-9a-z-]{4,280}$/);
        expect(unpackPair(link)).toEqual(two);
      }
    }
    const two = { k: 1, b: 3, w1: 'それ、犬！', n1: 23, w2: 'え？', n2: 5 };
    const good = packPair(two);
    for (const bad of ['', good, `#kurabe=${good.slice(0, -1)}`, `#kurabe=${good.replace('23', '24')}`, `#kurabe=${packPair({ ...two, w2: 'www.a' })}`, `#kurabe=${packPair({ ...two, w2: '' })}`, `#kurabe=${packPair({ ...two, b: 90 })}`]) expect(unpackPair(bad), bad).toBeNull();
    expect([gap(5, 5), gap(9, 5), gap(5, 9)]).toEqual(['引き分け', 'あなたが4人多い', '友だちが4人多い']);
    expect(pairText(1, 3, 23, 5)).toContain('あなたは5人、わたしは23人');
  });
  it('lets the partner answer own words with what he says to that line', () => {
    const { answer, went } = kotoba as Any;
    expect(answer('犬を、どうしたって？', 1, 3)).toBe('台本、読んだな？');
    expect(answer('なんでやねん！', 1, 3)).toMatch(/みんなの/);
    expect(answer('生きてるやつ？', 1, 3)).toBe(NETA[1].beats[2][2]);
    const after = [0, 1, 2, 3, 4, 5].map((nth) => went('$& 犬だよ！', nth));
    expect(new Set(after).size).toBe(6);
    for (const a of after) expect(a).toContain('「$& 犬だよ！」');
  });
});
