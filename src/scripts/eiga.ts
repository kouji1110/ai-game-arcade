import { nextShowing, onScreen, wallClock } from '../lib/eiga-now';
import { setCaption } from '../lib/film/caption';
import { ageAt, captionAt, clock, rand, shotAt, type Film } from '../lib/film/engine';
import { LOAD } from '../lib/film/load';
import { makeProjector } from '../lib/film/print';

interface Showing {
  slug: string;
  title: string;
  say: string;
  secs: number;
  href: string;
  still: string;
  /** Of each scene, the version of its finished picture ('' where there is none: the cards). */
  scenes: readonly string[];
}

/** Frames a second on this screen: it plays by itself, so it takes less from the machine than a film somebody chose. */
const FPS = 20;
/** The last seconds of a film, in which the row claps. */
const CLAP = 5;
/** Somebody comes in late and has to pass before the others. */
const LATE = [17, 26] as const;

/** 「映画」 (/eiga/): what the clock says is on, drawn while the screen is in sight; the row before it; the times under it. */
export function openCinema(house: HTMLElement, signal: AbortSignal): void {
  const films = JSON.parse(house.dataset.eiga!) as Showing[];
  const lengths = films.map((f) => f.secs);
  const $ = <T extends HTMLElement>(name: string) => house.querySelector<T>(`[data-eiga-${name}]`)!;
  const canvas = $<HTMLCanvasElement>('canvas');
  const ctx = canvas.getContext('2d');
  const [age, words, wait, time, title, say, first, list] = ['age', 'words', 'wait', 'time', 'title', 'say', 'first', 'list'].map((n) => $(n));
  const here = [...house.querySelectorAll<HTMLAnchorElement>('[data-eiga-here]')];
  const seats = [...house.querySelectorAll<SVGGElement>('[data-seat]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The printing asks for the GPU, and here nobody has pressed anything: only a mouse has it by itself (as in live-gl.ts). A finger
  // gets the finished pictures of the scenes, which drift a little.
  const moving = !calm && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  // `?at=` shows the house at another moment, for trying it out.
  const asked = Date.parse(new URLSearchParams(location.search).get('at') ?? '');
  const shift = Number.isNaN(asked) ? 0 : asked - Date.now();
  const now = () => (Date.now() + shift) / 1000;

  let film: Film | undefined;
  let projector: ReturnType<typeof makeProjector> | undefined;
  /** Each film has its press; it is put away when the next film comes. */
  let press = new AbortController();
  signal.addEventListener('abort', () => press.abort());
  let turn = -1;
  let running: boolean | undefined;
  let shotOn = '';
  let seen = false;
  let frame = 0;
  /** 「絵を止める」: the picture stands and the row sits still; only the times go on. */
  let halted = false;
  let drawn = 0;

  const row = (start: number) => {
    // Five to nine of them come to a film; nobody stands for a visitor of the site.
    for (const [i, s] of seats.entries()) s.classList.toggle('is-away', rand(start / 240 + i * 7.3) < 0.28);
  };
  /** A new film, or its end: everything that does not change with every picture. */
  const announce = (sec: number) => {
    const on = onScreen(sec, lengths);
    if (on.start === turn && on.running === running) return;
    if (on.start !== turn) {
      film = undefined;
      shotOn = '';
      const { slug } = films[on.index]!;
      if (saving) {
        const img = new Image();
        img.onload = () => ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        img.src = films[on.index]!.still;
      } else {
        void LOAD[slug]?.().then((f) => {
          if (signal.aborted || slug !== films[onScreen(now(), lengths).index]!.slug) return;
          film = f;
          press.abort();
          press = new AbortController();
          projector = makeProjector(f, press.signal);
          drawn = 0;
          if (running) house.classList.add('is-open');
          if (seen) paint(now());
        }, () => undefined);
      }
    }
    turn = on.start;
    running = on.running;
    const f = films[on.running ? on.index : on.next.index]!;
    title.textContent = f.title;
    say.textContent = f.say;
    time.textContent = on.running ? `いま上映中・${wallClock(on.start)}から` : `次は${wallClock(on.next.start)}から`;
    for (const a of here) a.href = f.href;
    here.at(-1)!.textContent = on.running ? 'いまの場面から見る' : '待たずに見る';
    first.hidden = !on.running;
    // 「はじめから」 plays from the start at once (`#t=0`, read by the film's page).
    first.setAttribute('href', `${f.href}#t=0`);
    house.classList.toggle('is-open', on.running && (saving || !!film));
    house.classList.toggle('is-light', !on.running);
    wait.hidden = on.running;
    if (!on.running) wait.replaceChildren(Object.assign(document.createElement('span'), { textContent: `次は${wallClock(on.next.start)}` }), Object.assign(document.createElement('strong'), { textContent: f.title }));
    row(on.running ? on.start : on.next.start);
    // The board: the soonest first. Not while somebody is on it with the keyboard.
    const items = [...list.querySelectorAll<HTMLElement>('[data-film]')].map((li) => {
      const i = Number(li.dataset.film);
      const isOn = on.running && i === on.index;
      const next = nextShowing(i, sec, films.length);
      const label = li.querySelector<HTMLElement>('[data-next]')!;
      label.hidden = false;
      label.textContent = isOn ? '上映中' : wallClock(next);
      li.classList.toggle('is-on', isOn);
      return { li, at: isOn ? 0 : next };
    });
    if (!list.contains(document.activeElement)) list.prepend(...items.toSorted((a, b) => a.at - b.at).map((x) => x.li));
  };

  let slide: HTMLImageElement | undefined;
  /** The finished picture of a scene; `k` 0–1 is how far the scene has run. */
  const picture = (index: number, k: number) => {
    const f = films[onScreen(now(), lengths).index]!;
    const id = film!.shots[index]!.id;
    const src = f.scenes[index] ? `/_img/640/films/scenes/${f.slug}/${id}.jpg.avif?v=${f.scenes[index]}` : f.still;
    if (slide?.dataset.src !== src) {
      slide = new Image();
      slide.dataset.src = src;
      slide.src = src;
    }
    if (!slide.complete || !slide.naturalWidth || !ctx) return;
    const { width, height } = canvas;
    const z = calm ? 1 : 1 + 0.08 * k;
    ctx.drawImage(slide, (width - width * z) / 2, (height - height * z) / 2, width * z, height * z);
  };

  const paint = (sec: number) => {
    const on = onScreen(sec, lengths);
    house.classList.toggle('is-clap', on.running && !calm && on.at > lengths[on.index]! - CLAP);
    house.classList.toggle('is-late', !calm && on.at > LATE[0] && on.at < LATE[1] && rand(on.start / 240 + 0.4) < 0.7);
    if (!film || !ctx || !on.running) {
      age.hidden = true;
      if (shotOn !== 'pause') setCaption(words, on.running ? '' : '客が入れかわっています');
      shotOn = 'pause';
      return;
    }
    const { index, local } = shotAt(film, on.at);
    const shot = film.shots[index]!;
    // Whoever wants nothing to move gets one still for each scene.
    if (moving) projector?.show(ctx, on.at);
    else picture(index, local / shot.dur);
    const a = ageAt(film, on.at);
    age.hidden = a === undefined;
    if (a !== undefined) age.textContent = `${a}歳`;
    if (shotOn !== shot.id) {
      shotOn = shot.id;
      setCaption(words, shot.caption || (shot.age === undefined ? film.title : ''));
    }
    words.style.opacity = calm ? '1' : String(shot.age === undefined ? 1 : captionAt(shot, local));
  };

  const step = (t: number) => {
    frame = requestAnimationFrame(step);
    if (t - drawn < 1000 / FPS - 4) return;
    drawn = t;
    paint(now());
  };
  const roll = () => {
    cancelAnimationFrame(frame);
    if (seen && !document.hidden && !calm && !halted) frame = requestAnimationFrame(step);
  };
  const look = new IntersectionObserver(([e]) => {
    seen = e!.isIntersecting;
    roll();
    if (seen) paint(now());
  });
  const fit = () => {
    const w = Math.min(1100, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)));
    if (w < 10 || w === canvas.width) return;
    canvas.width = w;
    canvas.height = Math.round((w * 9) / 16);
    shotOn = '';
    paint(now());
  };

  // Pressed: the film's own page goes on from this very second (the reading of `#t=` is there).
  for (const a of here) {
    a.addEventListener('click', () => {
      const on = onScreen(now(), lengths);
      const f = films[on.index]!;
      if (on.running) a.href = `${f.href}#t=${Math.floor(on.at)}`;
      else a.href = `${films[on.next.index]!.href}#t=0`; // 「待たずに見る」 plays from the start
    }, { capture: true });
  }
  const halt = $<HTMLButtonElement>('halt');
  halt.hidden = calm;
  halt.addEventListener('click', () => {
    halted = !halted;
    halt.textContent = halted ? '絵を動かす' : '絵を止める';
    house.classList.toggle('is-halted', halted);
    roll();
  }, { signal });
  announce(now());
  house.classList.add('is-known');
  const size = new ResizeObserver(fit);
  size.observe(canvas);
  look.observe(canvas);
  const tick = setInterval(() => {
    if (document.hidden) return;
    const sec = now();
    announce(sec);
    if (calm && seen) paint(sec);
    const on = onScreen(sec, lengths);
    if (!on.running) time.dataset.left = '';
    if (!on.running) wait.dataset.left = `あと${Math.ceil(on.next.start - sec)}秒`;
    else if (seen) time.dataset.left = `残り${clock(lengths[on.index]! - on.at)}`;
  }, 500);
  document.addEventListener('visibilitychange', () => {
    announce(now());
    roll();
  }, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    clearInterval(tick);
    look.disconnect();
    size.disconnect();
  });
}
