/**
 * 「あなただけが知っていること」 on the pages where lives are read: notices which of the lines with a second half were read,
 * and opens what the reader can know at a year whose other half they read before.
 */
import { KNOWN_ASKED } from '../lib/storage-keys';
import { addHalf, openedOf, readHalves } from '../lib/shitteiru/keep';

/** Long enough to have read a line, too long for one that is only passed on the way down. */
const READ_MS = 1300;

export function lifeKnown(signal: AbortSignal): void {
  const lines = document.querySelectorAll<HTMLElement>('[data-half]');
  if (!lines.length) return;
  // Before anything is read, so that nothing opens under the eyes of somebody who is reading.
  const known = readHalves();
  for (const note of document.querySelectorAll<HTMLElement>('[data-known-other]')) note.hidden = !known.has(note.dataset.knownOther!);

  // Somebody came for this very line: under it stands the way back to the thing they were looking at.
  let asked: string[] = [];
  try { asked = (sessionStorage.getItem(KNOWN_ASKED) ?? '').split(' '); } catch { /* no way back but the browser's */ }
  const line = [...lines].find((l) => l.dataset.half === asked[0]);
  const page = document.querySelector<HTMLAnchorElement>('[data-known-pairs] a')?.href;
  if (line && page && asked[1] && !line.nextElementSibling?.matches('.kn-back')) {
    const back = Object.assign(document.createElement('a'), { href: `${page}#${asked[1]}`, textContent: `← 「${asked[2]}」にもどる`, className: 'btn kn-back' });
    line.append(document.createElement('br'), back);
  }

  const news = document.querySelector<HTMLElement>('[data-known-pairs]');
  const before = news ? openedOf(news.dataset.knownPairs!, known) : 0;
  const tell = () => {
    const opened = news ? openedOf(news.dataset.knownPairs!, readHalves()) - before : 0;
    if (!news || opened < 1) return;
    news.querySelector('[data-known-n]')!.textContent = String(opened);
    news.hidden = false;
  };

  const waiting = new Map<Element, number>();
  const stop = (line: Element) => {
    clearTimeout(waiting.get(line));
    waiting.delete(line);
  };
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        stop(target);
        if (!isIntersecting) continue;
        waiting.set(target, window.setTimeout(() => {
          if (document.hidden) return;
          addHalf((target as HTMLElement).dataset.half!);
          seen.unobserve(target);
          tell();
        }, READ_MS));
      }
    },
    { threshold: 0.9 },
  );
  for (const line of lines) if (!known.has(line.dataset.half!)) seen.observe(line);
  signal.addEventListener('abort', () => {
    seen.disconnect();
    for (const line of [...waiting.keys()]) stop(line);
  });
}
