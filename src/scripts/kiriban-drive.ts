/** 「キリのいい日さがし」の車: アクセルで次のキリのいい日まで走り、看板の前で止まる。止まっているあいだは描かない。 */
import { SECOND, formatWall, type Milestone } from '../lib/kiriban';
import { GAP, drums, meterAt, meterGoal, parkAt, seasonsBetween, signAt, yearPart } from '../lib/kiriban-meter';
import { drawRoad, signBox, viewOf, type View } from './kiriban-road';

export interface Stop {
  m: Milestone;
  num: string;
  unit: string;
  name: string;
  when: string;
  what: string;
  left: string;
}
interface Trip {
  start: number;
  now: number;
  offsetMin: number;
  prefix: string;
  example: boolean;
  sample: string;
  stops: Stop[];
}

const DRUM = `<span class="kb-drum"><span>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<i>${n}</i>`).join('')}</span></span>`;
const TIME = 3400;

export function kiribanDrive(root: HTMLElement, signal: AbortSignal) {
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const glass = q('[data-glass]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-road]')!;
  const ctx = canvas.getContext('2d')!;
  const [signs, wheel, unit, above, under, go, back, photo, ics, copy, say] = ['signs', 'drums', 'unit', 'above', 'under', 'go', 'back', 'photo', 'ics', 'copy', 'say'].map((n) => q(`[data-${n}]`)) as HTMLElement[] as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLElement];

  let trip: Trip | null = null;
  /** いま前にいる看板。-1 は今日。 */
  let at = -1;
  let place = 0;
  let season = 0;
  let frame = 0;
  let view: View = viewOf(390, 440, 60);
  const board = new Map<number, HTMLElement>();

  const makeSign = (i: number): HTMLElement => {
    const s = trip!.stops[Math.max(i, 0)]!;
    const el = document.createElement('div');
    el.className = 'kb-sign';
    const part = (cls: string, text: string) => {
      const p = document.createElement('p');
      p.className = cls;
      p.textContent = text;
      el.append(p);
      return p;
    };
    const num = part('kb-sign-num', s.num);
    num.style.setProperty('--len', String([...s.num].length * 0.62 + [...s.unit].length * 0.53));
    num.append(Object.assign(document.createElement('small'), { textContent: s.unit }));
    part('kb-sign-when', s.when);
    part('kb-sign-left', i < 0 ? (/^(?:今日|あした)$/.test(s.left) ? `この先は${s.left}` : `この先 ${s.left.replace(/^あと/, '')}`) : s.m.note ? `${s.what}（目安）` : s.what);
    signs.append(el);
    return el;
  };

  const paint = () => {
    if (!trip) return;
    const last = trip.stops.length - 1;
    const near = Math.floor(place / GAP) - 1;
    const seen: number[] = [];
    // 奥の看板から先に置く（手前のものが上に来る）
    for (let i = Math.min(last, near + 2); i >= Math.max(-1, near - 1); i--) if (signAt(i) - place > 1.6 && trip.stops.length) seen.push(i);
    for (const [i, el] of board)
      if (!seen.includes(i)) {
        el.remove();
        board.delete(i);
      }
    for (const i of seen) {
      let el = board.get(i);
      if (!el) board.set(i, (el = makeSign(i)));
      const b = signBox(view, signAt(i) - place);
      el.style.transform = `translate(${b.x}px, ${b.y}px) scale(${b.w / 360})`;
      el.style.zIndex = String(1000 - i);
    }
    drawRoad(ctx, view, place, season, seen.map(signAt));
  };

  let count = 0;
  const turn = (value: number, goal: number) => {
    const n = Math.max(4, String(goal).length);
    if (n !== count) {
      count = n;
      wheel.innerHTML = DRUM.repeat(n);
      wheel.style.setProperty('--n', String(n));
    }
    const shown = value > 1 && !Number.isInteger(value) ? value : Math.floor(value);
    drums(shown, n).forEach((d, i) => {
      (wheel.children[i]!.firstElementChild as HTMLElement).style.transform = `translateY(${(-d * 100) / 11}%)`;
    });
  };

  const words = () => {
    if (!trip) return;
    const t = trip;
    const next = t.stops[at + 1];
    const here = t.stops[at];
    root.classList.toggle('is-kiri', at >= 0);
    if (at < 0) {
      above.textContent = t.example ? `見本: ${t.sample}` : `今日は${t.prefix}`;
      unit.textContent = next ? (next.m.unit === 'moon' ? '回の満月' : next.unit) : '日';
    } else {
      above.textContent = here!.when;
      unit.textContent = here!.unit;
    }
    root.classList.toggle('is-example', t.example);
    go.hidden = !next;
    if (next) go.textContent = `${t.example ? '見本で、' : ''}${next.name}まで走る`;
    back.hidden = at < 0;
    photo.hidden = at < 0 || t.example;
    ics.hidden = copy.hidden = t.example || !t.stops.length;
    tick();
  };
  /** 止まっているあいだも、秒だけは進む。 */
  const tick = () => {
    if (!trip || frame) return;
    if (at >= 0) {
      under.textContent = trip.stops[at]!.what;
      return;
    }
    const now = trip.now + (performance.now() - since);
    const next = trip.stops[0];
    // 下の小さい数は、メーターとちがう数え方で
    const other = next?.m.unit === 'second' ? (['day', '日目'] as const) : (['second', '秒'] as const);
    under.textContent = now < trip.start ? 'この日はまだ来ていません' : `${meterAt(other[0], trip.start, now).toLocaleString('ja-JP')}${other[1]}`;
    turn(meterAt(next?.m.unit ?? 'day', trip.start, now, trip.offsetMin), next ? meterGoal(next.m) : 9999);
  };
  let since = 0;
  const clock = window.setInterval(tick, SECOND);
  signal.addEventListener('abort', () => {
    window.clearInterval(clock);
    cancelAnimationFrame(frame);
  });

  const park = () => {
    place = parkAt(at);
    if (trip && at >= 0) {
      const s = trip.stops[at]!;
      turn(meterGoal(s.m), meterGoal(s.m));
    }
    paint();
    words();
  };

  const goTo = (i: number) => {
    if (!trip || !trip.stops[i] || frame) return;
    const t = trip;
    const goal = t.stops[i]!;
    const from = at;
    const fromTime = from < 0 ? t.now + (performance.now() - since) : t.stops[from]!.m.at;
    const top = glass.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight / 3) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const done = () => {
      frame = 0;
      at = i;
      season = yearPart(goal.m.at);
      park();
      say.textContent = `${goal.when}。${goal.what}。`;
    };
    if (from === i) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    // もどるときも、遠くへ行くときも、かかる時間は同じ
    const p0 = place;
    const p1 = parkAt(i);
    const s0 = season;
    const turned = p1 > p0 ? seasonsBetween(fromTime, goal.m.at) : -seasonsBetween(goal.m.at, fromTime);
    const v0 = meterAt(goal.m.unit, t.start, fromTime, t.offsetMin);
    const v1 = meterGoal(goal.m);
    const began = performance.now();
    root.classList.remove('is-kiri');
    unit.textContent = goal.unit;
    above.textContent = p1 > p0 ? `${goal.when}まで` : `${goal.when}へもどる`;
    under.textContent = '';
    const step = (now: number) => {
      const x = Math.min(1, Math.max(0, (now - began) / TIME));
      const e = x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
      place = p0 + (p1 - p0) * e;
      season = s0 + turned * e;
      turn(v0 + (v1 - v0) * e, v1);
      paint();
      if (x < 1) frame = requestAnimationFrame(step);
      else done();
    };
    frame = requestAnimationFrame(step);
  };

  const fit = () => {
    const w = glass.clientWidth;
    const h = glass.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view = viewOf(w, h, 66);
    paint();
  };
  const watch = new ResizeObserver(fit);
  watch.observe(glass);
  signal.addEventListener('abort', () => watch.disconnect());

  const home = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    at = -1;
    if (trip) season = yearPart(trip.now);
    park();
  };
  go.addEventListener('click', () => goTo(at + 1));
  back.addEventListener('click', () => {
    home();
    go.focus({ preventScroll: true });
  });

  return {
    set(next: Trip) {
      trip = next;
      since = performance.now();
      for (const el of board.values()) el.remove();
      board.clear();
      home();
    },
    /** 日付が読めないとき。 */
    clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      trip = null;
      for (const el of board.values()) el.remove();
      board.clear();
      above.textContent = '日付を入れてください';
      unit.textContent = under.textContent = '';
      go.hidden = back.hidden = photo.hidden = ics.hidden = copy.hidden = true;
      root.classList.remove('is-kiri');
      turn(0, 9999);
      drawRoad(ctx, view, 0, yearPart(Date.now()), []);
    },
    goTo,
    /** いま前にいる日。今日にいるあいだは、次の日。 */
    aimed: (): Stop | undefined => trip?.stops[Math.max(at, 0)],
    atHome: () => at < 0 && !frame,
  };
}
