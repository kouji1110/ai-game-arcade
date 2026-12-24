/** Where the two marks of 町の地図 may stand at the window's edge: never over the name of a house (hud.ts). */
export interface Rect { left: number; right: number; top: number; bottom: number }
export interface Spot { x: number; dy: number }

/** The name plates, measured once against the map and kept: nothing is read from them while the page scrolls. */
export function openPlates(map: HTMLElement, signal: AbortSignal) {
  let kept: Rect[] | null = null;
  let version = 0;
  const stale = () => { kept = null; version++; };
  const resized = new ResizeObserver(stale);
  resized.observe(map);
  // 「文字を大きく」 changes the names, not the size of the map.
  const larger = new MutationObserver(stale);
  larger.observe(document.documentElement, { attributes: true, attributeFilter: ['data-text'] });
  void document.fonts.ready.then(stale);
  signal.addEventListener('abort', () => { resized.disconnect(); larger.disconnect(); });
  return {
    stale,
    version: () => version,
    /** In the window as it is now; `box` is the map's. */
    rects(box: DOMRect): Rect[] {
      kept ??= [...map.querySelectorAll<HTMLElement>('[data-place]:not(.is-off) .machi-name, .machi-tile h2')].map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top };
      });
      return kept.map((r) => ({ left: r.left + box.left, right: r.right + box.left, top: r.top + box.top, bottom: r.bottom + box.top }));
    },
  };
}

/** The point under (or over) a mark, and air round it. */
const POINT = 7;
const GAP = 5;
/** A new place has to be this much better than the one it has: otherwise it stays. */
const STAY = 70;

/**
 * Along the edge to the clear place nearest to `x`; where a whole row is names, a little inwards from the edge
 * (up from the foot, down from the head).
 */
export function placeMark(
  { x, base, up, size, width }: { x: number; base: number; up: boolean; size: number; width: number },
  taken: readonly Rect[],
  was?: Spot,
): Spot {
  const [min, max] = [10, width - size - 10];
  const want = Math.min(max, Math.max(min, x));
  const blocked = (dy: number) => {
    const from = base + dy - (up ? POINT : 0) - GAP;
    const to = base + dy + size + (up ? 0 : POINT) + GAP;
    return taken.filter((r) => r.bottom > from && r.top < to).map((r) => [r.left - size - GAP, r.right + GAP] as const);
  };
  const clear = (at: number, over: ReturnType<typeof blocked>) => at >= min && at <= max && over.every(([l, r]) => at <= l || at >= r);
  const cost = (s: Spot) => Math.abs(s.x - want) + 2 * Math.abs(s.dy);
  let best: Spot | undefined;
  for (let far = 0; far <= 168; far += 12) {
    const dy = up ? far : -far;
    if (best && 2 * far >= cost(best)) break;
    const over = blocked(dy);
    for (const at of [want, ...over.flat()]) {
      if (clear(at, over) && (!best || cost({ x: at, dy }) < cost(best))) best = { x: at, dy };
    }
  }
  if (was && clear(was.x, blocked(was.dy)) && (!best || cost(was) <= cost(best) + STAY)) return was;
  return best ?? { x: want, dy: 0 };
}
