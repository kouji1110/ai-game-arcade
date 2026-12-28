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

/** Published cases, newest first. */
export function publishedUso(cases: readonly UsoCase[] = USO_CASES): UsoCase[] {
  return cases.filter((c) => !c.draft).toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt) || cases.indexOf(b) - cases.indexOf(a));
}
