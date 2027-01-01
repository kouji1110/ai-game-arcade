/** 「恵方をさがす」: a phone held flat shows which way to turn. Only where there is a compass; nothing leaves the phone. */
import { turnTo, type Point } from '../lib/ehou';

/** iPhones say it in a field of their own and ask for leave first; others send an event of its own name. */
interface Turned extends DeviceOrientationEvent { webkitCompassHeading?: number }
type Asking = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> };

/** What a compass lying flat would read at the top of the page; none when the phone does not know where north is. */
export function readingOf(e: Pick<Turned, 'alpha' | 'absolute' | 'webkitCompassHeading'>, screenTurn: number): number | undefined {
  const top = typeof e.webkitCompassHeading === 'number' ? (e.webkitCompassHeading < 0 ? undefined : e.webkitCompassHeading) : e.absolute && e.alpha !== null ? 360 - e.alpha : undefined;
  return top === undefined ? undefined : (top + screenTurn + 360) % 360;
}

export function faceIt(root: HTMLElement, deg: number, home: () => Point, signal: AbortSignal) {
  const box = root.querySelector<HTMLElement>('[data-compass]')!;
  const dial = box.querySelector<HTMLElement>('[data-dial]')!;
  const arrow = box.querySelector<HTMLElement>('[data-arrow]')!;
  const say = box.querySelector<HTMLElement>('[data-turn]')!;
  const press = box.querySelector<HTMLButtonElement>('[data-face]')!;
  if (!('DeviceOrientationEvent' in window) || !matchMedia('(pointer: coarse)').matches) return;
  box.hidden = false;
  root.querySelector<HTMLElement>('[data-search]')!.hidden = false;
  let heard = false;
  /** Followed without a jump from 359 to 0. */
  let shown = 0;
  let there = false;
  const tell = (text: string) => { if (say.textContent !== text) say.textContent = text; };
  const hear = (e: Event) => {
    const reading = readingOf(e as Turned, screen.orientation?.angle ?? 0);
    if (reading === undefined) return;
    heard = true;
    box.classList.remove('is-lost');
    const turn = turnTo(deg, reading, home());
    shown += ((((turn - shown) % 360) + 540) % 360) - 180;
    dial.hidden = false;
    press.hidden = true;
    arrow.style.transform = `rotate(${shown.toFixed(1)}deg)`;
    const now = Math.abs(turn) < (there ? 9 : 5);
    if (now && !there) navigator.vibrate?.(60);
    there = now;
    box.classList.toggle('is-there', there);
    tell(there ? 'こっちが恵方です。' : Math.abs(turn) > 150 ? 'うしろです。' : turn > 0 ? '右へ回ります。' : '左へ回ります。');
  };
  press.addEventListener('click', async () => {
    const ask = (DeviceOrientationEvent as Asking).requestPermission;
    const no = () => {
      press.hidden = true;
      box.classList.add('is-lost');
      tell('このスマホには、向きが分かる部品がないようです。下の3つの方法でさがせます。');
    };
    try {
      // Chrome may answer 'prompt' and send the events all the same: only a plain no is a no.
      if (ask && (await ask.call(DeviceOrientationEvent)) === 'denied') return no();
    } catch {
      return no();
    }
    if (signal.aborted) return;
    window.addEventListener('deviceorientationabsolute', hear, { signal });
    window.addEventListener('deviceorientation', hear, { signal });
    window.setTimeout(() => { if (!heard) no(); }, 3000);
  }, { signal });
}
