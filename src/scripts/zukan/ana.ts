/** The page /zukan/ana/: scrolling changes the ground round one hole, and a grain of rice can be dropped into it. Nothing runs while nobody does either. */
import { HOLES, parseDropped, sayGrain, stopAt, whereIs, type Dropped } from '../../lib/zukan/ana';
import { onPage } from '../../lib/page-life';
import { ANA_KEY } from '../../lib/storage-keys';

onPage('zukan-ana', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-ana]');
  if (!root) return;
  const find = <T extends Element = HTMLElement>(q: string) => root.parentElement!.querySelector<T>(q)!;
  const stage = find('[data-stage]');
  const [box, out, drop, on] = [find('[data-do]'), find('[data-out]'), find<HTMLButtonElement>('[data-drop]'), find<HTMLButtonElement>('[data-on]')];
  const kome = find<SVGSVGElement>('[data-kome]');
  const [grain, halo] = [kome.querySelector('g')!, kome.querySelector('circle')!];
  const stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const last = stops.length - 1;
  let here = -1;
  let step = 1;
  let frame = 0;
  let moving: Animation[] = [];
  const read = (): Dropped => { try { return parseDropped(localStorage.getItem(ANA_KEY)); } catch { return {}; } };
  const dropped = read();
  root.classList.add('is-on');
  box.hidden = false;
  // The beginning: a slice of eight of the grounds, all round the one hole.
  const wheel = ['goen', 'umi', 'hitomi', 'renkon', 'm87', 'cd', 'cap', 'darvaza'].map((id, i, list) => {
    const slice = root.querySelector(`#${id} svg`)!.cloneNode(true) as SVGSVGElement;
    // Names of its own: a clip taken from a picture that is hidden cuts everything away.
    slice.innerHTML = slice.innerHTML.replaceAll('ana-', 'ana-wheel-');
    const corner = (k: number) => { const a = ((k / list.length) * 360 - 112) * (Math.PI / 180); return `${50 + Math.cos(a) * 100}% ${50 + Math.sin(a) * 100}%`; };
    slice.style.clipPath = `polygon(50% 50%, ${corner(i - 0.01)}, ${corner(i + 1.01)})`;
    return slice;
  });
  find('[data-first] .an-art').prepend(...wheel);

  const stick = () => parseFloat(getComputedStyle(stage).top || '0');
  const top = () => root.getBoundingClientRect().top + scrollY - stick();
  const measure = () => { step = Math.round(stage.clientHeight * 0.6); root.style.setProperty('--way', `${step * (last + 0.6) + stage.clientHeight}px`); };
  const say = (text: string) => { if (out.textContent !== text) out.textContent = text; };
  const clear = () => { moving.forEach((a) => a.cancel()); moving = []; kome.classList.add('is-off'); stops[here]?.classList.remove('blinks'); };

  const tell = () => {
    const now = Date.now();
    const hole = HOLES[here - 1];
    if (hole?.secs && dropped[hole.id]) { out.setAttribute('aria-live', 'off'); say(sayGrain(hole, dropped[hole.id]!, now)); }
    const deep = HOLES.filter((h) => h.secs && dropped[h.id]);
    find('[data-falling]').replaceChildren(...deep.map((h) => Object.assign(document.createElement('li'), { textContent: `${h.name}: ${sayGrain(h, dropped[h.id]!, now)}` })));
    if (!deep.some((h) => !whereIs(h, dropped[h.id]!, now).there)) { clearInterval(clock); clock = 0; }
  };
  let clock = 0;
  const wind = () => { clock ||= window.setInterval(tell, 1000); tell(); };

  const show = () => {
    frame = 0;
    const n = stopAt((scrollY - top()) / step);
    if (n === here) return;
    clear();
    const before = stops[here];
    stops.forEach((s) => s.classList.remove('was', 'is-here'));
    before?.classList.add('was');
    here = n;
    const now = stops[n]!;
    now.classList.add('is-here');
    for (const v of ['--g', '--t']) stage.style.setProperty(v, now.style.getPropertyValue(v));
    root.dataset.at = now.dataset.id ?? '';
    say('');
    drop.hidden = n === 0;
    drop.textContent = now.dataset.fate === 'none' ? 'まばたきする' : '米つぶを落とす';
    on.textContent = n === 0 ? '下へ送る' : n === last ? 'おわりへ' : '次の穴へ';
    if (HOLES[n - 1]?.secs && dropped[HOLES[n - 1]!.id]) tell();
  };
  const ask = () => { frame ||= requestAnimationFrame(show); };

  /** The grain comes from the visitor's eye down to the ground at its true size, and what happens then is the hole's affair. */
  const fall = async (fate: string, units: number) => {
    const k = units / 100;
    const small = units < 14;
    kome.classList.remove('is-off');
    halo.style.opacity = '0';
    const t = (s: number, more = '') => `scale(${s}) ${more}`;
    const run = (frames: Keyframe[], duration: number, easing = 'ease-in') => { const a = grain.animate(frames, { duration: still.matches ? 1 : duration, easing, fill: 'forwards' }); moving.push(a); return a.finished.catch(() => undefined); };
    const from = Math.max(k * 3, 2.4);
    const lie = fate === 'stand' ? 'rotate(90deg)' : 'rotate(24deg)';
    await run([{ transform: t(from, 'rotate(-60deg)'), opacity: 1 }, { transform: t(k, lie), opacity: 1 }], 620);
    if (small) halo.style.opacity = '1';
    if (fate === 'stuck') return run([{ transform: t(k, lie) }, { transform: t(k * 1.06, 'rotate(32deg)') }, { transform: t(k, 'rotate(27deg)') }], 260, 'ease-out');
    if (fate === 'stand') {
      await run([{ transform: t(k, lie) }, { transform: t(k, 'rotate(84deg)') }, { transform: t(k, lie) }], 900, 'ease-in-out');
      // On its end one sees how thick it is, 2.8 mm.
      await run([{ transform: t(k, lie) }, { transform: t(k, `${lie} scale(1, 0.56)`) }], 420);
      return run([{ transform: t(k, `${lie} scale(1, 0.56)`) }, { transform: t(0, lie) }], 700);
    }
    await run([{ transform: t(k, lie) }, { transform: t(k, lie) }], small ? 900 : 120);
    halo.style.opacity = '0';
    if (fate === 'never') return run([{ transform: t(k, lie), opacity: 1, filter: 'none' }, { transform: t(k * 0.5, 'rotate(60deg)'), opacity: 0.7, filter: 'sepia(1) saturate(9) hue-rotate(-35deg)', offset: 0.3 }, { transform: t(k * 0.36, 'rotate(66deg)'), opacity: 0.35, filter: 'sepia(1) saturate(9) hue-rotate(-45deg)', offset: 0.7 }, { transform: t(k * 0.33, 'rotate(67deg)'), opacity: 0, filter: 'sepia(1) saturate(9) hue-rotate(-45deg)' }], 12000, 'linear');
    return run([{ transform: t(k, lie) }, { transform: t(0, 'rotate(220deg)') }], fate === 'fall' ? 1600 : 650);
  };

  drop.addEventListener('click', async () => {
    const n = here;
    const [hole, stop] = [HOLES[n - 1], stops[n]!];
    if (!hole) return;
    clear();
    out.setAttribute('aria-live', 'polite');
    if (hole.fate === 'none') {
      stop.classList.add('blinks');
      await new Promise((r) => setTimeout(r, 420));
      stop.classList.remove('blinks');
      if (here === n) say(hole.after);
      return;
    }
    say('');
    if (hole.fate === 'never') setTimeout(() => { if (here === n) say(hole.after); }, 2600);
    // The one that takes longest is kept, so that the home page can tell when it is there.
    const landed = fall(hole.fate, Number(stop.dataset.grain));
    if (hole.secs) {
      await new Promise((r) => setTimeout(r, still.matches ? 0 : 800));
      dropped[hole.id] = Date.now();
      try { localStorage.setItem(ANA_KEY, JSON.stringify(dropped)); } catch { /* it falls all the same */ }
      wind();
    }
    await landed;
    if (here === n && !hole.secs) say(hole.after);
  }, { signal });
  on.addEventListener('click', () => scrollTo({ top: here === last ? find('[data-end]').getBoundingClientRect().top + scrollY - stick() : top() + (here + 1) * step, behavior: still.matches ? 'auto' : 'smooth' }), { signal });
  const again = find<HTMLButtonElement>('[data-again]');
  again.hidden = false;
  again.addEventListener('click', () => scrollTo({ top: top(), behavior: 'auto' }), { signal });
  addEventListener('scroll', ask, { signal, passive: true });
  addEventListener('resize', () => { const n = here; const inside = scrollY > top() && scrollY < top() + step * (last + 0.6); measure(); if (inside) scrollTo(0, top() + n * step); ask(); }, { signal });
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); clearInterval(clock); clear(); });
  measure();
  const named = stops.findIndex((s) => s.id && `#${s.id}` === location.hash);
  if (named > 0) scrollTo(0, top() + named * step);
  show();
  if (Object.keys(dropped).length) wind();
});
