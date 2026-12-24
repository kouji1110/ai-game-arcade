/**
 * 落とし物 before the houses at the end of a page (TownEdge.astro), and in the bar of 町の地図 (machi/hud.ts).
 * Loaded when somebody nears the end of a page. What may lie there, and what is said, is in lib/otoshimono.ts.
 */
import { LOST, dayOf, handOver, kindOfRef, lostOf, lyingToday, parsePocket, type House, type Lost, type Pocket } from '../lib/otoshimono';
import { drawLost } from '../lib/otoshimono-draw';
import { OTOSHI_KEY } from '../lib/storage-keys';
import css from './otoshimono.css?inline';

const read = (): Pocket => {
  try {
    return parsePocket(localStorage.getItem(OTOSHI_KEY));
  } catch {
    return parsePocket(null);
  }
};
/** False when nothing can be kept: then there is nothing to pick up either. */
const write = (pocket: Pocket): boolean => {
  try {
    localStorage.setItem(OTOSHI_KEY, JSON.stringify(pocket));
  } catch {
    return false;
  }
  document.dispatchEvent(new Event('otoshimono'));
  return true;
};
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (className: string, text: string, run: () => void) => {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', run);
  return b;
};
/** The rules travel with the thing: a page where nothing lies does not send them. */
const dressed = (box: HTMLElement, ...inside: Node[]) => box.replaceChildren(el('style', '', css), ...inside);

/** The thing, both sides of it, and what one notices on each. */
function look(item: Lost, said?: string): { pic: HTMLElement; words: HTMLElement } {
  const pic = el('button', 'lost-pic');
  pic.type = 'button';
  const words = el('div', 'lost-words');
  const seen = el('p', 'lost-seen');
  let side: 0 | 1 = 0;
  const face = el('span', 'lost-face');
  const hint = el('span', 'lost-turn');
  const show = () => {
    face.innerHTML = drawLost(item.id, side);
    seen.textContent = side ? item.back : item.front;
    hint.textContent = side ? 'おもてを見る' : 'うらを見る';
  };
  show();
  pic.append(face, hint);
  pic.addEventListener('click', () => {
    side = side ? 0 : 1;
    face.classList.remove('is-turning');
    void face.offsetWidth;
    face.classList.add('is-turning');
    show();
  });
  seen.setAttribute('aria-live', 'polite');
  words.append(el('p', 'lost-name', item.name), seen);
  if (said) words.append(el('p', 'lost-said', said));
  return { pic, words };
}

