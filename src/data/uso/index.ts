import type { UsoCase } from '../../lib/uso';
import { BUCHO } from './bucho';
import { EBI } from './ebi';
import { FUNA } from './funa';
import { HACHIJI } from './hachiji';
import { JITENSHA } from './jitensha';
import { KANRANSHA } from './kanransha';
import { TEBUKURO } from './tebukuro';
import { TOKEI } from './tokei';
import { YUKIDARUMA } from './yukidaruma';

export const USO_CASES: readonly UsoCase[] = [BUCHO, FUNA, YUKIDARUMA, TOKEI, TEBUKURO, HACHIJI, JITENSHA, EBI, KANRANSHA];

/** What the walls, the lists and the counts need of a case. */
export type CaseCard = Pick<UsoCase, 'slug' | 'nick' | 'title' | 'summary' | 'publishedAt' | 'draft' | 'aiTools' | 'minutes' | 'intro'>;
/** 「川に入ったのは私です」: one tells its liar what one thinks of him instead of pressing two lines, so it has a page of its own (/mysteries/toda/, src/lib/toda.ts). Everywhere else it is one of the cases. */
export const TODA: CaseCard = {
  slug: 'toda',
  nick: '戸田さん',
  title: '川に入ったのは私です',
  summary: '川で子どもを助けた人の話が、残っている紙と合いません。問いつめると逃げるので、先にほめます。',
  publishedAt: '2026-12-29',
  draft: false,
  aiTools: ['Claude Opus 5.6'],
  minutes: 6,
  intro: ['11年前、川に落ちた子どもを助けたのは私です。何でも聞いてください。'],
};
/** Every published case that is opened from /mysteries/, newest first: the ones of two lines, and 戸田さん. */
export const publishedCases = (): CaseCard[] => [TODA, ...publishedUso()].filter((c) => !c.draft).toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));

/** Published cases, newest first. */
export function publishedUso(cases: readonly UsoCase[] = USO_CASES): UsoCase[] {
  return cases.filter((c) => !c.draft).toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt) || cases.indexOf(b) - cases.indexOf(a));
}
