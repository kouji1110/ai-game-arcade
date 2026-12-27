import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * A visitor wrote on 2026-12-25 that half-hearted commas all over the site make it hard to read. In a short
 * sentence nothing is gained by a 「、」 after 「○○を」 or 「○○に」: 「画面を、とじる」 is 「画面をとじる」.
 */
const SHORT = 24;
const letters = (s: string) => s.replace(/[^ぁ-んァ-ヶー一-龠々0-9a-zA-Z]/g, '').length;
export function idleCommas(text: string): string[] {
  return text.split(/[。！？\n「」『』]/).filter((s) => letters(s) <= SHORT && s.split('を').length === 2 && /[ぁ-んァ-ヶー一-龠]を、[ぁ-んァ-ヶ一-龠]/.test(s));
}
const files = (dir: string, end: RegExp): string[] => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => end.test(f)).map((f) => join(dir, f));

describe('いらない読点', () => {
  it('knows one when it sees one', () => {
    expect(idleCommas('画面を、とじる。')).toHaveLength(1);
    expect(idleCommas('りんごを1つ、みかんを2つ。')).toHaveLength(0);
  });
  it('stands in no short sentence of what introduces a work', () => {
    const bad: string[] = [];
    // The title of a work keeps its comma wherever it is named (「もうない店を、右」).
    const titles: string[] = [];
    for (const f of [...files('public/play', /^[^/]+\/game\.json$/), ...files('public/art', /^[^/]+\/work\.json$/)]) {
      const work = JSON.parse(readFileSync(f, 'utf8')) as { title: string; description: string; hook?: string };
      titles.push(work.title);
      for (const s of [work.description, work.hook ?? ''].flatMap(idleCommas)) bad.push(`${f}: ${s.trim()}`);
    }
    for (const f of ['src/lib/nanpun-ideas.ts', 'src/lib/tools.ts', 'src/lib/doors.ts', 'src/lib/week-picks.ts', 'src/data/notes.json', 'src/data/mistakes.json']) {
      const words = [...readFileSync(f, 'utf8').matchAll(/(['"`])((?:(?!\1).)*、(?:(?!\1).)*)\1/g)].map((m) => titles.reduce((t, title) => t.replaceAll(`「${title}」`, ''), m[2]!));
      for (const s of words.flatMap(idleCommas)) bad.push(`${f}: ${s.trim()}`);
    }
    expect(bad, '短い文の「○○を、」は、読点を取る（まとめて取るなら python3 scripts/touten.py --write <file>）').toEqual([]);
  });
});
