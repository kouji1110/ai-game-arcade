import { describe, expect, it } from 'vitest';
import { decodeSealed, encodeSealed, sealClues } from '../src/lib/sealed';

describe('sealed handouts', () => {
  it('round-trips Japanese HTML', () => {
    const html = '<p>犯人は<strong>番台の主人</strong>です。🔑</p>\n<ul><li>カード5</li></ul>';
    expect(decodeSealed(encodeSealed(html))).toBe(html);
  });

  it('does not leave the text readable or plainly base64', () => {
    const html = '<p>真相: the culprit is Genzo</p>';
    const payload = encodeSealed(html);
    expect(payload).not.toContain('真相');
    expect(payload).not.toContain('culprit');
    expect(payload).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(payload).not.toBe(Buffer.from(html).toString('base64'));
  });

  it('handles long bodies and surrounding whitespace', () => {
    const html = '雪'.repeat(50000);
    expect(decodeSealed(`\n ${encodeSealed(html)} \n`)).toBe(html);
  });

  it('seals the body of each clue card and keeps its title', () => {
    const html =
      '<p>前</p><div class="clues"><details class="clue"><summary><b>1</b>金庫</summary><p>緑の<strong>水</strong></p></details>\n' +
      '<details class="clue"><summary><b>2</b>引き出し</summary><p>空の箱</p></details></div>';
    const { html: out, count } = sealClues(html);
    expect(count).toBe(2);
    expect(out).toContain('<summary><b>1</b>金庫</summary>');
    expect(out).not.toContain('緑の');
    expect(out).not.toContain('空の箱');
    const payloads = [...out.matchAll(/data-sealed="([^"]+)"/g)].map((m) => decodeSealed(m[1]));
    expect(payloads).toEqual(['<p>緑の<strong>水</strong></p>', '<p>空の箱</p>']);
    expect(sealClues('<p>カードなし</p>')).toEqual({ html: '<p>カードなし</p>', count: 0 });
  });
});
