/**
 * 「本をひらく」 on the page of a story: the text set upright on the pages of a book that lies open from edge to edge of the
 * window. The piles on both sides are the pages read and the pages still to read. Fetched when the button is pressed.
 */
import css from './book.css?inline';
import { blocksOn, leafFor, pageAt, pile, positionOf, endAlone, settle, upright, type Block, type Leaf } from '../lib/book-pages';

export interface BookOptions {
  body: HTMLElement;
  title: string;
  end: string;
  ground: string;
  /** 0 to 1: where the reader is. */
  position: number;
  scale: number;
  night: boolean;
  /** What one has to know first, in small letters under the title. */
  before?: string;
  /** The page indents every paragraph by its style, not with a space in the text. */
  indentAll?: boolean;
  /** Only the first one has lost its space (story-indent.ts). */
  indentFirst?: boolean;
  /** 文字 小・大 or the ground was changed inside the book. */
  onSize?: (by: 1 | -1) => number;
  onNight?: () => boolean;
  /** Open at this child of `body` instead of `position`. */
  start?: Element;
  /** Index tabs at the edge of the book: a child of `body` with `data-bk-tab` gets one, with that on it. */
  tabs?: string;
  /** What stands under the book instead of the numbers of the pages: told the children of `body` that lie open. */
  count?: (open: Element[]) => string;
  onSee?: (open: Element[]) => void;
  /** The pencil (src/scripts/sen.ts): called once with the book. */
  tools?: (book: BookTools) => void;
  /** Every sheet of paper as it is laid down flat. */
  onPaper?: (paper: HTMLElement) => void;
  /** A tap on the pages; true when it was not meant to turn them. */
  onTap?: (x: number, y: number) => boolean;
  onTurn: (position: number) => void;
  onClose: (position: number, finished: boolean) => void;
}

export interface BookTools {
  book: HTMLElement;
  /** The whole text, never on the screen: every sheet is a copy of a part of it. */
  text: HTMLElement;
  spread: HTMLElement;
  signal: AbortSignal;
}

const el = (tag: string, name: string, text = '') => {
  const e = document.createElement(tag);
  e.className = name;
  e.textContent = text;
  return e;
};

/** The words of the story as they stand on the page, made ready for upright lines. */
function copyOf({ body, title, end, before, indentFirst, indentAll }: BookOptions): HTMLElement {
  const text = el('div', 'bk-text');
  text.append(el('h2', 'bk-title', title), ...[...body.children].map((c) => c.cloneNode(true) as HTMLElement), el('p', 'bk-end', end));
  if (indentFirst) text.children[1]?.classList.add('is-indent');
  if (indentAll) for (const p of text.querySelectorAll('p:not(.bk-end)')) p.classList.toggle('is-indent', !/^[「『（]/.test(p.textContent.trim()));
  if (before) text.firstElementChild!.after(el('p', 'bk-before', before));
  for (const e of text.querySelectorAll('[id]')) e.removeAttribute('id');
  const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walk.nextNode()) nodes.push(walk.currentNode as Text);
  for (const node of nodes) {
    // Between two blocks: only the line breaks of the source.
    if (!node.data.trim()) {
      if (node.parentElement === text) node.remove();
      continue;
    }
    const parts = upright(node.data);
    if (parts.length === 1 && !parts[0]!.side && parts[0]!.text === node.data) continue;
    node.replaceWith(...parts.map((p) => (p.side ? el('span', 'bk-side', p.text) : document.createTextNode(p.text))));
  }
  return text;
}

