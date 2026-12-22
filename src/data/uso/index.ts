import type { UsoCase } from '../../lib/uso';
import { BUCHO } from './bucho';
import { FUNA } from './funa';

export const USO_CASES: readonly UsoCase[] = [BUCHO, FUNA];

/** Published cases, newest first. */
export function publishedUso(cases: readonly UsoCase[] = USO_CASES): UsoCase[] {
  return cases.filter((c) => !c.draft).toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
