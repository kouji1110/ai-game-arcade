import { jstDayKey } from '../lib/artworks';

/** The page holds 今日の1人 of three days: show the one of the browser's date. */
export function todayCard(): void {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-tl-set] [data-tl]')];
  const today = jstDayKey(new Date());
  // A page older than its three days keeps showing the last one.
  const card = cards.find((c) => c.dataset.tl === today) ?? cards.at(-1);
  for (const c of cards) c.hidden = c !== card;
}