export function openBook(o: BookOptions, signal: AbortSignal): void {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = document.activeElement as HTMLElement | null;
  const book = document.createElement('div');
  book.className = `bk${o.night ? ' is-night' : ''}`;
  book.style.setProperty('--g', o.ground);
  book.setAttribute('role', 'dialog');
  book.setAttribute('aria-modal', 'true');
  book.setAttribute('aria-label', `本でめくる「${o.title}」`);
  book.innerHTML = `
    <div class="bk-top"><p class="bk-name"></p><button type="button" class="bk-tool" data-bk-size="-1" aria-label="文字を小さく">小</button><button type="button" class="bk-tool is-large" data-bk-size="1" aria-label="文字を大きく">大</button><button type="button" class="bk-tool" data-bk-night>暗く</button><button type="button" class="bk-close">とじる</button></div>
    <div class="bk-open">
      <i class="bk-pile is-left"></i>
      <div class="bk-spread" tabindex="-1"></div>
      <i class="bk-pile is-right"></i>
      <nav class="bk-tabs" hidden></nav>
    </div>
    <div class="bk-foot"><button type="button" class="bk-next"></button><p class="bk-count" role="status"></p><button type="button" class="bk-back">もどる →</button></div>`;
  const look = document.createElement('style');
  look.textContent = css;
  book.prepend(look);
  const $ = <T extends HTMLElement>(name: string) => book.querySelector<T>(name)!;
  $('.bk-name').textContent = o.title;
  const spread = $('.bk-spread');
  const text = copyOf(o);
  document.body.append(book);
  const root = document.documentElement;
  const wasOverflow = root.style.overflow;
  root.style.overflow = 'hidden';
  const others = [...document.body.children].filter((e): e is HTMLElement => e !== book && e instanceof HTMLElement && !e.inert && !/^(SCRIPT|STYLE)$/.test(e.tagName));
  for (const e of others) e.inert = true;

  let leaf: Leaf = leafFor(innerWidth, innerHeight, o.scale);
  let pages = 1;
  let page = 0;
  let position = o.position;
  let turned = 0;
  let turning: (() => void) | undefined;
  const kids = [...text.children] as HTMLElement[];
  const sources = [...o.body.children];
  /** The title, and what one has to know first, stand before the children of `body`. */
  const ahead = kids.length - 1 - sources.length;
  let blocks: Block[] = [];
  let starts: number[] = [];
  let befores: number[] = [];
  let startAt = o.start && sources.indexOf(o.start) + ahead;
  const across = () => (leaf.two ? 2 : 1);
  const lying = () => {
    const [first, last] = blocksOn(blocks, starts, page, across(), leaf.lines);
    return first < 0 ? [] : sources.slice(Math.max(0, first - ahead), Math.max(0, last - ahead + 1));
  };
  const tabs = sources.flatMap((e, i) => {
    const words = (e as HTMLElement).dataset.bkTab;
    if (!o.tabs || words === undefined) return [];
    const b = el('button', 'bk-tab', words) as HTMLButtonElement;
    b.type = 'button';
    b.setAttribute('aria-label', `${words}${o.tabs}から`);
    b.append(el('small', '', o.tabs));
    return [{ b, kid: i + ahead }];
  });
  if (tabs.length > 1) {
    tabs.forEach(({ b }, i) => b.style.setProperty('--n', String(i)));
    book.style.setProperty('--of', String(tabs.length));
    $('.bk-tabs').hidden = false;
    $('.bk-tabs').setAttribute('aria-label', 'とぶ');
    $('.bk-tabs').append(...tabs.map((t) => t.b));
    book.classList.add('has-tabs');
  }

  /** One page of paper with the text behind it moved to the right place. */
  const paper = (n: number, side: 'left' | 'right' | 'only') => {
    const p = el('div', `bk-page is-${side}`);
    if (n < pages) {
      const hole = el('div', 'bk-hole');
      // Only what stands on this page: a whole life is a thousand paragraphs.
      const [first, last] = blocksOn(blocks, starts, n, 1, leaf.lines);
      const t = text.cloneNode(false) as HTMLElement;
      if (first >= 0) {
        t.append(...kids.slice(first, last + 1).map((k) => k.cloneNode(true)));
        t.style.transform = `translateX(${n * leaf.w - (starts[first]! - befores[first]!) * leaf.line}px)`;
      }
      hole.append(t);
      p.append(hole);
      const no = el('span', 'bk-no', String(n + 1));
      no.setAttribute('aria-hidden', 'true');
      p.append(no);
    }
    return p;
  };

  const lie = (n: number) => (leaf.two ? [paper(n + 1, 'left'), paper(n, 'right')] : [paper(n, 'only')]);

  const tell = () => {
    const last = page + (leaf.two ? 2 : 1) >= pages;
    const most = leaf.two ? 34 : 9;
    book.style.setProperty('--read', `${pile(page, most)}px`);
    book.style.setProperty('--left', `${pile(Math.max(0, pages - page - (leaf.two ? 2 : 1)), most)}px`);
    const open = lying();
    // Read pages lie on the right: so do the tabs of what is behind the reader.
    const here = tabs.findLastIndex((t) => starts[t.kid]! < (page + across()) * leaf.lines);
    tabs.forEach(({ b }, i) => {
      b.classList.toggle('is-read', i <= here);
      if (i === here) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    o.onSee?.(open);
    $('.bk-count').textContent = o.count?.(open) || `${leaf.two && page + 1 < pages ? `${page + 1}・${page + 2}` : page + 1}ページ／${pages}`;
    $('.bk-next').textContent = last ? '読み終えた' : '← めくる';
    $('.bk-next').classList.toggle('is-last', last);
    $<HTMLButtonElement>('.bk-back').disabled = page === 0;
    book.classList.toggle('is-first', page === 0);
  };
  const laid = (sheets: Iterable<Element>) => {
    if (o.onPaper) for (const p of sheets) if (!p.classList.contains('is-back')) o.onPaper(p as HTMLElement);
  };
  const show = () => {
    turning = undefined;
    spread.replaceChildren(...lie(page));
    // The whole text stands on every page of paper: only one of them is read out.
    if (leaf.two) spread.firstElementChild!.setAttribute('aria-hidden', 'true');
    laid(spread.children);
    tell();
  };

  const set = () => {
    // On a phone the tabs stand in a row on top of the page.
    const row = tabs.length > 1 && innerHeight >= 500 && !leafFor(innerWidth, innerHeight, o.scale).two;
    leaf = leafFor(innerWidth, innerHeight - (row ? 44 : 0), o.scale);
    for (const [k, v] of Object.entries({ '--f': leaf.font, '--l': leaf.line, '--w': leaf.w, '--h': leaf.h })) book.style.setProperty(k, `${v}px`);
    book.classList.toggle('is-two', leaf.two);
    // Measure once, off the screen: paragraphs that do not fill whole lines get the rest as a margin.
    for (const k of kids) Object.assign(k.style, { margin: '0', paddingLeft: '', display: '' });
    const hole = el('div', 'bk-hole is-measure');
    hole.append(text);
    book.append(hole);
    blocks = kids.map((k): Block => {
      const lines = Math.max(1, Math.ceil(k.getBoundingClientRect().width / leaf.line - 0.08));
      const heading = /^H\d$/.test(k.tagName);
      return { lines, heading, gap: k.matches('.bk-title, .bk-before') || k.tagName === 'BLOCKQUOTE' || k.tagName === 'UL' ? 1 : k.matches('.bk-year, .bk-note') ? 1 : heading ? 2 : k.tagName === 'HR' ? 0 : k.matches(':has(> strong:first-child)') ? 1 : 0 };
    });
    let settled = settle(blocks, leaf.lines);
    const alone = endAlone(settled, leaf.lines);
    kids.at(-1)!.style.display = alone ? 'none' : '';
    if (alone) {
      blocks = blocks.slice(0, -1);
      settled = settle(blocks, leaf.lines);
    }
    starts = settled.start;
    befores = settled.before;
    kids.slice(0, blocks.length).forEach((k, i) => {
      const own = k.getBoundingClientRect().width;
      const rest = Math.max(0, blocks[i]!.lines * leaf.line - own);
      k.style.margin = `0 ${settled.before[i]! * leaf.line}px 0 0`;
      // Not as a margin: two margins that meet become one.
      if (rest > 0.5) k.style.paddingLeft = `${rest}px`;
    });
    hole.remove();
    pages = settled.pages;
    if (startAt !== undefined && startAt >= ahead) position = positionOf(pageOf(startAt), pages, leaf.two);
    startAt = undefined;
    page = pageAt(position, pages, leaf.two);
    show();
  };

  const close = (finished = false) => {
    turning?.();
    off.abort();
    root.style.overflow = wasOverflow;
    for (const e of others) e.inert = false;
    book.remove();
    from?.focus({ preventScroll: true });
    o.onClose(position, finished);
  };

  const pageOf = (kid: number) => {
    const n = Math.floor(starts[kid]! / leaf.lines);
    return leaf.two ? n - (n % 2) : n;
  };

  const turn = (by: 1 | -1, far?: number) => {
    turning?.();
    const step = across();
    const to = far ?? page + by * step;
    // 「読み終えた」 stands where 「めくる」 stood: a finger still leafing must not shut the book.
    if (to >= pages) return void (by > 0 && Date.now() - turned > 700 && close(true));
    if (to < 0) return;
    const old = page;
    turned = Date.now();
    page = to;
    position = positionOf(page, pages, leaf.two);
    o.onTurn(position);
    if (calm) return show();
    // Under the turning leaf lie the page that comes and the page that stays.
    const low = Math.min(old, to);
    const high = Math.max(old, to);
    const under = leaf.two ? [paper(high + 1, 'left'), paper(low, 'right')] : [paper(high, 'only')];
    const flying = el('div', 'bk-leaf');
    const front = leaf.two ? paper(low + 1, 'left') : paper(low, 'only');
    flying.append(front);
    if (leaf.two) {
      const back = paper(high, 'right');
      back.classList.add('is-back');
      flying.append(back);
    }
    for (const e of [...under, flying]) e.setAttribute('aria-hidden', 'true');
    spread.replaceChildren(...under, flying);
    laid([...under, front]);
    tell();
    const flat = 'rotateY(0deg)';
    const over = leaf.two ? 'rotateY(180deg)' : 'rotateY(105deg)';
    const run = flying.animate({ transform: by > 0 ? [flat, over] : [over, flat] }, { duration: leaf.two ? 520 : 340, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' });
    turning = () => {
      run.cancel();
      show();
    };
    run.onfinish = () => turning?.();
  };

  const off = new AbortController();
  const on = { signal: off.signal };
  signal.addEventListener('abort', () => close(), on);
  $('.bk-close').addEventListener('click', () => close(), on);
  $('.bk-next').addEventListener('click', () => turn(1), on);
  $('.bk-back').addEventListener('click', () => turn(-1), on);
  for (const { b, kid } of tabs)
    b.addEventListener('click', () => {
      const to = pageOf(kid);
      if (to !== page) turn(to > page ? 1 : -1, to);
    }, on);
  const again = () => {
    turning?.();
    set();
  };
  for (const b of book.querySelectorAll<HTMLButtonElement>('[data-bk-size]')) {
    b.hidden = !o.onSize;
    b.addEventListener('click', () => {
      o.scale = o.onSize!(Number(b.dataset.bkSize) as 1 | -1);
      again();
    }, on);
  }
  const night = $('[data-bk-night]');
  const label = () => { night.textContent = book.classList.contains('is-night') ? '明るく' : '暗く'; };
  night.hidden = !o.onNight;
  night.addEventListener('click', () => {
    book.classList.toggle('is-night', o.onNight!());
    label();
  }, on);
  label();
  // The book is read from right to left: the left half goes on, the right half goes back, and a page follows the finger.
  let down: { x: number; y: number } | undefined;
  spread.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, on);
  spread.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    down = undefined;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) return turn(dx > 0 ? 1 : -1);
    if (Math.hypot(dx, dy) > 12 || String(getSelection())) return;
    if (o.onTap?.(e.clientX, e.clientY)) return;
    const box = spread.getBoundingClientRect();
    turn(e.clientX < box.left + box.width * (leaf.two ? 0.5 : 0.6) ? 1 : -1);
  }, on);
  spread.addEventListener('pointercancel', () => { down = undefined; }, on);
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      const all = [...book.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      const last = e.shiftKey ? all[0] : all.at(-1);
      if (document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? all.at(-1) : all[0])!.focus();
      }
      return;
    }
    const onButton = document.activeElement?.tagName === 'BUTTON';
    const by = /^(ArrowLeft|ArrowDown|PageDown)$/.test(e.key) || (e.key === ' ' && !onButton) ? 1 : /^(ArrowRight|ArrowUp|PageUp)$/.test(e.key) ? -1 : 0;
    if (e.key === 'Escape') close();
    else if (by) turn(by);
    else return;
    e.preventDefault();
  }, on);
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(again, 150);
  }, on);
  off.signal.addEventListener('abort', () => clearTimeout(timer));

  o.tools?.({ book, text, spread, signal: off.signal });
  set();
  spread.focus({ preventScroll: true });
  // A heading font or a Mincho that comes late moves the lines.
  void document.fonts.ready.then(() => off.signal.aborted || again());
}
