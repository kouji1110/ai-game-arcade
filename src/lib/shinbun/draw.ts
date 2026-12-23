import type { Picks } from './issues';
import { printPlates } from './photo/print';
import { one, three, two } from './photo/scenes-a';
import { five, four, seven, six } from './photo/scenes-b';
import { eight, nine, ten } from './photo/scenes-c';
import { type MakeCanvas, type Stage, stage } from './photo/stage';

/**
 * The photograph of each front page, for whatever the readers decided: a scene (photo/scenes-*.ts, 1200×800, greys) put
 * through the press (photo/print.ts). Only the right boot is yellow. A right boot points to the right and a left boot to
 * the left (on the water a left one turns into a right one). Drawn in the page, so that no file has a name that tells.
 */
const SCENES: readonly ((q: Picks) => (s: Stage) => void)[] = [one, two, three, four, five, six, seven, eight, nine, ten];

/** Where a wide frame cuts them, 0 only below … 1 only above; two numbers: by what was decided the day before. */
const KEEP: Readonly<Record<number, readonly [number, number]>> = { 1: [0.7, 0.7], 2: [0.3, 0.45], 3: [0.86, 0.86], 4: [0.8, 0.8], 5: [0.7, 0.7], 6: [0.12, 0.8], 7: [0.75, 0.5], 8: [0.15, 0.6], 9: [0.15, 0.15], 10: [0.4, 0.45] };

const ALT: readonly ((q: Picks) => string)[] = [
  () => '橋のまんなかに、黄色い右の長ぐつが1つ。まわりで人が見ている',
  (q) => (q[0] === 'a' ? '役場の玄関のガラスの箱に、右の長ぐつ。前に長い列' : '橋のまんなかの台に右の長ぐつ。両側から来た人が動けない'),
  (q) => `夜。空の${q[0] === 'a' ? 'ガラスの箱' : '台'}に、紙が1枚`,
  () => '雪の上に、右足だけの足あとが続いている',
  () => 'かかしが10人ならび、全員、黄色い右の長ぐつをはいている。7番だけ、息が白い',
  () => 'かかしの列の7番が、田んぼの東のご主人だった',
  (q) => (q[5] === 'a' ? '7番のかかしが、右の長ぐつをはいて立っている' : 'くつ屋の店の中。左の長ぐつがならぶ棚と、左右そろった1足'),
  (q) => (q[6] === 'a' ? '橋に光る左の長ぐつがならび、水には右の長ぐつがうつっている' : '橋の上を、左足だけで走る人たちと、カメ'),
  (q) => (q[7] === 'a' ? '駅の時計が0時をさし、人が手をあげている' : '駅の時計が11時57分をさし、係の人がはしごにのぼっている'),
  (q) => (q[8] === 'a' ? '初日の出と、7番のかかし' : '初日の出と、甲羅に右の長ぐつをのせたカメの部長'),
];

export const pictureAlt = (n: number, picks: Picks): string => ALT[n - 1](picks);

const make: MakeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
/** Paints issue `n` over the whole canvas and prints it. `pitch`: pixels from dot to dot. */
export function printIssue(canvas: HTMLCanvasElement, n: number, picks: Picks, pitch: number, night: boolean, maker: MakeCanvas = make): void {
  const st = stage(canvas, maker, KEEP[n][picks[n - 2] === 'b' ? 1 : 0]);
  SCENES[n - 1](picks)(st);
  const { width, height } = canvas;
  const image = st.c.getImageData(0, 0, width, height);
  // The yellow plate is off by less than a dot, the same way every day: the machine is old.
  printPlates(image.data, width, height, { pitch, night, slip: [Math.round(pitch * 0.5), -Math.round(pitch * 0.35)] });
  st.c.putImageData(image, 0, 0);
}

/**
 * Hangs the photograph into `box`, which has a size of its own, and prints it again when that size or the theme changes.
 * Returns what takes it down.
 */
export function hangIssue(box: HTMLElement, n: number, picks: Picks): () => void {
  const canvas = make(1, 1);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', pictureAlt(n, picks));
  box.replaceChildren(canvas);
  const theme = matchMedia('(prefers-color-scheme: dark)');
  let done = '';
  const print = () => {
    const { width, height } = box.getBoundingClientRect();
    if (width < 8 || height < 8) return;
    const sharp = Math.min(2, devicePixelRatio || 1);
    const now = `${Math.round(width * sharp)} ${Math.round(height * sharp)} ${theme.matches}`;
    if (now === done) return;
    done = now;
    canvas.width = Math.round(width * sharp);
    canvas.height = Math.round(height * sharp);
    // A screen as coarse as a newspaper's, but never so coarse that a small picture falls apart.
    const pitch = Math.min(4.6, Math.max(2.2, 1.9 + width / 230));
    printIssue(canvas, n, picks, pitch * sharp, theme.matches);
  };
  const size = new ResizeObserver(print);
  size.observe(box);
  theme.addEventListener('change', print);
  return () => {
    size.disconnect();
    theme.removeEventListener('change', print);
  };
}
