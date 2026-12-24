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

  it('the page itself tells how to go on, not a card', () => {
    const html = file('tojinaide');
    expect(html).toMatch(/getElementById\('open'\)\.addEventListener\('click', \(e\) => \{\s*e\.stopPropagation\(\);\s*run\(\);/);
    expect(html).toContain('いま、押しましたね。');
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
