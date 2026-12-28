import { MAP, STEPS, THINGS, dotOf, frames, hostAt, nearest, order, stepAt } from '../../lib/damashie/genkan';
import { joinBase } from '../../lib/paths';

/** The room of 「この部屋は片づいている？」: sends for its pictures, walks under a finger drawn sideways, names what is pressed. */
export function room(root: HTMLElement, slider: HTMLInputElement, signal: AbortSignal, redraw: () => void, walk: (to: number) => void) {
  const file = (name: string) => joinBase(import.meta.env.BASE_URL, `damashie/genkan/${name}`);
  const box = root.querySelector<HTMLElement>('.dm-pic')!;
  const canvas = box.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const tag = box.querySelector<HTMLElement>('[data-genkan-tag]')!;
  const small = innerWidth <= 720 ? 's' : 'l';
  const get = (i: number) =>
    new Promise<void>((done) => {
      if (frames.has(i) || signal.aborted) return done();
      const img = new Image();
      img.onload = () => {
        frames.set(i, img);
        if (!signal.aborted && nearest(stepAt(Number(slider.value) / 100), frames.keys()) === i) redraw();
        done();
      };
      img.onerror = () => done();
      img.src = file(`${small}-${String(i).padStart(2, '0')}.avif`);
    });
  // The picture at the door first; the rest only when somebody is about to walk.
  void get(0).then(() => signal.aborted || root.classList.add('is-live'));
  let asked = false;
  const rest = async () => {
    if (asked) return;
    asked = true;
    const queue = order().slice(1);
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let i = queue.shift(); i !== undefined && !signal.aborted; i = queue.shift()) await get(i);
    }));
  };
  for (const e of ['pointerdown', 'pointerenter', 'focusin'] as const) root.querySelector('.dm-hall')!.addEventListener(e, () => void rest(), { signal });

  let map: CanvasRenderingContext2D | null = null;
  const things = async () => {
    if (map) return map;
    const img = new Image();
    img.src = file('things.png');
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d', { willReadFrequently: true })!;
    c.drawImage(img, 0, 0);
    return (map = c);
  };
  const hush = () => (tag.hidden = true);
  const name = async (x: number, y: number) => {
    // What is seen, not where the knob stands: a picture still on its way has its neighbour before it.
    const step = nearest(stepAt(Number(slider.value) / 100), frames.keys()) ?? 0;
    const c = await things().catch(() => null);
    if (!c || signal.aborted) return;
    const thing = THINGS[c.getImageData(...dotOf(step, x, y), 1, 1).data[0]!];
    if (!thing) return;
    tag.textContent = thing;
    tag.hidden = false;
    const [w, half] = [box.clientWidth, tag.offsetWidth / 2 + 8];
    const left = Math.min(w - half, Math.max(half, x * w));
    tag.style.left = `${left}px`;
    tag.style.setProperty('--off', `${Math.min(half - 28, Math.max(28 - half, x * w - left))}px`);
    tag.style.top = `${y * 100}%`;
    tag.classList.toggle('is-under', y * box.clientHeight < tag.offsetHeight + 48);
  };
  let held: { x: number; from: number; moved: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    held = { x: e.clientX, from: Number(slider.value), moved: false };
    if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (!held) return;
    const d = e.clientX - held.x;
    if (Math.abs(d) > 8) held.moved = true;
    // One goes to the right when the picture is drawn to the left.
    if (held.moved) walk(held.from - (d / canvas.clientWidth) * 110);
  }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    const was = held;
    held = null;
    if (!was || was.moved) return;
    const r = canvas.getBoundingClientRect();
    void name((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }, { signal });
  canvas.addEventListener('pointercancel', () => (held = null), { signal });
  return { hush, says: hostAt, steps: STEPS, map: MAP };
}
