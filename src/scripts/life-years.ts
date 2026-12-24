/** The 年表 at work (LifeYears.astro): one year of this page's decade is open; the ruler goes on into the pages of the others. */
import { navigate } from 'astro:transitions/client';
import { yearAt } from '../lib/lives-wall';
import { lifeRuler } from './life-ruler';

export function lifeYears(signal: AbortSignal): void {
  const box = document.querySelector<HTMLElement>('[data-years]');
  const dock = box?.querySelector<HTMLElement>('[data-dock]');
  if (!box || !dock) return;
  const [from, to] = [Number(box.dataset.from), Number(box.dataset.to)];
  const years = new Map([...box.querySelectorAll<HTMLElement>('[data-y]')].map((el) => [Number(el.dataset.y), el]));
  const decade = (year: number) => Math.floor(year / 10) * 10;
  const mine = decade([...years.keys()][0]!);
  let open = 0;

  const show = (year: number) => {
    box.style.setProperty('--at', `${yearAt(year, from, to)}%`);
    ruler.tell(year);
    if (!years.has(year) || year === open) return;
    open = year;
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
    // A year nobody has written about: the nearest one somebody has.
    show([...years.keys()].toSorted((a, b) => Math.abs(a - year) - Math.abs(b - year))[0]!);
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

  const [, hash, someone] = /^#y(\d{4})(-.+)?$/.exec(location.hash) ?? [];
  box.dataset.live = '';
  show(years.has(Number(hash)) ? Number(hash) : Number(box.dataset.year));
  if (hash) requestAnimationFrame(() => (someone ? document.getElementById(location.hash.slice(1))?.scrollIntoView() : scrollTo({ top: 0, behavior: 'instant' })));
}
