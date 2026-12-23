/** The head of 第4巻's page: how much rope has gone by, the colour of the header, and the way back up. */
export function haul(root: HTMLElement, signal: AbortSignal) {
  const meter = root.querySelector<HTMLElement>('[data-meter]')!;
  const num = meter.querySelector<HTMLElement>('[data-num]')!;
  const total = root.querySelector<HTMLElement>('[data-total]')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const THICK = 0.008;
  /** Every stretch of rope from top to bottom: where it is on the page, and how long, in metres. */
  let list: { y: number; h: number; m: number }[] = [];
  let grounds: { y: number; ground: string }[] = [];
  const measure = () => {
    const wide = root.querySelector<HTMLElement>('.mu-sheet')!.clientWidth / 16;
    const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
    list = [...root.querySelectorAll<HTMLElement>('[data-long], [data-lane]')].filter((el) => el.offsetHeight).map((el) => ({ y: top(el), h: el.offsetHeight, m: (el.dataset.long ? Number(el.dataset.long) : el.offsetHeight / wide) * THICK }));
    grounds = [...root.querySelectorAll<HTMLElement>('[data-ground]')].map((el) => ({ y: top(el), ground: el.dataset.ground! }));
    total.textContent = list.reduce((sum, s) => sum + s.m, 0).toFixed(1);
    show();
  };
  let shown = '';
  const show = () => {
    const eye = scrollY + innerHeight * 0.55;
    const text = list.reduce((sum, s) => sum + s.m * Math.max(0, Math.min(1, (eye - s.y) / s.h)), 0).toFixed(1);
    if (text !== shown) num.textContent = shown = text;
    // The last ground tells the whole length in words: the small sign goes.
    meter.classList.toggle('is-over', scrollY + innerHeight * 0.8 > grounds.at(-1)!.y);
    const now = grounds.findLast((g) => g.y <= scrollY + 40) ?? grounds[0]!;
    if (document.body.style.getPropertyValue('--mu-now') !== now.ground) document.body.style.setProperty('--mu-now', now.ground);
  };
  let waiting = false;
  addEventListener('scroll', () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      if (!signal.aborted) show();
    });
  }, { passive: true, signal });
  const watch = new ResizeObserver(measure);
  watch.observe(root);
  signal.addEventListener('abort', () => {
    watch.disconnect();
    document.body.style.removeProperty('--mu-now');
  });
  meter.hidden = false;
  measure();

  root.querySelector('[data-haul]')!.addEventListener('click', () => {
    if (calm) return scrollTo(0, 0);
    // Hand over hand: a pull, a little rest, a pull
    const [from, at, hands] = [scrollY, performance.now(), 9];
    const stop = new AbortController();
    const up = (t: number) => {
      const x = Math.min(1, (t - at) / 5400) * hands;
      const e = (Math.floor(x) + (x >= hands ? 0 : 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (x % 1) * 1.25)))) / hands;
      scrollTo({ top: from * (1 - e), behavior: 'instant' });
      if (x < hands && !stop.signal.aborted && !signal.aborted) requestAnimationFrame(up);
    };
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) addEventListener(e, () => stop.abort(), { once: true, passive: true, signal: stop.signal });
    requestAnimationFrame(up);
  });
}
