import { shutOutside } from '../../lib/modal';

/** After so long without a touch only the picture and the words are left. */
const IDLE = 4000;

/**
 * 「画面いっぱい」 of the radio's three pages: the set (picture, words, buttons) covers the window until it is
 * closed. An iPhone gives no real full screen to a page, so it is a layer; where the browser has one, that too.
 */
export function fullView(set: HTMLElement, signal: AbortSignal, changed: () => void): { readonly open: boolean } {
  const button = set.querySelector<HTMLButtonElement>('[data-radio-full]');
  const html = document.documentElement;
  let undo: (() => void) | undefined;
  let idle = 0;

  const stir = () => {
    window.clearTimeout(idle);
    set.classList.remove('is-idle');
    if (undo) idle = window.setTimeout(() => {
      // Somebody going through the buttons with the keyboard keeps them.
      if (set.querySelector('button:focus-visible')) stir();
      else set.classList.add('is-idle');
    }, IDLE);
  };
  const close = () => {
    if (!undo) return;
    undo();
    undo = undefined;
    set.classList.remove('is-full');
    set.removeAttribute('role');
    set.removeAttribute('aria-modal');
    set.removeAttribute('aria-label');
    html.classList.remove('radio-full');
    if (button) button.textContent = '画面いっぱい';
    if (document.fullscreenElement === set) void document.exitFullscreen().catch(() => undefined);
    stir();
    changed();
  };
  const open = () => {
    if (undo) return;
    undo = shutOutside(set);
    set.classList.add('is-full');
    set.setAttribute('role', 'dialog');
    set.setAttribute('aria-modal', 'true');
    set.setAttribute('aria-label', '画面いっぱいのラジオ');
    html.classList.add('radio-full');
    if (button) button.textContent = 'とじる';
    if (document.fullscreenEnabled) void set.requestFullscreen().catch(() => undefined);
    stir();
    changed();
  };

  button?.addEventListener('click', () => (undo ? close() : open()));
  for (const name of ['pointerdown', 'pointermove'] as const) set.addEventListener(name, stir, { signal });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    else if (undo) stir();
  }, { signal });
  // Left with the browser's own key or gesture.
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) close();
  }, { signal });
  signal.addEventListener('abort', close);
  return {
    get open() {
      return Boolean(undo);
    },
  };
}
