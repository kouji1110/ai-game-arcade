import { describe, expect, it } from 'vitest';
import { beforeTheEnd, dotsOf, fold, nearTitles, piecesOf, plainLines, ranked, search, snippet, termsOf, textFragment, written, type SagasuWork } from '../src/lib/sagasu';

const works: SagasuWork[] = [
  { k: '小説', t: '傘が二本', h: '/stories/a/', l: [{ s: '雨は降っていない。' }] },
  { k: '一生', t: 'ハンナ・コヴァルスカ', h: '/lives/h/', u: 1, b: 1945, l: [{ a: 1, s: '傘と地図をもらう。' }, { a: 22, s: '傘、また傘。' }, { a: 22, s: '地図をなくす。' }] },
  { k: 'ゲーム', t: 'メモ', y: 'めも', h: '/games/m/', l: [{ s: 'ＡＩのメモ' }] },
];

describe('ことばでさがす', () => {
  it('folds width and case without moving any letter', () => {
    expect(fold('ＡＩのメモ')).toBe('aiのメモ');
    for (const t of ['㍿ＡBカ', 'İstanbul', '1月']) expect(fold(t)).toHaveLength(t.length);
  });
  it('leaves out one kana alone, but keeps one kanji', () => {
    expect(termsOf('あ')).toEqual([]);
    expect(termsOf('雪　めも')).toEqual(['雪', 'めも']);
  });
  it('counts, and puts a title before a text', () => {
    const found = ranked(search(works, '傘'));
    expect(found.map((f) => [f.work.t, f.count, f.titled])).toEqual([['傘が二本', 0, true], ['ハンナ・コヴァルスカ', 3, false]]);
    expect(search(works, 'めも')[0].work.k).toBe('ゲーム');
  });
  it('needs every word, and prefers the line that has them all', () => {
    const [only, ...rest] = search(works, '傘 地図');
    expect(rest).toEqual([]);
    expect(only.hits.map((h) => h.a)).toEqual([1]);
  });
  it('marks a year of a life once', () => {
    expect(dotsOf(search(works, '傘')).map((d) => [d.year, d.age])).toEqual([[1946, 1], [1967, 22]]);
  });
  it('cuts a long line around the word and keeps every letter it shows', () => {
    const s = `${'あ'.repeat(80)}。その日は雪だった。${'い'.repeat(80)}`;
    const hit = search([{ k: '小説', t: '', h: '', l: [{ s }] }], '雪')[0].hits[0];
    const parts = snippet(hit);
    expect(parts.filter((p) => p.hit).map((p) => p.s)).toEqual(['雪']);
    expect(parts.map((p) => p.s).join('')).toMatch(/^…その日は雪だった。い+…$/);
    expect(decodeURIComponent(textFragment(hit))).toBe('#:~:text=その日は雪だった');
    expect(textFragment({ s: '雪の話', at: [[0, 1]], off: '紹介文' })).toBe('');
  });
  it('finds words, not letters in a row', () => {
    const one = (s: string): SagasuWork => ({ k: '小説', t: s, h: '', l: [{ s }] });
    const texts = [one('鍵を確かめる'), one('カメラを買う'), one('カメの部長'), one('亀が鳴く')];
    for (const q of ['カメ', '亀', 'かめ']) expect(search(texts, q).map((f) => f.work.t), q).toEqual(['カメの部長', '亀が鳴く']);
    // Nothing as a word: the letters in a row are better than nothing.
    expect(search(texts, 'メラ').map((f) => f.work.t)).toEqual(['カメラを買う']);
  });
  it('turns kana into the usual writing', () => {
    expect(written('でんわ')).toBe('電話');
    expect(written('電話')).toBeUndefined();
  });
  it('reads a page as plain lines and stops before the end of a story', () => {
    expect(plainLines('## 4月\n\n**名前**は<ruby>雪<rt>ゆき</rt></ruby>。\n\n---\n\n- 一つ')).toEqual(['4月', '名前は 雪 。', '一つ']);
    expect(beforeTheEnd([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe('nearTitles', () => {
  const titled = (t: string, y?: string): SagasuWork => ({ k: 'ゲーム', t, y, h: '/', l: [] });
  const shelf = [titled('のり巻きがこっちを見ている', 'のりまきがこっちをみている'), titled('ひざにねこがいるので'), titled('1杯めはうすい'), titled('ダイヤ'), titled('弔辞の直し')];
  const near = (q: string) => nearTitles(shelf, q).map((w) => w.t);

  it('finds a title that is remembered a little wrongly, or typed in kana', () => {
    expect(near('のり巻きがこちらを見てる')).toEqual(['のり巻きがこっちを見ている']);
    expect(near('のりまきがこっちみてる')).toEqual(['のり巻きがこっちを見ている']);
    expect(near('ひざのうえにねこがいる')).toEqual(['ひざにねこがいるので']);
    expect(near('弔辞なおし')).toEqual(['弔辞の直し']);
    expect(near('一杯めは、うすい')).toEqual(['1杯めはうすい']);
  });

  it('takes a phrase apart when it is no title', () => {
    expect(piecesOf('電話のゲーム')).toEqual({ words: '電話', kind: 'ゲーム' });
    expect(search(shelf, piecesOf('猫がひざに').words).map((f) => f.work.t)).toEqual(['ひざにねこがいるので']);
    expect(piecesOf('お茶のうすいやつ').words).toBe('お茶 うすい');
    expect(piecesOf('のは').words).toBe('');
  });

  it('puts a work first that has one of the words in its title', () => {
    const seats: SagasuWork[] = [
      { k: '小説', t: '朝の会', h: '/', l: [{ s: '席を決める。席を決めるのは先生。' }] },
      { k: 'ゲーム', t: '席替え', h: '/', l: [{ s: '教室の席替えを決めるパズル。' }] },
    ];
    expect(search(seats, '席をきめる')).toEqual([]);
    expect(ranked(search(seats, piecesOf('席をきめる').words)).map((f) => f.work.t)).toEqual(['席替え', '朝の会']);
  });

  it('says nothing when nothing is near', () => {
    expect(near('ほげほげ')).toEqual([]);
    expect(near('や')).toEqual([]);
    expect(near('宇宙飛行士の昼ごはん')).toEqual([]);
  });
});
