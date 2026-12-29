/**
 * The first `count` sentences of a text, and what is left (owner request 39: a page of a work opens with three sentences at most, the
 * rest stands behind one press). A 「。」 inside 「」 or （） ends nothing.
 */
export function openFirst(text: string, count: number): [open: string, rest: string] {
  let depth = 0;
  let seen = 0;
  for (let i = 0; i < text.length; i += 1) {
    if ('「『（'.includes(text[i]!)) depth += 1;
    else if ('」』）'.includes(text[i]!)) depth = Math.max(0, depth - 1);
    else if (text[i] === '。' && depth === 0 && ++seen === count) return [text.slice(0, i + 1), text.slice(i + 1).trim()];
  }
  return [text, ''];
}
