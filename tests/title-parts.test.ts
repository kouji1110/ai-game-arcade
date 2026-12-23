import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { titleParts } from '../src/lib/title-parts';

describe('titleParts', () => {
  it('turns after commas, and where a long title says so', () => {
    expect(titleParts('夜回り')).toEqual(['夜回り']);
    expect(titleParts('前はねこ、横はさかな')).toEqual(['前はねこ、', '横はさかな']);
    expect(titleParts('解約ボタンはどこですか')).toEqual(['解約ボタンは', 'どこですか']);
  });

  it('keeps every piece of a game or story title short enough for three posters to a row on a phone', () => {
    const games = readdirSync('public/play').map((d) => JSON.parse(readFileSync(`public/play/${d}/game.json`, 'utf8')) as { title: string });
    const stories = readdirSync('src/content/stories').filter((f) => f.endsWith('.md')).flatMap((f) => {
      const head = readFileSync(`src/content/stories/${f}`, 'utf8').split(/^---$/m)[1];
      return /^episode:/m.test(head) ? [] : [/^title: "?(.+?)"?$/m.exec(head)![1]];
    });
    for (const t of [...games.map((g) => g.title), ...stories]) {
      expect(titleParts(t).join('')).toBe(t);
      for (const part of titleParts(t)) expect([...part].length, `${t}: add it to TURNS in src/lib/title-parts.ts`).toBeLessThanOrEqual(8);
    }
  });
});
