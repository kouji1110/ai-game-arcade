/**
 * A story told in a closet that fills up (「押し入れ、満員」): `## <what the child outside is counting>`, one paragraph a line.
 * Who stands on which side of the words is written here, one entry a heading; `gap` is how many letters still fit on a line.
 */
export type Who = 'futon' | 'boku' | 'tosan' | 'take' | 'baachan' | 'kaasan' | 'yui' | 'saki';
export interface Part {
  count: string;
  lines: string[];
}
/** `left` and `right` from the wall inwards and from the words outwards: as they stand, from left to right. */
export interface Squeeze {
  gap: number;
  left: readonly Who[];
  right: readonly Who[];
  /** The heap in the corner: sighs, or looks. */
  heap?: 'sigh' | 'awake';
}

export const CLOSET: readonly Squeeze[] = [
  { gap: 13.5, left: ['futon'], right: ['boku'] },
  { gap: 11, left: ['futon'], right: ['boku', 'tosan'] },
  { gap: 9, left: ['futon', 'take'], right: ['boku', 'tosan'] },
  { gap: 7.4, left: ['futon', 'take'], right: ['baachan', 'boku', 'tosan'] },
  { gap: 6, left: ['futon', 'take', 'kaasan'], right: ['baachan', 'boku', 'tosan'] },
  { gap: 4.3, left: ['futon', 'take', 'kaasan'], right: ['baachan', 'boku', 'tosan'], heap: 'sigh' },
  { gap: 1.05, left: ['futon', 'take', 'kaasan'], right: ['yui', 'baachan', 'boku', 'tosan'], heap: 'awake' },
  { gap: 3.05, left: ['futon', 'take', 'kaasan'], right: ['yui', 'baachan', 'boku', 'tosan'] },
];
/** After the light: everybody runs back. */
export const AGAIN: Squeeze = { gap: 4.1, left: ['take', 'kaasan'], right: ['saki', 'boku', 'tosan'] };

export function parseCrowd(body: string): Part[] {
  const parts: Part[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^## (.+)$/.exec(block);
    if (head) parts.push({ count: head[1]!, lines: [] });
    else if (parts.length) parts.at(-1)!.lines.push(block);
    else throw new Error(`Before the first heading: ${block.slice(0, 20)}`);
  }
  if (parts.length !== CLOSET.length + 2) throw new Error(`${parts.length} parts for ${CLOSET.length + 2} pictures`);
  return parts;
}
