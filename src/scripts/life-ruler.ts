/** The grip of LifeRuler.astro: mouse, finger, keyboard and the two small arrows all move one year. */
import { yearFrom } from '../lib/lives-wall';

interface Hand {
  signal: AbortSignal;
  /** While it is being pulled. */
  show: (year: number) => void;
  /** Let go: this is the year (it may lie outside, one step past an end). */
  move: (year: number) => void;
  /** Somebody has taken hold of it. */
  hold?: () => void;
}

export function lifeRuler(dock: HTMLElement, { from, to }: { from: number; to: number }, { signal, show, move, hold }: Hand) {
  const on = { signal };
  const ruler = dock.querySelector<HTMLElement>('[data-ruler]')!;
  const label = dock.querySelector<HTMLElement>('[data-year-now]')!;
  // Three visitors of a review did not see that it moves: it says so until it has been moved.
  const hint = dock.querySelector<HTMLElement>('[data-year-hint]');
  const began = Number(label.textContent!.replace(/\D/g, ''));
  const now = () => Number(ruler.getAttribute('aria-valuenow'));
  const at = (event: PointerEvent) => {
    const box = ruler.getBoundingClientRect();
    return yearFrom((event.clientX - box.left) / box.width, from, to);
  };
  // A mouse drags at once, a finger once it goes sideways: up and down moves the page (touch-action in the CSS).
  let held: { id: number; x: number; moving: boolean } | undefined;
  ruler.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    held = { id: event.pointerId, x: event.clientX, moving: event.pointerType === 'mouse' };
    hold?.();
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
    if (held.moving && at(event) !== now()) show(at(event));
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
    const year = now();
    const next = { ArrowRight: year + 1, ArrowUp: year + 1, ArrowLeft: year - 1, ArrowDown: year - 1, PageUp: year + 10, PageDown: year - 10, Home: from, End: to }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  }, on);
  for (const step of dock.querySelectorAll<HTMLButtonElement>('[data-step]')) {
    step.hidden = false;
    step.addEventListener('click', () => move(now() + Number(step.dataset.step)), on);
  }
  return {
    /** Write the year on the grip. Where it stands is --at, on the page's own box. */
    tell(year: number) {
      label.textContent = `${year}年`;
      if (year !== began) hint?.remove();
      // near the left end the year itself stands where the words begin: they go to the other side
      else if (hint) hint.dataset.side = year - from < (to - from) / 2 ? 'right' : 'left';
      ruler.setAttribute('aria-valuenow', String(year));
      ruler.setAttribute('aria-valuetext', `${year}年`);
    },
    focus: () => ruler.focus({ preventScroll: true }),
  };
}
