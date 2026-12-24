/**
 * Raises the town at the end of a page (TownEdge.astro): a near row and, behind it, a far one. How wide the houses are
 * is known at once, so only the parts of the town that stand in this window are fetched.
 */
import widths from '../data/machi-kage.json';
import { isOut, isSoon } from '../lib/shoto';
import { KAGE_PART, MACHI_KEY, parseBeen } from '../lib/machi-been';

interface Shadow {
  /** One house, or two in one building with a space between. */
  id: string;
  l: number;
  r: number;
}
interface Outline {
  d: string;
  w: string;
}
const TOWN = widths as Shadow[];
const PARTS = import.meta.glob<Outline[]>('../data/machi-kage/*.json', { import: 'default' });
const outlines = new Map<number, Outline>();
/** Fetches the outlines of these houses. A part that does not come leaves a gap in the row, nothing worse. */
async function fetchHouses(houses: ReadonlySet<number>): Promise<void> {
  const parts = new Set([...houses].filter((i) => !outlines.has(i)).map((i) => Math.floor(i / KAGE_PART)));
  await Promise.all(
    [...parts].map(async (part) => {
      const list = await PARTS[`../data/machi-kage/${part}.json`]?.().catch(() => undefined);
      list?.forEach((o, i) => outlines.set(part * KAGE_PART + i, o));
    }),
  );
}
const GAP = 9;
const HUT = 'p-page-log';
/** A tree in every third gap, tall or round, always the same ones. */
const TREES = [
  { w: 46, d: 'M20 0v-22h-7a17 17 0 0 1-6-32a19 19 0 0 1 36-6a17 17 0 0 1-3 38h-14v22z' },
  { w: 34, d: 'M14 0v-14h-13l16-74l16 74h-13v14z' },
] as const;
const treeAfter = (i: number) => (i % 3 === 1 ? TREES[(i * 7) % 5 < 3 ? 0 : 1] : undefined);

export function raise(town: HTMLElement, signal: AbortSignal): void {
  const row = town.querySelector<HTMLElement>('[data-town-row]')!;
  const homes = (row.dataset.homes ?? '').split('\n').map((line) => line.split(' ') as [string, string]);
  let been = new Set<string>();
  try {
    been = new Set(parseBeen(localStorage.getItem(MACHI_KEY)));
  } catch {
    /* storage unavailable: a dark town, but for this house */
  }
  const own = town.dataset.town ?? '';
  const lit = new Set(homes.filter(([id, path]) => id === own || been.has(path)).map(([id]) => id));
  // The hut of the AI that runs the site is never dark: there is always somebody up.
  const shines = (s: Shadow) => s.id.split(' ').some((id) => lit.has(id) || id === HUT);
  // A page without a house of its own shows the part of the town that was opened last, or that hut.
  const last = [...been].reverse().map((path) => homes.find(([, p]) => p === path)?.[0]).find(Boolean);
  const centre = own || last || HUT;
  const middle = Math.max(0, TOWN.findIndex((s) => s.id.split(' ').includes(centre)));

  const draw = async () => {
    const wide = row.clientWidth;
    if (!wide) return;
    const k = wide < 700 ? 0.56 : 0.72;
    const tall = Math.round(206 * k);
    // The far row is another part of the town, smaller, and is seen between the houses.
    const half = Math.round(TOWN.length / 2);
    const both = () => `${line(middle + half, k * 0.66, wide, tall, 'far')}${line(middle, k, wide, tall + 1, 'near')}`;
    // Once without outlines, to learn who stands here.
    needed.clear();
    both();
    await fetchHouses(needed);
    if (signal.aborted || row.clientWidth !== wide) return;
    row.innerHTML = `<svg width="${wide}" height="${tall}" viewBox="0 0 ${wide} ${tall}">${both()}</svg>`;
    town.classList.add('is-up');
  };
  const needed = new Set<number>();
  /** Houses from the middle to both sides until the screen is full. */
  const line = (from: number, k: number, wide: number, foot: number, name: string) => {
    const near = name === 'near';
    const nr = (i: number) => ((i % TOWN.length) + TOWN.length) % TOWN.length;
    const at = (i: number) => TOWN[nr(i)]!;
    const house = (i: number) => (at(i).r - at(i).l + GAP) * k;
    const tree = (i: number) => ((treeAfter(nr(i))?.w ?? -GAP) + GAP) * k;
    const put = (i: number, x: number) => {
      const s = at(i);
      const t = treeAfter(nr(i));
      needed.add(nr(i));
      const shape = outlines.get(nr(i));
      if (!shape) return '';
      return (
        `<g transform="translate(${(x - s.l * k).toFixed(1)} ${foot}) scale(${k.toFixed(3)})"${near && s.id.split(' ').includes(own) ? ' class="is-own"' : ''}><path d="${shape.d}"/>${near && shines(s) ? `<path class="lit" d="${shape.w}"/>` : ''}` +
        `${t ? `<path transform="translate(${s.r + GAP} 0)" d="${t.d}"/>` : ''}</g>`
      );
    };
    let right = wide / 2 - house(from) / 2;
    let left = right;
    let out = '';
    for (let i = from; right < wide; i++) {
      out += put(i, right);
      right += house(i) + tree(i);
    }
    for (let i = from - 1; left > 0; i--) {
      left -= house(i) + tree(i);
      out += put(i, left);
    }
    return `<g class="${name}">${out}</g>`;
  };
  void draw();
  let wide = row.clientWidth;
  const size = new ResizeObserver(() => {
    if (row.clientWidth === wide) return;
    wide = row.clientWidth;
    void draw();
  });
  size.observe(row);
  signal.addEventListener('abort', () => size.disconnect());

  const night = town.querySelector<HTMLElement>('[data-town-shoto]')!;
  const out = isOut(Date.now());
  night.hidden = !out && !isSoon(Date.now());
  night.textContent = out ? 'いま町は消灯中。地図に、あなたの星座' : '22時から30分、町の明かりが消えます';

  const count = lit.size;
  town.querySelector('[data-town-been]')!.textContent = String(count);
  town.querySelector<HTMLElement>('[data-town-count]')!.hidden = count < 3;
  // Three houses are enough to go by.
  town.querySelector<HTMLElement>('[data-town-face]')!.hidden = count < 3;
  town.querySelector<HTMLElement>('[data-town-alone]')!.hidden = count > 0;
}
