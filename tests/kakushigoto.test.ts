import { describe, expect, it } from 'vitest';
import { MOST, calmWords, hashOf, readHash, readSeen, replyWords, roundOf, seenHash, sendWords, type Secret } from '../src/lib/kakushigoto';
import { ABOUT_YOU, ASKED, TOWN, besides, strays } from '../src/lib/kakushigoto-town';

const mine: Secret = { secret: 'プリンを食べたのは、わたし🍮', jump: 'プリン', little: 'スプーン', plain: ['傘', '通帳', '郵便'] };

describe('かくしごとは数字に出る', () => {
  it('lets the right word jump the most, the second a little, the rest hardly, and nobody reach 180', () => {
    for (const s of [...TOWN, mine, ...Array.from({ length: 200 }, (_, i) => ({ ...mine, secret: `ひみつ${i}` }))]) {
      const r = roundOf(s);
      const of = (w: string) => r.words.find((x) => x.word === w)!.upper - r.calm;
      expect(r.words).toHaveLength(5);
      expect(of(s.jump)).toBeGreaterThan(30);
      expect(of(s.little!)).toBeGreaterThan(9);
      expect(of(s.little!)).toBeLessThan(of(s.jump) - 10);
      for (const p of s.plain) expect(Math.abs(of(p))).toBeLessThan(4);
      expect(Math.max(...r.words.map((w) => w.upper))).toBeLessThan(180);
      expect(r.after).toBeLessThan(r.calm);
      expect(roundOf(s)).toEqual(r);
    }
  });
  it('does not put the right word at one place', () => {
    const places = Array.from({ length: 200 }, (_, i) => roundOf({ ...mine, secret: `ひみつ${i}` }).words.findIndex((w) => w.word === mine.jump));
    for (let p = 0; p < 5; p++) expect(places.filter((x) => x === p).length).toBeGreaterThan(20);
  });
  it('travels in a link and comes back as it was, with the reply', () => {
    const reply = { word: '冷蔵庫', upper: 171, guess: '' };
    expect(readHash(hashOf(mine))).toEqual(mine);
    expect(readHash(hashOf({ ...mine, reply }))).toEqual({ ...mine, reply });
    const { little: _, ...four } = mine;
    expect(readHash(hashOf(four))).toEqual(four);
    expect(roundOf(four).words).toHaveLength(4);
    const longest = { secret: '長'.repeat(MOST.secret), jump: '跳'.repeat(MOST.word), little: '少'.repeat(MOST.word), plain: ['一', '二', '三'].map((c) => c.repeat(MOST.word)), reply: { word: '高'.repeat(MOST.word), upper: 179, guess: '答'.repeat(MOST.guess) } };
    expect(readHash(hashOf(longest))).toEqual(longest);
  });
  it('refuses a link that is broken or made up', () => {
    for (const bad of ['', '#h=abc', '#h=!!!!!!!!!!', `#h=${btoa('{"a":1234}')}`, `${hashOf(mine).slice(0, 30)}`]) expect(readHash(bad)).toBeUndefined();
    expect(readHash(hashOf({ ...mine, plain: ['傘', '傘', '郵便'] }))).toBeUndefined();
    expect(readHash(hashOf({ ...mine, plain: ['傘'] }))).toBeUndefined();
    expect(readHash(hashOf({ ...mine, secret: 'あ'.repeat(99) }))!.secret).toHaveLength(MOST.secret);
    expect(readHash(hashOf({ ...mine, reply: { word: 'あ', upper: 999, guess: '' } }))!.reply).toBeUndefined();
  });
  it('offers calm words nobody uses yet, and sends words that keep the secret', () => {
    for (let i = 0; i < 50; i++) {
      const w = calmWords(['傘', '通帳']);
      expect(new Set(['傘', '通帳', ...w]).size).toBe(5);
    }
    for (const t of [sendWords(), sendWords({ word: '傘', upper: 170, guess: 'ないしょ' })]) expect(t).not.toMatch(/ないしょ|外れ|当たり/);
  });
  it('brings home what the friend saw, and the message leaves it to be opened', () => {
    const seen = { calm: 133, said: [{ word: '傘', upper: 132 }, { word: 'プリン', upper: 171 }, { word: '通帳', upper: 135 }], guess: 'プリンを食べた' };
    expect(readSeen(seenHash(seen))).toEqual(seen);
    expect(readSeen(seenHash({ ...seen, guess: '' }))!.guess).toBe('');
    expect(replyWords({ word: 'プリン', upper: 171, guess: seen.guess })).not.toMatch(/プリン/);
    for (const bad of [hashOf(mine), '#r=abc', '#r=!!!!!!!!!!', seenHash({ ...seen, calm: 999 }), seenHash({ ...seen, said: seen.said.slice(1) }), seenHash({ ...seen, said: [...seen.said.slice(1), { word: '', upper: 140 }] })]) expect(readSeen(bad)).toBeUndefined();
    expect(readHash(seenHash(seen))).toBeUndefined();
  });
  it('gives every secret of the five one other who knows it, and only that one jumps', () => {
    expect(new Set(TOWN.map((n) => n.knower)).size).toBe(TOWN.length);
    expect(new Set(ASKED)).toEqual(new Set(TOWN.map((n) => n.id)));
    expect(new Set(ABOUT_YOU.map(([id]) => id)).size).toBe(TOWN.length);
    for (const about of TOWN) {
      for (const n of TOWN.filter((x) => x !== about)) {
        const m = besides(about, n);
        expect(m.knows).toBe(n.id === about.knower);
        expect(m.upper).toBeLessThan(180);
        if (m.knows) expect(m.upper - m.calm).toBeGreaterThan(20);
        else expect(Math.abs(m.upper - m.calm)).toBeLessThan(4);
      }
    }
    expect(strays().map((s) => s.word)).toEqual(['上着', 'クリーニング', '背中']);
  });
});
