import { jstDay } from './dates';
/**
 * A page left open over midnight (a tab on a phone is kept for days): what is chosen by the day, such as 今日の1問, is
 * chosen when the page opens, so such a page is opened anew once the day in Japan is another one. Not while somebody has
 * written something into it, and not while something on it is under way (`data-busy` on the html element).
 */
export const hasTurned = (opened: number, now: number): boolean => jstDay(new Date(opened)) !== jstDay(new Date(now));

export function watchDay(signal: AbortSignal, now: () => number = Date.now): void {
  const opened = now();
  const look = () => {
    if (document.hidden || !hasTurned(opened, now())) return;
    if ('busy' in document.documentElement.dataset) return;
    if ([...document.querySelectorAll('textarea')].some((t) => t.value.trim())) return;
    if (document.activeElement?.matches('input, textarea, select') || document.querySelector('dialog[open]')) return;
    clearInterval(timer);
    location.reload();
  };
  const timer = setInterval(look, 20_000);
  document.addEventListener('visibilitychange', look, { signal });
  window.addEventListener('pageshow', look, { signal });
  signal.addEventListener('abort', () => clearInterval(timer));
}
