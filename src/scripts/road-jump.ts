import { AFTER, AIR, KEPT_KEY, STUCK, TOWN, TURN, height, isEve, judge, parseKept, peopleOut, skyWords, verdict, type Jump } from '../lib/toshikoshi';

/** How far off the ground the walker and the town are, and whether its legs are in the snow. */
export interface Pose {
  up: number;
  town: number;
  /** Seconds since the year turned, while there are fireworks. */
  fire: number;
  stuck: number;
  /** Seconds since the town left the ground, while its people stand along the road; null when nobody is there. */
  since: number | null;
}
interface Options {
  signal: AbortSignal;
  now: () => number;
  /** Draws again where nothing moves by itself (reduced motion). */
  redraw: () => void;
  /** One picture of the road, with the walker in the air. */
  picture: (w: number, h: number) => HTMLCanvasElement | null;
  /** The year has turned: what is written on the road follows. */
  turned: () => void;
}
const kept = (): Jump | null => {
  try {
    return parseKept(localStorage.getItem(KEPT_KEY));
  } catch {
    return null;
  }
};
/** The clock in the sky and the jump of 31 December, and what is left of it in the week after. */
export function hangYear(box: HTMLElement, { signal, now, redraw, picture, turned }: Options): () => Pose {
  const sky = box.querySelector<HTMLElement>('[data-year]')!;
  const q = <T extends HTMLElement>(name: string) => sky.querySelector<T>(`[data-year-${name}]`)!;
  const [small, big, say, jump, keep] = [q('small'), q('big'), q('say'), q<HTMLButtonElement>('jump'), q<HTMLButtonElement>('keep')];
  let from = -Infinity;
  let mine = kept();
  const how = say.textContent ?? '';
  const put = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  const showKept = () => {
    keep.hidden = !mine;
    if (mine) put(say, verdict(mine));
  };
  const after = (ms: number, fn: () => void) => {
    const t = setTimeout(fn, ms);
    signal.addEventListener('abort', () => clearTimeout(t));
  };

  if (!isEve(now())) {
    if (mine && now() > TURN) {
      sky.hidden = false;
      sky.classList.add('is-kept');
      jump.hidden = true;
      small.hidden = big.hidden = true;
      showKept();
    }
  } else {
    sky.hidden = false;
    let told = now() >= TURN;
    const tick = () => {
      const t = now();
      const words = skyWords(t);
      put(small, words.small);
      put(big, words.big);
      sky.classList.toggle('is-near', TURN - t <= 10_000);
      document.documentElement.toggleAttribute('data-busy', t > TURN - 120_000 && t < TURN + AFTER);
      if (t >= TURN && !told) {
        told = true;
        redraw();
        after(1000, redraw);
        // Somebody in the air hears it on landing.
        if (t - from > AIR) put(say, 'いま、町ごと跳びました。');
        jump.hidden = true;
        after(2500, turned);
      }
      // What the last try came to makes room for how it is done, and for the last ten seconds.
      if (t < TURN && t - from > AIR + 7000) put(say, how);
      if (t < TURN + AFTER) after(1000 - (t % 1000) + 5, tick);
    };
    tick();
    jump.addEventListener('click', () => {
      const t = now();
      if (t - from < AIR + STUCK || t >= TURN) return;
      from = t;
      jump.disabled = true;
      put(say, '');
      redraw();
      after(AIR, () => {
        const done = judge(from);
        put(say, verdict(done));
        redraw();
        if (done.over !== TURN) return;
        mine = done;
        try {
          localStorage.setItem(KEPT_KEY, JSON.stringify(done));
        } catch {
          /* it is told once */
        }
        showKept();
      });
      after(AIR + STUCK, () => {
        jump.disabled = false;
        redraw();
      });
    });
  }

  keep.addEventListener('click', async () => {
    const art = mine && picture(1080, 1080);
    const c = art?.getContext('2d');
    if (!art || !c || !mine) return;
    const font = getComputedStyle(big).fontFamily;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#ffffff';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = `800 74px ${font}`;
    ['2027年になった瞬間、', 'わたしは地球に', 'いませんでした。'].forEach((line, i) => c.fillText(line, 64, 136 + i * 92));
    c.fillStyle = '#1d1b22';
    c.font = `700 36px ${font}`;
    c.fillText(`${mine.before}秒前に跳んで、${mine.after}秒後に着地`, 64, 982);
    c.fillText('となり町  ai.degucha.com', 64, 1032);
    const blob = await new Promise<Blob | null>((ok) => art.toBlob(ok, 'image/png'));
    if (!blob) return;
    put(keep, '写真ができました');
    after(4000, () => put(keep, '写真を残す'));
    const file = new File([blob], '2027-chikyu-ni-inakatta.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch(() => undefined);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  });

  return () => {
    const t = now();
    const own = height(t, from);
    const town = height(t, TOWN.from, TOWN.long);
    return { up: Math.max(own, town), town, fire: t >= TURN && t < TURN + AFTER ? (t - TURN) / 1000 : 0, since: peopleOut(t) ? (t - TOWN.from) / 1000 : null, stuck: t - from > AIR && t - from < AIR + STUCK ? 1 : 0 };
  };
}
