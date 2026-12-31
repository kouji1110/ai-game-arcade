/** The mother's turn at the end of 「正月に1手だけ」 (what is said and when: src/lib/shogi-itte.ts). */
import { ITTE_KEY } from '../lib/storage-keys';
import { answerAt, fatherEntry, motherEntry, parseKept, turnsOf, untilTurn, type Entry, type Kept } from '../lib/shogi-itte';
import { nameOfMove, type Piece } from '../lib/shogi';

interface Board { hold: (on: boolean) => void; add: (year: HTMLElement) => void }

export function openTurn(root: HTMLElement, signal: AbortSignal, board: Board): void {
  const pick = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-shogi-${name}]`)!;
  const [box, tip, go, back, send, wood] = [pick('turn'), pick('tip'), pick<HTMLButtonElement>('go'), pick<HTMLButtonElement>('back'), pick<HTMLButtonElement>('send'), pick('board')];
  const list = root.querySelector<HTMLElement>('.sg-years')!;
  const els = [...root.querySelectorAll<HTMLElement>('.sg-piece')];
  const read = () => { try { return parseKept(localStorage.getItem(ITTE_KEY)); } catch { return undefined; } };
  let kept: Kept | undefined = read();
  const write = (v: Kept) => { kept = v; try { localStorage.setItem(ITTE_KEY, JSON.stringify(v)); } catch { /* the move still stands on this page */ } };

  // The board as the story leaves it.
  const at = els.map((e) => [Number(e.dataset.f), Number(e.dataset.r)] as [number, number]);
  for (const y of list.children) {
    const s = (y as HTMLElement).dataset.step?.split(',').map(Number);
    if (s && s.length > 1) at[s[0]!] = [s[1]!, s[2]!];
  }
  const pieces: Piece[] = els.map((e, id) => ({ id, kind: e.textContent!.trim(), side: e.classList.contains('gote') ? 'gote' : 'sente', file: at[id]![0], rank: at[id]![1] }));
  const moves = turnsOf(pieces);
  const on = (f: number, r: number) => pieces.find((p) => p.file === f && p.rank === r)!;

  /** A year more in the record. */
  function enter(e: Entry): HTMLElement {
    const [f1, r1, f2, r2] = [...e.move].map(Number) as [number, number, number, number];
    const li = document.createElement('li');
    li.className = 'sg-year';
    li.dataset.year = e.head;
    const p = on(f1, r1);
    const taken = pieces.find((q) => q.file === f2 && q.rank === r2);
    if (taken) li.dataset.takes = String(taken.id);
    li.dataset.step = [p.id, f2, r2, 0].join();
    const line = (tag: string, cls: string, ...words: string[]) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      for (const w of words) { const c = document.createElement(cls === 'sg-words' ? 'p' : 'span'); c.textContent = w; el.append(c); }
      return el;
    };
    li.append(line('h2', '', e.head), line('p', 'sg-who', e.who, `考慮 ${e.took}`), line('p', 'sg-move', e.name), line('div', 'sg-words', ...e.words));
    [p.file, p.rank] = [f2, r2];
    list.append(li);
    board.add(li);
    return li;
  }
  /** Her move as a picture to send, drawn at once: a phone opens its share sheet only right after a tap. */
  function offer(e: Entry) {
    const board = pieces.map((p) => ({ ...p }));
    const file = import('./shogi-picture')
      .then(({ movePicture }) => movePicture(e, board, getComputedStyle(root).backgroundColor))
      .then((blob) => blob && new File([blob], 'shogatsu-ni-itte.png', { type: 'image/png' }))
      .catch(() => null);
    send.hidden = false;
    send.addEventListener('click', async () => {
      const made = await file;
      if (signal.aborted) return;
      if (!made) return void (send.textContent = '絵を作れませんでした');
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [made] })) {
        try {
          return void (await navigator.share({ files: [made], text: `1年に1手だけの将棋で、母のかわりに1手指しました。\n${location.origin}${location.pathname}` }));
        } catch (error) {
          if ((error as Error).name === 'AbortError') return;
        }
      }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(made), download: made.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      send.textContent = '保存しました';
    }, { signal });
  }
  function settled(): HTMLElement | undefined {
    if (!kept?.move || !kept.at) return undefined;
    const k = kept as Required<Kept>;
    const entry = motherEntry(on(Number(k.move[0]), Number(k.move[1])).kind.replace('王', '玉'), k);
    const mine = enter(entry);
    offer(entry);
    const his = fatherEntry(k, Date.now());
    if (his) enter(his);
    go.hidden = back.hidden = true;
    tip.textContent = his ? '' : `父の番です。\n返事は${new Date(answerAt(k) + 9 * 3_600_000).getUTCFullYear()}年の正月に、ここに出ます。`;
    return mine;
  }
  const clear = () => {
    wood.querySelectorAll('.sg-spot').forEach((d) => d.remove());
    for (const e of els) { e.classList.remove('can', 'is-up'); e.removeAttribute('tabindex'); e.removeAttribute('role'); e.removeAttribute('aria-label'); }
  };
  const put = (id: number, f: number, r: number) => { els[id]!.style.setProperty('--f', String(9 - f)); els[id]!.style.setProperty('--r', String(r - 1)); };

  let up: Piece | undefined;
  let chosen = '';
  function idle() {
    root.classList.remove('is-turn');
    clear();
    up = undefined;
    chosen = '';
    const wait = untilTurn(Date.now());
    tip.textContent = wait ? `母の番は1月1日の0時から。\n${wait}です。` : '母は、まだ迷っています。';
    go.hidden = !!wait;
    go.textContent = '母のかわりに1手だけ指す';
    back.hidden = true;
    wood.setAttribute('role', 'img');
  }
  function choose() {
    root.classList.add('is-turn');
    clear();
    wood.setAttribute('role', 'group');
    tip.textContent = up ? '行く所を押す。ほかの駒にもかえられます。' : '動かす駒を押す。指せるのは1手だけです。';
    go.hidden = true;
    back.hidden = false;
    for (const p of pieces) {
      if (!moves.some((m) => m.startsWith(`${p.file}${p.rank}`))) continue;
      const e = els[p.id]!;
      e.classList.add('can');
      e.classList.toggle('is-up', p === up);
      e.tabIndex = 0;
      e.setAttribute('role', 'button');
      e.setAttribute('aria-label', `${p.file}の${p.rank}の${p.kind}`);
    }
    if (!up) return;
    for (const m of moves.filter((v) => v.startsWith(`${up!.file}${up!.rank}`))) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'sg-spot';
      dot.dataset.to = m;
      dot.setAttribute('aria-label', `${m[2]}の${m[3]}へ`);
      dot.style.setProperty('--f', String(9 - Number(m[2])));
      dot.style.setProperty('--r', String(Number(m[3]) - 1));
      wood.append(dot);
    }
  }
  function lay(m: string) {
    chosen = m;
    clear();
    put(up!.id, Number(m[2]), Number(m[3]));
    tip.textContent = `${nameOfMove('sente', Number(m[2]), Number(m[3]), up!.kind.replace('王', '玉'))}。待ったなしです。`;
    go.hidden = false;
    go.textContent = 'この手にする';
    go.focus({ preventScroll: true });
  }
  go.addEventListener('click', () => {
    if (!chosen) {
      board.hold(true);
      choose();
      // On a phone the board hangs at the top of the window: bring the words under it.
      box.scrollIntoView({ block: 'end', behavior: 'instant' });
      return;
    }
    write({ since: kept?.since ?? Date.now(), at: Date.now(), move: chosen });
    root.classList.remove('is-turn');
    clear();
    wood.setAttribute('role', 'img');
    const li = settled()!;
    // Its heading right under the board on a phone, in the upper part of the window on a computer.
    const side = root.querySelector('.sg-side')!.getBoundingClientRect();
    const beside = side.right < li.getBoundingClientRect().left;
    scrollBy({ top: li.getBoundingClientRect().top - (beside ? innerHeight * 0.2 : side.height), behavior: 'instant' });
    board.hold(false);
  }, { signal });
  back.addEventListener('click', () => {
    if (up) {
      put(up.id, up.file, up.rank);
      up = undefined;
      chosen = '';
      return choose();
    }
    idle();
    board.hold(false);
  }, { signal });
  const press = (e: Event) => {
    if (!root.classList.contains('is-turn')) return;
    const t = (e.target as Element).closest<HTMLElement>('.sg-spot, .sg-piece.can');
    if (!t) return;
    if (t.dataset.to) return lay(t.dataset.to);
    up = pieces[els.indexOf(t)];
    choose();
  };
  wood.addEventListener('click', press, { signal });
  wood.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && (e.target as Element).matches('.sg-piece')) { e.preventDefault(); press(e); } }, { signal });

  box.hidden = false;
  if (!settled()) {
    idle();
    // She has been thinking since the reader came to the end.
    const seen = new IntersectionObserver((hits) => { if (hits.some((h) => h.isIntersecting)) { seen.disconnect(); if (!kept) write({ since: Date.now() }); } });
    seen.observe(box);
    const clock = setInterval(() => { if (!kept?.move && !root.classList.contains('is-turn')) idle(); }, 30_000);
    signal.addEventListener('abort', () => { seen.disconnect(); clearInterval(clock); });
  }
  if (location.hash === '#ban') requestAnimationFrame(() => box.scrollIntoView({ block: 'end', behavior: 'instant' }));
}
