import { RECENT_KEY, parseLast } from '../lib/last-seen';
import { LIFE_SHIORI_KEY, parseLifeShiori } from '../lib/life-shiori';
import { SHIORI_KEY, parseShiori, resumePosition } from '../lib/shiori';
import { lifeToRead, type LifeInfo } from '../lib/streak';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** The one line under the name of the site: what this visitor left half read, whichever was read last. */
export function goOn(): void {
  const link = document.querySelector<HTMLAnchorElement>('[data-top-on]');
  const kept = document.querySelector('[data-you-data]')?.textContent;
  if (!link || !kept) return;
  const { lives } = JSON.parse(kept) as { lives: (LifeInfo & { slug: string; href: string })[] };
  const shiori = parseShiori(read(SHIORI_KEY));
  const story = parseLast(read(RECENT_KEY)).flatMap((w) => {
    const id = /\/stories\/([^/]+)\/$/.exec(w.href)?.[1];
    return id && resumePosition(shiori[id]) !== undefined ? [{ at: shiori[id]!.at, href: `${w.href}#tsuzuki`, words: `続きを読む「${w.title}」` }] : [];
  }).toSorted((a, b) => b.at - a.at)[0];
  const marks = parseLifeShiori(read(LIFE_SHIORI_KEY));
  const life = lifeToRead(marks, new Map(lives.map((l) => [l.slug, l])));
  const person = life && lives.find((l) => l.slug === life.slug);
  const lived = life && person && { at: marks[life.slug]!.at, href: `${person.href}#age-${life.age}`, words: `続きを読む「${person.name}の一生」${life.age}歳から` };
  const on = story && (!lived || story.at >= lived.at) ? story : lived;
  if (!on) return;
  link.href = on.href;
  link.querySelector('span')!.textContent = on.words;
  link.hidden = false;
  document.querySelector<HTMLElement>('[data-top-hall]')!.hidden = true;
}
