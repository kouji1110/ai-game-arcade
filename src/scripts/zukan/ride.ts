/** The ride of /zukan/uchuu/: scrolling is driving. Nothing is worked out while the page stands still. */
import { onPage } from '../../lib/page-life';
import { round } from '../../lib/zukan/items';
import { LENGTH, lunchOf, scrollOf, whereAt, yearsAt } from '../../lib/zukan/train';

onPage('zukan-ride', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-ride]');
  if (!root) return;
  const car = root.querySelector<HTMLElement>('[data-car]')!;
  const stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')];
  const lunch = [...root.querySelectorAll<SVGGElement>('[data-lunch]')];
  const sky = [...root.querySelectorAll<HTMLElement>('[data-sky]')];
  const at = (q: string) => root.querySelector<HTMLElement>(q)!;
  const [sign, name, years, back, on] = [at('[data-sign]'), at('[data-name]'), at('[data-years]'), at('[data-back]'), at('[data-on]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let asked = 0;
  let here = -1;

  root.classList.add('is-on');
  const top = () => root.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(car).top);
  const step = () => car.offsetHeight;
  const size = () => root.style.setProperty('--way', `${Math.round((LENGTH + 0.3) * step())}px`);

  const read = () => {
    asked = 0;
    const p = whereAt((scrollY - top()) / step());
    const now = Math.round(p);
    stops.forEach((stop, i) => {
      const off = i - p;
      const near = Math.abs(off) < 1.4;
      stop.classList.toggle('is-near', near);
      if (near) stop.style.setProperty('--off', (still.matches ? (i === now ? 0 : 2) : off).toFixed(4));
    });
    if (!still.matches) sky.forEach((s, i) => { s.style.transform = `translate3d(${-((p * (i ? 620 : 240)) % 480)}px,0,0)`; });
    const y = yearsAt(p);
    years.textContent = y < 1 ? '0年' : `${round(y)}年`;
    const n = lunchOf(y);
    lunch.forEach((l, i) => l.classList.toggle('is-now', i === n));
    const moving = Math.abs(p - now) > 0.02;
    const to = moving ? Math.min(stops.length - 1, Math.floor(p) + 1) : now;
    sign.textContent = moving ? 'つぎは' : now === 0 ? 'この電車は' : 'ただいま';
    name.textContent = !moving && now === 0 ? '宇宙行きです' : stops[to].dataset.name!;
    if (now !== here) {
      here = now;
      stops.forEach((stop, i) => stop.classList.toggle('is-here', i === now));
      back.toggleAttribute('disabled', now === 0);
      on.textContent = now === 0 ? '出発する' : 'つぎへ';
      on.toggleAttribute('hidden', now === stops.length - 1);
      at('[data-change]').toggleAttribute('hidden', now !== stops.length - 1);
    }
  };
  const ask = () => (asked ||= requestAnimationFrame(read));
  const drive = (by: number) => {
    const n = Math.max(0, Math.min(stops.length - 1, here + by));
    scrollTo({ top: top() + scrollOf(n) * step() + 1, behavior: still.matches ? 'auto' : 'smooth' });
  };
  on.addEventListener('click', () => drive(1));
  back.addEventListener('click', () => drive(-1));
  addEventListener('scroll', ask, { signal, passive: true });
  addEventListener('resize', () => { size(); ask(); }, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(asked));
  size();
  // /zukan/uchuu/#pan begins there.
  const named = stops.findIndex((stop) => stop.id && `#${stop.id}` === location.hash);
  if (named > 0) scrollTo(0, top() + scrollOf(named) * step() + 1);
  read();
});
