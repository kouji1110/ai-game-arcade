/**
 * What stands under the title when somebody sends a link. A phone shows two or three lines of it and cuts the rest off in
 * the middle of a word, so it has to be whole sentences from the beginning: as many as fit, and always the first one.
 */
export const SHARE_ROOM = 70;

/** The end of a sentence, not one inside 「」 or （）. */
const sentencesOf = (text: string): string[] => {
  const out: string[] = [];
  let from = 0;
  let deep = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if ('「（『'.includes(c)) deep++;
    else if ('」）』'.includes(c)) deep = Math.max(0, deep - 1);
    else if (deep === 0 && '。！？'.includes(c) && !'」）』。！？'.includes(text[i + 1] ?? '')) {
      out.push(text.slice(from, i + 1));
      from = i + 1;
    }
  }
  if (text.slice(from).trim()) out.push(text.slice(from));
  return out;
};

export function shareLine(text: string, room = SHARE_ROOM): string {
  let line = '';
  for (const s of sentencesOf(text.trim())) {
    if (line && [...line, ...s].length > room) break;
    line += s;
  }
  return line.trim();
}
