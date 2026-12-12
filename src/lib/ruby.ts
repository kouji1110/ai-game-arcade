export interface RubyPart {
  text: string;
  /** Reading to show above `text`; absent for parts that are already kana. */
  rt?: string;
}

/**
 * Split a title into ruby parts by trimming the kana that the title and its
 * reading share at both ends: 凧あげ + たこあげ -> [凧(たこ), あげ].
 * Falls back to one ruby over the whole title when nothing lines up.
 */
export function rubyParts(title: string, kana: string): RubyPart[] {
  let head = 0;
  while (head < title.length && head < kana.length && title[head] === kana[head]) head++;
  let tail = 0;
  while (
    tail < title.length - head &&
    tail < kana.length - head &&
    title[title.length - 1 - tail] === kana[kana.length - 1 - tail]
  )
    tail++;
  const core = title.slice(head, title.length - tail);
  const reading = kana.slice(head, kana.length - tail);
  if (!core || !reading) return [{ text: title }];
  const parts: RubyPart[] = [];
  if (head) parts.push({ text: title.slice(0, head) });
  parts.push({ text: core, rt: reading });
  if (tail) parts.push({ text: title.slice(title.length - tail) });
  return parts;
}
