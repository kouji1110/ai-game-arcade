// Markdown trims the start of a document body, so the full-width space that
// indents a story's first paragraph is lost. The story page uses this check to
// indent the first paragraph with CSS instead, but only when the other
// paragraphs are indented the same way.

const INDENT = '　';
// Paragraphs that open with a bracket are not indented in Japanese typesetting.
const NO_INDENT = /^[「『（(〈《【“"]/;

export function needsFirstIndent(body: string): boolean {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^[ \t\n]+/, ''))
    .filter((p) => p !== '' && !/^(-{3,}|\*{3,})$/.test(p.trim()));
  if (paragraphs.length < 2) return false;
  const [first, ...rest] = paragraphs;
  if (first.startsWith(INDENT) || NO_INDENT.test(first)) return false;
  return rest.some((p) => p.startsWith(INDENT));
}
