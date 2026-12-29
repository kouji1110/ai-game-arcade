import { jstDayKey } from '../lib/artworks';
import { captionOf } from '../lib/album';
import { drawRoom, EMPTY_ROOM, PIECE_IDS, PIECES, piecesIn, PLANS } from '../lib/heya-scene';
import { joinBase } from '../lib/paths';
import { kanjiYear } from '../lib/kotoshi-days';
import { monthCells, roomOf, thingsIn, type Open, type Room, type Stock, type Thing } from '../lib/heya';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: Node[]): HTMLElementTagNameMap[K] => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const picture = (t: Thing) => el('img', { src: t.pic, alt: '', decoding: 'async', loading: 'lazy' });
/** One thing: its picture, its name and a line. */
const thing = (t: Thing, note = '', cls = '', hue?: number): HTMLLIElement => {
  const li = el('li', { className: cls }, el('a', { href: t.href }, picture(t), el('strong', { textContent: t.title }), ...(note ? [el('small', { textContent: note })] : [])));
  if (hue !== undefined) {
    li.classList.add('hue');
    li.style.setProperty('--hue', String(hue));
  }
  return li;
};
const first = (o: Open): HTMLElement =>
  el('a', { className: 'hy-first', href: o.href }, el('span', {}, el('small', { textContent: o.kind }), el('strong', { textContent: o.title }), el('em', { textContent: o.far }), el('b', { className: 'btn btn-hi', textContent: o.go })));

/** As many as fit at first; the button lays out the rest. */
function lay(list: HTMLElement, more: HTMLButtonElement | null, items: HTMLElement[], few: number, words: (n: number) => string, signal: AbortSignal): void {
  list.replaceChildren(...items);
  // One left over is shown at once: a button for one thing is more than the thing.
  if (!more || items.length <= few + 1) return;
  const rest = items.slice(few);
  for (const i of rest) i.hidden = true;
  more.textContent = words(rest.length);
  more.hidden = false;
  more.addEventListener(
    'click',
    () => {
      for (const i of rest) i.hidden = false;
      more.hidden = true;
      rest[0]!.querySelector('a')?.focus({ preventScroll: true });
    },
    { signal },
  );
}

/** Ready to be shown, so that no white sheet hangs there first; undefined when the browser has lost it. */
async function photo(blob: Blob | undefined, signal: AbortSignal): Promise<HTMLImageElement | undefined> {
  if (!blob) return undefined;
  const img = el('img', { src: URL.createObjectURL(blob), alt: '' });
  signal.addEventListener('abort', () => URL.revokeObjectURL(img.src));
  return img.decode().then(() => img, () => undefined);
}
/** Up to six photographs, pinned up as soon as the browser hands them over. */
async function pin(room: HTMLElement, mine: Room, titles: ReadonlyMap<string, string>, signal: AbortSignal): Promise<void> {
  const box = room.querySelector<HTMLElement>('[data-hy-box="shots"]')!;
  const href = box.querySelector<HTMLAnchorElement>('a.btn')!.href;
  const { pictureOf } = await import('./album-store');
  const found = (await Promise.all(mine.shots.slice(0, 6).map(async (s) => ({ s, img: await photo(await pictureOf(s.id), signal) })))).filter((x) => x.img);
  if (signal.aborted || !found.length) return;
  box.querySelector('[data-hy-n]')!.textContent = String(mine.shots.length);
  box.querySelector('[data-hy-list]')!.replaceChildren(
    ...found.map(({ s, img }) => {
      const title = titles.get(s.slug) ?? '';
      return el('li', {}, el('a', { href }, img!, el('strong', { textContent: title }), el('small', { textContent: captionOf(s.text, title) })));
    }),
  );
  box.hidden = false;
  // The first three hang on the board of the room as well.
  found.forEach(({ img }, i) => {
    for (const on of room.querySelectorAll(`[data-hy-stage] [data-shot="${i}"]`)) on.setAttribute('href', img!.src);
  });
}

