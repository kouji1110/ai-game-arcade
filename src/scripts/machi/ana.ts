/** 穴に落ちる on 町の地図: the fall is machi-ana.ts, this moves the one who falls, the window after them, and the bar at its foot. */
import { TILE } from '../../lib/machi';
import { WORDS, begin, depth, fall, within, type Door, type Fall, type Side } from '../../lib/machi-ana';

/** The districts the hole goes through, from its mouth to the far side. */
const THROUGH = ['chika', 'shiwa', 'mae', 'fukaeki', 'yu', 'manaka', 'uragawa'] as const;
const HOLE = 242;
/** The ground of 地球のうらがわ, under its top; and the core in the picture of 地球のまん中 on a wide map. */
const GROUND = 112;
const CORE = 272;
/** Houses next to the hole: farther ones are out of anybody's reach. */
const NEXT = 190;

interface House extends Door { li: HTMLElement; x: number }
type State = 'off' | 'fall' | 'held' | 'ladder' | 'end';

export function openAna(root: HTMLElement, { signal, calm }: { signal: AbortSignal; calm: boolean }): void {
  const map = root.querySelector<HTMLElement>('[data-map]')!;
  const one = root.querySelector<HTMLElement>('[data-ana-one]')!;
  const say = one.querySelector<HTMLElement>('[data-ana-say]')!;
  const bar = root.querySelector<HTMLElement>('[data-ana-bar]')!;
  const words = bar.querySelector<HTMLElement>('[data-ana-words]')!;
  const km = bar.querySelector<HTMLElement>('[data-ana-depth]')!;
  const enter = bar.querySelector<HTMLAnchorElement>('[data-ana-open]')!;
  const list = bar.querySelector<HTMLElement>('[data-ana-caught]')!;
  const again = bar.querySelector<HTMLButtonElement>('[data-ana-again]')!;
  const parts = [...bar.querySelectorAll<HTMLElement>('[data-ana-when]')];
  const district = (id: string) => map.querySelector<HTMLElement>(`[data-district="${id}"]`)!;

  /* ---------- the hole as it lies on this screen, in px of the map ---------- */
  let unit = 1;
  let core = 0;
  let top = 0;
  let end = 0;
  let houses: House[] = [];
  const measure = () => {
    const box = map.getBoundingClientRect();
    unit = district('chika').querySelector('.machi-pane')!.getBoundingClientRect().width / TILE.w;
    const at = (id: string) => district(id).getBoundingClientRect().top - box.top;
    const middle = district('manaka');
    // On a phone the two halves lie one under the other, and the boots between them.
    const tall = middle.offsetHeight > TILE.h * unit * 1.5;
    core = at('manaka') + (tall ? TILE.h : CORE) * unit;
    top = (at('chika') - core) / unit - 30;
    end = (at('uragawa') - core) / unit + GROUND;
    houses = THROUGH.flatMap((id) => [...district(id).querySelectorAll<HTMLElement>('[data-place]:not(.is-off)')]).flatMap((li) => {
      const r = li.getBoundingClientRect();
      const x = (r.left - box.left) / unit;
      return Math.abs(x - HOLE) > NEXT ? [] : [{ id: li.id, li, x, y: (r.top - box.top - core) / unit - 50, side: x < HOLE ? 'left' as const : 'right' as const }];
    });
  };

  let state: State = 'off';
  let f: Fall = begin(0);
  /** Where the figure is drawn: in the hole, or on the way to a house. */
  let x = HOLE;
  let y = 0;
  let held: House | undefined;
  let frame = 0;
  let before = 0;
  let wait = 0;
  let said = 0;
  let quiet = 0;
  /** How often one has fallen since the page was opened, and what one has held on to. */
  let round = 0;
  let since = 0;
  const caught = new Map<string, HTMLElement>();
  const near: Partial<Record<Side, House>> = {};
  /** Those one passes on the way; their drawings come with the first fall. */
  let guests: ReturnType<typeof import('./ana-guests').openGuests> | undefined;

  const draw = () => {
    one.style.transform = `translate(${(x * unit).toFixed(1)}px, ${(core + y * unit).toFixed(1)}px)`;
    // Slowly head over heels, and the right way up again where one is held.
    one.style.setProperty('--turn', state === 'fall' ? `${(Math.sin(y / 260) * 24).toFixed(1)}deg` : '0deg');
  };
  /** The window goes after them, a little late. */
  const follow = (dt: number) => {
    const box = map.getBoundingClientRect();
    // Never past the sky of the other side: under it the page is white.
    const want = scrollY + Math.min(box.top + core + y * unit - innerHeight * 0.42, box.bottom - innerHeight);
    const go = scrollY + (want - scrollY) * (dt >= 1 ? 1 : 1 - Math.exp(-dt * 7));
    scrollTo({ top: go, behavior: 'instant' });
  };
  const mark = (side: Side, house?: House) => {
    if (near[side] === house) return;
    bar.querySelector(`[data-ana-side="${side}"]`)!.classList.toggle('is-none', !house);
    near[side]?.li.classList.remove('is-reach');
    house?.li.classList.add('is-reach');
    near[side] = house;
  };
  const speak = (line: string) => {
    say.textContent = line;
    say.hidden = !line;
    quiet = performance.now() + 2600;
  };
  const show = (next: State) => {
    state = next;
    since = performance.now();
    root.classList.toggle('is-falling', state !== 'off');
    one.hidden = bar.hidden = state === 'off';
    one.dataset.pose = state === 'held' || state === 'ladder' ? 'hold' : state === 'end' ? 'float' : 'fall';
    list.hidden = state !== 'end' || !caught.size;
    const part = state === 'held' ? 'held' : state === 'fall' ? 'fall' : 'end';
    for (const p of parts) p.hidden = p.dataset.anaWhen !== part;
    again.textContent = state === 'ladder' ? 'つづきを落ちる' : 'もう1回落ちる';
    if (state === 'fall') words.textContent = '黄色いわくの家をつかむと、とまれます。';
    if (state === 'ladder') words.textContent = 'はしごにつかまりました。';
    if (state !== 'fall') { mark('left'); mark('right'); guests?.hide(); }
  };
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    if (say.textContent && now > quiet) speak('');
    if (state === 'fall') {
      if (wait > 0) wait -= dt;
      else f = fall(f, dt);
      // Back from a house into the hole, then with it.
      x += (HOLE - x) * (1 - Math.exp(-dt * 9));
      y += (f.y - y) * (Math.abs(x - HOLE) > 4 ? 1 - Math.exp(-dt * 12) : 1);
      km.textContent = depth(f.y, top, end).toLocaleString('ja-JP');
      for (const side of ['left', 'right'] as const) mark(side, within(houses, side, f) as House | undefined);
      const next = wait > 0 ? -1 : WORDS.findIndex((w, i) => i >= said && w.is(f, top, end));
      if (next >= 0) { speak(WORDS[next]!.say[Math.min(round, 3) - 1]!); said = next + 1; }
      if (wait <= 0) guests?.step(round, dt, f, top, end, x * unit, core + y * unit, map.clientWidth);
      if (f.rest) {
        show('end');
        words.textContent = caught.size ? '地球のまん中です。つかまった家に入れます。' : '地球のまん中です。ここでは、どちらにも落ちません。';
        list.replaceChildren(...[...caught.values()].slice(-4));
      }
    } else if (held) {
      const to = held.x + (held.side === 'left' ? 74 : -74);
      x += (to - x) * (1 - Math.exp(-dt * 12));
      y += (held.y - y) * (1 - Math.exp(-dt * 12));
    }
    draw();
    if (state === 'fall' || state === 'held') follow(dt);
    // Held still, there is nothing more to draw.
    const still = state !== 'fall' && !say.textContent && (!held || Math.abs(held.y - y) < 0.4);
    frame = still || state === 'off' ? 0 : requestAnimationFrame(tick);
  };
  const run = () => {
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const hold = (house: House) => {
    held = house;
    show('held');
    one.classList.toggle('is-left', house.side === 'left');
    const link = house.li.querySelector('a')!;
    enter.href = link.href;
    const name = link.querySelector('.machi-name')!.textContent;
    words.textContent = `「${name}」（${house.li.dataset.placeKind}）につかまった`;
    if (!caught.has(house.id)) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = link.href;
      a.className = 'is-quiet';
      a.textContent = name;
      li.append(a);
      caught.set(house.id, li);
    }
    speak('');
    enter.focus({ preventScroll: true });
    run();
  };
  /** For whoever wants nothing to move: a house by chance, and the next one. */
  const anywhere = () => {
    const house = houses.filter((h) => h !== held)[Math.floor(Math.random() * (houses.length - (held ? 1 : 0)))];
    if (!house) return;
    [x, y] = [house.x + (house.side === 'left' ? 74 : -74), house.y];
    hold(house);
    follow(1);
  };
  const start = () => {
    measure();
    round++;
    f = begin(top);
    [x, y, held, said, wait] = [HOLE, top, undefined, 0, 0.5];
    if (calm) { anywhere(); return; }
    show('fall');
    void import('./ana-guests').then((m) => { if (!signal.aborted) guests ??= m.openGuests(one); });
    speak('');
    draw();
    // From the top of the page it is a long way: be there at once, and look down first.
    if (Math.abs(one.getBoundingClientRect().top - innerHeight / 2) > innerHeight) follow(1);
    bar.querySelector<HTMLElement>('[data-ana-side]')!.focus({ preventScroll: true });
    run();
  };
  const letGo = () => {
    if (calm) { anywhere(); return; }
    held = undefined;
    show('fall');
    run();
  };
  const grab = (side: Side) => {
    if (state !== 'fall') return;
    const house = within(houses, side, f) as House | undefined;
    if (house) hold(house);
    else speak('届かない');
  };
  /** A finger or a wheel moves the page, always: whoever falls takes hold of the ladder meanwhile. */
  const cling = () => {
    if (state !== 'fall') return;
    speak('');
    [x, y] = [HOLE, f.y];
    show('ladder');
  };
  const stop = () => {
    // From the middle of the earth back up to the town.
    if (state === 'end') map.closest('.machi-town')!.scrollIntoView({ block: 'start', behavior: 'instant' });
    held = undefined;
    speak('');
    show('off');
    guests?.clear();
  };

  // The buttons change places under the finger: a double press must not do two things.
  bar.addEventListener('click', (e) => {
    if (performance.now() - since > 350) return;
    e.preventDefault();
    e.stopPropagation();
  }, { signal, capture: true });
  // Houses fly by: a press on one takes hold of it, and never leaves the page by accident.
  map.addEventListener('click', (e) => {
    const li = (e.target as Element).closest?.<HTMLElement>('[data-place]');
    if (state !== 'fall' || !li) return;
    e.preventDefault();
    const house = houses.find((h) => h.li === li);
    if (house) hold(house);
    else speak('届かない');
  }, { signal, capture: true });

  for (const b of root.querySelectorAll<HTMLElement>('[data-ana-in]')) {
    b.hidden = false;
    b.addEventListener('click', (e) => { e.preventDefault(); start(); }, { signal });
  }
  for (const b of bar.querySelectorAll<HTMLElement>('[data-ana-side]')) b.addEventListener('click', () => grab(b.dataset.anaSide as Side), { signal });
  bar.querySelector('[data-ana-go]')!.addEventListener('click', letGo, { signal });
  bar.querySelector('[data-ana-stop]')!.addEventListener('click', stop, { signal });
  again.addEventListener('click', () => { if (state === 'ladder') letGo(); else start(); }, { signal });
  window.addEventListener('wheel', cling, { signal, passive: true });
  // A tap that trembles is still a tap.
  let finger = 0;
  window.addEventListener('touchstart', (e) => { finger = e.touches[0]!.clientY; }, { signal, passive: true });
  window.addEventListener('touchmove', (e) => { if (Math.abs(e.touches[0]!.clientY - finger) > 12) cling(); }, { signal, passive: true });
  window.addEventListener('keydown', (e) => {
    if (state === 'off') return;
    if (e.key === 'Escape') stop();
    else if (state === 'fall' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); grab(e.key === 'ArrowLeft' ? 'left' : 'right'); }
    else if (/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown)$/.test(e.key)) cling();
  }, { signal });
  window.addEventListener('resize', () => {
    if (state === 'off') return;
    measure();
    draw();
  }, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));

  if (location.hash === '#ana') {
    // Coming back to the page must not throw anybody in again.
    history.replaceState(history.state, '', location.pathname + location.search);
    start();
  }
}
