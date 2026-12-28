import { readFileSync } from 'node:fs';
import { USO_HANDS, type UsoCase, type UsoHand } from '../../src/lib/uso.ts';

/** Which font writes for which hand. */
export const HAND_FONTS: Record<UsoHand, [name: string, weight: number]> = {
  marker: ['yusei-magic', 400],
  child: ['yomogi', 400],
  pen: ['klee-one', 600],
};
const TRUTHS: Record<string, string> = { bucho: 'BuchoTruth', funa: 'FunaTruth', yukidaruma: 'YukidarumaTruth', tokei: 'TokeiTruth', tebukuro: 'TebukuroTruth', hachiji: 'HachijiTruth', jitensha: 'JitenshaTruth', ebi: 'EbiTruth', kanransha: 'KanranshaTruth' };
const wide = (s: string) => s.replace(/\d/g, (d) => String.fromCharCode(d.charCodeAt(0) + 0xfee0));

/** Every letter each hand writes in a case: titles, lines and times of its records, and the papers after the answer. */
export function handLetters(item: UsoCase): Partial<Record<UsoHand, string>> {
  const text: Partial<Record<UsoHand, string>> = {};
  const add = (hand: UsoHand | undefined, s: string) => {
    if (hand) text[hand] = (text[hand] ?? '') + s;
  };
  for (const doc of item.docs) {
    add(USO_HANDS[doc.kind], doc.title + doc.lines.map((l) => `${l.at ?? ''}${l.text}`).join('') + (doc.kind === 'jidoukai' ? doc.lines.map((l) => l.who ?? '').join('') : ''));
    if (doc.kind === 'denchu') add('marker', '部長はそらの家'); // the strips to tear off
    if (doc.kind === 'genkou') add('child', wide(doc.lines.map((l) => `${l.at ?? ''}${l.text}`).join('')));
  }
  const truth = readFileSync(`src/components/${TRUTHS[item.slug]}.astro`, 'utf8');
  for (const m of truth.matchAll(/uso-doc is-\w+ is-(marker|child|pen)"[\s\S]*?uso-after-note">([\s\S]*?)<\/p>/g)) add(m[1] as UsoHand, m[2]!.replace(/<[^>]+>/g, ''));
  return Object.fromEntries(Object.entries(text).map(([hand, s]) => [hand, [...new Set(s.replace(/\s/g, ''))].sort().join('')]));
}
