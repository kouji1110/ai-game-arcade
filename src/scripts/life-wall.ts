/** The wall of いくつもの一生 at work (LifeWall.astro): the year, whom the words follow, and the visitor's own place. */
import { alongside, BORN_KEY, BORN_MIN, nearestPeer, parseBorn, type NarabePerson } from '../lib/lives-narabe';
import { hereAt, tellOf, tellers, wallCaption, yearAt, type WallPerson } from '../lib/lives-wall';
import { lifeRuler } from './life-ruler';

interface Print {
  p: WallPerson;
  li: HTMLElement;
  link: HTMLAnchorElement;
  age: HTMLElement;
}

export function lifeWall(signal: AbortSignal): void {
  const wall = document.querySelector<HTMLElement>('[data-wall]');
  const dock = wall?.querySelector<HTMLElement>('[data-dock]');
  const tell = wall?.querySelector<HTMLAnchorElement>('[data-tell]');
  if (!wall || !dock || !tell) return;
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
    ruler.tell(year);
    for (const x of prints) {
      x.li.dataset.here = hereAt(x.p, year);
      x.age.textContent = wallCaption(x.p, year);
    }
    if (born !== undefined) {
      find<HTMLElement>('[data-you]').dataset.here = year < born ? 'unborn' : 'told';
      find('[data-me-age]').textContent = year < born ? `${born}年生まれ` : `${year - born}歳`;
    }
    const all = find<HTMLAnchorElement>('[data-all-year]');
    all.textContent = `${year}年を全員ぶん読む`;
    all.href = all.href.replace(/\/\d+\/#y\d+$/, `/${Math.floor(year / 10) * 10}/#y${year}`);
    say();
  };
  /** The year stays in the address, so that coming back from a life opens the same wall. */
  function settle(): void {
    const url = new URL(location.href);
    if (year === opening) url.searchParams.delete('y');
    else url.searchParams.set('y', String(year));
    history.replaceState(history.state, '', url);
    if (!data) void load().then(say, () => { /* the wall works without the words */ });
  }
  const move = (next: number) => {
    show(Math.min(to, Math.max(from, next)));
    settle();
  };

  const ruler = lifeRuler(dock, { from, to }, { signal, show, move, hold: () => { if (!data) load().then(say, () => {}); } });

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
      link.querySelector('strong')!.textContent = `いちばん年が近いのは${peer.short}`;
    }
    const { sameAge, bornYear, age } = alongside(list, born, thisYear);
    // Somebody who was that old in the year the visitor was born belongs here too.
    const rows = [...bornYear.filter((r) => r.age === age), ...sameAge];
    out.querySelector('[data-same]')!.textContent = rows.length ? `いまのあなたと同じ、${age}歳のとき` : `${age}歳まで書かれた人はまだいません。`;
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
      msg.textContent = `西暦の4けたで入れてください（${BORN_MIN}〜${thisYear}）。`;
      return;
    }
    try { localStorage.setItem(BORN_KEY, String(y)); } catch { /* private mode: shown, not kept */ }
    chosen = false;
    hang(y, true);
    settle();
    ruler.focus();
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
