import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { evenly } from './ichimoji';

let known: [string, number][] | null = null;
/** The files this site really sends, by name, with their sizes as they are at this build. */
export function siteSizes(): [string, number][] {
  if (known) return known;
  const files: [string, number][] = [];
  const look = (dir: string) => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, f.name);
      if (f.isDirectory()) look(path);
      else files.push([f.name, statSync(path).size]);
    }
  };
  look('public');
  return (known = files.filter(([, n]) => n > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
}
/** A thousand of them, taken evenly from the smallest to the largest: by name, every seventh could be the same kind of file. In the order of their names. */
export const siteThousand = (): [string, number][] =>
  evenly(siteSizes().toSorted((a, b) => a[1] - b[1]), 1000).toSorted((a, b) => (a[0] < b[0] ? -1 : 1));
