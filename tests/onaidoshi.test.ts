import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AGES, PICKS, picksAt } from '../src/lib/onaidoshi';
import { futariHash, pairsOf, readFutari } from '../src/lib/onaidoshi-futari';
import { FIRST_AGE, LAST_AGE, LINE_MOST, hashOf, lineOf, pickHash, readHash, readPick, wordsFor } from '../src/lib/onaidoshi-letter';

/** The lines of one year of a life, as they stand in its file (a line may quote with \"). */
function yearOf(slug: string, age: number): string {
  const text = readFileSync(`src/content/lives/${slug}.md`, 'utf8');
  return (new RegExp(`\\n  - age: ${age}\\n([\\s\\S]*?)(?=\\n  - age: |\\n---)`).exec(text)?.[1] ?? '').replace(/\\"/g, '"');
}

describe('同い年', () => {
  it('has something for every age from 3 to 86, each sentence out of the life itself', () => {
    expect([AGES[0], AGES.at(-1), AGES.length]).toEqual([FIRST_AGE, LAST_AGE, LAST_AGE - FIRST_AGE + 1]);
    const lost = AGES.flatMap((age) => picksAt(age).filter(({ slug, text }) => !yearOf(slug, age).includes(text)).map((p) => `${age} ${p.slug}: ${p.text}`));
    expect(lost, 'その年の行を書き直したら、src/data/onaidoshi.json も直す').toEqual([]);
    for (const age of AGES) expect(new Set(picksAt(age).map((p) => p.text)).size).toBe(picksAt(age).length);
    expect(AGES.flatMap(picksAt).filter((p) => p.text.length > 105 || p.text.includes('{{'))).toEqual([]);
  });
  it('carries one’s own sentence to a friend in the link', () => {
    const letter = { line: lineOf('スマホを冷蔵庫に入れた'), birthday: true };
    expect(letter.line).toBe('スマホを冷蔵庫に入れた。');
    expect(readHash(hashOf(letter))).toEqual(letter);
    expect(readHash(hashOf({ line: '', birthday: true }))).toEqual({ line: '', birthday: true });
    expect(hashOf({ line: '', birthday: false })).toBe('');
    expect(wordsFor(34, letter)).toContain('34歳、おめでとう。34歳のとき、わたしはスマホを');
  });
  it('puts the sentence a friend picked first', () => {
    expect(readPick(pickHash(2))).toBe(2);
    expect(readPick('#b=2')).toBeUndefined();
  });
  it('refuses addresses, broken links and too much', () => {
    expect(lineOf('見て https://example.com')).toBe('');
    expect(readHash(hashOf({ line: 'http://a.example', birthday: false }))).toBeUndefined();
    for (const bad of ['', '#l=', '#l=!!', '#l=_w', '#x=aaaa']) expect(readHash(bad)).toBeUndefined();
    expect([...lineOf('あ'.repeat(90))].length).toBe(LINE_MOST + 1);
  });
  it('puts two ages on one card, the same person first', () => {
    for (const a of AGES) {
      for (const b of AGES) {
        const pairs = pairsOf(PICKS, a, b);
        if (a !== b) expect(pairs.length, `${a}・${b}`).toBeGreaterThan(0);
        expect(pairs.every((p) => p.a[1] !== p.b[1])).toBe(true);
        expect(pairs.findLastIndex((p) => p.same)).toBeLessThan(pairs.some((p) => !p.same) ? pairs.findIndex((p) => !p.same) : pairs.length);
      }
    }
    const two = { a: { name: 'わたし', age: 34 }, b: { name: '母', age: 63 }, at: 1 };
    expect(readFutari(futariHash(two))).toEqual(two);
    expect(readFutari(futariHash({ ...two, b: { name: 'http://a.example', age: 63 } }))!.b.name).toBe('あなた');
    for (const bad of ['', '#2=abc', '#2=!!!!!!!!!', futariHash({ ...two, a: { name: 'わたし', age: 200 } }), futariHash({ ...two, at: -1 })]) expect(readFutari(bad)).toBeUndefined();
  });
});
