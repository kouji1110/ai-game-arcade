import { LIDS_KEY } from '../../lib/storage-keys';

/**
 * Lids over the things of 第3巻 that make some people shiver (a visitor's note, 2026-12-24). The mite that lives on faces
 * has one from the start; the button puts one on everything that lives. Pressing a lid takes it off, and only then
 * does the picture lead to its page. The wish to have them is kept in this browser.
 */
export function lids(root: HTMLElement, signal: AbortSignal): void {
  const button = root.querySelector<HTMLButtonElement>('[data-lids]');
  const all = [...root.querySelectorAll<HTMLElement>('[data-lid]')];
  if (!button || !all.length) return;
  let on = false;
  try {
    on = localStorage.getItem(LIDS_KEY) === '1';
  } catch {
    /* the button still works for this visit */
  }
  const show = () => {
    for (const lid of all) lid.hidden = !on && lid.dataset.lid !== 'shut';
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'ふたをぜんぶ取る' : '虫や菌にふたをする';
  };
  show();
  button.addEventListener('click', () => {
    on = !on;
    show();
    if (!on) for (const lid of all) lid.hidden = true;
    try {
      if (on) localStorage.setItem(LIDS_KEY, '1');
      else localStorage.removeItem(LIDS_KEY);
    } catch {
      /* only for this visit, then */
    }
  }, { signal });
  for (const lid of all) {
    lid.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      // The same thing may be on the page twice: in the list, and standing on the hair
      for (const other of all) if (other.dataset.of === lid.dataset.of) other.hidden = true;
    }, { signal });
  }
}
