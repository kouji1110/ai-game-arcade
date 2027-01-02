import { EHOU_SHEET, ehouPaper, TURNS } from '../lib/ehou-paper';
import { keepSheet, printSheet } from './sheet-out';

export function initEhouPaper(root: HTMLElement, year: number, signal: AbortSignal): void {
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-paper-${name}]`)!;
  const img = $<HTMLImageElement>('sheet');
  const turns = [...root.querySelectorAll<HTMLButtonElement>('[data-paper-turn]')];
  const draw = (turn: number) => {
    for (const b of turns) b.setAttribute('aria-pressed', String(Number(b.dataset.paperTurn) === turn));
    img.src = `data:image/svg+xml,${encodeURIComponent(ehouPaper(year, turn))}`;
    img.alt = `貼る紙。${TURNS[turn]}を向いて食べる`;
    $('told').textContent = '';
  };
  for (const b of turns) b.addEventListener('click', () => draw(Number(b.dataset.paperTurn)), { signal });
  $('print').addEventListener('click', () => void printSheet(img, signal), { signal });
  $('pdf').addEventListener('click', async () => void ($('told').textContent = await keepSheet(img, 'ehou', EHOU_SHEET)), { signal });
  draw(2);
}
