/** カメが着くころ、戻ります (/tools/riseki/): the sign, the walk and what is told afterwards. Sums: src/lib/riseki.ts. */
import { REASONS, clockOf, dueFrom, lateBy, newsOf, placeOf, reportOf, thingsFor, wayOf, type Leave, type Reason } from '../lib/riseki';
import { keepAwake } from './awake';
import { CUSHION, STAMP, THING, TORTOISE, sheet } from './riseki-draw';

const GROUND = 46;

export function initRiseki(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-riseki]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-rs-${name}]`)!;
  const stage = $('stage');
  const desk = $<SVGSVGElement>('desk');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // /tools/riseki/?speed=60 lets a minute pass in a second (for looking at it).
  const speed = Math.min(600, Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1));
  const opened = Date.now();
  const now = () => (speed === 1 ? Date.now() : opened + (Date.now() - opened) * speed);

  let reason: Reason = REASONS[0]!;
  let minutes = reason.usual;
  /** A time of the clock that was typed in; it goes before the minutes. */
  let typed = '';
  let seed = opened % 100_000;
  let leave: Leave | undefined;
  let came: string[] = [];
  const title = document.title;
  const dueNow = () => (typed && dueFrom(typed, new Date(now()))) || now() + minutes * 60_000;

  /* ---------- the desk ---------- */
  let wide = 0;
  let high = 300;
  let size = 1;
  let grain = 1;
  let body: SVGGElement;
  let papers: SVGGElement;
  let stamp: SVGGElement;
  let shown: Leave;
  let stamped = -1;
  const start = () => 172 * size;
  const goal = () => wide - (wide < 620 ? 74 : 96);
  const xOf = (way: number) => start() + (goal() - start()) * way;

  function build(l: Leave) {
    const box = desk.getBoundingClientRect();
    // A narrow desk is seen from a little farther away, so that he has room to walk.
    wide = Math.max(420, (300 * box.width) / Math.max(1, box.height));
    high = (wide * box.height) / Math.max(1, box.width);
    grain = wide < 620 ? 0.8 : 1.15;
    size = wide < 620 ? 0.42 : 0.56;
    shown = l;
    stamped = -1;
    desk.setAttribute('viewBox', `0 0 ${wide} ${high}`);
    const floor = high - GROUND;
    const things = l.things.map((t, i) => `<g transform="translate(${xOf(placeOf(i, l.things.length)) + (t.over ? 0 : 84 * size)} ${floor - (t.over ? 0 : 7)}) scale(${grain})">${THING[t.id]}</g>`);
    const back = things.filter((_, i) => !l.things[i]!.over).join('');
    const under = things.filter((_, i) => l.things[i]!.over).join('');
    desk.innerHTML = `<path d="M0 ${floor - 16}H${wide}V${high}H0Z" fill="#ecd7ab"/><path d="M0 ${high - 14}H${wide}V${high}H0Z" fill="#b8813f"/>${back}<g transform="translate(${goal()} ${floor + 4}) scale(${wide < 620 ? 0.8 : 1})">${CUSHION}</g><g data-papers transform="translate(${goal() - (wide < 620 ? 92 : 128)} ${floor + 24})"></g>${under}<g data-body>${TORTOISE}</g><g data-hand style="display:none">${STAMP}</g>`;
    body = desk.querySelector('[data-body]')!;
    papers = desk.querySelector('[data-papers]')!;
    stamp = desk.querySelector('[data-hand]')!;
    draw();
  }

  /** How high the ground is under him at x. */
  function rise(x: number): number {
    let up = 0;
    shown.things.forEach((t, i) => {
      if (!t.over) return;
      const reach = (t.over.wide / 2) * grain + 62 * size;
      const d = Math.abs(x - xOf(placeOf(i, shown.things.length))) / reach;
      if (d < 1) up = Math.max(up, t.over.high * grain * Math.min(1, 1.5 * (0.5 + 0.5 * Math.cos(Math.PI * d))));
    });
    return up;
  }

  function draw() {
    const t = now();
    const way = leave ? wayOf(leave, t) : 0;
    const x = xOf(way);
    const floor = high - GROUND;
    const there = way >= 1;
    const y = there ? 16 : rise(x);
    const lean = there ? 0 : Math.atan2(rise(x - 26) - rise(x + 26), 52) * (180 / Math.PI);
    const walking = !!leave && !there && !calm.matches;
    // Slow steps by the wall clock, whatever the speed: two legs, then the other two.
    const beat = walking ? Math.sin((Date.now() / 1000) * 2.1) : 0;
    body.setAttribute('transform', `translate(${x.toFixed(2)} ${(floor - y - (walking ? Math.abs(beat) * 1.2 : 0)).toFixed(2)}) rotate(${lean.toFixed(2)}) scale(${size})`);
    body.querySelectorAll<SVGGElement>('[data-leg]').forEach((g) => (g.style.transform = `rotate(${(g.dataset.leg === 'a' ? beat : -beat) * 11}deg)`));
    const blink = Date.now() % 5200 < 160 || (there && lateBy(leave!, t) > 20);
    body.querySelector<SVGElement>('[data-eye="open"]')!.style.display = blink ? 'none' : '';
    body.querySelector<SVGElement>('[data-eye="shut"]')!.style.display = blink ? '' : 'none';
    const stuck = shown.things.findIndex((o) => o.id === 'fusen');
    body.querySelector<SVGElement>('[data-note]')!.style.display = stuck >= 0 && way > placeOf(stuck, shown.things.length) ? '' : 'none';
    const late = leave ? lateBy(leave, t) : 0;
    stamp.style.display = there ? '' : 'none';
    if (there) {
      const phase = (((t - leave!.due) / 60_000) % 1) * 60;
      // Once a minute it comes down.
      const lift = phase > 57 ? 34 * Math.min(1, (phase - 57) / 2) : 0;
      stamp.setAttribute('transform', `translate(${goal() - (wide < 620 ? 92 : 128)} ${floor + 26 - Math.min(late, 14) * 5 - lift})`);
    }
    if (late !== stamped) {
      stamped = late;
      papers.innerHTML = Array.from({ length: Math.min(late, 14) }, (_, i) => sheet(i)).join('');
    }
  }

  /* ---------- the words ---------- */
  const put = (el: Element, words: string) => el.textContent !== words && (el.textContent = words);
  function write() {
    const l = leave;
    const due = l ? l.due : dueNow();
    put($('say'), reason.say);
    put($('due'), clockOf(due));
    stage.style.setProperty('--wall', reason.wall);
    stage.dataset.ink = reason.ink;
    const clock = $<HTMLInputElement>('clock');
    if (!typed && document.activeElement !== clock) clock.value = clockOf(due).padStart(5, '0');
    put($('news'), l ? newsOf(l, now()) : 'カメが座ぶとんに着くのが、その時刻です');
  }
  function press(name: string, on: (b: HTMLElement) => boolean) {
    root!.querySelectorAll<HTMLElement>(`[data-rs-${name}]`).forEach((b) => b.setAttribute('aria-pressed', String(on(b))));
  }
  const plan = (): Leave => ({ reason, from: now(), due: dueNow(), things: thingsFor(seed, desk.getBoundingClientRect().width < 620 ? 2 : 5) });

  /* ---------- pressing ---------- */
  root.querySelectorAll<HTMLButtonElement>('[data-rs-reason]').forEach((b) =>
    b.addEventListener('click', () => {
      reason = REASONS.find((r) => r.id === b.dataset.rsReason)!;
      minutes = reason.usual;
      typed = '';
      press('reason', (x) => x === b);
      press('min', (x) => Number(x.dataset.rsMin) === minutes);
      write();
    }),
  );
  root.querySelectorAll<HTMLButtonElement>('[data-rs-min]').forEach((b) =>
    b.addEventListener('click', () => {
      minutes = Number(b.dataset.rsMin);
      typed = '';
      press('min', (x) => x === b);
      write();
    }),
  );
  $<HTMLInputElement>('clock').addEventListener('input', (e) => {
    const value = (e.target as HTMLInputElement).value;
    typed = dueFrom(value, new Date(now())) ? value : '';
    press('min', (x) => !typed && Number(x.dataset.rsMin) === minutes);
    write();
  });

  const awake = keepAwake(() => !!leave, signal);
  function state(name: 'ready' | 'away' | 'back') {
    stage.dataset.state = name;
    document.documentElement.classList.toggle('rs-away', name === 'away');
    $('panel').hidden = name !== 'ready';
    $('foot').hidden = name !== 'away';
    $('report').hidden = name !== 'back';
    awake.check();
    // The stage has another size now.
    requestAnimationFrame(() => build(leave ?? plan()));
  }
  $('go').addEventListener('click', () => {
    came = [];
    $('came').replaceChildren();
    leave = plan();
    state('away');
    document.title = `${clockOf(leave.due)}に戻ります`;
    write();
    void stage.requestFullscreen?.().catch(() => undefined);
    $('back').focus({ preventScroll: true });
  });
  $('visit').addEventListener('click', () => {
    const at = clockOf(now());
    if (came.at(-1) === at) return;
    came.push(at);
    const li = document.createElement('li');
    li.textContent = `${at}に来ました`;
    $('came').append(li);
    while ($('came').children.length > 4) $('came').firstElementChild!.remove();
  });
  function leaveScreen() {
    document.title = title;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }
  $('back').addEventListener('click', () => {
    if (!leave) return;
    const told = reportOf(leave, now(), came);
    put($('report-head'), told.head);
    $('report-lines').replaceChildren(...told.lines.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    leaveScreen();
    state('back');
    $('report').focus({ preventScroll: true });
  });
  $('again').addEventListener('click', () => {
    leave = undefined;
    seed += 7;
    $('came').replaceChildren();
    state('ready');
    write();
    $('go').focus({ preventScroll: true });
  });

  /* ---------- time ---------- */
  let frame = 0;
  let last = 0;
  const step = (ms: number) => {
    frame = requestAnimationFrame(step);
    if (ms - last < (calm.matches ? 900 : 50) || stage.dataset.state === 'back') return;
    last = ms;
    draw();
  };
  const second = window.setInterval(() => stage.dataset.state !== 'back' && write(), 1000);
  const watch = new ResizeObserver(() => build(leave ?? shown ?? plan()));
  build(plan());
  write();
  watch.observe(desk);
  frame = requestAnimationFrame(step);
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    window.clearInterval(second);
    watch.disconnect();
    document.documentElement.classList.remove('rs-away');
    if (leave) leaveScreen();
  });
}
