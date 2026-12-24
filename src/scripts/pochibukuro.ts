/** 「お札が舌になるぽち袋」のページ。大きな袋の舌をひっぱる。動物と名前をえらんで、刷る。何も保存しない。 */
import { onPage } from '../lib/page-life';
import { jpegPdf } from '../lib/calendar/pdf';
import { ANIMALS, ANIMAL_NAMES, DPI, type Animal } from '../lib/pochibukuro';
import { drawEnvelope, drawHead } from './pochibukuro-art';
import { STEP_BOX, drawSheet, drawStep, type Envelope } from './pochibukuro-sheet';

const PRINT = DPI / 25.4;
/** 大きな絵に入る範囲（mm）。上は、お札がぬける高さ */
const VIEW = { x: -50, y: -79, w: 100, h: 167 } as const;

onPage('tool-pochibukuro', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-pochibukuro]');
  if (!root) return;
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const all = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const two: [Envelope, Envelope] = [{ animal: 'hitsuji', name: '' }, { animal: 'kame', name: '' }];
  let now: 0 | 1 = 0;
  let at = 0;
  let goal = 0;
  let frame = 0;
  let timer = 0;

  const stage = q<HTMLCanvasElement>('[data-stage]');
  const pull = q<HTMLButtonElement>('[data-pull]');
  const sheet = q<HTMLCanvasElement>('[data-sheet]');
  const name = q<HTMLInputElement>('[data-name]');

  const paint = () => {
    const k = Math.min(3, devicePixelRatio || 1) * (stage.clientHeight || 500) / VIEW.h;
    const [w, h] = [Math.round(VIEW.w * k), Math.round(VIEW.h * k)];
    if (stage.width !== w || stage.height !== h) [stage.width, stage.height] = [w, h];
    const g = stage.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.setTransform(k, 0, 0, k, -VIEW.x * k, -VIEW.y * k);
    drawEnvelope(g, two[now].animal, two[now].name, at);
  };

  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => signal.aborted || drawSheet(sheet, two, 4), 120);
  };

  const move = (to: number) => {
    goal = to;
    pull.textContent = goal ? 'お札をもどす' : '舌をひっぱる';
    cancelAnimationFrame(frame);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      at = goal;
      paint();
      return;
    }
    let last = performance.now();
    const step = (t: number) => {
      const d = Math.max(0, t - last) / 1300;
      last = t;
      at = goal > at ? Math.min(goal, at + d) : Math.max(goal, at - d);
      paint();
      if (at !== goal) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  const little = () => {
    for (const c of all<HTMLCanvasElement>('[data-little]')) {
      const animal = (c.dataset.little === 'now' ? two[Number(c.dataset.of) as 0 | 1].animal : c.dataset.little) as Animal;
      const g = c.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      const k = c.width / 98;
      g.setTransform(k, 0, 0, k, c.width / 2, 58 * k);
      drawHead(g, animal);
    }
  };

  const steps = () => {
    for (const c of all<HTMLCanvasElement>('[data-step]')) {
      const g = c.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      const k = c.width / STEP_BOX.w;
      g.setTransform(k, 0, 0, k, 0, 0);
      drawStep(g, Number(c.dataset.step), two[0]);
    }
  };

  const show = () => {
    for (const b of all('[data-env]')) b.setAttribute('aria-pressed', String(Number(b.dataset.env) === now));
    for (const b of all('[data-animal]')) b.setAttribute('aria-pressed', String(b.dataset.animal === two[now].animal));
    if (name.value !== two[now].name) name.value = two[now].name;
    stage.setAttribute('aria-label', `${ANIMAL_NAMES[two[now].animal]}のぽち袋。${goal ? 'お札が口から出たところ' : 'お札の先が舌になって出ている'}`);
    q('[data-said]').textContent = '';
    little();
    paint();
    later();
  };

  const toggle = () => move(goal ? 0 : 1);
  pull.addEventListener('click', toggle, { signal });
  stage.addEventListener('click', toggle, { signal });

  root.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-env], [data-animal]');
      if (!b) return;
      const { env, animal } = b.dataset;
      if (env !== undefined) now = Number(env) as 0 | 1;
      else if (animal && (ANIMALS as readonly string[]).includes(animal)) {
        two[now].animal = animal as Animal;
        steps();
      }
      cancelAnimationFrame(frame);
      at = goal = 0;
      pull.textContent = '舌をひっぱる';
      show();
    },
    { signal },
  );
  name.addEventListener('input', () => {
    two[now].name = name.value;
    paint();
    later();
  }, { signal });

  const full = () => {
    const canvas = document.createElement('canvas');
    drawSheet(canvas, two, PRINT);
    return canvas;
  };

  q('[data-print]').addEventListener('click', async () => {
    const img = q<HTMLImageElement>('[data-paper]');
    img.src = full().toDataURL('image/png');
    await img.decode().catch(() => {});
    if (signal.aborted) return;
    document.documentElement.classList.add('pb-printing');
    window.addEventListener('afterprint', () => document.documentElement.classList.remove('pb-printing'), { once: true, signal });
    window.print();
  }, { signal });

  q('[data-pdf]').addEventListener('click', () => {
    const canvas = full();
    const file = 'pochibukuro.pdf';
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          q('[data-said]').textContent = 'うまく作れませんでした。もう一度押してください。';
          return;
        }
        const jpeg = new Uint8Array(await blob.arrayBuffer());
        const pdf = jpegPdf([{ jpeg, width: canvas.width, height: canvas.height }], 'お札が舌になるぽち袋');
        const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }));
        Object.assign(document.createElement('a'), { href: url, download: file }).click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        q('[data-said]').textContent = `${file}を保存しました。A4で100%のまま印刷してください。`;
      },
      'image/jpeg',
      0.92,
    );
  }, { signal });

  const sized = new ResizeObserver(() => paint());
  sized.observe(stage);
  signal.addEventListener('abort', () => {
    sized.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    document.documentElement.classList.remove('pb-printing');
  });

  q('[data-bench]').hidden = false;
  steps();
  show();
});
