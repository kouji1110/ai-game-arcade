/**
 * 線を引いて、貸す (src/lib/sen.ts) on the page of a story: the pencil in the open book, the lines in the text, and the sheet
 * under the story from which the book is lent and given back. Fetched when there is a line, or when the book is opened.
 */
import css from './sen.css?inline';
import type { BookOptions } from './book';
import { furuhonOf } from '../lib/furuhon';
import { MOST_LINES, NOTES, SEN_KEY, both, lendHash, lendText, markOf, pack, parseCopies, parseHash, putCopy, returnText, sentencesIn, settle, unpack, type Copy, type Line } from '../lib/sen';

/** Drawn by hand, in the pencil of whoever draws them. */
const DRAWN: Record<(typeof NOTES)[number]['id'], string> = {
  maru: '<path d="M19.6 21.4c-3-.4-3.4-4.6-.2-5.2 4.3-.8 6.6 4.8 2.6 7.8-5 3.7-11.2-1-10-7 1.4-6.8 10.6-8.4 14.6-3 4.3 5.8.6 13.6-6 14.600C11.8 30 5.6 22.6 7.8 14.8"/><path d="M7.8 14.800C4.4 12 7.3 7 11 9c.6-5 7.2-5.4 8.2-1.2 3.4-3 8.3 0 6.9 4.1 4.5 0 5.8 5.6 2.2 7.9 3 3.5-.3 8-4.2 6.7-.6 4.3-6.5 5-8.1 1.6-3.6 2.2-7.9-1.1-6.5-5C5 22 4.5 17 7.8 14.8"/>',
  bikkuri: '<path d="M17.6 5.200c.7 5.2.4 10.4-.7 15.600M16.2 27.300l.7 1.3"/>',
  hatena: '<path d="M10.6 11.800c-.3-8 13-8.2 12.6-.6-.3 5-6.4 4.8-6.5 11M16.4 27.600l.5 1.2"/>',
  wara: '<path d="M27.6 13.800c2 7.6-3.8 14.4-11 14.2-7.6-.2-12.9-7-11.2-14.200C7 7.4 13.4 4 19.6 5.700c4 1 7.2 4.2 8.3 8.700M10.3 14.700c.8-2 2.9-2 3.7 0M19.5 14.500c.9-2 3-2 3.8 0M10.8 19.600c2.6 4.8 9.4 4.7 12-.3"/>',
  namida: '<path d="M16.9 4.600c-3.6 6-8 10.3-7.9 15.7.2 9 14.5 9.6 15.3.7.4-5.5-4.3-10-7.4-16.400M13 20.700c.3 2 1.5 3.2 3.3 3.5"/>',
};
const PENCIL = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M7 27l2-7L23.5 5.500l5 5L14 25z M9 20l5 5 M20.5 8.500l5 5"/></svg>';
const noteSvg = (note: number) => (NOTES[note - 1] ? `<svg viewBox="0 0 34 34" aria-hidden="true">${DRAWN[NOTES[note - 1]!.id]}</svg>` : '');
const el = <T extends HTMLElement = HTMLElement>(tag: string, name: string, text = '') => Object.assign(document.createElement(tag), { className: name, textContent: text }) as T;

/** Puts every sentence of the text into spans of its own, in place, and gives back what each says. */
function cut(body: HTMLElement): string[] {
  const words: string[] = [];
  for (const block of body.querySelectorAll<HTMLElement>('p, li')) {
    if (block.querySelector('p, li')) continue;
    const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const nodes: { node: Text; at: number }[] = [];
    let whole = '';
    while (walk.nextNode()) {
      const node = walk.currentNode as Text;
      if (node.parentElement!.closest('rt, rp')) continue;
      nodes.push({ node, at: whole.length });
      whole += node.data;
    }
    const spans = sentencesIn(whole);
    const first = words.length;
    words.push(...spans.map(([a, b]) => whole.slice(a, b)));
    for (const { node, at } of nodes) {
      const parts: Node[] = [];
      let done = 0;
      spans.forEach(([a, b], i) => {
        const from = Math.max(a - at, 0);
        const to = Math.min(b - at, node.data.length);
        if (from >= to) return;
        if (from > done) parts.push(document.createTextNode(node.data.slice(done, from)));
        const s = el('span', 'sen', node.data.slice(from, to));
        s.dataset.sen = String(first + i);
        parts.push(s);
        done = to;
      });
      if (!parts.length) continue;
      if (done < node.data.length) parts.push(document.createTextNode(node.data.slice(done)));
      node.replaceWith(...parts);
    }
  }
  return words;
}