/** Puts this visitor's things into the room (src/pages/heya.astro). */
export function furnish(signal: AbortSignal): void {
  const room = document.querySelector<HTMLElement>('[data-heya]');
  if (!room) return;
  const at = <T extends HTMLElement>(name: string, inside: ParentNode = room) => inside.querySelector<T>(`[data-hy-${name}]`);
  const hour = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Tokyo', hour: 'numeric', hourCycle: 'h23' }));
  room.dataset.sky = hour < 5 || hour >= 18 ? 'yoru' : hour < 8 ? 'asa' : hour < 16 ? 'hiru' : 'yuu';

  // 部長 only moves while nobody looks: each time the light comes back he is a little further along the sill.
  const stage = at('stage')!;
  const draw = (mine: Room) => (stage.innerHTML = PLANS.map((plan) => drawRoom(plan, mine, jstDayKey(new Date()), hour, (path) => joinBase(import.meta.env.BASE_URL, path), !!kanjiYear(jstDayKey(new Date())))).join(''));
  draw(EMPTY_ROOM);
  let steps = 0;
  const lamp = at<HTMLButtonElement>('lamp')!;
  lamp.addEventListener(
    'click',
    () => {
      const off = room.classList.toggle('is-off');
      lamp.setAttribute('aria-pressed', String(off));
      lamp.querySelector('span')!.textContent = off ? '電気をつける' : '電気を消す';
      // While the letter of the year is being settled he is needed there.
      if (off || !at('kanji')!.hidden) return;
      steps = (steps + 1) % 8;
      for (const bucho of stage.querySelectorAll('[data-hy-bucho]')) {
        bucho.classList.toggle('is-here', steps > 0);
        bucho.setAttribute('transform', `translate(${steps * 36} 181)`);
      }
    },
    { signal },
  );

  // The place of a thing that has not come yet says what brings it, before it leads there.
  const tell = at('tell')!;
  const hush = () => (tell.hidden = true);
  stage.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element).closest<SVGAElement>('[data-yet]');
      hush();
      if (!a || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      const p = PIECE_IDS.find((id) => id === a.dataset.yet);
      const words = p ? PIECES[p] : { name: 'こたつ', more: '小説や一生を読みかけにすると、ここにのります。', go: '小説をえらぶ' };
      tell.replaceChildren(el('strong', { textContent: words.name }), el('p', { textContent: words.more }), el('a', { className: 'btn', href: a.getAttribute('href')!, textContent: words.go }));
      tell.hidden = false;
      const box = a.getBoundingClientRect();
      const room0 = stage.getBoundingClientRect();
      const w = tell.offsetWidth;
      tell.style.left = `${Math.max(12, Math.min(room0.width - w - 12, box.left - room0.left + box.width / 2 - w / 2))}px`;
      tell.style.top = `${Math.max(0, Math.min(room0.height - tell.offsetHeight - 8, box.top - room0.top + box.height / 2 - 30))}px`;
      tell.querySelector('a')!.focus({ preventScroll: true });
    },
    { signal },
  );
  document.addEventListener('keydown', (e) => e.key === 'Escape' && hush(), { signal });
  document.addEventListener('click', (e) => !(e.target as Element).closest('[data-hy-tell] a, [data-yet]') && hush(), { signal });

  const year = kanjiYear(jstDayKey(new Date()));
  at('hint')!.hidden = !year;
  let mine: Room;
  let stock: Stock;
  try {
    stock = JSON.parse(at('stock')!.textContent!) as Stock;
    mine = roomOf(stock, Object.keys(localStorage), (key) => localStorage.getItem(key));
  } catch {
    return; // no storage: the room stays empty
  }
  const count = thingsIn(mine);
  // A friend's letter in the address (#k=…), and one's own, if there is anything here to find it in.
  const sent = location.hash.startsWith('#k=');
  if (sent || (year && count))
    void import('./kotoshi').then(({ openFriend, openKanji }) => {
      if (signal.aborted) return;
      const box = at('friend')!;
      const friend = sent ? openFriend(box, room, stock, count, !!year, signal) : undefined;
      if (year && count) openKanji(at('kanji')!, room, mine, stock, count, year, friend, signal);
      if (friend) box.scrollIntoView({ block: 'start' });
    });
  window.addEventListener('hashchange', () => location.hash.startsWith('#k=') && location.reload(), { signal });
  if (!count) return;
  at('empty')!.hidden = true;
  draw(mine);
  const wide = window.matchMedia('(min-width: 900px)').matches;

  if (mine.desk.length) {
    const [top, ...rest] = mine.desk;
    at('first')!.replaceChildren(first(top!));
    at('now')!.hidden = false;
    if (rest.length) lay(at('rest')!, room.querySelector('[data-hy-more="rest"]'), rest.map((o) => thing(o, o.far)), wide ? 6 : 3, (n) => `読みかけをあと${n}こ出す`, signal);
    at('desk')!.hidden = !rest.length;
  }

  const fill = (name: 'posters' | 'frames' | 'shelf' | 'solved' | 'tools', items: HTMLElement[], few: number, words: (n: number) => string) => {
    const box = room.querySelector<HTMLElement>(`[data-hy-box="${name}"]`)!;
    if (!items.length) return;
    at('n', box)!.textContent = String(items.length);
    lay(at('list', box)!, box.querySelector('[data-hy-more]'), items, few, words, signal);
    box.hidden = false;
  };
  fill('posters', mine.posters.map((p) => thing(p, p.note, p.fav ? 'is-fav' : '')), wide ? 18 : 3, (n) => `ポスターをあと${n}枚はる`);
  fill('frames', mine.frames.map((p) => thing(p, p.note, '', p.hue)), wide ? 10 : 4, (n) => `写真をあと${n}枚かざる`);
  fill('shelf', mine.shelf.map((b) => thing(b)), wide ? 10 : 4, (n) => `本をあと${n}冊ならべる`);
  fill('solved', mine.solved.map((c) => thing(c)), 9, (n) => `あと${n}件`);
  fill('tools', mine.tools.map((t) => thing(t)), wide ? 8 : 3, (n) => `道具をあと${n}こ出す`);

  if (mine.shots.length) void pin(room, mine, new Map(stock.games.map((g) => [g.id, g.title])), signal);
  if (mine.lab) {
    const board = room.querySelector<HTMLElement>('[data-hy-box="lab"]')!;
    at('right', board)!.textContent = String(mine.lab.right);
    at('kame', board)!.textContent = String(mine.lab.kame);
    at('tried', board)!.textContent = `${mine.lab.tried}問ためして当たった数`;
    board.hidden = false;
  }

  if (mine.days.length) {
    const box = room.querySelector<HTMLElement>('[data-hy-box="days"]')!;
    const today = jstDayKey(new Date());
    const cells = monthCells(today);
    const n = cells.filter((d) => d && mine.days.includes(d)).length;
    at('month', box)!.textContent = String(Number(today.slice(5, 7)));
    at('list', box)!.replaceChildren(
      ...cells.map((d) => el('li', { textContent: d ? String(Number(d.slice(8))) : '', className: [!d && 'is-none', d && mine.days.includes(d) && 'is-done', d === today && 'is-today'].filter(Boolean).join(' ') })),
    );
    at('days-say', box)!.textContent = n ? `${n}日に丸がつきました。` : `今月はまだ丸がありません。前に解いた日は${mine.days.length}日。`;
    box.hidden = false;
  }
  const come = piecesIn(mine).length;
  at('say')!.textContent = come === PIECE_IDS.length ? '8つ、ぜんぶうまりました。' : come ? `8つのうち${come}つ、うまりました。` : '読みかけが、こたつの上にあります。';
}
