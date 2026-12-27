import { printPlates } from './print';
import { type MakeCanvas, type Stage, stage } from './stage';

/** A photograph: what is painted, what it shows (for people who cannot see it), and where a wide frame cuts it (0 only below … 1 only above). */
export interface Photo {
  paint(s: Stage): void;
  alt: string;
  keep: number;
}
const make: MakeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

/** Paints it over the whole canvas and prints it. `pitch`: pixels from dot to dot. */
export function printPhoto(canvas: HTMLCanvasElement, { paint, keep }: Photo, pitch: number, night: boolean, maker: MakeCanvas = make): void {
  const st = stage(canvas, maker, keep);
  paint(st);
  const { width, height } = canvas;
  const image = st.c.getImageData(0, 0, width, height);
  // The yellow plate is off by less than a dot, the same way every day: the machine is old.
  printPlates(image.data, width, height, { pitch, night, slip: [Math.round(pitch * 0.5), -Math.round(pitch * 0.35)] });
  st.c.putImageData(image, 0, 0);
}

/** Hangs it into `box`, which has a size of its own, and prints it again when that size or the theme changes. Returns what takes it down. */
export function hangPhoto(box: HTMLElement, photo: Photo): () => void {
  const canvas = make(1, 1);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', photo.alt);
  box.replaceChildren(canvas);
  const theme = matchMedia('(prefers-color-scheme: dark)');
  let done = '';
  const print = () => {
    // Its size on the page, not on the screen: 号外 comes in turning, and is a speck when this is asked for the first time.
    const [width, height] = [box.offsetWidth, box.offsetHeight];
    if (width < 8 || height < 8) return;
    const sharp = Math.min(2, devicePixelRatio || 1);
    const now = `${Math.round(width * sharp)} ${Math.round(height * sharp)} ${theme.matches}`;
    if (now === done) return;
    done = now;
    canvas.width = Math.round(width * sharp);
    canvas.height = Math.round(height * sharp);
    // A screen as coarse as a newspaper's, but never so coarse that a small picture falls apart.
    printPhoto(canvas, photo, Math.min(4.6, Math.max(2.2, 1.9 + width / 230)) * sharp, theme.matches);
  };
  const size = new ResizeObserver(print);
  size.observe(box);
  theme.addEventListener('change', print);
  return () => {
    size.disconnect();
    theme.removeEventListener('change', print);
  };
}
