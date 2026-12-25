/**
 * A story with an interpreter who learned the language from cookery books (「弱火で末永く」): `町長: ` and `市長: ` what was
 * really said, `訳: ` what arrived at the other side, `地: ` what happened. A translation belongs to the line before it; without one
 * the words needed none (once the real interpreter is back, the reader gets only what the mayors say).
 */
export type Turn =
  | { kind: 'scene'; text: string }
  | { kind: 'told'; text: string }
  | { kind: 'said'; who: 'chocho' | 'shicho'; text: string; served?: string };

const WHO = { 町長: 'chocho', 市長: 'shicho' } as const;

export function parseInterp(body: string): Turn[] {
  const turns: Turn[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const scene = /^## (.+)$/.exec(block);
    const line = /^(地|訳|町長|市長): (.+)$/.exec(block);
    const last = turns.at(-1);
    if (scene) turns.push({ kind: 'scene', text: scene[1]! });
    else if (line?.[1] === '地') turns.push({ kind: 'told', text: line[2]! });
    else if (line?.[1] === '訳' && last?.kind === 'said' && !last.served) last.served = line[2]!;
    else if (line && line[1] !== '訳') turns.push({ kind: 'said', who: WHO[line[1] as keyof typeof WHO], text: line[2]! });
    else throw new Error(`Nobody says this: ${block.slice(0, 20)}`);
  }
  return turns;
}

/** The words alone, for counting and for the search page. */
export const interpText = (body: string): string => body.replace(/^## .*$/gm, '').replace(/^(地|訳|町長|市長): /gm, '');
