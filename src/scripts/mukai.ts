/** 「向かい合って書ける紙」 (docs/works/tools/mukai.md). */
import { onSheet, undo, type Point, type Side, type Stroke } from '../lib/mukai';
import { keepAwake } from './awake';

const SHOUT_MS = 3200;

export function startMukai(signal: AbortSignal): void {
  const desk = document.querySelector<HTMLElement>('[data-mk-desk]');
  const open = document.querySelector<HTMLButtonElement>('[data-mk-open]');
  if (!desk || !open) return;
  const seats = [...desk.querySelectorAll<HTMLElement>('[data-mk-seat]')].map((el) => ({
    side: el.dataset.mkSeat as Side,
    el,
    paper: el.querySelector<HTMLElement>('[data-mk-paper]')!,
    ink: el.querySelector<HTMLCanvasElement>('[data-mk-ink]')!,
    tip: el.querySelector<HTMLElement>('[data-mk-tip]')!,
    shout: el.querySelector<HTMLElement>('[data-mk-shout]')!,
  }));
  let strokes: Stroke[] = [];
  /** The sheet before this one, until something is written on the new one: a wrong press must not cost the other person a page. */
  let turned: Stroke[] = [];
  const writing = new Map<number, Stroke>();
  let hush = 0;
  const awake = keepAwake(() => !desk.hidden, signal);

  const colour = (who: Side) => getComputedStyle(desk).getPropertyValue(`--${who}`).trim();

  /** One stroke, or only its last bit while it is being written. */
  function trace(canvas: HTMLCanvasElement, { who, points }: Stroke, from = 0): void {
    const c = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    if (!c || points.length === 0) return;
    const at = (p: Point) => [p.x * w, p.y * h] as const;
    const mid = (a: Point, b: Point) => at({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    c.strokeStyle = c.fillStyle = colour(who);
    c.lineWidth = Math.max(5, Math.min(w, h) / (devicePixelRatio || 1) / 52) * (devicePixelRatio || 1);
    c.lineCap = c.lineJoin = 'round';
    if (points.length === 1) {
      c.beginPath();
      c.arc(...at(points[0]!), c.lineWidth / 2, 0, Math.PI * 2);
      c.fill();
      return;
    }
    c.beginPath();
    for (let i = Math.max(1, from); i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      if (i === 1) c.moveTo(...at(a));
      else c.moveTo(...mid(points[i - 2]!, a));
      c.quadraticCurveTo(...at(a), ...mid(a, b));
    }
    c.stroke();
  }
  function redraw(): void {
    for (const { ink, paper, tip } of seats) {
      const k = devicePixelRatio || 1;
      ink.width = Math.round(paper.clientWidth * k);
      ink.height = Math.round(paper.clientHeight * k);
      for (const s of [...strokes, ...writing.values()]) trace(ink, s);
      tip.hidden = strokes.length + writing.size > 0;
    }
  }
  function say(word: string): void {
    clearTimeout(hush);
    for (const { shout } of seats) {
      shout.textContent = word;
      shout.style.setProperty('--n', String(Math.max(3, word.length)));
      shout.hidden = word === '';
    }
    if (word) hush = window.setTimeout(() => say(''), SHOUT_MS);
  }
  function newSheet(): void {
    const before = strokes;
    clear();
    turned = before;
  }
  function clear(): void {
    turned = [];
    strokes = [];
    writing.clear();
    say('');
    redraw();
  }
  function close(): void {
    if (desk!.hidden) return;
    clear();
    desk!.hidden = true;
    document.documentElement.style.overflow = '';
    delete document.documentElement.dataset.busy;
    awake.check();
    open!.focus();
  }

  open.addEventListener('click', () => {
    desk.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.dataset.busy = '';
    awake.check();
    clear();
    desk.focus();
  });
  for (const { side, el, paper } of seats) {
    const place = (e: PointerEvent): Point => {
      const b = paper.getBoundingClientRect();
      return onSheet(side, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    };
    paper.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      paper.setPointerCapture(e.pointerId);
      say('');
      writing.set(e.pointerId, { who: side, points: [place(e)] });
      for (const s of seats) {
        s.tip.hidden = true;
        trace(s.ink, writing.get(e.pointerId)!);
      }
    });
    paper.addEventListener('pointermove', (e) => {
      const stroke = writing.get(e.pointerId);
      if (!stroke) return;
      const from = stroke.points.length;
      const steps = e.getCoalescedEvents?.() ?? [];
      for (const step of steps.length ? steps : [e]) stroke.points.push(place(step));
      for (const s of seats) trace(s.ink, stroke, from);
    });
    const lift = (e: PointerEvent) => {
      const stroke = writing.get(e.pointerId);
      if (!stroke) return;
      writing.delete(e.pointerId);
      strokes.push(stroke);
    };
    paper.addEventListener('pointerup', lift);
    paper.addEventListener('pointercancel', lift);
    el.querySelector('[data-mk-undo]')!.addEventListener('click', () => {
      say('');
      if (strokes.length === 0) strokes = turned;
      else strokes = undo(strokes, side);
      turned = [];
      redraw();
    });
    el.querySelector('[data-mk-new]')!.addEventListener('click', newSheet);
    for (const b of el.querySelectorAll<HTMLElement>('[data-mk-word]')) b.addEventListener('click', () => say(b.dataset.mkWord ?? ''));
  }
  desk.querySelector('[data-mk-close]')!.addEventListener('click', close);
  desk.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key !== 'Tab') return;
    const all = [...desk.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent !== null);
    const last = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === last) {
      e.preventDefault();
      (e.shiftKey ? all.at(-1) : all[0])?.focus();
    }
  });
  addEventListener('resize', () => { if (!desk.hidden) redraw(); }, { signal });
  signal.addEventListener('abort', close);
}
