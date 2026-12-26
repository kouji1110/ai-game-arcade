/** 町の正月 on 町の地図: which day it is, the sign that points to what is going on, and the mortar one may pound in. */
import { LION_AT, LION_DAYS, LION_ROUND, MOCHI_DAYS, ballOf, eventOf, fukuOn, sgDay } from '../../lib/machi-shogatsu-days';
import { TILE } from '../../lib/machi';
import { gamePath } from '../../lib/paths';

/** The hand of the one who turns the dough is in the mortar for this part of every beat. */
const BEAT = 1500;
const HAND = 0.42;
const FULL = 9;
const PER = 2;

export function openShogatsu(root: HTMLElement, { signal, calm }: { signal: AbortSignal; calm: boolean }): (ms: number) => void {
  const go = root.querySelector<HTMLAnchorElement>('[data-sg-go]')!;
  const usu = root.querySelector<HTMLElement>('[data-mochi]')!;
  const say = usu.querySelector<HTMLElement>('[data-mochi-say]')!;
  go.addEventListener('click', (e) => {
    e.preventDefault();
    const what = root.querySelector<HTMLElement>(`[data-district="${go.dataset.to}"]`)!;
    what.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    what.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
  }, { signal });

  let hits = 0;
  let made = 0;
  let busy = 0;
  let shown: Element | null = null;
  /** The beat begins with the first stroke, so that nobody is stopped at once. */
  let began = 0;
  const mark = (cls: string, ms: number) => {
    shown?.classList.add(cls);
    window.setTimeout(() => shown?.classList.remove(cls), ms);
  };
  const tell = (text: string, end = false) => {
    say.textContent = text;
    say.hidden = false;
    if (!end) return;
    const a = document.createElement('a');
    a.href = gamePath(import.meta.env.BASE_URL, 'mochi-wo-kaesu');
    a.textContent = '返す係もやってみる';
    say.append(' ', a);
  };
  usu.querySelector('button')!.addEventListener('click', () => {
    const now = performance.now();
    if (!shown || now < busy) return;
    if (!began) {
      began = now;
      shown.classList.add('is-on');
      (shown as SVGElement).style.setProperty('--beat', `${BEAT}ms`);
    }
    const way = ((now - began) % BEAT) / BEAT;
    if (hits && way > 1 - HAND) {
      busy = now + 700;
      mark('is-oops', 700);
      tell('手が入っているあいだは、つけません。');
      return;
    }
    busy = now + 260;
    hits++;
    mark('is-hit', 240);
    if (hits % PER === 0 && made < FULL) shown.querySelectorAll('.sg-one')[made++]?.classList.add('is-made');
    if (made >= FULL) {
      busy = Infinity;
      shown.classList.remove('is-on');
      tell('9個できました。', true);
    } else tell(made ? `もち ${made}個。あと${FULL - made}個` : 'その調子。2回で1個できます。');
  }, { signal });

  // The lion bites whoever comes near: it is good luck.
  const lion = root.querySelector<HTMLElement>('[data-lion]')!;
  const bitten = lion.querySelector<HTMLElement>('p')!;
  lion.style.left = `${(LION_AT.x / TILE.w) * 100}%`;
  lion.style.top = `${(LION_AT.y / TILE.h) * 100}%`;
  lion.querySelector('button')!.addEventListener('click', () => {
    bitten.textContent = 'がぶ。頭をかまれました。今年は元気にすごせるそうです。';
    bitten.hidden = false;
  }, { signal });

  // 福引: three turns of the drum for everybody who comes by.
  const fuku = root.querySelector<HTMLElement>('[data-fuku]')!;
  const told = fuku.querySelector<HTMLElement>('p')!;
  told.textContent = '押すと、1回ひけます';
  let turns = 0;
  let turning = 0;
  fuku.querySelector('button')!.addEventListener('click', () => {
    const stand = root.querySelector<SVGElement>('.sg-fuku');
    if (!stand || performance.now() < turning) return;
    if (turns === 3) {
      told.textContent = '3回までです。うしろに人がならんでいます。';
      return;
    }
    const ms = calm ? 0 : 900;
    turning = performance.now() + ms;
    const { color, say: words, again } = ballOf(Math.random());
    if (!again) turns++;
    stand.classList.remove('is-out');
    stand.classList.add('is-turning');
    told.textContent = 'ガラガラ……';
    window.setTimeout(() => {
      stand.classList.remove('is-turning');
      stand.classList.add('is-out');
      stand.querySelector('.sg-ball')!.setAttribute('fill', color);
      told.textContent = `${words}${turns < 3 ? `あと${3 - turns}回。` : ''}`;
    }, ms);
  }, { signal });

  return (ms) => {
    const d = new Date(ms + 324e5);
    const hour = d.getUTCHours();
    const day = sgDay(d.getUTCMonth() + 1, d.getUTCDate());
    root.dataset.sg = String(day);
    root.dataset.hour = String(hour);
    const event = eventOf(day, hour);
    go.hidden = !event;
    if (event) {
      go.textContent = event.words;
      go.dataset.to = event.district;
      go.href = `#d-${event.district}`;
    }
    const pounding = (MOCHI_DAYS as readonly number[]).includes(day) && hour >= 5 && hour < 16;
    usu.hidden = !pounding;
    fuku.hidden = !fukuOn(day, hour);
    if (pounding && !hits) tell('ここを押すと、もちがつけます');
    const where = day >= LION_DAYS.from && day <= LION_DAYS.to ? LION_ROUND[hour] : undefined;
    lion.hidden = !where;
    if (where) root.querySelector(`[data-district="${where}"] .machi-pane`)!.append(lion);
    shown = pounding ? root.querySelector(`.sg.s${day}-${day} .sg-mochi`) : null;
  };
}
