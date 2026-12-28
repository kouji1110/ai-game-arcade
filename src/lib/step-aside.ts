/** A bar at the foot of the window steps out of the way (`is-away`) while the page goes down; it is back when the page stands still or goes up. */
export function stepAside(bar: HTMLElement, signal: AbortSignal, busy: () => boolean): void {
  let last = window.scrollY;
  let still = 0;
  window.addEventListener(
    'scroll',
    () => {
      const by = window.scrollY - last;
      last = window.scrollY;
      window.clearTimeout(still);
      if (by < 0) bar.classList.remove('is-away');
      else if (by > 0 && !bar.contains(document.activeElement) && !busy()) bar.classList.add('is-away');
      still = window.setTimeout(() => bar.classList.remove('is-away'), 700);
    },
    { signal, passive: true },
  );
  signal.addEventListener('abort', () => window.clearTimeout(still));
}
