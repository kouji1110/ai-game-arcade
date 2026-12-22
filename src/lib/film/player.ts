import { clock, phrases, type Note } from './engine';
import { FilmSound } from './sound';

/** The controls shared by every film page: play, seek, mute, full screen. The page draws the frames. */
export interface PlayerOptions {
  length: number;
  notes: readonly Note[];
  /** Draws the film at `t`; before the first play `started` is false and a still is wanted. */
  paint: (t: number, started: boolean, canvas: HTMLCanvasElement) => void;
  /** Playing began or stopped at `t`. */
  onChange?: (playing: boolean, t: number) => void;
  signal: AbortSignal;
}

export function mountPlayer(stage: HTMLElement, { length, notes, paint: draw, onChange, signal }: PlayerOptions) {
  const $ = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-film-${name}]`)!;
  const canvas = $<HTMLCanvasElement>('canvas');
  const startBtn = $('start');
  const play = $('play');
  const seek = $<HTMLInputElement>('seek');
  const time = $('clock');
  const mute = $('mute');
  const full = $('full');
  const sound = new FilmSound({ notes });
  let t = 0;
  let started = false;
  let playing = false;
  let muted = false;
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
    play.textContent = t >= length ? 'もう一度見る' : '再生';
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
  mute.addEventListener('click', () => {
    muted = !muted;
    sound.mute(muted);
    mute.setAttribute('aria-pressed', String(muted));
    mute.textContent = muted ? '音を出す' : '音を消す';
  });
  if (document.fullscreenEnabled) {
    full.hidden = false;
    full.addEventListener('click', () => void stage.requestFullscreen().then(go, () => undefined));
  }
  document.addEventListener('visibilitychange', () => document.hidden && playing && stop(), { signal });
  const watch = new ResizeObserver(fit);
  watch.observe(stage);
  signal.addEventListener('abort', () => {
    stop();
    watch.disconnect();
    sound.close();
  });
  fit();
  return { go, jump, repaint: paint };
}

/** Puts a caption on the screen so that lines only turn between phrases. */
export function setCaption(el: HTMLElement, text: string): void {
  el.replaceChildren(...text.split('\n').flatMap((line, i) => [
    ...(i ? [document.createElement('br')] : []),
    ...phrases(line).map((p) => Object.assign(document.createElement('span'), { className: 'film-phrase', textContent: p })),
  ]));
}
