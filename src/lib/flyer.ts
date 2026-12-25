/**
 * A story in the small print of mail-order flyers (「※個人の感想です」): `## 第112号　…` a flyer, `！ ` one claim in large
 * letters, `※ ` the note under it. The notes are counted here, because they name each other's numbers (4から6は…).
 */
export interface Claim {
  n: number;
  text: string;
  note: string;
  /** How loud it is: the number of ！ in it, at most 5. */
  loud: number;
  /** 「…」: words of a customer, so a face stands beside them. */
  voice: boolean;
}
export interface Flyer {
  issue: string;
  fair: string;
  claims: Claim[];
}

export function parseFlyers(body: string): Flyer[] {
  const flyers: Flyer[] = [];
  let open: string | undefined;
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^## (\S+?)　(.+)$/.exec(block);
    const flyer = flyers.at(-1);
    if (head && open === undefined) flyers.push({ issue: head[1]!, fair: head[2]!, claims: [] });
    else if (flyer && block.startsWith('！ ') && open === undefined) open = block.slice(2);
    else if (flyer && block.startsWith('※ ') && open !== undefined) {
      const loud = Math.min(5, open.split('！').length - 1);
      flyer.claims.push({ n: flyer.claims.length + 1, text: open, note: block.slice(2), loud, voice: open.startsWith('「') });
      open = undefined;
    } else throw new Error(`A claim needs its note, and a note its claim: ${block.slice(0, 20)}`);
  }
  if (open !== undefined) throw new Error(`No note under: ${open}`);
  return flyers;
}

/** The words alone, for counting and for the search page. */
export const flyerText = (body: string): string => body.replace(/^## /gm, '').replace(/^[！※] /gm, '');
