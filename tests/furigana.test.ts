import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { furiganaText, handLetters, kanaOf, parseFurigana, printOf } from '../src/lib/furigana';

const body = readFileSync('src/content/stories/furigana-wa-boku.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
const letters = parseFurigana(body);
const KANJI = /\p{Script=Han}/u;

describe('ふりがなは、ぼくがつけました', () => {
  it('leaves no kanji without kana, but for the one paragraph he could not write on and the one he crossed out', () => {
    const bare = letters.flatMap((l) => l.lines.filter((x) => KANJI.test(kanaOf(x.bits))).map((x) => [l.no, x.kind]));
    expect(bare).toEqual([['第5号', 'print'], ['第6号', 'crossed']]);
    // She counts it as the third.
    expect(letters[4]!.lines.findIndex((x) => KANJI.test(kanaOf(x.bits)))).toBe(2);
  });
  it('writes in kanji only at the end, and then her kana lie, too', () => {
    expect(letters.map((l) => KANJI.test(printOf(l.reply)))).toEqual([false, false, false, false, false, false, false, true, true]);
    expect(kanaOf(letters[7]!.reply)).toMatch(/なきます。$/);
    expect(kanaOf(letters[8]!.reply)).not.toMatch(/もち|ないみつ/);
    expect(letters.filter((l) => l.choices.length).every((l) => l.choices.filter((c) => c.ringed).length === 1)).toBe(true);
  });
  it('has every letter each hand writes in its font', () => {
    expect(handLetters(letters, 'kodomo')).toMatch(/川.*口|口.*川/);
    expect(handLetters(letters, 'haha')).toContain('餅');
  });
  it('gives the search the print without the marks, and refuses a line it does not know', () => {
    expect(furiganaText('## 第1号　4月10日\n\n刷: {宿題|おやつ}が出ます。')).toBe('第1号　4月10日\n\n宿題が出ます。');
    for (const bad of ['## 第1号\n\n返: はい', '## 第1号　4月\n\n? なに', '## 第1号　4月\n\n刷: {宿題|\n\n返: はい', '## 第1号　4月\n\n刷: はい', '## 第1号　4月\n\n消: はい']) expect(() => parseFurigana(bad)).toThrow();
  });
});
