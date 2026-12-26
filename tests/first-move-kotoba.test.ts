import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The four games of words teach by playing: nobody reads a card of rules before the first move.
// Each rule comes where it is needed, one at a time, in one short line.
const file = (slug: string, name = 'index.html') => readFileSync(join(import.meta.dirname, '../public/play', slug, name), 'utf8');
const SHORT = 16;

describe('the first move of the games of words', () => {
  it.each(['nagadenwa', 'kidoku-tsukezu', 'hikitsugi-memo'])('%s starts at once', (slug) => {
    const play = file(slug, 'poster.js').match(/function play\(\) \{[^]*?\n {2}\}/)![0];
    expect(play).toContain('o.start()');
    expect(play).not.toMatch(/open\(|seen\(/);
  });

  it('the page itself tells how to go on, not a card, and answers the first press at once', () => {
    const js = file('tojinaide', 'game.js');
    expect(js).toMatch(/getElementById\('open'\)\.addEventListener\('click', \(e\) => \{\s*e\.stopPropagation\(\);\s*run\(\);/);
    const greet = js.match(/async function greet\(took\) \{[^]*?\n\}/)![0];
    expect(greet.match(/await say\(/g)!.length).toBeLessThanOrEqual(4);
    // The first thing to decide comes after four presses: these three and the one that answers 「あ。」 (it was twelve)
    const before = js.slice(js.indexOf('async function greet'), js.indexOf('async function story')) + js.slice(js.indexOf("await tell('わたしはこのページです。"), js.indexOf('const again = known'));
    expect(before.match(/await say\(/g)!.length).toBeLessThanOrEqual(3);
  });

  it('what the page has said stays readable, in light and in dark', () => {
    const html = file('tojinaide');
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    const colours = [...html.matchAll(/\.line(?:\.aside)?\.old \{\s*color: (#\w{6})/g)].map((m) => m[1]!);
    expect(colours).toHaveLength(4);
    colours.forEach((c, i) => expect(contrast(c, i < 2 ? '#ffffff' : '#0f1014'), c).toBeGreaterThan(4.5));
  });

  it('相づち長電話 brings its three buttons one by one', () => {
    const lesson = file('nagadenwa', 'logic.js').match(/const LESSON = \[[^]*?\n\];/)![0];
    expect([...lesson.matchAll(/kind: '(\w)', show: (\d)/g)].map((m) => m[1] + m[2])).toEqual(['u1', 'h2', 'a3']);
    const tips = [...lesson.matchAll(/tip: '([^']+)'/g)].map((m) => m[1]!);
    expect(tips).toHaveLength(6);
    for (const tip of tips) expect(tip.length, tip).toBeLessThanOrEqual(SHORT);
  });

  it('既読をつけずに says each rule in one short line', () => {
    const first = file('kidoku-tsukezu').match(/const FIRST = \{[^]*?\n\};/)![0];
    const tips = [...first.matchAll(/(next|four|cut|open): ?'?([^\n]+)/g)].flatMap((m) => [...m[2]!.matchAll(/([^']*[ぁ-ん][^']*)/g)].map((x) => x[1]!));
    expect(tips.length).toBeGreaterThanOrEqual(4);
    for (const tip of tips) expect(tip.length, tip).toBeLessThanOrEqual(SHORT);
  });
});
