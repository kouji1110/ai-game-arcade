import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { ALWAYS, COMMON, FONT_PLACEHOLDER, IN_MINCHO, MINCHO_FAMILY, displaySelectors, fillPlaceholder, fontChars, fontFace, headingText, shortHash, slices, unicodeRange, visibleText } from '../scripts/lib/display-font.mjs';

const subsetFont = createRequire(import.meta.url)('subset-font') as (font: Buffer, text: string, how: object) => Promise<Buffer>;

describe('display font subset', () => {
  it('closes the holes around 「 」 、 。 in headings: palt is in the font, and in what is cut from it (scripts/heading-palt.py)', async () => {
    const cut = await subsetFont(readFileSync('fonts/m-plus-1-800.woff2'), '点（、）を', { targetFormat: 'sfnt' });
    expect(cut.includes('palt')).toBe(true);
  });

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

  it('puts the font where the page left room for it', () => {
    expect(fillPlaceholder(`<head>${FONT_PLACEHOLDER}</head>`, '<link>')).toBe('<head><link></head>');
  });

  it('gives a page the kanji that stand in the heading font, as the styles say', () => {
    const css = 'h1,h2{font-family:var(--display)}.card strong:hover{font-family:var(--display);color:red}.btn.big{font-family:"M PLUS 1 Display"}p{font-family:var(--mincho)}';
    const selectors = displaySelectors(css);
    expect(selectors).toHaveLength(4);
    const own = headingText('<h2 class="x">見<b>出</b>し</h2><p>長い<img src="a">文</p><div class="card"><i><strong>札</strong></i></div><strong>外</strong><a class="btn big">押</a><a class="btn">小</a><script>"裏"</script>', selectors);
    expect(own).toBe('見出し札押');
  });

  it('finds the long texts too, and asks for their Mincho only after every one a device may have', () => {
    const selectors = displaySelectors('.paper{font-family:var(--mincho)}h1{font-family:var(--display)}.kz{font:400 1rem/1 "Fude",var(--mincho)}', IN_MINCHO);
    expect(headingText('<h1>題</h1><div class="paper"><p>山<b>岡</b></p></div><p>外</p><i class="kz">筆</i>', selectors)).toBe('山岡筆');
    const stack = /--mincho:([^;]+);/.exec(readFileSync('src/styles/tokens.css', 'utf8'))![1]!.split(',').map((s) => s.trim());
    expect(stack.slice(-2)).toEqual([`'${MINCHO_FAMILY}'`, 'serif']);
  });

  it('puts every other character in exactly one slice, the most used first', () => {
    const cut = slices('亜伊宇絵尾', [new Set('宇絵'), new Set('絵')], 2);
    expect(cut).toEqual(['絵宇', '亜伊', '尾']);
  });

  it('writes ranges a browser understands, and keeps kana for every page', () => {
    expect(unicodeRange('あいう一')).toBe('U+3042,U+3044,U+3046,U+4E00');
    expect(unicodeRange('ぁあぃい')).toBe('U+3041-3044');
    expect(fontFace('/f.woff2', '一')).toContain('unicode-range:U+4E00');
    for (const c of 'ぁんァヶー、。「」！？') expect(COMMON).toContain(c);
    for (const c of COMMON) expect(ALWAYS).toContain(c);
  });

  it('names the file by its content', () => {
    expect(shortHash(Buffer.from('a'))).toMatch(/^[0-9a-f]{10}$/);
    expect(shortHash(Buffer.from('a'))).not.toBe(shortHash(Buffer.from('b')));
  });
});
