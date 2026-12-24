import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABOUT, ENDINGS, FIRST, KEPT, LAST, LOST, aboutYou, endingOf, plain, restore, write } from '../public/play/tojinaide/memory.js';

const KANJI = /[一-龥々]/;
const js = readFileSync(new URL('../public/play/tojinaide/game.js', import.meta.url), 'utf8');

describe('このページを閉じないでください: three things to remember', () => {
  it('has a reading for every kanji, because the page can forget how to write them', () => {
    const story = js.slice(js.indexOf('// ---- waiting for the reader'), js.indexOf('function finishRun'));
    const spoken = [...story.replace(/^\s*\/\/.*$|\/\*\*.*\*\/|\s\/\/ .*$/gm, '').matchAll(/'([^'\n]*[ぁ-ん一-龥][^'\n]*)'/g)].map((m) => m[1]!);
    expect(spoken.length).toBeGreaterThan(50);
    const about = Object.values(ABOUT).map((m) => (typeof m === 'function' ? m('3{秒|びょう}') : m));
    const all = [...spoken, ...about.flatMap((m) => [m.text, m.back]), ...FIRST.map((m) => m.text), ...Object.values(LOST).flat(), ...KEPT.flat(), ...Object.values(LAST).flat()];
    for (const t of all) {
      expect(plain(t, true), t).not.toMatch(KANJI);
      expect(plain(t), t).not.toMatch(/[{}|]/);
    }
  });

  it('ends by what is left in the three places, and every ending can be reached', () => {
    const you = ABOUT.quiet;
    const ends = new Set<string>(['fast']);
    for (let bits = 0; bits < 8; bits++) {
      const slots = FIRST.map((m, i) => (bits & (1 << i) ? you : m));
      ends.add(endingOf(slots));
    }
    expect([...ends].sort()).toEqual(Object.keys(ENDINGS).sort());
    expect(Object.keys(LAST).sort()).toEqual(Object.keys(ENDINGS).sort());
  });

  it('really keeps the three for the next visit, and starts anew from anything odd', () => {
    const slots = write(FIRST, 1, ABOUT.bye);
    expect(restore(JSON.parse(JSON.stringify(slots)))[1]).toEqual(ABOUT.bye);
    expect(aboutYou(slots)).toBe(1);
    for (const odd of [null, [], {}, [1, 2, 3], [...FIRST, ...FIRST]]) expect(restore(odd)).toEqual(FIRST);
  });
});
