/** The 年表 at work (LifeYears.astro): one year of this page's decade is open; the ruler goes on into the pages of the others. */
import { navigate } from 'astro:transitions/client';
import { yearAt } from '../lib/lives-wall';
import { lifeRuler } from './life-ruler';

/**
 * On a phone a year of sixteen people was ten screens long: those whose lives touch stand open, everybody else is one row
 * with the beginning of their year, and pressing it opens the rest in its place.
 */
function fold(year: HTMLElement): void {
  if (year.dataset.folded === '' || !matchMedia('(max-width: 760px)').matches) return;
  year.dataset.folded = '';
  const rows = [...year.querySelectorAll<HTMLElement>('.ly-people > li')];
  // Somebody has to stand open, so that one sees what a row holds.
  const first = year.querySelector('.ly-knot') ? undefined : (rows.find((li) => li.matches('.has-scene')) ?? rows[0]);
  for (const li of rows) {
    if (li === first) continue;
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'ly-more' });
    const begin = document.createElement('span');
    begin.textContent = li.querySelector('.ly-line')?.textContent?.trim() ?? '';
    button.append(begin);
    const scene = li.querySelector('.ly-wallscene strong')?.textContent;
    if (scene) button.append(Object.assign(document.createElement('b'), { textContent: `場面「${scene}」` }));
    button.addEventListener('click', () => {
      unfold(li);
      li.querySelector<HTMLElement>('.ly-who')?.focus({ preventScroll: true });
    });
    // The row is one button: the name is a link again when it is open.
    const name = li.querySelector<HTMLAnchorElement>('.ly-who')!;
    name.dataset.href = name.href;
    name.removeAttribute('href');
    li.classList.add('is-folded');
    li.querySelector('.ly-says')!.append(button);
  }
}
function unfold(li: Element | null): void {
  const name = li?.querySelector<HTMLAnchorElement>('.ly-who[data-href]');
  if (name) name.href = name.dataset.href!;
  li?.classList.remove('is-folded');
  li?.querySelector('.ly-more')?.remove();
}

export function lifeYears(signal: AbortSignal): void {
  const box = document.querySelector<HTMLElement>('[data-years]');
  const dock = box?.querySelector<HTMLElement>('[data-dock]');
  if (!box || !dock) return;
  const [from, to] = [Number(box.dataset.from), Number(box.dataset.to)];
  const years = new Map([...box.querySelectorAll<HTMLElement>('[data-y]')].map((el) => [Number(el.dataset.y), el]));
  const decade = (year: number) => Math.floor(year / 10) * 10;
  const mine = decade([...years.keys()][0]!);
  /** The year itself, or for one nobody has written about the nearest that somebody has. */
  const near = (year: number) => [...years.keys()].toSorted((a, b) => Math.abs(a - year) - Math.abs(b - year))[0]!;
  let open = 0;

  const show = (year: number) => {
    box.style.setProperty('--at', `${yearAt(year, from, to)}%`);
    ruler.tell(year);
    if (!years.has(year) || year === open) return;
    open = year;
    fold(years.get(year)!);
    for (const [y, el] of years) el.classList.toggle('is-open', y === year);
  };
  const move = (wanted: number) => {
    const year = Math.min(to, Math.max(from, wanted));
    const address = `${box.dataset.root}${decade(year)}/#y${year}`;
    if (decade(year) !== mine) {
      ruler.tell(year);
      void navigate(address);
      return;
    }
    show(near(year));
    history.replaceState(history.state, '', address);
    // Somebody who reads on at the foot of a year begins the next one at its head.
    scrollTo({ top: 0, behavior: 'instant' });
  };
  const ruler = lifeRuler(dock, { from, to }, { signal, show, move });
  box.addEventListener('click', (event) => {
    const go = (event.target as Element).closest<HTMLElement>('[data-go]');
    if (!go || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    move(Number(go.dataset.go));
  }, { signal });

  /** What the address asks for: #y1994, or somebody in it, #y1994-hanna-kowalska. */
  const read = () => {
    const [, hash, someone] = /^#y(\d{4})(-.+)?$/.exec(location.hash) ?? [];
    show(hash ? near(Number(hash)) : Number(box.dataset.year));
    if (someone) unfold(document.getElementById(location.hash.slice(1)));
    if (hash) requestAnimationFrame(() => (someone ? document.getElementById(location.hash.slice(1))?.scrollIntoView() : scrollTo({ top: 0, behavior: 'instant' })));
  };
  box.dataset.live = '';
  read();
  window.addEventListener('hashchange', read, { signal });
}