export interface Sen {
  /** For openBook: the pencil, the drawings in the margin, the taps. */
  options: Pick<BookOptions, 'tools' | 'onPaper' | 'onTap'>;
  /** After the last page: true when the sheet under the story has something to say. */
  finish: () => boolean;
  /** Shut before the end: true when lines were drawn in a book already read, and the sheet is where to go on. */
  shut: () => boolean;
}

export function startSen(o: { id: string; title: string; body: HTMLElement; read: boolean; signal: AbortSignal; open: () => void }): Sen {
  const { id, title, body, signal } = o;
  const old = furuhonOf(id);
  const words = cut(body);
  const marks = words.map(markOf);
  let all: Record<string, Copy> = {};
  const load = () => {
    try {
      all = parseCopies(localStorage.getItem(SEN_KEY));
    } catch {
      // Without storage the lines last as long as the page.
    }
    return all[id] ?? { mine: '' };
  };
  let finished = o.read;
  let copy: Copy = load();
  let mine: Line[] = settle(unpack(copy.mine), marks);
  let friend: Line[] = [];
  /** Whose lines stand beside mine. */
  let from: 'friend' | 'back' | 'old' | undefined;
  const keep = (more: Partial<Copy> = {}) => {
    load();
    copy = { ...copy, ...more, mine: pack(mine) };
    all = putCopy(all, id, copy);
    try {
      localStorage.setItem(SEN_KEY, JSON.stringify(all));
    } catch {
      // See above.
    }
  };

  const come = parseHash(location.hash);
  if (come) {
    // A book given back brings the lines it was lent with: with them this browser knows its own book again.
    const mineCame = come.second && copy.mine !== '' && both(settle(come.first, marks), mine).length > 0;
    if (mineCame) keep({ friend: pack(settle(come.second!, marks)), back: true });
    else {
      const theirs = pack(settle([...(come.second ?? []), ...come.first], marks));
      if (theirs && theirs !== copy.friend) {
        const { fin: _, back: __, ...rest } = copy;
        copy = rest;
        keep({ friend: theirs });
      }
    }
  }
  if (location.hash === '#furuhon' && old) from = 'old';
  else if (copy.friend) from = copy.back ? 'back' : 'friend';
  else if (copy.guess !== undefined && old) from = 'old';
  friend =
    from === 'old'
      ? old!.lines.flatMap(([at, note]) => {
          const n = words.findIndex((w) => w.includes(at));
          return n < 0 ? [] : [{ n, h: marks[n]!, note: note ? NOTES.findIndex((x) => x.id === note) + 1 : 0 }];
        })
      : settle(unpack(copy.friend ?? ''), marks);

  const look = document.createElement('style');
  look.textContent = css;
  document.head.append(look);
  signal.addEventListener('abort', () => look.remove());

  // ---- the lines in the text ----
  const roots = new Set<ParentNode>([body]);
  const paint = (root: ParentNode) => {
    for (const s of root.querySelectorAll<HTMLElement>('.sen')) {
      const n = Number(s.dataset.sen);
      s.classList.toggle('is-mine', mine.some((l) => l.n === n));
      s.classList.toggle('is-friend', friend.some((l) => l.n === n));
    }
  };
  const paintAll = () => roots.forEach(paint);

  // ---- the pencil in the book ----
  let tools: Parameters<NonNullable<BookOptions['tools']>>[0] | undefined;
  let held = false;
  /** The book is opened from the sheet, to draw. */
  let toDraw = false;
  let drew = false;
  let picked: number | undefined;
  let offer = false;
  const pen = el('div', 'bk-pen');
  pen.hidden = true;
  const margins = (sheet: HTMLElement) => {
    sheet.querySelectorAll('.sen-note').forEach((e) => e.remove());
    const hole = sheet.querySelector('.bk-hole')?.getBoundingClientRect();
    if (!hole) return;
    const page = sheet.getBoundingClientRect();
    const taken: number[] = [];
    for (const [lines, who] of [[friend, 'friend'], [mine, 'mine']] as const)
      for (const l of lines) {
        if (!l.note) continue;
        const box = sheet.querySelector(`[data-sen="${l.n}"]`)?.getClientRects()[0];
        // A sentence that began on the page before has its drawing there.
        if (!box || box.right > hole.right + 2 || box.left < hole.left - 2) continue;
        let x = box.left + box.width / 2 - page.left;
        while (taken.some((t) => Math.abs(t - x) < 20)) x -= 21;
        taken.push(x);
        const e = el('span', `sen-note is-${who}`);
        e.innerHTML = noteSvg(l.note);
        e.setAttribute('role', 'img');
        e.setAttribute('aria-label', `${who === 'mine' ? 'あなた' : from === 'old' ? '前の持ち主' : '友だち'}の${NOTES[l.note - 1]!.label}`);
        e.style.left = `${x}px`;
        sheet.append(e);
      }
  };
  const sheets = () => [...(tools?.spread.querySelectorAll<HTMLElement>('.bk-page') ?? [])];
  const refresh = () => {
    paintAll();
    if (!tools) return;
    sheets().forEach((s) => {
      paint(s);
      margins(s);
      for (const e of s.querySelectorAll<HTMLElement>('.sen')) e.classList.toggle('is-picked', held && Number(e.dataset.sen) === picked);
    });
  };
  const bar = () => {
    if (!tools) return;
    pen.hidden = !held && !offer;
    go.hidden = held || !offer;
    go.textContent = from === 'friend' ? '友だちに返す' : '友だちに貸す';
    away.textContent = held ? 'しまう' : 'あとで';
    if (offer) {
      for (const b of pen.querySelectorAll<HTMLButtonElement>('[data-note], [data-rub]')) b.hidden = true;
      say.textContent = `線は${mine.length}か所`;
      return void tools.book.querySelector('.bk-pencil')?.setAttribute('aria-pressed', 'false');
    }
    tools.book.classList.toggle('has-pen-out', held);
    tools.book.querySelector('.bk-pencil')?.setAttribute('aria-pressed', String(held));
    const line = mine.find((l) => l.n === picked);
    pen.querySelector<HTMLElement>('.bk-pen-say')!.textContent = line ? '' : mine.length >= MOST_LINES ? `線は${MOST_LINES}か所まで` : '好きな文を押すと、線が引けます';
    for (const b of pen.querySelectorAll<HTMLButtonElement>('[data-note], [data-rub]')) {
      b.hidden = !line;
      if (b.dataset.note) b.setAttribute('aria-pressed', String(line?.note === Number(b.dataset.note)));
    }
  };
  const draw = (n: number) => {
    const at = mine.findIndex((l) => l.n === n);
    if (at < 0) {
      if (mine.length >= MOST_LINES) return;
      mine = [...mine, { n, h: marks[n]!, note: 0 }];
    }
    picked = n;
    drew = true;
    keep();
    refresh();
    bar();
  };
  for (const [i, note] of NOTES.entries()) {
    const b = el<HTMLButtonElement>('button', 'bk-pen-note');
    b.type = 'button';
    b.dataset.note = String(i + 1);
    b.innerHTML = noteSvg(i + 1);
    b.setAttribute('aria-label', `${note.label}を書く`);
    b.addEventListener('click', () => {
      mine = mine.map((l) => (l.n === picked ? { ...l, note: l.note === i + 1 ? 0 : i + 1 } : l));
      keep();
      refresh();
      bar();
    });
    pen.append(b);
  }
  const rub = el<HTMLButtonElement>('button', 'bk-pen-rub', '消す');
  rub.type = 'button';
  rub.dataset.rub = '';
  rub.addEventListener('click', () => {
    mine = mine.filter((l) => l.n !== picked);
    picked = undefined;
    keep();
    refresh();
    bar();
    tools?.spread.focus({ preventScroll: true });
  });
  const say = el('p', 'bk-pen-say');
  say.setAttribute('role', 'status');
  const away = el<HTMLButtonElement>('button', 'bk-pen-away', 'しまう');
  away.type = 'button';
  pen.prepend(say);
  /** With the pencil put away, a book already read can go to the friend from here. */
  const go = el<HTMLButtonElement>('button', 'bk-pen-away bk-pen-go');
  go.type = 'button';
  go.hidden = true;
  go.addEventListener('click', () => void send(say));
  pen.append(rub, go, away);
  const hold = (on: boolean) => {
    offer = held && !on && drew && finished && mine.length > 0 && from !== 'back';
    held = on;
    picked = undefined;
    refresh();
    bar();
  };
  away.addEventListener('click', () => {
    hold(false);
    tools?.book.querySelector<HTMLElement>('.bk-pencil')?.focus();
  });

  /** The sentences that lie open, in the order of reading. */
  const open = () => {
    const holes = sheets().map((s) => s.querySelector('.bk-hole')?.getBoundingClientRect());
    return sheets().flatMap((s, i) => {
      const h = holes[i];
      return h ? [...s.querySelectorAll<HTMLElement>('.sen')].flatMap((e) => [...e.getClientRects()].filter((r) => r.right <= h.right + 2 && r.left >= h.left - 2).map((r) => ({ n: Number(e.dataset.sen), r }))) : [];
    });
  };
  const options: Sen['options'] = {
    tools: (t) => {
      tools = t;
      held = false;
      picked = undefined;
      roots.add(t.text);
      paint(t.text);
      const b = el<HTMLButtonElement>('button', 'bk-tool bk-pencil');
      b.type = 'button';
      b.innerHTML = `${PENCIL}<span>鉛筆</span>`;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => hold(!held));
      t.book.querySelector('.bk-name')!.after(b);
      t.book.classList.add('has-pencil');
      t.book.querySelector('.bk-top')!.after(pen);
      bar();
      drew = false;
      if (toDraw) queueMicrotask(() => hold(true));
      toDraw = false;
      // Up and down go from sentence to sentence while the pencil is out; left and right still turn the pages.
      addEventListener('keydown', (e) => {
        if (!held || (document.activeElement?.tagName === 'BUTTON' && !/^Arrow(Up|Down)$/.test(e.key))) return;
        if (e.key === 'Escape') hold(false);
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          const here = [...new Set(open().map((x) => x.n))].toSorted((a, c) => a - c);
          const at = picked === undefined ? -1 : here.indexOf(picked);
          picked = here[Math.max(0, Math.min(here.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))];
          refresh();
          bar();
          if (picked !== undefined && !mine.some((l) => l.n === picked)) say.textContent = `${words[picked]!.slice(0, 40)}　Enterで線を引く`;
          t.spread.focus({ preventScroll: true });
        } else if (e.key === 'Enter' && picked !== undefined) draw(picked);
        else return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, { signal: t.signal, capture: true });
      t.signal.addEventListener('abort', () => {
        roots.delete(t.text);
        tools = undefined;
        held = false;
        sheet();
      });
    },
    onPaper: (paper) => margins(paper),
    onTap: (x, y) => {
      if (!held) return false;
      let best: { n: number; d: number } | undefined;
      for (const { n, r } of open()) {
        const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        if (d < 26 && (!best || d < best.d)) best = { n, d };
      }
      if (best) draw(best.n);
      return true;
    },
  };

  // ---- the sheet under the story ----
  const place = document.querySelector<HTMLElement>('[data-sen-sheet]');
  const list = (lines: readonly Line[], other: readonly Line[] = []) => {
    const ul = el('ul', 'sen-list');
    for (const n of [...new Set([...lines, ...other].map((l) => l.n))].toSorted((a, b) => a - b)) {
      const li = el('li', '');
      const q = el('q', 'sen', words[n]);
      const [m, f] = [mine.find((l) => l.n === n), friend.find((l) => l.n === n)];
      q.classList.toggle('is-mine', !!m);
      q.classList.toggle('is-friend', !!f);
      // The words stay inline inside a box of their own: only then the line runs under every row of them.
      const box = el('div', '');
      box.append(q);
      li.append(box);
      for (const [l, who] of [[f, 'friend'], [m, 'mine']] as const) {
        if (!l?.note) continue;
        const e = el('span', `sen-note is-${who}`);
        e.innerHTML = noteSvg(l.note);
        e.setAttribute('role', 'img');
        e.setAttribute('aria-label', NOTES[l.note - 1]!.label);
        li.append(e);
      }
      ul.append(li);
    }
    return ul;
  };
  const button = (text: string, look: string, go: (b: HTMLElement) => void) => {
    const b = el<HTMLButtonElement>('button', `btn ${look}`, text);
    b.type = 'button';
    b.addEventListener('click', () => go(b));
    return b;
  };
  const send = async (told: HTMLElement, b?: HTMLElement) => {
    const back = from === 'friend';
    const url = `${location.origin}${location.pathname}${back ? lendHash(mine, friend) : lendHash(mine)}`;
    const text = `${back ? returnText(title, mine.length, both(mine, friend).length) : lendText(title, mine.length)}\n${url}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text }));
      await navigator.clipboard.writeText(text);
      told.textContent = 'コピーしました。トークやメールに貼ると送れます。';
      if (!b) return;
      const was = b.textContent;
      b.textContent = 'コピーしました';
      setTimeout(() => (b.textContent = was), 2500);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') told.textContent = text;
    }
  };
  /** Nothing is told of a friend's lines before the story has been read. */
  function sheet(): boolean {
    if (!place) return false;
    const seen = from === 'back' || (from === 'friend' && (copy.fin || finished)) || (from === 'old' && finished);
    const lines = mine.length;
    place.replaceChildren();
    place.hidden = !(seen || (lines > 0 && from !== 'friend'));
    if (place.hidden) return false;
    const inner = el('div', 'sen-in');
    place.append(inner);
    const told = el('p', 'sen-told');
    told.setAttribute('role', 'status');
    const act = el('div', 'sen-act');
    const head = (text: string, more = '') => {
      const h = el('h2', '', text);
      h.tabIndex = -1;
      inner.append(h);
      if (more) inner.append(el('p', 'sen-say', more));
    };
    if (from === 'old' && copy.guess === undefined) {
      head('この本を前に持っていたのは、だれでしょう。', '線と落書きは、ぜんぶその人のものです。');
      old!.who.forEach((who, i) => act.append(button(who, 'btn-quiet', () => {
        keep({ guess: i });
        sheet();
        // The answer stands at the top of the sheet, the press was further down.
        place.scrollIntoView({ block: 'start' });
        place.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
      })));
      inner.append(act, list(friend));
      return true;
    }
    if (from === 'old') {
      const right = copy.guess === old!.answer;
      head(`${right ? '当たり。' : 'ちがいました。'}${old!.who[old!.answer]}です。`, old!.why);
      inner.append(list(friend));
    } else if (from) {
      const same = both(mine, friend).length;
      head(
        lines ? (same ? `2人とも線を引いた所が、${same}か所ありました。` : '同じ所に引いた線は、1つもありませんでした。') : `友だちの線は、${friend.length}か所でした。`,
        from === 'back' ? `貸した本が返ってきました。友だちの線は${friend.length}か所、あなたの線は${lines}か所です。` : lines ? `友だちの線は${friend.length}か所、あなたの線は${lines}か所です。` : '',
      );
      const key = el('p', 'sen-key');
      key.innerHTML = '<span class="sen is-friend">友だちの線</span><span class="sen is-mine">あなたの線</span>';
      if (lines) inner.append(key);
      inner.append(list(mine, friend));
    }
    if (lines && from !== 'friend' && from !== 'back') {
      const h = el(from ? 'h3' : 'h2', '', `あなたは、${lines}か所に線を引きました。`);
      h.tabIndex = -1;
      inner.append(h, el('p', 'sen-say', '線を引いたまま、この本を友だちに貸せます。どこに引いたかは、友だちが読んでいくと分かります。'));
      if (from !== 'old') inner.append(list(mine));
    }
    if (lines && from !== 'back') act.append(button(from === 'friend' ? '友だちに返す' : '友だちに貸す', 'btn-hi', (b) => void send(told, b)));
    act.append(button(lines ? '線を引きたす' : '自分も線を引いてみる', lines || from === 'back' ? 'btn-quiet' : 'btn-hi', () => {
      toDraw = true;
      o.open();
    }));
    if (lines) {
      let sure = false;
      const b = button('自分の線を消す', 'btn-quiet', () => {
        if (!sure) {
          sure = true;
          b.textContent = 'ほんとうに消す';
          return;
        }
        mine = [];
        keep();
        paintAll();
        sheet();
        cover();
      });
      act.append(b);
    }
    inner.append(act, told);
    return true;
  }

  // ---- the cover: a paper band round a book that somebody has lent ----
  const obi = el('p', 'sen-obi');
  const hook = document.querySelector<HTMLElement>('.story-hook');
  const wasHook = hook?.textContent ?? '';
  function cover() {
    const opener = document.querySelector<HTMLElement>('[data-book]');
    obi.remove();
    if (hook) hook.textContent = wasHook;
    const door = document.querySelector<HTMLElement>('.sen-old');
    if (door) door.hidden = !!from;
    if (!from) return;
    obi.innerHTML = `<b></b><span></span>`;
    obi.firstElementChild!.textContent = from === 'old' ? '古本' : from === 'back' ? '返ってきた本' : '友だちの本';
    obi.lastElementChild!.textContent = `鉛筆の線 ${friend.length}か所`;
    document.querySelector('.bw-book')?.append(obi);
    if (hook && from === 'friend') hook.textContent = '友だちが読んで、鉛筆で線を引いた本です。どこに引いたかは、読んでいくと分かります。あなたも読みながら線を引けます。';
    if (hook && from === 'back') hook.textContent = '貸した本が、友だちの線といっしょに返ってきました。';
    if (hook && from === 'old') hook.textContent = '前の持ち主が、線と落書きを残しています。読み終えたら、どんな人だったか当ててください。';
    if (opener && from !== 'back' && !copy.fin && !finished) opener.textContent = '借りて読む';
    if (from === 'old' && opener) opener.textContent = 'この古本をひらく';
  }

  paintAll();
  cover();
  sheet();
  if (from === 'back' && come) place?.scrollIntoView({ block: 'start' });

  return {
    options,
    shut: () => {
      if (!drew || !finished || !sheet()) return false;
      place!.scrollIntoView({ block: 'start' });
      return true;
    },
    finish: () => {
      finished = true;
      if (from === 'friend' && !copy.fin) keep({ fin: true });
      const shown = sheet();
      if (shown) {
        place!.scrollIntoView({ block: 'start' });
        place!.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
      }
      return shown;
    },
  };
}
