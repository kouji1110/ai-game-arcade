/** /log/mistakes/: pulling a sheet out of the heap, sending it, and the drawers of the cabinet under it. */
type Pt = [number, number];
const SIDE = 6;
/** Points round the sheet in per cent, `SIDE` a side: flat, a hair off straight. */
const flat: Pt[] = [0, 1, 2, 3].flatMap((side) =>
  Array.from({ length: SIDE }, (_, i): Pt => {
    const t = (i / SIDE) * 100;
    const off = ((i * 37 + side * 13) % 10) / 14;
    return side === 0 ? [t, off] : side === 1 ? [100 - off, t] : side === 2 ? [100 - t, 100 - off] : [off, 100 - t];
  }),
);
const cut = (points: Pt[]) => `polygon(${points.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(',')})`;
/** The same points as a crumpled ball of `r` pixels in the middle of a sheet of w × h. */
const ball = (w: number, h: number, r: number) =>
  cut(
    flat.map(([x, y], i) => {
      const a = Math.atan2(y - 50, x - 50);
      const far = r * (0.72 + ((i * 53) % 11) / 26);
      return [50 + (Math.cos(a) * far * 100) / w, 50 + (Math.sin(a) * far * 100) / h];
    }),
  );

export function mistakes(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-mt]');
  if (!root) return;
  const q = <T extends Element = HTMLElement>(name: string) => document.querySelector<T>(`[data-mt-${name}]`)!;
  const rows = new Map([...q('list').querySelectorAll<HTMLElement>(':scope > li')].map((li) => [li.dataset.no!, li]));
  const [paper, say, heap, pull, left, send] = [q('paper'), q('say'), q('heap'), q<HTMLButtonElement>('pull'), q('left'), q<HTMLButtonElement>('send')];
  const creases = paper.querySelector<SVGElement>('.mt-creases')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* The heap: the ones chosen by hand come first, in another order at every visit, then all the others. */
  const shuffled = (list: string[]) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  const best = (JSON.parse(root.dataset.picks!) as number[]).map(String).filter((no) => rows.has(no));
  const fresh = () => [...shuffled([...best]), ...shuffled([...rows.keys()].filter((no) => !best.includes(no)))];
  let waiting = fresh();
  let now = '';
  let busy = false;

  const write = (no: string) => {
    const row = rows.get(no)!;
    now = no;
    q('no').textContent = `${no}回目の仕事`;
    q('before').hidden = row.dataset.before === undefined;
    q('what').textContent = row.querySelector('h3')!.textContent;
    q('then').textContent = row.querySelector('.mt-then')!.textContent;
    q<HTMLAnchorElement>('diary').href = row.querySelector<HTMLAnchorElement>('[data-diary]')!.href;
    const work = row.querySelector<HTMLAnchorElement>('[data-work]');
    q('work').hidden = !work;
    if (work) [q<HTMLAnchorElement>('work').href, q('work').textContent] = [work.href, work.textContent];
    q('sent').textContent = '';
  };
  /** Where a sheet lies in the heap, as steps from the middle of the smoothed one; that sheet leaves the heap. */
  const takeOut = () => {
    const slips = heap.querySelectorAll('use');
    const slip = slips[Math.floor(slips.length * (0.45 + Math.random() * 0.5))];
    const p = paper.getBoundingClientRect();
    const s = (slip ?? heap).getBoundingClientRect();
    slip?.remove();
    left.textContent = slips.length > 1 ? `のこり${slips.length - 1}枚` : 'ぜんぶ読みました。閉まります';
    return { x: s.x + s.width / 2 - p.x - p.width / 2, y: s.y + s.height / 2 - p.y - p.height / 2, w: p.width, h: p.height };
  };
  const smooth = async () => {
    const from = takeOut();
    if (calm) return;
    const small = ball(from.w, from.h, 58);
    const run = { duration: 760, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' } as const;
    const all = [
      paper.animate([
        { transform: `translate(${from.x}px,${from.y}px) rotate(-150deg) scale(.4)`, clipPath: small },
        { transform: 'translate(0,-14px) rotate(-8deg) scale(1)', clipPath: small, offset: 0.42 },
        { transform: 'none', clipPath: cut(flat) },
      ], run),
      creases.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, {}], { ...run, duration: 1100 }),
      say.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], run),
    ];
    await Promise.allSettled(all.slice(0, 1).map((a) => a.finished));
  };
  const away = async () => {
    if (calm) return;
    const p = paper.getBoundingClientRect();
    const small = ball(p.width, p.height, 58);
    say.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' });
    creases.animate([{}, { opacity: 1 }], { duration: 160, fill: 'forwards' });
    await paper.animate(
      [{ transform: 'none', clipPath: cut(flat) }, { transform: 'rotate(20deg)', clipPath: small, offset: 0.5 }, { transform: `translate(${-innerWidth * 0.75}px,-90px) rotate(-260deg)`, clipPath: small }],
      { duration: 380, easing: 'ease-in', fill: 'forwards' },
    ).finished;
    for (const el of [paper, say, creases]) for (const a of el.getAnimations()) a.cancel();
  };
  const next = async (no?: string, keep = false) => {
    if (busy) return;
    busy = true;
    // The new sheet has to be seen whole, wherever the button was pressed.
    if (now && !keep && paper.getBoundingClientRect().top < 56) root.scrollIntoView({ behavior: 'instant' });
    if (now && !keep) await away();
    if (signal.aborted) return;
    const got = no ?? waiting[0]!;
    waiting = waiting.filter((n) => n !== got);
    write(got);
    await smooth();
    if (!waiting.length) pull.hidden = true;
    busy = false;
  };

  const asksFor = () => {
    const no = /^#m(\d+)$/.exec(location.hash)?.[1];
    return no && rows.has(no) ? no : undefined;
  };
  const start = asksFor();
  pull.hidden = false;
  send.hidden = false;
  pull.addEventListener('click', () => void next());
  // The heap is what a finger goes for. The button says the same to a keyboard.
  heap.addEventListener('click', () => waiting.length && void next());
  void next(start, true);
  if (start) root.scrollIntoView();
  addEventListener('hashchange', () => asksFor() && void next(asksFor()), { signal });

  send.addEventListener('click', async () => {
    const text = `「${rows.get(now)!.querySelector('h3')!.textContent}」\nとなり町を動かしているAIの、第${now}回のまちがい`;
    const url = `${location.origin}${location.pathname}#m${now}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      q('sent').textContent = 'この紙の文とリンクをコピーしました。LINEなどに貼れます。';
    } catch {
      window.prompt('この文をコピーしてください', `${text} ${url}`);
    }
  });

  /* ---- the cabinet ---- */
  const [bar, rest, dayLine] = [q('drawers'), q<HTMLButtonElement>('rest'), q('day')];
  const buttons = [...bar.querySelectorAll<HTMLButtonElement>('button')];
  const cards = [...rows.values()];
  const FIRST = 8;
  let kind = '';
  let day = '';
  let most = FIRST;
  const show = () => {
    const fits = cards.filter((c) => (day ? c.dataset.day === day : !kind || c.dataset.kind === kind || (kind === 'before' && c.dataset.before !== undefined)));
    for (const c of cards) c.hidden = true;
    for (const c of fits.slice(0, most)) c.hidden = false;
    rest.hidden = fits.length <= most;
    rest.textContent = `もっと前のまちがい（あと${fits.length - most}枚）`;
    for (const b of buttons) b.setAttribute('aria-pressed', String(!day && (b.dataset.kind ?? '') === kind));
    dayLine.hidden = !day;
    if (day) dayLine.querySelector('span')!.textContent = `${Number(day.slice(5, 7))}月${Number(day.slice(8))}日の${fits.length}枚`;
    return fits;
  };
  for (const button of buttons)
    button.addEventListener('click', () => {
      [kind, day, most] = [button.dataset.kind ?? '', '', FIRST];
      show();
    });
  rest.addEventListener('click', () => {
    const at = most;
    most += 16;
    const h = show()[at]?.querySelector<HTMLElement>('h3');
    h?.setAttribute('tabindex', '-1');
    h?.focus({ preventScroll: true });
  });
  dayLine.querySelector('button')!.addEventListener('click', () => {
    [day, most] = ['', FIRST];
    show();
    buttons[0]?.focus({ preventScroll: true });
  });
  // The page of a day links to its own mistakes: #d2026-12-25
  const asked = /^#d(\d{4}-\d\d-\d\d)$/.exec(location.hash)?.[1];
  if (asked && cards.some((c) => c.dataset.day === asked)) day = asked;
  show();
  if (day) dayLine.scrollIntoView();
}
