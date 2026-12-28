/** The bar at the foot of 町の地図 (MachiHud.astro) and the two marks at the edge of the window. */
import { stepAside } from '../../lib/step-aside';
import { findNames, type MachiName } from '../../lib/machi-search';
import { OTOSHI_KEY } from '../../lib/storage-keys';
import { openPlates, placeMark, type Spot } from './marks';

type Panel = 'go' | 'kinds' | 'find' | 'lost';
export interface Hud {
  /** The tortoise has a new place: his button, his district, what the mark says. */
  kame(el: HTMLElement, district: string, words: string, asleep: boolean): void;
  onKame(run: () => void): void;
  /** Called as the bus moves, or the page: where it is on the map, and in which district. */
  look(map: HTMLElement, bus: readonly [number, number], district: string): void;
  /** The map has left the window. */
  away(): void;
  /** A yellow frame round one house for a few seconds: somebody asked for it. */
  mark(id: string): void;
}

export function openHud(root: HTMLElement, { signal, calm }: { signal: AbortSignal; calm: boolean }): Hud {
  const hud = root.querySelector<HTMLElement>('[data-hud]')!;
  const behavior: ScrollBehavior = calm ? 'auto' : 'smooth';
  const panels = Object.fromEntries([...hud.querySelectorAll<HTMLElement>('[data-hud-panel]')].map((p) => [p.dataset.hudPanel, p])) as Record<Panel, HTMLElement>;
  const openers = [...hud.querySelectorAll<HTMLButtonElement>('[data-hud-open]')];
  const phone = matchMedia('(max-width: 720px)');
  hud.hidden = false;
  stepAside(hud.querySelector<HTMLElement>('.hud-bar')!, signal, () => root.classList.contains('is-falling') || openers.some((b) => b.getAttribute('aria-expanded') === 'true'));

  /* ---------- one thing open at a time ---------- */
  let open: Panel | null = null;
  const show = (which: Panel | null) => {
    open = which;
    panels.go.hidden = which !== 'go';
    panels.find.hidden = which !== 'find';
    panels.lost.hidden = which !== 'lost';
    panels.kinds.classList.toggle('is-open', which === 'kinds');
    for (const b of openers) b.setAttribute('aria-expanded', String(b.dataset.hudOpen === which));
  };
  const q = panels.find.querySelector<HTMLInputElement>('[data-find-q]')!;
  for (const b of openers) b.addEventListener('click', () => {
    const which = b.dataset.hudOpen as Panel;
    show(open === which ? null : which);
    if (open === 'go') mark();
    if (open !== 'find') return;
    // On a phone the field stands under the header as it is now, and moves with the page.
    if (phone.matches) panels.find.style.setProperty('--find-y', `${Math.max(8, document.querySelector('.site-header')!.getBoundingClientRect().bottom + 8) - hud.getBoundingClientRect().top}px`);
    q.focus({ preventScroll: true });
    q.select();
    list();
  }, { signal });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !open) return;
    const back = openers.find((b) => b.dataset.hudOpen === open);
    show(null);
    back?.focus({ preventScroll: true });
  }, { signal });
  document.addEventListener('click', (e) => { if (open && !hud.contains(e.target as Node)) show(null); }, { signal });
  hud.querySelector('[data-hud-close]')!.addEventListener('click', () => show(null), { signal });

  /* ---------- the 落とし物 somebody carries ---------- */
  const hold = () => {
    let pocket: string | null = null;
    try {
      pocket = localStorage.getItem(OTOSHI_KEY);
    } catch {
      /* storage unavailable */
    }
    const button = openers.find((b) => b.dataset.hudOpen === 'lost')!;
    button.hidden = !pocket?.includes('"have"');
    if (button.hidden) {
      if (open === 'lost') show(null);
      return;
    }
    void import('../otoshimono').then(({ inHand }) => signal.aborted || inHand(button, panels.lost));
  };
  hold();
  root.ownerDocument.addEventListener('otoshimono', hold, { signal });

  /* ---------- 行き先 ---------- */
  const cells = [...panels.go.querySelectorAll<HTMLAnchorElement>('[data-hud-to]')];
  const districts = [...root.querySelectorAll<HTMLElement>('[data-district]')];
  /** The cells of the districts in the middle of the window. */
  const mark = () => {
    const middle = innerHeight / 2;
    for (const cell of cells) {
      const box = districts.find((d) => d.dataset.district === cell.dataset.hudTo)!.getBoundingClientRect();
      if (box.top <= middle && box.bottom > middle) cell.setAttribute('aria-current', 'true');
      else cell.removeAttribute('aria-current');
    }
  };
  for (const cell of cells) cell.addEventListener('click', (e) => {
    e.preventDefault();
    show(null);
    const title = document.getElementById(`d-${cell.dataset.hudTo}`)!;
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: 'start', behavior });
  }, { signal });
  const sign = { kame: panels.go.querySelector('[data-hud-kame]')!, bus: panels.go.querySelector('[data-hud-bus]')! };
  const put = (what: Element, district: string) => {
    const cell = cells.find((c) => c.dataset.hudTo === district);
    if (cell && what.parentElement !== cell) cell.append(what);
  };

  const plates = openPlates(root.querySelector<HTMLElement>('[data-map]')!, signal);

  /* ---------- 遊ぶ・読む・見る・使う ---------- */
  const buttons = [...hud.querySelectorAll<HTMLButtonElement>('[data-kind]')];
  const which = hud.querySelector<HTMLElement>('[data-hud-kind]')!;
  const only = (kind: string) => {
    for (const o of buttons) o.setAttribute('aria-pressed', String(o.dataset.kind === kind));
    for (const li of root.querySelectorAll<HTMLElement>('[data-place-kind]')) li.classList.toggle('is-off', !!kind && li.dataset.placeKind !== kind);
    which.textContent = kind || 'ぜんぶ';
    which.parentElement!.classList.toggle('is-on', !!kind);
    plates.stale();
  };
  /** Kept in the address, so coming back from a work finds the map as it was. */
  const choose = (kind: string) => {
    only(kind);
    const url = new URL(location.href);
    if (kind) url.searchParams.set('kind', kind);
    else url.searchParams.delete('kind');
    history.replaceState(history.state, '', url);
  };
  for (const b of buttons) b.addEventListener('click', () => { choose(b.dataset.kind ?? ''); show(null); }, { signal });
  const kept = new URLSearchParams(location.search).get('kind') ?? '';
  if (kept && buttons.some((b) => b.dataset.kind === kept)) only(kept);

  /* ---------- 作品の名前でさがす ---------- */
  const names = JSON.parse(root.querySelector('[data-machi-names]')!.textContent ?? '[]') as MachiName[];
  const hits = panels.find.querySelector<HTMLUListElement>('[data-find-hits]')!;
  const found = panels.find.querySelector<HTMLElement>('[data-find-say]')!;
  let timer = 0;
  let marked: HTMLElement | null = null;
  const unmark = () => {
    clearTimeout(timer);
    marked?.classList.remove('is-found');
    marked = null;
  };
  const frame = (target: HTMLElement) => {
    unmark();
    marked = target;
    target.classList.add('is-found');
    timer = window.setTimeout(unmark, 6000);
  };
  signal.addEventListener('abort', unmark);
  const goTo = (id: string) => {
    const target = document.getElementById(id);
    const link = target?.querySelector('a');
    if (!target || !link) return;
    show(null);
    if (target.classList.contains('is-off')) choose('');
    frame(target);
    link.focus({ preventScroll: true });
    link.scrollIntoView({ block: 'center', behavior });
  };
  const list = () => {
    const all = findNames(names, q.value);
    hits.replaceChildren(...all.slice(0, 6).map((h) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      const title = document.createElement('b');
      title.textContent = h.name;
      const near = document.createElement('span');
      near.textContent = h.near;
      button.append(title, near);
      button.addEventListener('click', () => goTo(h.id));
      li.append(button);
      return li;
    }));
    hits.hidden = !all.length;
    found.textContent =
      !q.value.trim() ? ''
      : !all.length ? '見つかりません。名前の一部だけでも、さがせます。'
      : all.length > 6 ? `ほかに${all.length - 6}件あります。続けて入れると、しぼれます。`
      : '';
  };
  q.addEventListener('input', list, { signal });
  panels.find.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = findNames(names, q.value)[0];
    if (first) goTo(first.id);
  }, { signal });

  /* ---------- the tortoise and the bus, when they are out of sight ---------- */
  const peek = { kame: root.querySelector<HTMLButtonElement>('[data-peek="kame"]')!, bus: root.querySelector<HTMLButtonElement>('[data-peek="bus"]')! };
  const SIZE = 48;
  let tortoise: HTMLElement | undefined;
  let told = () => {};
  const busEl = root.querySelector<HTMLElement>('[data-machi-bus]')!;
  peek.kame.addEventListener('click', () => {
    tortoise?.scrollIntoView({ block: 'center', behavior });
    tortoise?.focus({ preventScroll: true });
    told();
  }, { signal });
  peek.bus.addEventListener('click', () => {
    busEl.scrollIntoView({ block: 'center', behavior });
    busEl.focus({ preventScroll: true });
  }, { signal });
  let last = '';
  /** Where each mark stands, so that it stays there while the place is still clear. */
  const stood = new Map<HTMLElement, Spot>();
  return {
    kame(el, district, words, asleep) {
      tortoise = el;
      peek.kame.setAttribute('aria-label', words);
      peek.kame.classList.toggle('is-asleep', asleep);
      put(sign.kame, district);
    },
    onKame(run) { told = run; },
    look(map, [bx, by], district) {
      const box = map.getBoundingClientRect();
      const him = tortoise?.getBoundingClientRect();
      const key = `${box.top.toFixed(0)} ${bx.toFixed(0)} ${by.toFixed(0)} ${innerHeight} ${innerWidth} ${open} ${plates.version()}`;
      if (key === last) return;
      last = key;
      put(sign.bus, district);
      const top = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
      const star = hud.querySelector<HTMLElement>('[data-shoto-open]')!;
      const floor = Math.min(innerHeight, hud.getBoundingClientRect().top) - (star.hidden ? 0 : 112);
      const sides: { el: HTMLElement; x: number; up: boolean }[] = [];
      // At the end of the map they would lie over what comes after it.
      if (box.bottom < top + 160) {
        peek.kame.hidden = peek.bus.hidden = true;
        stood.clear();
        return;
      }
      for (const [el, x, y] of [[peek.kame, him ? him.left + him.width / 2 : -1, him ? him.top + him.height / 2 : -1], [peek.bus, box.left + bx, box.top + by]] as const) {
        const up = y < top + 10;
        el.hidden = x < 0 || (!up && y < floor - 10);
        if (!el.hidden) sides.push({ el, up, x: Math.min(innerWidth - SIZE - 10, Math.max(10, x - SIZE / 2)) });
      }
      // At the edge, and along it to where no name is: the second also keeps clear of the first.
      const names = sides.length ? plates.rects(box) : [];
      const taken = [...names];
      for (const el of [peek.kame, peek.bus]) if (el.hidden) stood.delete(el);
      for (const { el, x, up } of sides) {
        const base = up ? top + 14 : floor - SIZE - 16;
        const spot = placeMark({ x, base, up, size: SIZE, width: document.documentElement.clientWidth }, taken, stood.get(el));
        stood.set(el, spot);
        taken.push({ left: spot.x, right: spot.x + SIZE, top: base + spot.dy, bottom: base + spot.dy + SIZE });
        el.classList.toggle('is-up', up);
        el.style.transform = `translateY(${base.toFixed(1)}px)`;
        el.style.translate = `${spot.x.toFixed(1)}px ${spot.dy}px`;
      }
    },
    away() { peek.kame.hidden = peek.bus.hidden = true; stood.clear(); last = ''; },
    mark(id) { const li = document.getElementById(id); if (li?.matches('[data-place], [data-room]')) frame(li); },
  };
}
