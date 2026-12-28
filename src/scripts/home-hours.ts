import { clockOf, comingNext, goingOn, skyOf, waitOf, type KyouList } from '../lib/kyou';
import { sceneOf } from '../lib/kyou-scenes';
import { W, drawTown, mix, outdoors, penOn } from '../lib/radio/draw';
import { onAir, type NowList } from '../lib/radio/now';
import { skyInk } from '../lib/gyakusan-sky';

/** `rgb(1, 2, 3)`, as the town mixes its colours, for those who read `#010203`. */
const hexOf = (color: string) =>
  color.startsWith('#') ? color : `#${color.match(/\d+/g)!.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
/** On a phone each hour shows another corner of the town. */
const CORNERS = [330, 700, 1010, 1210, 1400];

const getJson = async <T,>(name: string, signal: AbortSignal): Promise<T | undefined> => {
  const res = await fetch(`${import.meta.env.BASE_URL}${name}`, { signal }).catch(() => undefined);
  return res?.ok ? ((await res.json()) as T) : undefined;
};

/** One town from the left edge of the window to the right, five times of day. */
export async function openHours(root: HTMLElement, signal: AbortSignal): Promise<void> {
  const [list, radio] = await Promise.all([getJson<KyouList>('kyou.json', signal), getJson<NowList>('radio-now.json', signal)]);
  if (!list || signal.aborted) return;
  const panes = [...root.querySelectorAll<HTMLAnchorElement>('[data-hr]')];
  const at: number[] = [];
  const shown: string[] = [];

  const put = (pane: HTMLElement, part: string, words: string) => {
    const el = pane.querySelector(`[data-hr-${part}]`);
    if (el && el.textContent !== words) el.textContent = words;
  };
  function tell(): void {
    const now = Date.now() / 1000;
    const on = goingOn(list!.coming, now);
    const air = radio && onAir(radio, now);
    const next = comingNext(list!.coming, now, panes.length - 1);
    panes.forEach((pane, i) => {
      const show = i ? next[i - 1] : on;
      pane.parentElement!.hidden = i > 0 && !show;
      at[i] = i ? (show?.at ?? now) : now;
      shown[i] = show?.title ?? '';
      put(pane, 'time', clockOf(at[i]!));
      if (show) {
        pane.href = show.href;
        put(pane, 'title', show.title);
        put(pane, 'note', show.note ?? '');
        put(pane, 'wait', i ? waitOf(show.at, now) : 'いま');
      } else if (!i && air) {
        pane.href = `${import.meta.env.BASE_URL}radio/`;
        put(pane, 'title', `ラジオで「${air.title}」`);
        put(pane, 'note', '町の24時間放送。だれが聞いても同じ話です');
      }
    });
  }

  function paint(i: number): void {
    const pane = panes[i]!;
    const canvas = pane.querySelector('canvas')!;
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const sky = skyOf(list!, at[i]!);
    const { top, low, wash, light } = outdoors(at[i]!, sky);
    pane.style.setProperty('--sky', top);
    pane.style.setProperty('--on', skyInk(hexOf(top)));
    const dpr = Math.min(2, devicePixelRatio);
    const wide = Math.round(box.width * dpr);
    const high = Math.round(box.height * dpr);
    if (canvas.width !== wide || canvas.height !== high) Object.assign(canvas, { width: wide, height: high });
    const phone = matchMedia('(max-width: 860px)').matches;
    // Pixels of the canvas for one step of the picture.
    const scale = phone ? high / 330 : (root.clientWidth * dpr) / W;
    const seen = { w: wide / scale, h: high / scale };
    const tall = Math.max(900, Math.min(1420, 900 + (high / wide - 900 / W) * 420));
    const left = phone ? CORNERS[i]! - seen.w / 2 : (box.left * dpr) / scale;
    const up = phone ? 370 : 742 - seen.h + 26;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawTown(ctx, wide, high, at[i]!, { title: '', start: at[i]!, sky, lines: [] }, false, true, {
      x: left + seen.w / 2, y: up + seen.h * 0.46, zoom: scale / Math.max(wide / W, high / tall), bare: true,
    });
    // What happens then, on our side of the river: nearer than the town, so it keeps more of its own colours.
    const scene = sceneOf(shown[i]!);
    if (!scene) return;
    const size = Math.min((wide * 0.9) / 200, (high * (phone ? 0.86 : 0.5)) / 165);
    ctx.setTransform(size, 0, 0, size, wide / 2, high - 8 * size);
    const pen = penOn(ctx, mix(wash, '#ffffff', 0.7), low);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = pen.c('#3e4a34');
    ctx.beginPath();
    ctx.ellipse(0, 12, wide / size, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    scene(pen, light.dark > 0.5);
  }
  /** One picture a frame: five at once held the page up. */
  let turn = 0;
  function paintAll(): void {
    const mine = ++turn;
    const step = (i: number) => {
      if (signal.aborted || mine !== turn || i >= panes.length) return;
      if (!panes[i]!.parentElement!.hidden) paint(i);
      requestAnimationFrame(() => step(i + 1));
    };
    step(0);
  }

  const fresh = () => { tell(); paintAll(); };
  fresh();
  root.classList.add('is-lit');
  const timer = window.setInterval(() => document.hidden || fresh(), 30_000);
  let size = 0;
  const watch = new ResizeObserver(() => {
    if (size && size !== root.clientWidth) paintAll();
    size = root.clientWidth;
  });
  watch.observe(root);
  document.addEventListener('visibilitychange', () => document.hidden || fresh(), { signal });
  signal.addEventListener('abort', () => { clearInterval(timer); watch.disconnect(); });
}
