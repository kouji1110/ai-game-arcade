import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHELVES, TEN_STORIES, groundOf, hookOf, unshelved } from '../src/lib/story-shelves';

const dir = 'src/content/stories/';
const shorts = readdirSync(dir)
  .filter((f) => !/^(draft: true|series:)/m.test(readFileSync(dir + f, 'utf8')))
  .map((f) => f.slice(0, -3));

describe('the shelves of the short stories', () => {
  const books = SHELVES.flatMap((s) => s.books);
  it('hold only stories that are out, each once; at most three new ones wait', () => {
    expect(books.map((b) => b.id).filter((id) => !shorts.includes(id))).toEqual([]);
    expect(new Set(books.map((b) => b.id)).size).toBe(books.length);
    expect(unshelved(shorts).length).toBeLessThanOrEqual(3);
    expect(unshelved(['tate-wa-otto', 'atarashii'])).toEqual(['atarashii']);
  });
  it('say one short line for every book', () => {
    for (const { id, hook } of books) {
      expect(hook, id).not.toBe('');
      expect([...hook].length, hook).toBeLessThanOrEqual(26);
    }
  });
  it('have ten stories in front, each with its line', () => {
    expect(new Set(TEN_STORIES).size).toBe(10);
    for (const id of TEN_STORIES) expect(books.some((b) => b.id === id), id).toBe(true);
  });
  it('never stand two of one colour under each other', () => {
    const grounds = SHELVES.map((s) => groundOf(s.books[0]!.id));
    expect(new Set(grounds).size).toBe(grounds.length);
  });
  it('lend their line to the page of the story; an episode has its first sentence', () => {
    expect(hookOf('teiin-9mei', 'べつの文。')).toBe('文字なし。真上から見た絵だけ');
    expect(hookOf('nai', '電車の中で、止められた。そのあとは言わない。')).toBe('電車の中で、止められた。');
    expect(hookOf('nai', `${'あ'.repeat(60)}。`)).toBe('');
  });
});
