/**
 * 「本をひらく」 on a person's page: the whole life, year by year and with its longer scenes in their places, as one book to
 * leaf through (book.ts). Made from what stands on the page when the button is pressed.
 */
import { agesLabel, readUpTo } from '../lib/life-book';
import { LIFE_SHIORI_KEY, markLife, parseLifeShiori } from '../lib/life-shiori';
import { addHalf } from '../lib/shitteiru/keep';
import { openBook } from './book';

/** Two pages take longer to read than one line, and are left at once by somebody who looks for a place. */
const READ_MS = 2500;
const SIZES = [0.92, 1, 1.1, 1.22];

const line = (tag: string, name: string, text: string) => Object.assign(document.createElement(tag), { className: name, textContent: text });

/** Names are links on the page; on paper they are names. In every ten years, and where a reader begins, each is told once who that is: the tabs lead there. */
function words(from: Element, told: Set<string> | undefined): HTMLElement {
  const p = from.cloneNode(true) as HTMLElement;
  for (const n of p.querySelectorAll<HTMLElement>('a, .life-who')) {
    const key = `${n.textContent}${n.dataset.who}`;
    const known = told?.has(key);
    // Somebody whose own life is told on another page: said beside the name, small.
    if (n.matches('.life-mention')) {
      told?.add(key);
      const name = line('ruby', 'bk-other', n.textContent!);
      if (!known) name.append(line('rt', '', '別の一生'));
      n.replaceWith(known ? n.textContent! : name);
      continue;
    }
    const who = told && n.dataset.who && !known && !('said' in n.dataset) ? `（${n.dataset.who}）` : '';
    if (n.dataset.who) told?.add(key);
    n.replaceWith(`${n.textContent}${who}`);
  }
  p.normalize();
  return p;
}

/** `only`: the years that have a longer scene, each with its own short lines before it, so that the scene is understood. */
function bodyOf(list: HTMLElement, from: number, only: boolean): HTMLElement {
  const body = document.createElement('div');
  const told = new Set<string>();
  let decade = -1;
  for (const li of list.querySelectorAll<HTMLElement>('li')) {
    if (only && !li.querySelector('.ly-scene') && !li.matches('.future-line')) continue;
    if (li.matches('.future-line')) body.append(line('p', 'bk-note', li.textContent!.trim()));
    if (li.dataset.age === undefined) continue;
    const age = Number(li.dataset.age);
    const add = (e: HTMLElement) => {
      e.dataset.bkAge = String(age);
      body.append(e);
      return e;
    };
    const head = add(line('h3', 'bk-year', ''));
    if (age === from) told.clear();
    head.append(line('b', '', `${age}歳`), line('small', '', li.querySelector('.ly-when a')!.textContent!.trim()));
    if (only) head.dataset.bkTab = String(age);
    else if (Math.floor(age / 10) > decade) {
      decade = Math.floor(age / 10);
      told.clear();
      head.dataset.bkTab = String(decade * 10);
    }
    for (const p of li.querySelectorAll('.ly-what > p[data-half], .ly-what > p:not([class])')) add(words(p, only || age >= Math.min(10, from || 10) ? told : undefined));
    const scene = li.querySelector('.ly-scene');
    if (!scene) continue;
    const title = scene.querySelector('summary')!;
    const by = title.querySelector('.sc-told')?.textContent?.trim();
    add(line('h3', 'bk-scene', title.querySelector('.sc-title')!.textContent!.trim().replace(/^「|」$/g, ''))).dataset.bkScene = String(age);
    const where = add(line('p', 'bk-where', scene.querySelector('.scene-where')?.textContent?.trim() ?? ''));
    // 「ニコの目で」 never breaks inside the name.
    if (by) where.append(where.textContent ? '　' : '', line('span', '', by));
    for (const e of scene.querySelector('.scene-text')!.children) add(e.cloneNode(true) as HTMLElement).classList.toggle('is-indent', e.tagName === 'P' && !/^[「『（]/.test(e.textContent!.trim()));
  }
  return body;
}

export function openLife(page: HTMLElement, at: { age: number; scene?: boolean; only?: boolean }, signal: AbortSignal): void {
  const list = page.querySelector<HTMLElement>('[data-life-slug]')!;
  const slug = list.dataset.lifeSlug!;
  const body = bodyOf(list, at.age, !!at.only);
  const age = (e: Element) => Number((e as HTMLElement).dataset.bkAge);
  const ages = (open: Element[]) => open.filter((e) => 'bkAge' in (e as HTMLElement).dataset).map(age);
  const start = body.querySelector(at.scene ? `[data-bk-scene="${at.age}"]` : `.bk-year[data-bk-age="${at.age}"]`) ?? undefined;
  const newest = Math.max(...ages([...body.children]));
  const keep = (read: number | undefined) => {
    // The years between the scenes have not been read: the bookmark stays.
    if (read === undefined || at.only) return;
    try {
      localStorage.setItem(LIFE_SHIORI_KEY, JSON.stringify(markLife(parseLifeShiori(localStorage.getItem(LIFE_SHIORI_KEY)), slug, { read }, Date.now())));
    } catch { /* the book opens all the same */ }
  };
  let lying: number[] = [at.age];
  let timer = 0;
  let size = 1;
  let night = matchMedia('(prefers-color-scheme: dark)').matches;
  openBook({
    body,
    start: at.age > 0 || at.scene ? start : undefined,
    title: page.querySelector('h1')!.textContent!.trim() + (at.only ? '　長い場面' : ''),
    before: [...page.querySelectorAll('.life-born span')].map((e) => e.textContent!.trim()).join('　'),
    end: at.only ? '長い場面は、ここまでです。あいだの年は、ページにあります。' : page.querySelector('.life-end')!.textContent!.trim(),
    ground: `oklch(0.5 0.12 ${getComputedStyle(page).getPropertyValue('--hue')})`,
    position: 0,
    scale: 1,
    night,
    tabs: '歳',
    count: (open) => agesLabel(ages(open)),
    onSize: (by) => SIZES[(size = Math.min(SIZES.length - 1, Math.max(0, size + by)))]!,
    onNight: () => (night = !night),
    onSee: (open) => {
      lying = ages(open);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (document.hidden) return;
        for (const e of open) if ((e as HTMLElement).dataset.half) addHalf((e as HTMLElement).dataset.half!);
        keep(readUpTo(ages(open), ages(open).includes(newest) && open.at(-1) === body.lastElementChild));
      }, READ_MS);
    },
    onTurn: () => undefined,
    onClose: (_, finished) => {
      clearTimeout(timer);
      if (finished) keep(newest);
      document.dispatchEvent(new Event('life-read'));
      if (finished && !at.only) return page.querySelector('.life-end')!.scrollIntoView({ block: 'center' });
      // The page stands where the book was shut.
      const last = Math.min(...lying);
      if (Number.isFinite(last) && last > 0) page.querySelector(`#age-${last}`)?.scrollIntoView();
    },
  }, signal);
}
