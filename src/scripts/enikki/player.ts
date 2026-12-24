/**
 * In the player of /kodomo/<game>/: when a round is over, its picture flies out of the game into the corner and stands
 * in the diary. A second round of the same game only asks: the child may be fond of the first picture.
 */
import { fateOf, parseKids, todayOf, write } from '../../lib/enikki';
import { parseResultImage } from '../../lib/share';
import { atQuery, keepBook, nowMs, readBook } from './store';
import { small } from './small';

export function listenForRounds(): void {
  const link = document.querySelector<HTMLAnchorElement>('[data-diary]')!;
  const pic = link.querySelector<HTMLImageElement>('[data-diary-pic]')!;
  const say = link.querySelector<HTMLElement>('[data-diary-say]')!;
  const back = document.querySelector<HTMLAnchorElement>('.kp-back');
  const frame = document.querySelector<HTMLIFrameElement>('.kp-game')!;
  const slug = link.dataset.slug!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  link.href += atQuery();
  // With ?at= the game is asked for that day too: 凧あげ begins with another picture every day.
  if (atQuery()) frame.src += atQuery().replace('?', '&');
  // もどる goes to the same page of the same diary (unless it leads back to a plan).
  if (back && !back.href.includes('nanpun')) back.href += atQuery();

  /** From the middle of the game to the corner. */
  function fly(): void {
    if (still) return;
    const to = pic.getBoundingClientRect();
    const from = frame.getBoundingClientRect();
    const w = Math.min(from.width * 0.7, 460);
    const one = pic.cloneNode() as HTMLImageElement;
    Object.assign(one.style, { position: 'fixed', zIndex: '5', left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: '8px', objectFit: 'cover', pointerEvents: 'none' });
    document.body.append(one);
    const k = w / to.width;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height * 0.42 - (to.top + to.height / 2);
    pic.style.opacity = '0';
    const big = `translate(${dx}px, ${dy}px) scale(${k})`;
    one.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${k * 0.2})`, opacity: 0 }, { transform: big, opacity: 1, offset: 0.2 }, { transform: big, opacity: 1, offset: 0.55, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: 'none', opacity: 1 }], { duration: 1500 })
      .finished.catch(() => {}).finally(() => {
        pic.style.opacity = '';
        one.remove();
      });
  }

  let waiting: { s: string; i?: string } | null = null;
  const put = (entry: { s: string; i?: string }): boolean => {
    const book = readBook();
    return book ? keepBook(write(book, todayOf(nowMs()), { g: slug, ...entry })) : false;
  };
  const show = (src: string | undefined, text: string) => {
    link.querySelector<HTMLElement>('.kp-pic')!.hidden = !src;
    if (src) pic.src = src;
    say.textContent = text;
    link.hidden = true;
    void link.offsetWidth;
    link.hidden = false;
  };
  addEventListener('message', async (e: MessageEvent) => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    const s = parseKids(e.data, slug);
    const book = s && readBook();
    if (!s || !book) return;
    const fate = fateOf(book, todayOf(nowMs()), slug);
    if (fate === 'full') return;
    const image = parseResultImage(e.data);
    const i = image ? await small(image) : undefined;
    waiting = null;
    if (fate === 'new') {
      if (!put({ s, i })) return;
      show(i, 'えにっきに\nかいたよ');
      if (i) fly();
      return;
    }
    waiting = { s, i };
    show(i, 'この えに\nとりかえる');
  });
  link.addEventListener('click', (e) => {
    if (!waiting) return;
    e.preventDefault();
    if (!put(waiting)) return;
    const { i } = waiting;
    waiting = null;
    show(i, 'えにっきに\nかいたよ');
    if (i) fly();
  });
}
