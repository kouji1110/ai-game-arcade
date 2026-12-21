import { describe, expect, it } from 'vitest';
import { planCard, cardAddress, cardDate, cardFileName, clampLines, drawShareCard, wrapLines, CARD_H, CARD_W } from '../src/lib/share-card';

const oneEach = (s: string) => [...s].length * 10;

describe('share card layout', () => {
  it('wraps Japanese text by width and keeps paragraphs', () => {
    expect(wrapLines('あいうえおかきくけこ\nさしす', 50, oneEach)).toEqual(['あいうえお', 'かきくけこ', 'さしす']);
  });

  it('does not start a line with 。 or 、', () => {
    expect(wrapLines('あいうえお。かき', 50, oneEach)).toEqual(['あいうえお。', 'かき']);
  });

  it('drops empty lines', () => {
    expect(wrapLines('あ\n\n  \nい', 100, oneEach)).toEqual(['あ', 'い']);
  });

  it('clamps with an ellipsis', () => {
    expect(clampLines(['あいう', 'えお', 'かき'], 2)).toEqual(['あいう', 'え…']);
    expect(clampLines(['あ'], 2)).toEqual(['あ']);
  });

  it('dates and names in Japan time', () => {
    const late = new Date('2026-12-21T16:30:00Z'); // 22日 1:30 JST
    expect(cardDate(late)).toBe('2026年12月22日');
    expect(cardFileName('hinata-neko', late)).toBe('hinata-neko-20261222.png');
  });

  it('shortens the address', () => {
    expect(cardAddress('https://ai.degucha.com/games/hinata-neko/')).toBe('ai.degucha.com/games/hinata-neko/');
    expect(cardAddress('not a url')).toBe('not a url');
  });

  it('draws title, result and address on the canvas', () => {
    const texts: string[] = [];
    const noop = () => {};
    const ctx = new Proxy(
      { fillText: (t: string) => texts.push(t), measureText: (s: string) => ({ width: [...s].length * 40 }) },
      { get: (target, key) => (key in target ? target[key as keyof typeof target] : noop), set: () => true },
    ) as unknown as CanvasRenderingContext2D;
    drawShareCard(ctx, {
      title: 'ひなたねこ',
      body: 'ひなたねこ 12/21 今日の問題\n3問解きました・4:12・ヒントなし',
      url: 'https://ai.degucha.com/games/hinata-neko/',
      now: new Date('2026-12-21T03:00:00Z'),
      image: { width: 1600, height: 1000 } as unknown as CanvasImageSource,
      display: 'sans-serif',
      sans: 'sans-serif',
    });
    expect(texts).toContain('2026年12月21日');
    expect(texts).toContain('ひなたねこ');
    expect(texts.join('')).toContain('3問解きました');
    expect(texts).toContain('ai.degucha.com/games/hinata-neko/');
    expect(CARD_W).toBe(1080);
    expect(CARD_H).toBe(1350);
  });
});

describe('share card height', () => {
  it('grows with the text but stays within 4:5', () => {
    const ctx = { font: '', measureText: (s: string) => ({ width: [...s].length * 44 }) } as unknown as CanvasRenderingContext2D;
    const base = { title: 'あ', url: 'https://x/', now: new Date(), display: 'a', sans: 'a' };
    const short = planCard(ctx, { ...base, body: '1行' });
    const long = planCard(ctx, { ...base, body: 'あ'.repeat(200) });
    expect(short.height).toBeLessThan(long.height);
    expect(long.bodyLines).toHaveLength(5);
    expect(long.height).toBeLessThanOrEqual(1350);
  });
});

describe('cardBody', () => {
  it('drops the game name the card already shows', async () => {
    const { cardBody } = await import('../src/lib/share-card');
    expect(cardBody('ひなたねこ', 'ひなたねこ 12/21 今日の問題\n3問')).toBe('12/21 今日の問題\n3問');
    expect(cardBody('ひなたねこ', 'ひなたねこ\n3問')).toBe('3問');
    expect(cardBody('凧', '520点')).toBe('520点');
  });
});
