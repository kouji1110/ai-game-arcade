import { clock, phrases, type Note } from './engine';
import { FilmSound } from './sound';
import type { AirPlan } from './ambience';
import { FILM_KEY, filmPlace, parseFilmMemory, type FilmMemory } from './memory';

/** The controls shared by every film page: play, seek, mute, full screen. The page draws the frames. */
export interface PlayerOptions {
  length: number;
  notes: readonly Note[];
  /** The air of the places, if the film has any. */
  air?: AirPlan;
  /** Draws the film at `t`; before the first play `started` is false and a still is wanted. */
  paint: (t: number, started: boolean, canvas: HTMLCanvasElement) => void;
  /** Playing began or stopped at `t`. */
  onChange?: (playing: boolean, t: number) => void;
  /** The name the place is remembered under. */
  id: string;
  signal: AbortSignal;
}

export function mountPlayer(stage: HTMLElement, { length, notes, air, paint: draw, onChange, id, signal }: PlayerOptions) {
  const $ = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-film-${name}]`)!;
  const canvas = $<HTMLCanvasElement>('canvas');
  const startBtn = $('start');
  const play = $('play');
  const seek = $<HTMLInputElement>('seek');
  const time = $('clock');
  const mute = $('mute');
  const full = $('full');
  const sound = new FilmSound({ notes, air });
  let t = 0;
  let started = false;
  let playing = false;
  const memory = () => {
    try {
      return parseFilmMemory(localStorage.getItem(FILM_KEY));
    } catch {
      return parseFilmMemory(null);
    }
  };
  const remember = (change: Partial<FilmMemory>) => {
    try {
      localStorage.setItem(FILM_KEY, JSON.stringify({ ...memory(), ...change }));
    } catch {
      // Private windows: the film still plays, it only forgets.
    }
  };
  const rememberPlace = () => {
    if (started) remember({ at: { ...memory().at, [id]: filmPlace(t, length) } });
  };
  let muted = memory().muted;
  let frame = 0;
  let before = 0;

  const paint = () => {
    draw(t, started, canvas);
    seek.value = String(t);
    seek.setAttribute('aria-valuetext', clock(t));
    time.textContent = `${clock(t)} / ${clock(length)}`;
  };
  const step = (now: number) => {
    const dt = Math.min(0.1, (now - before) / 1000);
    before = now;
    const next = Math.min(length, t + dt);
    sound.play(t, next);
    t = next;
    paint();
    if (t >= length) stop();
    else if (playing) frame = requestAnimationFrame(step);
  };
  const stop = () => {
    playing = false;
    cancelAnimationFrame(frame);
    if (t < length) sound.pause();
    else sound.hush();
    play.textContent = t >= length ? 'もう一度見る' : '再生';
    rememberPlace();
    onChange?.(false, t);
  };
  const go = () => {
    if (playing) return;
    if (t >= length) t = 0;
    started = true;
    playing = true;
    startBtn.hidden = true;
    play.textContent = '止める';
    sound.start(muted);
    before = performance.now();
    frame = requestAnimationFrame(step);
    onChange?.(true, t);
  };
  const jump = (to: number) => {
    t = Math.min(length, Math.max(0, to));
    started = true;
    startBtn.hidden = true;
    if (!playing) {
      play.textContent = t >= length ? 'もう一度見る' : '再生';
      onChange?.(false, t);
    }
    paint();
  };
  const fit = () => {
    const box = stage.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    paint();
  };

  startBtn.addEventListener('click', () => {
    go();
    play.focus({ preventScroll: true });
  });
  play.addEventListener('click', () => (playing ? stop() : go()));
  canvas.addEventListener('click', () => (playing ? stop() : go()));
  seek.addEventListener('input', () => jump(Number(seek.value)));
  const showMute = () => {
    mute.setAttribute('aria-pressed', String(muted));
    mute.textContent = muted ? '音を出す' : '音を消す';
  };
  mute.addEventListener('click', () => {
    muted = !muted;
    sound.mute(muted);
    showMute();
    remember({ muted });
  });
  showMute();
  // Space stops and starts the film wherever the focus is, unless it is on something that uses Space.
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== ' ' || !started || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as Element | null)?.closest('button, a, input, summary, textarea, select')) return;
      e.preventDefault();
      if (playing) stop();
      else go();
    },
    { signal },
  );
  if (document.fullscreenEnabled) {
    full.hidden = false;
    full.addEventListener('click', () => void stage.requestFullscreen().then(go, () => undefined));
    // Only seen in full screen, where the bar under the film is out of sight.
    const close = Object.assign(document.createElement('button'), { type: 'button', className: 'film-close', textContent: 'とじる' });
    close.addEventListener('click', () => void document.exitFullscreen());
    stage.append(close);
  }
  document.addEventListener('visibilitychange', () => document.hidden && playing && stop(), { signal });
  const watch = new ResizeObserver(fit);
  watch.observe(stage);
  signal.addEventListener('abort', () => {
    stop();
    watch.disconnect();
    sound.close();
  });
  const place = memory().at[id] ?? 0;
  if (place > 0 && place < length) {
    t = place;
    const label = startBtn.querySelector('.btn');
    const note = startBtn.querySelector('.film-length');
    if (label) label.textContent = '続きから見る';
    if (note) note.textContent = `${clock(place)}から${muted ? '' : '・音が出ます'}`;
  } else if (muted) {
    const note = startBtn.querySelector('.film-length');
    if (note) note.textContent = clock(length);
  }
  fit();
  /** Before the first play: begin from here instead, with these words on the button. */
  const cue = (to: number, words: string) => {
    if (started) return;
    t = Math.min(length, Math.max(0, to));
    const label = startBtn.querySelector('.btn');
    const note = startBtn.querySelector('.film-length');
    if (label) label.textContent = words;
    if (note) note.textContent = `${clock(t)}から${muted ? '' : '・音が出ます'}`;
    paint();
  };
  return { go, jump, cue, repaint: paint };
}

/** Puts a caption on the screen so that lines only turn between phrases. */
export function setCaption(el: HTMLElement, text: string): void {
  el.replaceChildren(...text.split('\n').flatMap((line, i) => [
    ...(i ? [document.createElement('br')] : []),
    ...phrases(line).map((p) => Object.assign(document.createElement('span'), { className: 'film-phrase', textContent: p })),
  ]));
}
