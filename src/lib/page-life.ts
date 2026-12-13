/**
 * Page setup that survives client-side page changes (Astro's <ClientRouter />).
 *
 * With the router, moving to another page swaps the body instead of reloading, so a page's
 * script no longer runs once per page by itself. `onPage(name, init)` runs `init` after
 * every page load (the first one and each page change) and hands it a signal that aborts
 * just before the next swap. Pass that signal to every listener added on `window` or
 * `document` (`addEventListener(type, fn, { signal })`) and listen for its `abort` to stop
 * timers or save state; listeners on elements inside the page go away with the page.
 *
 * Each `init` must check that its own elements are on the page and return if not:
 * once registered, it also runs on pages that do not have them.
 *
 * Registering again under the same name replaces the earlier `init` (an inline module
 * script runs again each time its page is visited), so nothing is set up twice.
 */
export type PageInit = (signal: AbortSignal) => void;

interface Registry {
  inits: Map<string, PageInit>;
  ctrl: AbortController | null;
}

const KEY = '__agaPageLife';

/** Testable core: `target` receives the router events, `store` keeps the registry. */
export function registerPage(
  name: string,
  init: PageInit,
  target: EventTarget,
  store: Record<string, unknown>,
  report: (error: unknown) => void = (e) => console.error(e),
): void {
  let reg = store[KEY] as Registry | undefined;
  if (!reg) {
    const fresh: Registry = { inits: new Map(), ctrl: null };
    reg = fresh;
    store[KEY] = fresh;
    target.addEventListener('astro:page-load', () => {
      fresh.ctrl?.abort();
      const ctrl = new AbortController();
      fresh.ctrl = ctrl;
      for (const fn of fresh.inits.values()) {
        try {
          fn(ctrl.signal);
        } catch (error) {
          // One broken page script must not stop the others.
          report(error);
        }
      }
    });
    target.addEventListener('astro:before-swap', () => {
      fresh.ctrl?.abort();
      fresh.ctrl = null;
    });
  }
  reg.inits.set(name, init);
}

export function onPage(name: string, init: PageInit): void {
  registerPage(name, init, document, window as unknown as Record<string, unknown>);
}
