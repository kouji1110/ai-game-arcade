/** The sheet on the refrigerator (/tools/breaker/). What it says: src/lib/breaker-paper.ts. */
import type { House } from '../lib/breaker';
import { hasNumber, paperOf, paperSvg, paperWords, SHEET, STANDING, USABLE } from '../lib/breaker-paper';
import { keepSheet, printSheet } from './sheet-out';

/** Gives back what to call when the contract or a number has changed. */
export function initPaper(root: HTMLElement, house: House, signal: AbortSignal): () => void {
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-bk-${name}]`)!;
  const img = $<HTMLImageElement>('sheet');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-bk-has]')];
  const chosen = (from: typeof USABLE) => from.filter((d) => chips.some((c) => c.dataset.bkHas === d.id && c.getAttribute('aria-pressed') === 'true' && !c.hidden)).map((d) => d.id);

  function draw() {
    for (const c of chips) c.hidden = !hasNumber(c.dataset.bkHas!, house);
    $('without').hidden = chips.every((c) => !c.hidden);
    const use = chosen(USABLE);
    const paper = paperOf(use, chosen(STANDING), house);
    img.hidden = $('out').hidden = !paper;
    $('none').hidden = Boolean(paper);
    $('told').textContent = '';
    if (!paper) {
      $('none').textContent = use.length < 2 ? '使うものを2つ以上えらんでください。' : `全部いっしょに使っても、目安では${house.amp}Aをこえません。ただし、台所だけ落ちることはあります。`;
      return;
    }
    const day = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', dateStyle: 'long' }).format(new Date());
    img.src = `data:image/svg+xml,${encodeURIComponent(paperSvg(paper, house, day))}`;
    img.alt = paperWords(paper);
  }

  for (const c of chips) c.addEventListener('click', () => {
    c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    draw();
  }, { signal });

  $('print').addEventListener('click', () => void printSheet(img, signal), { signal });
  $('pdf').addEventListener('click', async () => void ($('told').textContent = await keepSheet(img, 'breaker', SHEET)), { signal });
  return draw;
}
