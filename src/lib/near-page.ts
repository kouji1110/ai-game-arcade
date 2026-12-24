/** For the page that is not there (404.astro): which published works have nearly the address somebody typed. */
export interface Known {
  kind: string;
  title: string;
  href: string;
}

/** How many letters have to be added, dropped, changed or swapped with their neighbour to turn one word into the other. */
export function steps(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let n = Math.min(rows[i - 1]![j]! + 1, row[j - 1]! + 1, rows[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) n = Math.min(n, rows[i - 2]![j - 2]! + 1);
      row.push(n);
    }
    rows.push(row);
  }
  return rows[a.length]![b.length]!;
}

const words = (path: string) => path.toLowerCase().split(/[?#]/)[0]!.replace(/\.html?$/, '').split('/').filter((w) => w && w !== 'index');
const plain = (word: string) => word.replace(/[^a-z0-9]/g, '');

/** At most `most` works, the nearest first; none when nothing is really near (a third of the letters may be wrong). */
export function nearPages<T extends Known>(typed: string, known: readonly T[], most = 3): T[] {
  const asked = words(typed).map(plain).filter((w) => w.length > 1).slice(0, 6);
  if (!asked.length) return [];
  return known
    .map((page) => {
      const own = plain(words(page.href).at(-1) ?? '');
      const far = Math.min(
        ...asked.map((w) => {
          if (w.length > 60 || !own) return 1;
          // Half a name counts too, when it is long enough to mean this one.
          const part = Math.min(w.length, own.length) >= 4 && (own.startsWith(w) || w.startsWith(own)) ? 0.2 : 1;
          return Math.min(part, steps(w, own) / Math.max(w.length, own.length));
        }),
      );
      return { page, far };
    })
    .filter((p) => p.far <= 0.34)
    .sort((a, b) => a.far - b.far)
    .slice(0, most)
    .map((p) => p.page);
}
