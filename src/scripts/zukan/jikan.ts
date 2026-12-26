/** The page /zukan/jikan/: scrolling changes how much time one second is. The garden is drawn only while it is on the screen. */
import { LEVELS, follow, levelAt, meanwhile, sayTime, whereAt } from '../../lib/zukan/jikan';
import { lookAt, mixLook } from '../../lib/zukan/jikan-scene';
import { onPage } from '../../lib/page-life';
import { paint, type Frame } from './jikan-draw';

onPage('zukan-jikan', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-jikan]');
  if (!root) return;
  const find = <T extends HTMLElement>(q: string) => root.parentElement!.querySelector<T>(q)!;
  const [stage, words, counter] = [find('[data-stage]'), find('[data-words]'), find('[data-counter]')];
  const [on, back] = [find<HTMLButtonElement>('[data-on]'), find<HTMLButtonElement>('[data-back]')];
  const canvas = find<HTMLCanvasElement>('canvas');
  const c = canvas.getContext('2d', { alpha: false });
  if (!c) return;
  const stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const last = LEVELS.length - 1;
  /** When each level came into the picture: its clock starts there. */
  const since = new Map<number, number>();
  let size = { w: 0, h: 0, soil: 0, phone: false, step: 1 };
  let here = -1;
  let frame = 0;
  let seen = true;
  let drawn = 0;
  /** The level the garden shows; between two of them only while it is on its way. */
  let shown = -1;
  root.classList.add('is-on');

  const top = () => root.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top || '0');
  const measure = () => {
    const [w, h] = [stage.clientWidth, stage.clientHeight];
    const px = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h)));
    canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
    size = { w, h, soil: words.offsetHeight, phone: w < h, step: Math.round(h * 0.72) };
    root.style.setProperty('--way', `${size.step * (last + 0.7) + h}px`);
  };
  const draw = (now: number) => {
    const to = levelAt((scrollY - top()) / size.step);
    shown = shown < 0 || still.matches ? to : follow(shown, to, Math.min(0.1, (now - drawn) / 1000));
    drawn = now;
    const at = whereAt(shown);
    const mix = at.mix;
    const [a, b] = [at.i, at.i + 1];
    const clock = (i: number, shown: boolean) => {
      if (!shown) { since.delete(i); return 0; }
      if (!since.has(i)) since.set(i, now);
      return still.matches ? LEVELS[i]!.still : (now - since.get(i)!) / 1000;
    };
    for (const i of since.keys()) if (i !== a && i !== b) since.delete(i);
    const [ta, tb] = [clock(a, mix < 1), clock(b, mix > 0)];
    const f: Frame = { look: mixLook(lookAt(a, ta), lookAt(b, tb), mix), acts: [] };
    if (mix < 1) f.acts.push({ id: LEVELS[a]!.id, a: 1 - mix, t: ta });
    if (mix > 0) f.acts.push({ id: LEVELS[b]!.id, a: mix, t: tb });
    c.setTransform(canvas.width / size.w, 0, 0, canvas.height / size.h, 0, 0);
    paint(c, size, f);
    const n = mix > 0.5 ? b : a;
    counter.textContent = mix > 0.02 && mix < 0.98 ? sayTime(at.rate) : LEVELS[n]!.time;
    if (n !== here) {
      here = n;
      stops.forEach((stop, i) => stop.classList.toggle('is-here', i === n));
      root.dataset.at = LEVELS[n]!.id;
      back.disabled = n === 0;
      on.textContent = n === last ? 'ふだんの1秒へ' : 'もっと速く';
    }
  };
  const run = (now: number) => {
    frame = 0;
    if (!seen || document.hidden) return;
    if (now - drawn > 15) draw(now);
    if (!still.matches) ask();
  };
  const ask = () => { frame ||= requestAnimationFrame(run); };
  const go = (by: number) => {
    const n = levelAt((scrollY - top()) / size.step) + by;
    const to = n > last ? find('[data-end]').getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top || '0') : top() + Math.max(0, n) * size.step;
    scrollTo({ top: to, behavior: still.matches ? 'auto' : 'smooth' });
  };
  on.addEventListener('click', () => go(1));
  back.addEventListener('click', () => go(-1));
  find('[data-again]').addEventListener('click', () => scrollTo({ top: top(), behavior: 'auto' }));
  addEventListener('scroll', ask, { signal, passive: true });
  addEventListener('resize', () => { measure(); ask(); }, { signal });
  document.addEventListener('visibilitychange', ask, { signal });
  const watch = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; if (seen) ask(); });
  watch.observe(stage);

  // The end: what the visitor's own seconds were, all the while.
  const came = performance.now();
  const cells = { stay: find('[data-stay]'), light: find('[data-light]'), snail: find('[data-snail]'), nail: find('[data-nail]'), hawaii: find('[data-hawaii]') };
  const tell = () => {
    const s = (performance.now() - came) / 1000;
    const m = meanwhile(s);
    cells.stay.textContent = s < 60 ? `${Math.floor(s)}秒` : `${Math.floor(s / 60)}分${Math.floor(s % 60)}秒`;
    cells.light.textContent = `${Math.round(m.light).toLocaleString('ja-JP')}万km`;
    cells.snail.textContent = `${m.snail.toFixed(1)}cm`;
    cells.nail.textContent = `ウイルス${m.nail.toFixed(1)}個`;
    cells.hawaii.textContent = `ウイルス${m.hawaii.toFixed(1)}個`;
  };
  const tick = setInterval(tell, 1000);
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); clearInterval(tick); watch.disconnect(); });
  measure();
  tell();
  const named = LEVELS.findIndex((l) => `#${l.id}` === location.hash);
  if (named > 0) scrollTo(0, top() + named * size.step);
  ask();
});
