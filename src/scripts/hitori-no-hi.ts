/**
 * The reader of one person's day in 「1440分の町」. It takes the words, the names, the light and the windows from the
 * work's own frame (nothing is fetched again) and lays them out as one long wall in the page itself: the page is what
 * scrolls, so no box can keep a finger. While it is open the rest of the page is put away (`html.is-yomu`).
 */
import { byHour, clockFace, companyOf, lengthWords, LONG_AWAY, lifeOfDay, pictured, type Appearance } from '../lib/hitori-no-hi';
import { dayOf, type Minute } from '../lib/machi-1440';

export interface TownFrame extends Window {
  MACHI_DAY: string;
  MACHI_WHO: Record<string, { n: string; c: string }>;
  MACHI_VIEW: {
    light: (m: number) => { wall: string; line: string; frame: string };
    paint: (into: HTMLCanvasElement, m: number) => void;
    go: (m: number, who: string) => void;
  };
}

type Child = Node | string | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...children.filter((c): c is Node | string => !!c));
  return node;
}
function press(cls: string, act: () => void, ...children: Child[]) {
  const b = el('button', cls, ...children);
  b.type = 'button';
  b.addEventListener('click', act);
  return b;
}
/** A brick course in the colour of the mortar: flat lines, as on the house in the picture. */
const bricks = (line: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='76' height='48'><path fill='${line}' d='M0 0h76v2H0zM0 24h76v2H0zM0 0h2v24H0zM38 24h2v24h-2z'/></svg>`)}")`;

/** Where each person was left, so that coming back goes there. */
const left = new Map<string, number>();

export function reader(town: TownFrame, opts: { who: string; now: number; signal: AbortSignal; goTo: (m: number, who: string) => void; closed: () => void }) {
  const day: Minute[] = dayOf(`\`${town.MACHI_DAY}\``);
  const WHO = town.MACHI_WHO, view = town.MACHI_VIEW;
  const root = el('div', 'mr');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'mr-title');
  let who = opts.who;
  let after: (() => void) | null = null;
  let open = true;

  const name = (k: string) => WHO[k]!.n;
  const chip = (k: string, act: () => void, lead = '') => {
    const b = press('mr-chip', act, lead + name(k));
    b.style.setProperty('--pc', WHO[k]!.c);
    if (k === who) b.setAttribute('aria-current', 'true');
    return b;
  };

  function show(next: string) {
    who = next;
    const own = lifeOfDay(day, who), pics = pictured(own), first = own[0]!, last = own[own.length - 1]!;
    root.style.setProperty('--pc', WHO[who]!.c);

    const everybody = el('div', 'mr-all', ...Object.keys(WHO).map((k) => chip(k, () => show(k))));
    everybody.id = 'mr-all';
    everybody.hidden = true;
    const other = press('mr-btn', () => {
      everybody.hidden = !everybody.hidden;
      other.setAttribute('aria-expanded', String(!everybody.hidden));
      if (everybody.hidden) return;
      scrollTo({ top: 0, behavior: 'instant' });
      everybody.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
    }, 'ほかの人');
    other.setAttribute('aria-expanded', 'false');
    other.setAttribute('aria-controls', 'mr-all');
    const bar = el('div', 'mr-bar', el('p', 'mr-name', el('i', 'mr-lamp'), name(who)), other, press('mr-btn mr-close', close, 'とじる'));

    const title = el('h2', 'mr-title', `${name(who)}の1日`);
    title.id = 'mr-title';
    title.tabIndex = -1;
    const head = el('header', 'mr-head', title, el('p', 'mr-sum', `${clockFace(first.m)}から${clockFace(last.m)}まで　${own.length}の窓`), el('p', 'mr-how', '窓を押すとその1分の町へ行きます。'));

    const windowFor = (a: Appearance) => {
      const picture = pics.has(a.m) && el('canvas', 'mr-pic');
      if (picture) {
        picture.width = 608;
        picture.height = 350;
        picture.setAttribute('aria-hidden', 'true');
        view.paint(picture, a.m);
      }
      const b = press(picture ? 'mr-win has-pic' : 'mr-win', () => {
        left.set(who, a.m);
        close(() => opts.goTo(a.m, who));
      }, picture, el('span', 'mr-words',
        el('span', 'mr-when', el('b', 'num', clockFace(a.m)), a.with.length > 0 && el('span', 'mr-with', `${a.with.map(name).join('と')}と`), a.m === opts.now && el('span', 'mr-now', 'いま')),
        el('span', 'mr-text', a.text)));
      b.dataset.m = String(a.m);
      return el('li', '', a.since >= LONG_AWAY && el('p', 'mr-away', `${lengthWords(a.since)}ぶり`), b);
    };

    const strip = el('div', 'mr-strip', ...byHour(own).map((entries, h) => {
      const light = view.light(h * 60 + 30);
      const inDay = h * 60 + 59 >= first.m && h * 60 <= last.m;
      const block = el('section', `mr-hour${entries.length ? '' : ' is-empty'}${inDay ? ' is-thread' : ''}`, el('h3', 'num', `${h}時`), entries.length > 0 && el('ol', '', ...entries.map(windowFor)));
      block.style.backgroundColor = light.wall;
      block.style.backgroundImage = bricks(light.line);
      block.style.setProperty('--frame', light.frame);
      return block;
    }));

    const company = companyOf(own).slice(0, 6);
    const foot = el('footer', 'mr-foot',
      el('p', 'mr-end', `${name(who)}の1日はここまで。`),
      company.length > 0 && el('p', 'mr-lead', '同じ窓にいた人の1日も読めます。'),
      company.length > 0 && el('div', 'mr-next', ...company.map((k) => chip(k, () => show(k)))),
      el('div', 'mr-next', press('mr-btn', () => other.click(), 'ほかの人を選ぶ'), press('mr-btn mr-close', close, 'とじる')));

    const shown = root.childElementCount > 0;
    root.replaceChildren(bar, everybody, head, strip, foot);
    if (shown) {
      scrollTo({ top: 0, behavior: 'instant' });
      title.focus({ preventScroll: true });
    }
  }

  /** Back where one was; `then` runs after that. */
  function close(then?: unknown) {
    after = typeof then === 'function' ? (then as () => void) : null;
    // The entry made on opening goes away with it: the phone's own "back" does the same.
    history.back();
  }
  function shut() {
    if (!open) return;
    open = false;
    root.remove();
    document.documentElement.classList.remove('is-yomu');
    opts.closed();
    // The router sets the old scroll position in this same turn; ours comes after it.
    const then = after;
    setTimeout(() => then?.(), 60);
  }

  const inner = new AbortController();
  opts.signal.addEventListener('abort', () => {
    inner.abort();
    root.remove();
    document.documentElement.classList.remove('is-yomu');
  }, { signal: inner.signal });
  window.addEventListener('popstate', () => {
    if (location.hash === '#yomu') return;
    history.replaceState(routers, '');
    shut();
    inner.abort();
  }, { signal: inner.signal });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const all = root.querySelector<HTMLElement>('.mr-all');
    if (all && !all.hidden) root.querySelector<HTMLButtonElement>('.mr-bar [aria-controls]')?.click();
    else close();
  }, { signal: inner.signal });

  // A step of its own, so that "back" (the phone's too) only closes this. The router passes over an entry without
  // state, so the one gone back to has none until then: otherwise it loads the page again, picture and all.
  const routers: unknown = history.state;
  history.replaceState(null, '');
  history.pushState(null, '', `${location.pathname}${location.search}#yomu`);
  show(who);
  document.documentElement.classList.add('is-yomu');
  document.body.append(root);
  const was = root.querySelector<HTMLElement>(`[data-m="${left.get(who)}"]`);
  if (was) {
    was.classList.add('was-here');
    was.scrollIntoView({ block: 'center', behavior: 'instant' });
    was.focus({ preventScroll: true });
  } else {
    scrollTo({ top: 0, behavior: 'instant' });
    root.querySelector<HTMLElement>('.mr-title')?.focus({ preventScroll: true });
  }
}
