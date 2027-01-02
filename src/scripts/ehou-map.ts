import { BITES, type Home, type Stop } from '../lib/ehou';
import { LYING, UPRIGHT, ehouMap, spotOn, type MapParts } from '../lib/ehou-map';
import { FILLINGS } from './ehou-fillings';

const url = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** The map under the picture of /tools/ehou/, shown once somebody has gone all the way. `back` takes them to one of the bites again. */
export function createEhouMap(root: HTMLElement, parts: Pick<MapParts, 'land' | 'deg' | 'year' | 'way'>, back: (bite: number) => void, signal: AbortSignal) {
  const sheet = root.querySelector<HTMLElement>('[data-map-sheet]')!;
  const told = root.querySelector<HTMLElement>('[data-map-told]')!;
  const wide = matchMedia('(min-width: 1100px)');
  let shown: { home: Home; course: readonly Stop[] } | undefined;
  const drawn = (size: typeof UPRIGHT) => ehouMap({ ...parts, ...shown!, fillings: FILLINGS }, size);

  const draw = () => {
    if (!shown) return;
    const size = wide.matches ? LYING : UPRIGHT;
    const img = Object.assign(new Image(size.width, size.height), {
      src: url(drawn(size)),
      alt: `${shown.home.name}から${parts.way}へまっすぐ進んで、もどるまでの道`,
    });
    const step = 360 / BITES;
    sheet.replaceChildren(img, ...shown.course.flatMap(({ spot }, i) => {
      if (!spot) return [];
      const [x, y] = spotOn(size, { on: (i + 1) * step, by: 0 });
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `${spot.name}をもう一度見る`);
      b.style.cssText = `left:${(x / size.width) * 100}%;top:${(y / size.height) * 100}%;width:${size.lying ? 7.6 : 100}%;height:${size.lying ? 32 : 7}%`;
      b.addEventListener('click', () => back(i + 1), { signal });
      return [b];
    }));
  };
  wide.addEventListener('change', draw, { signal });

  root.querySelector('[data-map-keep]')!.addEventListener('click', async () => {
    if (!shown) return;
    const img = Object.assign(new Image(), { src: url(drawn(UPRIGHT)) });
    await img.decode().catch(() => undefined);
    const c = Object.assign(document.createElement('canvas'), { width: UPRIGHT.width, height: UPRIGHT.height });
    c.getContext('2d')!.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
    if (!blob) return void (told.textContent = 'うまく作れませんでした。もう一度押してください。');
    const href = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href, download: `ehou-${parts.year}.png` }).click();
    window.setTimeout(() => URL.revokeObjectURL(href), 60_000);
    told.textContent = '保存しました。';
  }, { signal });

  return {
    show(home: Home, course: readonly Stop[]) {
      if (shown?.home === home) return;
      shown = { home, course };
      told.textContent = '';
      draw();
      root.hidden = false;
    },
    hide() {
      shown = undefined;
      root.hidden = true;
    },
    go(calm: boolean) {
      root.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
      root.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
    },
  };
}