export function openStreet(town: HTMLElement, signal: AbortSignal): void {
  const box = town.querySelector<HTMLElement>('[data-lost]')!;
  const { townRef: ref, townSpot: spot = '', townMap: map = '' } = town.dataset;
  const onMap = location.pathname === map;
  const put = (className: string, ...inside: Node[]) => {
    box.className = `lost ${className}`;
    dressed(box, ...inside);
    box.hidden = false;
  };

  const lying = (item: Lost) => {
    const all = button('lost-lying', '', () => {
      if (!write({ ...read(), have: item.id, tried: [], said: undefined })) return;
      carrying(item, true);
    });
    const face = el('span', 'lost-face');
    face.innerHTML = drawLost(item.id);
    const words = el('span', 'lost-what');
    words.append(el('small', '', 'きょうの落とし物'), el('strong', '', `${item.name}が、落ちています`));
    all.append(face, words, el('span', 'btn btn-hi', 'ひろう'));
    put('is-lying', all);
  };

  /** On the next pages it stays in the pocket: one row, and it comes out when pressed. */
  const pocketed = (item: Lost) => {
    const all = button('lost-lying is-pocket', '', () => {
      carrying(item);
      box.querySelector<HTMLElement>('.lost-pic')?.focus({ preventScroll: true });
    });
    const face = el('span', 'lost-face');
    face.innerHTML = drawLost(item.id);
    const words = el('span', 'lost-what');
    words.append(el('small', '', 'ひろった物'), el('strong', '', item.name));
    all.append(face, words, el('span', 'btn btn-quiet', ref && !read().tried.includes(ref) ? 'この家の？' : '見る'));
    put('is-lying', all);
  };

  const carrying = (item: Lost, fresh = false) => {
    const pocket = read();
    const { pic, words } = look(item, pocket.said);
    const go = el('p', 'lost-go');
    const asked = !!ref && pocket.tried.includes(ref);
    if (ref && !asked) go.append(button(fresh ? 'btn btn-quiet' : 'btn btn-hi', `「${spot}」にとどける`, () => void knock(item, pic)));
    // 拾ったばかりのときは、いまいる家ではなく、地図のほうを目立たせる
    if (!ref) words.append(el('p', 'lost-how', 'この町の、だれの物でしょう。作品のページの終わりが、その家の玄関です。'));
    if (!onMap) go.append(Object.assign(el('a', ref && !asked && !fresh ? 'btn btn-quiet' : 'btn btn-hi', '町の地図でさがす'), { href: map }));
    go.append(button('btn btn-quiet', '道にもどす', () => {
      write({ ...read(), have: undefined, tried: [], said: undefined });
      street();
    }));
    words.append(go);
    put('is-held', pic, words);
    if (fresh) pic.focus({ preventScroll: true });
  };

  const knock = async (item: Lost, pic: HTMLElement) => {
    const { PLACES } = await import('../lib/machi');
    const at = PLACES.find((p) => p.ref === item.owner)!;
    const owner: House = { ref: at.ref, spot: at.spot, district: at.district.name, kind: kindOfRef(at.ref, at.kind) };
    const answer = handOver(read(), { ref: ref! }, owner, Date.now());
    if (signal.aborted || !answer) return;
    write(answer.pocket);
    if (!answer.right) {
      carrying(item);
      const said = box.querySelector<HTMLElement>('.lost-said')!;
      said.classList.add('is-new');
      said.tabIndex = -1;
      said.focus({ preventScroll: true });
      return;
    }
    const words = el('div', 'lost-words');
    words.append(el('p', 'lost-name', `とどけました。${item.name}`), el('p', 'lost-said is-new', answer.words), el('p', 'lost-how', 'あしたのトップページに、お礼がとどきます。落とし物は、1日に1つです。'));
    words.tabIndex = -1;
    pic.querySelector('.lost-turn')?.remove();
    const given = el('span', 'lost-pic is-given');
    given.append(...pic.childNodes);
    put('is-held', given, words);
    words.focus({ preventScroll: true });
  };

  /** What stands before the houses now. */
  const street = () => {
    const pocket = read();
    const have = lostOf(pocket.have);
    if (have) return pocketed(have);
    const home = LOST.find((l) => l.owner === ref && pocket.done[l.id] && pocket.done[l.id]! < dayOf(Date.now()));
    const item = lyingToday(pocket, Date.now());
    if (item && write(pocket)) return lying(item);
    if (home) {
      const face = el('span', 'lost-face');
      face.innerHTML = drawLost(home.id);
      return put('is-home', face, el('p', '', `あなたがとどけた${home.name}は、この家にあります。`));
    }
    box.hidden = true;
  };
  street();
}

/** At a house, with something in the hand: a round mark that leads to the door at the end of the page. */
export function showWay(town: HTMLElement, signal: AbortSignal): void {
  const item = lostOf(read().have);
  if (!item) return;
  const mark = button('lost-way', '', () => town.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  mark.innerHTML = drawLost(item.id);
  mark.append(el('span', '', '玄関へ ↓'));
  mark.setAttribute('aria-label', `${item.name}を持って、この家の玄関へ`);
  const box = el('div', 'lost');
  dressed(box, mark);
  town.append(box);
  // It leads the way in; whoever reads or plays on is left alone.
  const away = () => {
    if (scrollY < innerHeight * 1.2 && town.getBoundingClientRect().top > innerHeight) {
      // From the first move on only the thing itself, so that it covers no button; and above whatever bar the page has.
      if (scrollY > 40) mark.classList.add('is-round');
      lift();
      return;
    }
    box.remove();
    removeEventListener('scroll', away);
  };
  const lift = () => {
    let bar = document.elementsFromPoint(innerWidth - 40, innerHeight - 12).find((e) => !box.contains(e));
    while (bar && !/sticky|fixed/.test(getComputedStyle(bar).position)) bar = bar.parentElement ?? undefined;
    const top = bar?.getBoundingClientRect().top ?? innerHeight;
    mark.style.bottom = top > innerHeight / 2 && top < innerHeight ? `${Math.round(innerHeight - top + 12)}px` : '';
  };
  lift();
  addEventListener('scroll', away, { signal, passive: true });
  document.addEventListener('otoshimono', () => box.remove(), { signal });
}

/** On 町の地図: the thing is a button of the bar, and opens above it. */
export function inHand(opener: HTMLElement, panel: HTMLElement): void {
  const pocket = read();
  const item = lostOf(pocket.have);
  if (!item) return;
  opener.innerHTML = drawLost(item.id);
  const { pic, words } = look(item, pocket.said);
  const box = el('div', 'lost is-held is-small');
  dressed(box, pic, words);
  panel.replaceChildren(box);
}
