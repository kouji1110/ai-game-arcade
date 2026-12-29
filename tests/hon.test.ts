import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import made from '../src/data/hon.json';
import loose from '../src/data/hon-loose.json';
import { HON, bookOf, looseOf, madeOf, megabytes, wordsHash } from '../src/lib/hon';

const raw = (id: string) => readFileSync(`src/content/stories/${id}.md`, 'utf8');
const body = (id: string) => /^---\n[\s\S]*?\n---\n([\s\S]*)$/.exec(raw(id))![1];
const AGAIN = 'the words have changed: node scripts/ts.mjs scripts/hon.mts (see its head)';

describe('となり町文庫', () => {
  it('puts every story into one book at most, and only stories that are out and can stand on paper', () => {
    const all = HON.flatMap((h) => h.stories);
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) {
      expect(raw(id), id).toMatch(/^draft: false$/m);
      expect(raw(id), id).not.toMatch(/^(cross|plans|onair|crowd|flyer|interp|treaty|relay|hourly|pad|guide|pillar): true$|^(shrink|stairs|pictures):/m);
    }
  });

  it.each(HON.map((h) => [h.id, h.stories] as const))('%s has the words of the site in it', (id, stories) => {
    expect(madeOf(id)?.words, AGAIN).toBe(wordsHash(stories.map(body)));
  });

  it.each(Object.keys(made))('%s lies there as a PDF and an EPUB of the size the page says', (id) => {
    const m = madeOf(id)!;
    const book = HON.find((h) => h.id === id);
    if (!book) expect(m.words, AGAIN).toBe(wordsHash([body(id)]));
    for (const kind of ['pdf', 'epub'] as const) expect(statSync(`public/stories/hon/${id}.${kind}`).size).toBe(m[kind]);
    expect(readFileSync(`public/stories/hon/${id}.pdf`).subarray(0, 5).toString()).toBe('%PDF-');
    expect(readFileSync(`public/stories/hon/${id}.epub`).subarray(30, 58).toString()).toBe('mimetypeapplication/epub+zip');
    if (book) expect(existsSync(`public/stories/hon/${id}.jpg`)).toBe(true);
  });

  it.each(Object.keys(loose))('%s, printed from its own page, says what the page says', (id) => {
    expect(looseOf(id)!.words, 'the words have changed: scripts/ema-pdf.mjs').toBe(wordsHash([body(id)]));
    expect(statSync(`public/stories/hon/${id}.pdf`).size).toBe(looseOf(id)!.pdf);
  });

  it('knows the book of a serial and says sizes shortly', () => {
    expect(bookOf('shuuten-no-wasuremono-03')?.id).toBe('shuuten-no-wasuremono');
    expect(bookOf('tate-wa-otto')).toBeUndefined();
    expect(megabytes(2_705_382)).toBe('2.6MB');
    expect(megabytes(20)).toBe('0.1MB');
  });
});
