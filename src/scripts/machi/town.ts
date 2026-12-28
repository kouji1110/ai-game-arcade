/**
 * 町の地図 (/machi/): what happens on it. The light of the hour, the tortoise, 3番バス, the marks of where one has been;
 * the bar at the foot of the window is hud.ts.
 */
import { mapAt, mapSize } from '../../lib/bus/on-map';
import { STOPS, busAt } from '../../lib/bus/route';
import { otherSide } from '../../lib/machi-time';
import { MACHI_KEY, jstParts, parseBeen, timeOfDay, tortoiseAt, type Tortoise } from '../../lib/machi';
import { yuOpen } from '../../lib/yu-hours';
import { openAna } from './ana';
import { openHud } from './hud';
import { openShogatsu } from './shogatsu';
import { openShoto } from './shoto';

export interface Spot { id: string; spot: string; title: string; near: string }

export function openTown(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-machi]');
  const spotsEl = root?.querySelector('[data-machi-spots]');
  const kame = root?.querySelector<HTMLButtonElement>('[data-kame]');
  if (!root || !spotsEl || !kame) return;
  const spots = JSON.parse(spotsEl.textContent ?? '{}') as Record<string, Spot>;
  const bubble = root.querySelector<HTMLElement>('[data-kame-bubble]')!;
  const map = root.querySelector<HTMLElement>('[data-map]')!;
  const bus = root.querySelector<HTMLElement>('[data-machi-bus]')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ?at=2026-12-24T17:09 shows another moment, as on the radio's page.
  const asked = new URLSearchParams(location.search).get('at');
  const fixed = asked && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(asked) ? Date.parse(`${asked}:00+09:00`) : NaN;
  const opened = Date.now();
  const now = () => (Number.isFinite(fixed) ? fixed : Date.now());
  const hud = openHud(root, { signal, calm });
  openAna(root, { signal, calm });
  const shogatsu = openShogatsu(root, { signal, calm });

  // カメの部長
  let at: Tortoise | undefined;
  const lines = (t: Tortoise, name: string) =>
    t.mood === 'asleep' ? 'すう……。朝の7時まで寝ています。'
    : t.mood === 'office' ? 'だれかを待っているようです。'
    : `${name}の前にいます。見ているあいだは動きません。`;
  const showBubble = () => {
    if (!at) return;
    bubble.textContent = lines(at, spots[at.ref].spot);
    bubble.hidden = false;
  };
  /** He only moves while nobody is looking: when the page opens, or when its tab comes back. */
  const place = () => {
    const ms = now();
    const { hour, minute, month } = jstParts(ms);
    root.dataset.time = timeOfDay(hour);
    root.dataset.ura = otherSide(timeOfDay(hour));
    root.classList.toggle('is-winter', month === 12 || month <= 2);
    root.style.setProperty('--sun', String((((hour + 6) % 12) + minute / 60) / 12));
    shogatsu(ms);
    at = tortoiseAt(ms);
    const spot = spots[at.ref];
    const home = document.getElementById(spot?.id ?? '');
    if (!spot || !home) return;
    // He stands on the map itself, beside the door, so the filter never hides him.
    home.closest('.machi-pane')!.append(kame);
    kame.style.left = home.style.left;
    kame.style.top = home.style.top;
    kame.classList.toggle('is-edge', parseFloat(home.style.left) > 75);
    kame.classList.toggle('is-right', parseFloat(home.style.left) > 45);
    kame.classList.toggle('is-low', parseFloat(home.style.top) > 50);
    const asleep = at.mood === 'asleep';
    kame.classList.toggle('is-asleep', asleep);
    kame.hidden = false;
    bubble.hidden = true;
    hud.kame(kame, home.closest('section')!.dataset.district!, asleep ? `寝ているカメの部長を見に行く（${spot.near}）` : `カメの部長を見に行く（${spot.near}）`, asleep);
  };
  place();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) place(); }, { signal });
  kame.addEventListener('click', () => { if (bubble.hidden) showBubble(); else bubble.hidden = true; }, { signal });
  hud.onKame(showBubble);
  // 「近くの家を見る」 at the end of a work's page: the browser has gone to the house already.
  if (location.hash.startsWith('#p-')) hud.mark(location.hash.slice(1));

  // 3番バス, by the clock. It is moved only while the map is on the screen.
  const tall = matchMedia('(max-width: 720px)');
  let frame = 0;
  const drive = () => {
    const state = busAt(now() + (Number.isFinite(fixed) ? Date.now() - opened : 0));
    if (calm) state.way = 0;
    const shape = tall.matches ? 'tall' : 'wide';
    const { x, y, to } = mapAt(shape, state);
    const [w, h] = mapSize(shape);
    const [px, py] = [(x / w) * map.clientWidth, (y / h) * map.clientHeight];
    bus.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    bus.dataset.to = to;
    hud.look(map, [px, py], STOPS[state.stop].district);
    frame = requestAnimationFrame(drive);
  };
  bus.hidden = false;
  const near = new IntersectionObserver((seen) => {
    cancelAnimationFrame(frame);
    if (seen.at(-1)?.isIntersecting) drive();
    else hud.away();
  }, { rootMargin: '200px' });
  near.observe(map);
  signal.addEventListener('abort', () => { near.disconnect(); cancelAnimationFrame(frame); });

  // 熱すぎる温泉: three times a day everybody gets in, and out again ten minutes later.
  const bath = () => {
    const { hour, minute } = jstParts(now() + (Number.isFinite(fixed) ? Date.now() - opened : 0));
    root.dataset.yu = yuOpen(hour, minute) ? 'ok' : 'hot';
  };
  bath();
  const baths = setInterval(bath, 5000);
  signal.addEventListener('abort', () => clearInterval(baths));

  // 行ったところ
  let been = new Set<string>();
  try { been = new Set(parseBeen(localStorage.getItem(MACHI_KEY))); } catch { /* storage unavailable */ }
  let n = 0;
  const homes = new Map<string, string>();
  for (const li of root.querySelectorAll<HTMLElement>('[data-place], [data-room]')) {
    if (!been.has(new URL(li.querySelector('a')!.href).pathname)) continue;
    li.classList.add('is-been');
    // The stars of 消灯 are houses: a room on the cloud is none.
    if (li.dataset.place) homes.set(new URL(li.querySelector('a')!.href).pathname, li.dataset.place);
    n++;
  }
  if (n) {
    root.querySelector('[data-machi-count]')!.textContent = String(n);
    root.querySelector<HTMLElement>('[data-machi-been]')!.hidden = false;
    root.querySelector<HTMLElement>('[data-sign-new]')!.hidden = true;
  }

  // 消灯: from 22:00, and only the houses one has been in stay lit, in the order one came
  openShoto(root, { refs: [...been].flatMap((path) => homes.get(path) ?? []), titles: Object.fromEntries(Object.entries(spots).map(([ref, s]) => [ref, s.title])), now, clock: () => now() + (Number.isFinite(fixed) ? Date.now() - opened : 0), fixed: Number.isFinite(fixed), calm, signal });
}
