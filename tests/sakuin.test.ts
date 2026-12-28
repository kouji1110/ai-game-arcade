import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SAKUIN, sakuinRows } from '../src/lib/sakuin';

const heads = new Set(SAKUIN.map((w) => w.word));

describe('サイトの索引', () => {
  it('has every word once, in one of the rows', () => {
    expect(heads.size).toBe(SAKUIN.length);
    expect(sakuinRows().flatMap((r) => r.words)).toHaveLength(SAKUIN.length);
  });

  it('sends nobody to a word that is not there, nor from one empty word to another', () => {
    for (const w of SAKUIN) {
      expect(w.items.length + w.see.length, w.word).toBeGreaterThan(0);
      for (const s of w.see) {
        expect(heads.has(s), `${w.word} → ${s}`).toBe(true);
        expect(SAKUIN.find((x) => x.word === s)!.items.length, `${w.word} → ${s}`).toBeGreaterThan(0);
      }
    }
  });

  it('says in a few words what one does, and where', () => {
    for (const w of SAKUIN) {
      expect(w.yomi, w.word).toMatch(/^[ぁ-んー]+$/);
      for (const i of w.items) {
        expect(i.at, w.word).toMatch(/^[a-z][a-z0-9/-]*(#age-\d+)?$/);
        expect([...i.do].length, i.do).toBeLessThanOrEqual(22);
        expect(i.do, w.word).not.toMatch(/。$/);
      }
    }
  });

  it('names games, stories and lives that exist', () => {
    for (const { at } of SAKUIN.flatMap((w) => w.items)) {
      const [kind, slug] = at.replace(/#.*/, '').split('/');
      if (kind === 'games') expect(existsSync(`public/play/${slug}/game.json`), at).toBe(true);
      if (kind === 'stories') expect(existsSync(`src/content/stories/${slug}.md`), at).toBe(true);
      if (kind === 'lives') expect(readFileSync(`src/content/lives/${slug}.md`, 'utf8'), at).toContain(`age: ${at.split('#age-')[1]}\n`);
    }
  });
});
