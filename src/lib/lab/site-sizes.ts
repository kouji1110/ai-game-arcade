import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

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
