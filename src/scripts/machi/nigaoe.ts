/** 町の人がかいた、あなたの似顔絵: one of them draws it from the hair to the shoes while one looks on. Who draws what is in lib/nigaoe.ts. */
import { MACHI_KEY, parseBeen } from '../../lib/machi-been';
import { parseFavs } from '../../lib/favorites';
import { parseLast } from '../../lib/last-seen';
import { hashString } from '../../lib/next-picks';
import { TOOLS, PART_NAMES, portraitOf, type Facts, type Opened } from '../../lib/nigaoe';
import { COAT, PRINT, SHEET, strokesOf } from '../../lib/nigaoe-draw';
import { mulberry } from '../../lib/radio/rng';
import { drawnOf } from '../../lib/soudan-bodies';
import { FAV_KEY, NOTES_KEY, RECENT_KEY, SHINBUN_KEY, SOLVED_KEY, VOTES_KEY } from '../../lib/storage-keys';
import { stepsOf, type Step } from './nigaoe-tools';

const K = 1.2;
/** How long the whole drawing takes. */
const MS = 3200;
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
/** How many things a stored list or table holds. */
const size = (key: string): number => {
  try {
    const v: unknown = JSON.parse(read(key) ?? 'null');
    return v && typeof v === 'object' ? Object.keys(v).length : 0;
  } catch {
    return 0;
  }
};
const picture = (src: string) =>
  new Promise<HTMLImageElement | undefined>((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(undefined);
    img.src = src;
  });

export function openSheet(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-nigaoe]');
  if (!root) return;
  const q = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-ng-${name}]`)!;
  const [canvas, say] = [q<HTMLCanvasElement>('canvas'), q('say')];
  const works = JSON.parse(root.querySelector('[data-ng-works]')!.textContent!) as Record<string, Opened>;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at = Date.parse(`${new URLSearchParams(location.search).get('at')}:00+09:00`);

  const last = parseLast(read(RECENT_KEY)).find((r) => r.pic);
  const facts: Facts = {
    opened: parseBeen(read(MACHI_KEY)).flatMap((p) => works[p] ?? []),
    ...(last && { last: last.title }),
    favs: parseFavs(read(FAV_KEY)).length,
    spoke: size(NOTES_KEY) + size(SHINBUN_KEY) + size(VOTES_KEY) > 0,
    solved: size(SOLVED_KEY),
    hour: new Date((Number.isNaN(at) ? Date.now() : at) + 9 * 36e5).getUTCHours(),
  };
  const print = last?.pic ? picture(last.pic) : Promise.resolve(undefined);

  canvas.width = SHEET.w * K;
  canvas.height = SHEET.h * K;
  const g = canvas.getContext('2d')!;
  let turn = 0;
  let now = portraitOf(facts, turn);
  let frame = 0;
  let finish = () => {};
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));

  /** The picture of the last work, whole, on the front of the coat. */
  const printed = (img: HTMLImageElement): Step => (c) => {
    const fit = Math.min(PRINT.w / img.width, PRINT.h / img.height);
    const [w, h] = [img.width * fit, img.height * fit];
    c.save();
    c.clip(new Path2D(COAT));
    c.drawImage(img, PRINT.x + (PRINT.w - w) / 2, PRINT.y + (PRINT.h - h) / 2, w, h);
    c.restore();
  };
  function tell() {
    q('face').innerHTML = `<svg viewBox="-42 -88 84 90">${drawnOf(now.by.id)}</svg>`;
    q('who').textContent = `${now.by.name}（${TOOLS[now.tool]}）`;
    say.textContent = now.say;
    q('after').hidden = !now.why.length;
    q('list').replaceChildren(...now.why.flatMap(({ part, say: words }) => [Object.assign(document.createElement('dt'), { textContent: PART_NAMES[part] }), Object.assign(document.createElement('dd'), { textContent: words })]));
  }
  async function draw(): Promise<void> {
    const mine = turn;
    tell();
    const img = await print;
    if (signal.aborted || mine !== turn) return;
    const dice = mulberry(hashString(`${now.by.id}${turn}`));
    const { under, over } = strokesOf(now);
    const steps: Step[] = [...stepsOf(now.tool, under, dice), ...(img ? [printed(img)] : []), ...stepsOf(now.tool, over, dice)];
    g.setTransform(K, 0, 0, K, 0, 0);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, SHEET.w, SHEET.h);
    let done = 0;
    const upTo = (to: number) => { for (; done < to; done++) { g.save(); steps[done]!(g); g.restore(); } };
    finish = () => { cancelAnimationFrame(frame); upTo(steps.length); finish = () => {}; };
    if (calm) return finish();
    let start = 0;
    const tick = (t: number) => {
      start ||= t;
      upTo(Math.min(steps.length, Math.round(((t - start) / MS) * steps.length)));
      if (done < steps.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  q('other').addEventListener('click', () => {
    cancelAnimationFrame(frame);
    finish = () => {};
    turn++;
    now = portraitOf(facts, turn);
    void draw();
  }, { signal });

  q('send').addEventListener('click', async () => {
    finish();
    await document.fonts.load("800 40px 'M PLUS 1 Display'", '町の人がかいた').catch(() => []);
    const out = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height + 190 });
    const c = out.getContext('2d')!;
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, out.width, out.height);
    c.drawImage(canvas, 0, 0);
    c.fillStyle = '#2c5f9e';
    c.fillRect(0, canvas.height, out.width, 190);
    c.fillStyle = '#ffffff';
    const font = (px: number) => { c.font = `800 ${px}px ${getComputedStyle(document.documentElement).getPropertyValue('--display') || 'sans-serif'}`; };
    font(46);
    c.fillText('町の人がかいた、わたし', 50, canvas.height + 78);
    font(27);
    c.fillText(`${now.by.name}（${TOOLS[now.tool]}）`, 50, canvas.height + 122, out.width - 100);
    c.fillText(`${location.host}/machi/nigaoe/`, 50, canvas.height + 162);
    const blob = await new Promise<Blob | null>((done) => out.toBlob(done, 'image/jpeg', 0.92));
    if (!blob) return;
    const file = new File([blob], 'nigaoe.jpg', { type: 'image/jpeg' });
    if (shares) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click();
    say.textContent = '画像を保存しました。';
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, { signal });

  const shares = matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([], 'a.jpg', { type: 'image/jpeg' })] });
  if (!shares) q('send').textContent = '画像を保存';
  void draw();
}
