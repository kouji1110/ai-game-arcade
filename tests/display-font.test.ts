import { describe, expect, it } from 'vitest';
import { ALWAYS, FONT_PLACEHOLDER, fillPlaceholder, fontChars, shortHash, visibleText } from '../scripts/lib/display-font.mjs';

describe('display font subset', () => {
  it('keeps kana and punctuation even when no page uses them', () => {
    const chars = fontChars([]);
    for (const ch of 'ゐヴ、。「」！？…') expect(chars).toContain(ch);
    expect(chars.length).toBe([...ALWAYS].length);
  });

  it('adds the kanji a page uses, once, and leaves Latin to the Latin face', () => {
    const chars = fontChars(['今日の問題 Hello 123', '今日']);
    expect(chars).toContain('今');
    expect(chars).toContain('題');
    expect(chars).not.toContain('H');
    expect(chars.split('今').length).toBe(2);
  });

  it('reads the visible text of a page, not its scripts or styles', () => {
    const html = '<style>a{content:"鬱"}</style><h1>見出し</h1><script>const x="鷹"</script>';
    expect(visibleText('a.html', html)).toBe('<h1>見出し</h1>');
    expect(visibleText('a.js', 'const x="鷹"')).toContain('鷹');
  });

  it('fills every placeholder with the built URL', () => {
    const html = `<link href="${FONT_PLACEHOLDER}"><style>src:url('${FONT_PLACEHOLDER}')</style>`;
    const out = fillPlaceholder(html, '/_astro/f.abc.woff2');
    expect(out).not.toContain(FONT_PLACEHOLDER);
    expect(out.split('/_astro/f.abc.woff2').length).toBe(3);
  });

  it('names the file by its content', () => {
    expect(shortHash(Buffer.from('a'))).toMatch(/^[0-9a-f]{10}$/);
    expect(shortHash(Buffer.from('a'))).not.toBe(shortHash(Buffer.from('b')));
  });
});
