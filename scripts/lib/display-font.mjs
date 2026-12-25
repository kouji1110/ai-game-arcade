// Helpers for scripts/display-font.mjs: which characters the Japanese heading font must cover, and in which files.
import { createHash } from 'node:crypto';

/** Left in the head by DisplayFont.astro; the build puts the font there. */
export const FONT_PLACEHOLDER = '<meta name="display-font">';
export const FAMILY = 'M PLUS 1 Display';
/** The last resort of `--mincho`: Android and Linux have no Mincho of their own, iPhones, Macs and Windows never fetch it. */
export const MINCHO_FAMILY = 'Tonari Mincho';
const IN_DISPLAY = /font(?:-family)?:[^;]*(?:--display|M PLUS 1 Display)/;
export const IN_MINCHO = /font(?:-family)?:[^;]*--mincho/;

const range = (from, to) => {
  let s = '';
  for (let c = from; c <= to; c++) s += String.fromCodePoint(c);
  return s;
};
/** Kana and the marks of ordinary writing: every page needs them, so they are in the one file that all pages share. */
export const COMMON = [...new Set(`${range(0x3041, 0x3096)}${range(0x30a1, 0x30fc)}　、。〈〉《》「」『』【】〜・！（）：；？／＋−×÷→←↑↓…—–‘’“”◯○●★☆`)].join('');
/** The Latin letters and figures come from Bricolage Grotesque, cut to these and to the one weight that is used. */
export const LATIN = `${range(0x20, 0x7e)}${range(0xa0, 0xff)}`;
export const LATIN_FAMILY = 'Bricolage Grotesque Variable';
/** Always kept somewhere, so text made in the browser still matches. */
export const ALWAYS = [...new Set(COMMON + range(0x3000, 0x303f) + range(0x3041, 0x309f) + range(0x30a0, 0x30ff) + range(0xff01, 0xff5e) + range(0x2010, 0x2027) + range(0x2190, 0x2193))].join('');

/** Text a page can show: everything except scripts and styles in HTML; whole files otherwise (JS strings, JSON). */
export function visibleText(name, content) {
  if (!name.endsWith('.html')) return content;
  return content.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
}

/** Characters outside Latin (Bricolage Grotesque covers those) that the font must contain, sorted. */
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

/** The selectors that set the heading font (or the one `sets` finds), as lists of compounds: [{ tag, classes }, …], the element itself last. */
export function displaySelectors(css, sets = IN_DISPLAY) {
  const found = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!sets.test(m[2])) continue;
    for (const selector of m[1].split(/,(?![^(]*\))/)) {
      const parts = selector.trim().replace(/:not\([^)]*\)|::?[a-z-]+(?:\([^)]*\))?|\[[^\]]*\]/g, '').split(/[\s>+~]+/).filter(Boolean);
      const compounds = parts.map((p) => ({ tag: /^[a-z][a-z0-9]*/i.exec(p)?.[0].toLowerCase(), classes: [...p.matchAll(/\.([\w-]+)/g)].map((c) => c[1]) }));
      if (compounds.length && (compounds.at(-1).tag || compounds.at(-1).classes.length)) found.push(compounds);
    }
  }
  return found;
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** The words of a page that stand in the heading font, by those selectors. (A miss costs one shared slice, no more.) */
export function headingText(html, selectors) {
  const fits = (el, want) => (!want.tag || want.tag === el.tag) && want.classes.every((c) => el.classes.includes(c));
  const stack = [];
  const set = (el) =>
    selectors.some((parts) => {
      if (!fits(el, parts.at(-1))) return false;
      let k = parts.length - 2;
      for (let i = stack.length - 1; i >= 0 && k >= 0; i--) if (fits(stack[i], parts[k])) k--;
      return k < 0;
    });
  let out = '';
  for (const m of visibleText('x.html', html).replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-z][a-z0-9-]*)([^>]*)>|([^<]+)/gi)) {
    if (m[4] !== undefined) {
      if (stack.at(-1)?.on) out += m[4];
      continue;
    }
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const at = stack.findLastIndex((el) => el.tag === tag);
      if (at >= 0) stack.length = at;
    } else if (!VOID.has(tag) && !m[3].endsWith('/')) {
      const el = { tag, classes: (/\bclass="([^"]*)"/.exec(m[3])?.[1] ?? '').split(/\s+/) };
      el.on = stack.at(-1)?.on || set(el);
      stack.push(el);
    }
  }
  return out;
}

/** Slices of the characters that are not common, the most used together. `pages` are sets of characters. */
export function slices(chars, pages, size = 60) {
  const uses = new Map([...chars].map((c) => [c, 0]));
  for (const p of pages) for (const c of p) if (uses.has(c)) uses.set(c, uses.get(c) + 1);
  const order = [...uses].sort((a, b) => b[1] - a[1] || a[0].codePointAt(0) - b[0].codePointAt(0)).map(([c]) => c);
  return Array.from({ length: Math.ceil(order.length / size) }, (_, i) => order.slice(i * size, (i + 1) * size).join(''));
}

/** `U+3041-3096,U+4E00` */
export function unicodeRange(chars) {
  const cps = [...new Set([...chars].map((c) => c.codePointAt(0)))].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < cps.length; i++) {
    const from = cps[i];
    while (cps[i + 1] === cps[i] + 1) i++;
    const hex = (n) => n.toString(16).toUpperCase();
    out.push(from === cps[i] ? `U+${hex(from)}` : `U+${hex(from)}-${hex(cps[i])}`);
  }
  return out.join(',');
}
export const fontFace = (url, chars, family = FAMILY, weight = '100 900') => `@font-face{font-family:'${family}';src:url(${url}) format('woff2');font-weight:${weight};font-display:swap;unicode-range:${unicodeRange(chars)}}`;

/** Short content hash for a cache-safe file name. */
export function shortHash(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 10);
}

/** Put the font into a page's head. */
export function fillPlaceholder(html, head) {
  return html.split(FONT_PLACEHOLDER).join(head);
}
