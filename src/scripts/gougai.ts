import { SAMPLES, cleanWhat, firstFront, fromHash, secondFront, stamp, toHash, type Front, type Gougai } from '../lib/shinbun/gougai';
import { fromAsk } from '../lib/shinbun/gougai-what';
import { hangPhoto } from '../lib/shinbun/photo/hang';
import { gougaiPhoto, laterPhoto } from '../lib/shinbun/photo/scenes-gougai';
import { lay, put, setColumns, setHead } from '../lib/shinbun/set';

/** 号外を出す (/shinbun/gougai/): four questions, then the paper comes spinning in, as in old films. */
export function gougaiPage(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-gougai]');
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-gg-${name}]`)!;
  const steps = [...root.querySelectorAll<HTMLElement>('[data-gg-step]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const HOUR = 3600e3;
  let now: Gougai;
  let front: Front;
  let later = false;
  let takeDown: (() => void) | undefined;
  const answer = { what: '', place: 0, seen: 0, mood: 0 };

  /** The picture of the paper shown now. Drawn ahead: a phone opens its share sheet only right after a tap. */
  let picture: Promise<File | undefined> | undefined;
  let soon = 0;
  const draw = () =>
    (picture ??= import('./gougai-picture')
      .then(({ gougaiSheet }) => {
        const at = now.at + (later ? HOUR : 0);
        const photo = later ? laterPhoto(now.place, now.seen, at) : gougaiPhoto(now.place, now.seen, at);
        const d = stamp(at);
        return gougaiSheet({ no: later ? '続報' : '号外', date: `${d.month}月${d.date}日（${d.week}）`, front, photo }, root.querySelector<SVGElement>('.nip-mast svg')!);
      })
      .then((blob) => blob && new File([blob], 'tonari-gougai.png', { type: 'image/png' }))
      .catch(() => undefined));
  const redraw = () => {
    picture = undefined;
    clearTimeout(soon);
    // After the paper has stopped turning.
    soon = window.setTimeout(() => $('shot').hidden || draw(), 1400);
  };

  const paragraph = (tag: string, s: string) => {
    const el = document.createElement(tag);
    put(el, s);
    return el;
  };

  function show(g: Gougai, next = false) {
    now = g;
    later = next;
    front = next ? secondFront(g) : firstFront(g);
    const d = stamp(g.at + (next ? HOUR : 0));
    lay($('no'), next ? '続報' : '号外');
    lay($('date'), `${d.month}月${d.date}日（${d.week}）`);
    lay($('deck'), front.deck);
    $('deck').style.setProperty('--letters', String(front.deck.length));
    $('body').replaceChildren(...front.body.map((s) => paragraph('p', s)));
    put($('sky'), front.sky);
    put($('hut'), front.hut);
    put($('sorry'), front.sorry);
    put($('fix'), front.fix);
    $('ads').replaceChildren(...front.ads.map((s) => paragraph('li', s)));
    $('more').textContent = next ? 'はじめの号外にもどる' : '1時間後の続報を読む';
    takeDown?.();
    takeDown = hangPhoto($('pic'), next ? laterPhoto(g.place, g.seen, g.at + HOUR) : gougaiPhoto(g.place, g.seen, g.at));
    $('page').classList.add('is-out');
    layOut();
    $('sent').textContent = '';
    redraw();
  }

  function layOut() {
    const [head, body, page] = [$('head'), $('body'), $('page')];
    page.style.removeProperty('--took');
    const { lines, size } = setHead(front.head, head.offsetWidth, head.offsetHeight * 0.985);
    head.style.setProperty('--fs', `${size.toFixed(1)}px`);
    page.style.setProperty('--took', `${Math.ceil(Math.min(size, 144) * lines.length * 1.12)}px`);
    head.replaceChildren(...lines.map((s) => paragraph('span', s)));
    const large = matchMedia('(min-width: 1024px)').matches;
    const line = parseFloat(getComputedStyle(body).lineHeight);
    const across = Math.floor(body.clientWidth / line);
    const { rows, deep } = setColumns(front.body, across, large ? 13 : 11, large ? 20 : 16);
    body.style.setProperty('--rows', String(rows));
    body.style.setProperty('--deep', String(deep));
    for (let more = 1; more <= 12 && body.scrollHeight > body.clientHeight + 4; more++) body.style.setProperty('--deep', String(deep + more));
  }

  /** Round and round, and larger, until one can read it. */
  function spin(there = false) {
    const page = $('page');
    if (!there) $('stage').scrollIntoView();
    page.focus({ preventScroll: true });
    if (calm.matches) return;
    page.style.transformOrigin = `50% ${Math.min(innerHeight / 2, 360)}px`;
    page.animate([{ transform: 'rotate(-1080deg) scale(0.02)' }, { transform: 'rotate(-14deg) scale(0.86)', offset: 0.82 }, { transform: 'none' }], { duration: 1150, easing: 'cubic-bezier(0.2, 0.55, 0.4, 1)' });
  }

  /** Whose it is decides what comes first under the photograph. */
  function buttons(kind: 'sample' | 'mine' | 'sent') {
    $('form').hidden = kind !== 'sample';
    $('sample').hidden = kind !== 'sample';
    $('own').hidden = kind !== 'sent';
    $('send').hidden = $('again').hidden = kind !== 'mine';
    $('shot').hidden = kind === 'sample';
    $('sent').textContent = '';
  }

  function step(n: number) {
    for (const [i, el] of steps.entries()) el.hidden = i !== n;
    if (n) {
      lay(steps[n].querySelector<HTMLElement>('[data-gg-quote]')!, `「${answer.what}」`);
      steps[n].querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
    }
  }

  const egs = [...root.querySelectorAll<HTMLButtonElement>('[data-gg-eg]')];
  const day = Math.floor((Date.now() + 9 * HOUR) / (24 * HOUR));
  for (const [i, b] of egs.entries()) b.textContent = SAMPLES[(day * 3 + i) % SAMPLES.length];

  function fresh(there = false) {
    history.replaceState(history.state, '', location.pathname);
    $<HTMLInputElement>('what').value = '';
    buttons('sample');
    step(0);
    show({ what: SAMPLES[(day * 3 + 4) % SAMPLES.length], place: day % 6, seen: 2, mood: 2, at: Date.now() });
    if (!there) root!.scrollIntoView();
  }

  const input = $<HTMLInputElement>('what');
  const begin = () => {
    const what = cleanWhat(input.value);
    if (!what) {
      $('say').textContent = input.value.trim() ? 'リンクは書けません。20字までの、ふつうの言葉で書いてください。' : '小さなことほど、大きく書きます。下の例を押しても出せます。';
      input.focus();
      return;
    }
    answer.what = what;
    step(1);
  };
  steps[0].addEventListener('submit', (e) => { e.preventDefault(); begin(); }, { signal });
  for (const b of egs) b.addEventListener('click', () => { input.value = b.textContent!; begin(); }, { signal });
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-gg-pick]'))
    b.addEventListener('click', () => {
      const name = b.dataset.ggPick as 'place' | 'seen' | 'mood';
      answer[name] = Number(b.value);
      if (name !== 'mood') return step(name === 'place' ? 2 : 3);
      const g = { ...answer, at: Date.now() };
      history.replaceState(history.state, '', toHash(g));
      buttons('mine');
      show(g);
      spin();
    }, { signal });

  $('more').addEventListener('click', () => { show(now, !later); spin(); }, { signal });
  for (const name of ['own', 'again']) $(name).addEventListener('click', () => { fresh(); input.focus({ preventScroll: true }); }, { signal });
  $('send').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}${toHash(now)}`;
    const text = `【号外】${now.what}（となり町日報）`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        $('sent').textContent = 'コピーしました。貼って送ると、この号外がそのまま開きます。';
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') $('sent').textContent = '送れませんでした。上のアドレスを、そのままコピーしてください。';
    }
  }, { signal });

  $('shot').addEventListener('click', async () => {
    const paper = now;
    const made = await draw();
    if (signal.aborted || paper !== now) return;
    if (!made) return void ($('sent').textContent = '画像を作れませんでした。');
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [made] })) {
      try {
        return void (await navigator.share({ files: [made], text: `【号外】${now.what}（となり町日報）\n${location.origin}${location.pathname}${toHash(now)}` }));
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(made), download: made.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $('sent').textContent = '画像を保存しました。';
  }, { signal });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw, { signal });

  const open = (there = false) => {
    const got = fromHash(location.hash);
    if (!got) {
      // From the page of a game: its record is already the answer to the first question.
      const asked = fromAsk(location.hash);
      fresh(there);
      if (asked) {
        input.value = asked;
        begin();
      }
      return;
    }
    buttons('sent');
    show(got);
    spin(there);
  };
  addEventListener('hashchange', () => open(), { signal });
  let wide = root.clientWidth;
  const resized = new ResizeObserver(() => {
    if (root.clientWidth === wide) return;
    wide = root.clientWidth;
    layOut();
  });
  resized.observe(root);
  const letters = new MutationObserver(layOut);
  letters.observe(document.documentElement, { attributeFilter: ['data-text'] });
  document.fonts.addEventListener('loadingdone', layOut, { signal });
  signal.addEventListener('abort', () => {
    resized.disconnect();
    letters.disconnect();
    takeDown?.();
    clearTimeout(soon);
  });
  open(true);
}
