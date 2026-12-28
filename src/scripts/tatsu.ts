/** 「机に置くと、立つ」 (docs/works/tools/tatsu.md). */
import { cleanJi, EYES, fitTo, hashOf, itemOf, readHash, SEAT, SHEET, SHEET_H } from '../lib/tatsu';
import { shutOutside } from '../lib/modal';
import { mmPerPx } from '../lib/nazori';
import { keepAwake } from './awake';
import { drawJi } from './tatsu-draw';

/** How long the buttons stay after the last touch: nobody wants them in the photograph. */
const HIDE_MS = 9000;
const ABOVE = 64;
/** The slider: 0 is straight down, 90 − SEAT the height the picture on the table is made for. */
const JUST = 90 - SEAT;

export function startTatsu(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-tt]');
  const lit = document.querySelector<HTMLElement>('[data-tt-lit]');
  if (!root || !lit) return;
  const $ = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-tt-${name}]`)!;
  const slider = $<HTMLInputElement>('eye');
  const field = $<HTMLInputElement>('text');
  const flatPic = $<HTMLImageElement>('flat');
  const flatJi = $<HTMLCanvasElement>('flat-ji');
  const bigPic = $<HTMLImageElement>('big');
  const bigJi = $<HTMLCanvasElement>('big-ji');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;

  let item = itemOf('cup');
  let deg: number = SEAT;
  let undo: (() => void) | undefined;
  let hide = 0;
  let wait = 0;
  let frame = 0;
  const awake = keepAwake(() => !lit.hidden, signal);
  const fileOf = (d: number) => `${import.meta.env.BASE_URL}tools/tatsu/${item.id}-${d}.avif`;
  const words = () => cleanJi(field.value) || 'あけおめ';

  /** Looks at the table from another height. */
  function look(at: number): void {
    root!.style.setProperty('--lean', String(at));
    const off = at - JUST;
    $('say').textContent = at < 12 ? '真上から見ると、ただの伸びた絵です。' : Math.abs(off) <= 5 ? 'いま、立って見える高さです。' : off < 0 ? 'まだ高すぎます。細長く見えます。' : '低すぎます。つぶれて見えます。';
  }
  function stop(): void {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  /** Once: from straight above down to the seat, so that everybody sees it rise. */
  function sink(): void {
    stop();
    if (calm) return;
    const from = performance.now() + 500;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - from) / 2200));
      const at = JUST * (1 - (1 - t) ** 3);
      slider.value = String(at);
      look(at);
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    slider.value = '0';
    look(0);
    frame = requestAnimationFrame(step);
  }

  function show(): void {
    const own = item.id === 'ji';
    for (const b of root!.querySelectorAll<HTMLElement>('[data-tt-item]')) b.setAttribute('aria-pressed', String(b.dataset.ttItem === item.id));
    root!.style.setProperty('--g', item.ground);
    flatPic.hidden = own;
    flatJi.hidden = !own;
    $('field').hidden = !own;
    if (own) drawJi(flatJi, words(), SEAT, 9);
    else {
      flatPic.src = fileOf(SEAT);
      flatPic.alt = `机に置いたスマホの上に立って見える、${item.alt}`;
    }
  }

  /** On the real phone, as large as life if the screen has room for it. */
  function lay(): void {
    const own = item.id === 'ji';
    const [w, h] = [lit!.clientWidth, lit!.clientHeight];
    const { px, foot } = fitTo(item, deg, w, h, 1 / mmPerPx(Math.min(screen.width, screen.height)), ABOVE);
    lit!.style.background = item.ground;
    bigPic.hidden = own;
    bigJi.hidden = !own;
    const el = own ? bigJi : bigPic;
    if (own) drawJi(bigJi, words(), deg, Math.min(14, px * Math.min(3, devicePixelRatio)));
    else {
      bigPic.src = fileOf(deg);
      bigPic.alt = item.alt;
    }
    Object.assign(el.style, { width: `${SHEET.w * px}px`, height: `${SHEET_H * px}px`, left: `${(w - SHEET.w * px) / 2}px`, bottom: `${foot + SHEET.y0 * px}px` });
    $('lie').textContent = `机に平らに置いて、${EYES.find((e) => e.deg === deg)!.name}片目で見ます。`;
    for (const b of lit!.querySelectorAll<HTMLElement>('[data-tt-deg]')) b.setAttribute('aria-pressed', String(Number(b.dataset.ttDeg) === deg));
  }
  function wake(): void {
    clearTimeout(hide);
    lit!.classList.remove('is-quiet');
    hide = window.setTimeout(() => {
      // Somebody who goes from button to button with the keyboard keeps them.
      if (!lit!.querySelector('button:focus-visible')) lit!.classList.add('is-quiet');
    }, HIDE_MS);
  }
  function open(): void {
    stop();
    lit!.hidden = false;
    undo = shutOutside(lit!, document.body);
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.dataset.busy = '';
    awake.check();
    if (touch) void lit!.requestFullscreen?.().catch(() => undefined);
    lit!.focus();
    lay();
    // The other two heights are there before they are asked for.
    if (item.id !== 'ji') for (const e of EYES) new Image().src = fileOf(e.deg);
    wake();
  }
  function close(): void {
    if (lit!.hidden) return;
    lit!.hidden = true;
    clearTimeout(hide);
    undo?.();
    document.documentElement.style.overflow = '';
    delete document.documentElement.dataset.busy;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    awake.check();
    $('open').focus();
  }

  async function send(): Promise<void> {
    const url = `${location.origin}${location.pathname}${hashOf(item.id, words())}`;
    const say = item.id === 'ji' ? `スマホを机に平らに置いて、ななめから見てみて。「${words()}」が立って見える？` : item.say;
    const text = `${say}\n${url}`;
    try {
      if (navigator.share && touch) return void (await navigator.share({ text }));
      await navigator.clipboard.writeText(text);
      $('told').textContent = 'コピーしました。トークに貼って送れます。';
    } catch (err) {
      if ((err as Error).name !== 'AbortError') $('told').textContent = text;
    }
  }

  slider.addEventListener('input', () => {
    stop();
    look(Number(slider.value));
  });
  field.addEventListener('input', () => {
    clearTimeout(wait);
    wait = window.setTimeout(show, 200);
  });
  field.addEventListener('change', () => {
    field.value = words();
    show();
  });
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    $('told').textContent = '';
    if (b.dataset.ttItem) {
      item = itemOf(b.dataset.ttItem);
      show();
      if (!flatPic.hidden && !flatPic.complete) flatPic.addEventListener('load', sink, { once: true });
      else sink();
    } else if ('ttOpen' in b.dataset) open();
    else if ('ttSend' in b.dataset) void send();
  });
  lit.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    const quiet = lit.classList.contains('is-quiet');
    wake();
    if (!b || quiet) return;
    if ('ttClose' in b.dataset) return close();
    deg = Number(b.dataset.ttDeg);
    lay();
  });
  lit.addEventListener('keydown', (e) => {
    wake();
    if (e.key === 'Escape') close();
  });
  window.addEventListener('resize', () => !lit.hidden && lay(), { signal });
  signal.addEventListener('abort', () => {
    stop();
    clearTimeout(hide);
    clearTimeout(wait);
    if (!lit.hidden) close();
  });

  const from = readHash(location.hash);
  if (from) {
    item = itemOf(from.id);
    if (from.text) field.value = from.text;
    show();
  }
  if (!touch) $('open').textContent = '画面いっぱいで見る';
  sink();
}
