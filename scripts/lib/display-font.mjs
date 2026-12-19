// Helpers for scripts/display-font.mjs: which characters the Japanese heading font must cover.
import { createHash } from 'node:crypto';

/** Placeholder written by BaseLayout; replaced with the built font's URL after the build. */
export const FONT_PLACEHOLDER = '__DISPLAY_FONT_URL__';

/** Kana, CJK punctuation and full-width forms are always kept, so text made in the browser still matches. */
export const ALWAYS = (() => {
  let s = '';
  const add = (from, to) => {
    for (let c = from; c <= to; c++) s += String.fromCodePoint(c);
  };
  add(0x3000, 0x303f); // CJK symbols and punctuation
  add(0x3041, 0x309f); // hiragana
  add(0x30a0, 0x30ff); // katakana
  add(0xff01, 0xff5e); // full-width ASCII
  add(0x2010, 0x2027); // dashes, quotes, ellipsis
  add(0x2190, 0x2193); // arrows
  return s;
})();

/** Text a page can show: everything except scripts and styles in HTML; whole files otherwise (JS strings, JSON). */
export function visibleText(name, content) {
  if (!name.endsWith('.html')) return content;
  return content.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
}

/** Characters outside Latin (Bricolage Grotesque covers those) that the subset must contain, sorted. */
export function fontChars(texts) {
  const set = new Set(ALWAYS);
  for (const t of texts) {
    for (const ch of t) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x2000 && !(cp >= 0xd800 && cp <= 0xdfff) && !(cp >= 0xfe00 && cp <= 0xfe0f)) set.add(ch);
    }
  }
  return [...set].sort((a, b) => a.codePointAt(0) - b.codePointAt(0)).join('');
}

/** Short content hash for a cache-safe file name. */
export function shortHash(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 10);
}

/** Put the built font's URL into a page. */
export function fillPlaceholder(html, url) {
  return html.split(FONT_PLACEHOLDER).join(url);
}
