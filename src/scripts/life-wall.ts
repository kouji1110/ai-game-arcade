/** The wall of いくつもの一生 at work (LifeWall.astro): the year, whom the words follow, and the visitor's own place. */
import { alongside, BORN_KEY, nearestPeer, parseBorn, type NarabePerson } from '../lib/lives-narabe';
import { hereAt, tellOf, tellers, wallCaption, yearAt, yearFrom, type WallPerson } from '../lib/lives-wall';

interface Print {
  p: WallPerson;
  li: HTMLElement;
  link: HTMLAnchorElement;
  age: HTMLElement;
}

export function lifeWall(signal: AbortSignal): void {
  const wall = document.querySelector<HTMLElement>('[data-wall]');
  const dock = wall?.querySelector<HTMLElement>('[data-dock]');
  const ruler = wall?.querySelector<HTMLElement>('[data-ruler]');
  const tell = wall?.querySelector<HTMLAnchorElement>('[data-tell]');
  if (!wall || !dock || !ruler || !tell) return;
  const on = { signal };
  const [from, to, thisYear] = [Number(wall.dataset.from), Number(wall.dataset.to), Number(wall.dataset.thisYear)];
  const opening = Number(wall.dataset.year);
  const find = <T extends Element>(what: string) => document.querySelector<T>(what)!;
  const prints: Print[] = [...wall.querySelectorAll<HTMLAnchorElement>('a[data-life]')].map((link) => ({
    link,
    li: link.closest('li')!,
    age: link.querySelector<HTMLElement>('[data-age]')!,
    p: {
      id: link.dataset.life!,
      short: link.dataset.name!,
      born: Number(link.dataset.born),
      country: link.dataset.country!,
      ended: link.dataset.ended !== undefined,
      ages: link.dataset.ages!.split(',').map(Number),
    },
  }));
  const people = prints.map((x) => x.p);

  let year = opening;
  /** Whom the words are about, and whether the visitor chose them: then they stay, whatever the year. */
  let who = tell.dataset.tell!;
  let chosen = false;
  let born: number | undefined;
  let data: NarabePerson[] | undefined;
  let asked: Promise<NarabePerson[]> | undefined;
  /** What the lives say, year by year (32KB): fetched when somebody first moves the year. */
  const load = () =>
    (asked ??= fetch(wall.dataset.src!, { signal })
      .then((res) => (res.ok ? (res.json() as Promise<NarabePerson[]>) : Promise.reject(new Error(String(res.status)))))
      .then((got) => (data = got))
      .catch((error: unknown) => {
        asked = undefined;
        throw error;
      }));
  const lineOf = (x: Print) => data?.find((d) => d.id === x.p.id)?.lines[String(year - x.p.born)] ?? (year === opening ? x.link.dataset.line : undefined);

  const say = () => {
    // The words follow one life through the years; where it says nothing, somebody else speaks.
    if (!chosen && hereAt(prints.find((x) => x.p.id === who)!.p, year) !== 'told') who = tellers(people, year)[0]?.id ?? who;
    const x = prints.find((one) => one.p.id === who)!;
    const { head, text } = tellOf(x.p, year, lineOf(x));
    const here = hereAt(x.p, year);
    tell.style.setProperty('--hue', x.li.style.getPropertyValue('--hue'));
    tell.href = `${x.link.pathname}${here === 'told' ? `#age-${year - x.p.born}` : ''}`;
    tell.querySelector('[data-tell-head]')!.textContent = year === born && (here === 'told' || here === 'quiet') ? `あなたが生まれた${head}` : head;
    tell.querySelector('[data-tell-text]')!.textContent = text;
    for (const one of prints) one.li.classList.toggle('is-told', one === x);
  };
  const show = (next: number) => {
    year = next;
    wall.style.setProperty('--at', `${yearAt(year, from, to)}%`);
    find('[data-year-now]').textContent = `${year}年`;
    ruler.setAttribute('aria-valuenow', String(year));
    ruler.setAttribute('aria-valuetext', `${year}年`);
    for (const x of prints) {
      x.li.dataset.here = hereAt(x.p, year);
      x.age.textContent = wallCaption(x.p, year);
    }
    if (born !== undefined) {
      find<HTMLElement>('[data-you]').dataset.here = year < born ? 'unborn' : 'told';
      find('[data-me-age]').textContent = year < born ? `${born}年生まれ` : `${year - born}歳`;
    }
    const all = find<HTMLAnchorElement>('[data-all-year]');
    all.textContent = `${year}年を、全員ぶん読む`;
    all.href = all.href.replace(/\/\d+\/#y\d+$/, `/${Math.floor(year / 10) * 10}/#y${year}`);
    say();
  };
  /** The year stays in the address, so that coming back from a life opens the same wall. */
  const settle = () => {
    const url = new URL(location.href);
    if (year === opening) url.searchParams.delete('y');
    else url.searchParams.set('y', String(year));
    history.replaceState(history.state, '', url);
    if (!data) void load().then(say, () => { /* the wall works without the words */ });
  };
  const move = (next: number) => {
    show(Math.min(to, Math.max(from, next)));
    settle();
  };

  // ---- the ruler: a mouse drags at once, a finger once it goes sideways (up and down moves the page: touch-action in the CSS)
  const at = (event: PointerEvent) => {
    const box = ruler.getBoundingClientRect();
    return yearFrom((event.clientX - box.left) / box.width, from, to);
  };
  let held: { id: number; x: number; moving: boolean } | undefined;
  ruler.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    held = { id: event.pointerId, x: event.clientX, moving: event.pointerType === 'mouse' };
    if (!data) load().then(say, () => {});
    if (!held.moving) return;
    ruler.setPointerCapture(event.pointerId);
    show(at(event));
  }, on);
  ruler.addEventListener('pointermove', (event) => {
    if (held?.id !== event.pointerId) return;
    if (!held.moving && Math.abs(event.clientX - held.x) > 5) {
      held.moving = true;
      ruler.setPointerCapture(event.pointerId);
    }
    if (held.moving && at(event) !== year) show(at(event));
  }, on);
  ruler.addEventListener('pointerup', (event) => {
    if (held?.id !== event.pointerId) return;
    held = undefined;
    move(at(event));
  }, on);
  ruler.addEventListener('pointercancel', () => (held = undefined), on);
  ruler.setAttribute('role', 'slider');
  ruler.tabIndex = 0;
  ruler.setAttribute('aria-valuemin', String(from));
  ruler.setAttribute('aria-valuemax', String(to));
  ruler.addEventListener('keydown', (event) => {
    const next = { ArrowRight: year + 1, ArrowUp: year + 1, ArrowLeft: year - 1, ArrowDown: year - 1, PageUp: year + 10, PageDown: year - 10, Home: from, End: to }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  }, on);
  for (const step of wall.querySelectorAll<HTMLButtonElement>('[data-step]')) {
    step.hidden = false;
    step.addEventListener('click', () => move(year + Number(step.dataset.step)), on);
  }

  // ---- a print under the mouse or the keyboard is the one the words are about
  const choose = (event: Event) => {
    const x = prints.find((one) => one.link === (event.target as Element).closest('a[data-life]'));
    if (!x || (who === x.p.id && chosen)) return;
    who = x.p.id;
    chosen = true;
    say();
  };
  if (matchMedia('(hover: hover)').matches) wall.addEventListener('pointerover', choose, on);
  wall.addEventListener('focusin', choose, on);

  // ---- the visitor
  const you = find<HTMLElement>('[data-you]');
  const form = find<HTMLFormElement>('[data-you-form]');
  const input = form.querySelector('input')!;
  const msg = find<HTMLElement>('[data-you-msg]');
  const out = document.querySelector<HTMLElement>('[data-beside]');
  you.hidden = false;
  const beside = (list: NarabePerson[]) => {
    if (!out || born === undefined) return;
    const root = wall.dataset.src!.replace('narabe.json', '');
    const peer = nearestPeer(list, born);
    const link = out.querySelector<HTMLAnchorElement>('[data-peer]')!;
    if (peer) {
      link.href = `${root}${peer.id}/`;
      link.parentElement!.style.setProperty('--hue', String(peer.hue));
      link.querySelector('[data-peer-who]')!.textContent = `${peer.born}年生まれ・${peer.label}`;
      link.querySelector('strong')!.textContent = `いちばん年が近いのは、${peer.short}`;
    }
    const { sameAge, bornYear, age } = alongside(list, born, thisYear);
    // Somebody who was that old in the year the visitor was born belongs here too.
    const rows = [...bornYear.filter((r) => r.age === age), ...sameAge];
    out.querySelector('[data-same]')!.textContent = rows.length ? `いまのあなたと同じ、${age}歳のとき` : `${age}歳まで書かれた人は、まだいません。`;
    const row = out.querySelector<HTMLTemplateElement>('template')!;
    out.querySelector('[data-same-list]')!.replaceChildren(...rows.map((r) => {
      const li = row.content.firstElementChild!.cloneNode(true) as HTMLElement;
      li.style.setProperty('--hue', String(r.hue));
      li.querySelector('a')!.href = `${root}${r.id}/#age-${r.age}`;
      li.querySelector('span')!.textContent = `${r.short}（${r.year}年）`;
      li.querySelector('strong')!.textContent = r.line;
      return li;
    }));
    out.hidden = false;
  };
  const hang = (y: number, jump: boolean) => {
    born = y;
    form.hidden = true;
    find<HTMLElement>('[data-me]').hidden = false;
    find<HTMLElement>('[data-beside-go]').hidden = false;
    find('[data-me-born]').textContent = `${y}年`;
    const x = (v: number) => v - from + 0.5;
    if (thisYear >= from) find('[data-mine]').setAttribute('d', `M${x(Math.max(y, from))} ${people.length + 0.5}H${x(Math.min(thisYear, to))}`);
    show(jump ? Math.min(to, Math.max(from, y)) : year);
    void load().then((list) => { beside(list); say(); }, () => { /* the place on the wall is there all the same */ });
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const y = parseBorn(input.value, thisYear);
    msg.hidden = y !== undefined;
    if (y === undefined) {
      msg.textContent = `西暦の4けたで入れてください（1920〜${thisYear}）。`;
      return;
    }
    try { localStorage.setItem(BORN_KEY, String(y)); } catch { /* private mode: shown, not kept */ }
    chosen = false;
    hang(y, true);
    settle();
    ruler.focus({ preventScroll: true });
  }, on);
  out?.querySelector('[data-forget]')?.addEventListener('click', () => {
    try { localStorage.removeItem(BORN_KEY); } catch { /* nothing to remove */ }
    born = undefined;
    out.hidden = true;
    find<HTMLElement>('[data-beside-go]').hidden = true;
    input.value = '';
    form.hidden = false;
    find<HTMLElement>('[data-me]').hidden = true;
    find('[data-mine]').setAttribute('d', '');
    delete you.dataset.here;
    you.scrollIntoView({ block: 'center' });
  }, on);

  const wanted = Number(new URLSearchParams(location.search).get('y'));
  show(wanted >= from && wanted <= to ? wanted : opening);
  if (year !== opening) void load().then(say, () => {});
  let kept: number | undefined;
  try { kept = parseBorn(localStorage.getItem(BORN_KEY), thisYear); } catch { /* none */ }
  if (kept !== undefined) hang(kept, false);
}
