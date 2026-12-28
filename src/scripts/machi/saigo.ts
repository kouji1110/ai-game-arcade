import { dayOf, lastOf, numberAt, toMidnight, waitWords, wordsAtZero } from '../../lib/saigo';
import { keepAwake } from '../awake';
import { ownNumbers } from './saigo-uchi';

/** さいごの1分: the clock of the page. The pictures are in the list below the stage; each second its picture is copied up. */
export function openMinute(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-sg]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-sg-${name}]`)!;
  const wall = $('wall');
  const art = $<SVGSVGElement>('art');
  const link = $<HTMLAnchorElement>('link');
  const stopButton = $<HTMLButtonElement>('stop');
  const soundButton = $<HTMLButtonElement>('sound');
  const tiles = new Map([...root.querySelectorAll<HTMLAnchorElement>('[data-sg-second]')].map((a) => [Number(a.dataset.sgSecond), a]));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ?at=2026-12-31T23:58:50 shows the page at another moment, ?n=42 one number standing still.
  const asked = new URLSearchParams(location.search);
  const moved = asked.has('at') ? Date.parse(`${asked.get('at')}+09:00`) - Date.now() : 0;
  const now = () => Date.now() + (Number.isFinite(moved) ? moved : 0);
  const fixed = asked.has('n') ? Number(asked.get('n')) : NaN;

  type Mode = 'intro' | 'rehearsal' | 'real' | 'end';
  let mode: Mode = 'intro';
  /** When a rehearsal comes to 0; while it is stopped, how much is left. */
  let ends = 0;
  let held: number | null = null;
  let shown = -1;
  let timer = 0;
  let seen = true;

  /* ---------- the sound: a wooden block each second, a bell at 0 ---------- */
  let audio: AudioContext | undefined;
  let sounding = false;
  const strike = (freq: number, length: number, loud: number, type: OscillatorType = 'sine') => {
    if (!audio || !sounding) return;
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(loud, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  };
  const tick = (n: number) => {
    if (n === 0) [[131, 6, 0.3], [262, 4, 0.12], [359, 3, 0.09], [524, 2, 0.05]].forEach(([f, l, v]) => strike(f!, l!, v!));
    else {
      strike(n <= 10 ? 1040 : 780, 0.09, 0.22, 'triangle');
      if (n <= 10) strike(520, 0.16, 0.16, 'triangle');
    }
  };

  /* ---------- the wall ---------- */
  const show = (n: number) => {
    if (n === shown) return;
    shown = n;
    const tile = tiles.get(n);
    const own = uchi.at(n, mode === 'intro');
    const from = (tile ?? $('zero')).querySelector('svg')!;
    art.innerHTML = own?.art ?? from.innerHTML;
    wall.style.background = own?.wall ?? tile?.dataset.wall ?? $('zero').dataset.wall ?? '';
    art.classList.remove('is-in');
    void art.getBoundingClientRect();
    art.classList.add('is-in');
    if (own && mode !== 'intro') uchi.found(own);
    $('from').hidden = !!own;
    if (own) $('say').textContent = own.say;
    if (!tile || own) return;
    $('say').textContent = tile.dataset.say ?? '';
    link.textContent = `「${tile.dataset.title}」`;
    link.href = tile.href;
    link.toggleAttribute('data-astro-reload', tile.hasAttribute('data-astro-reload'));
  };
  /** The work is named only while the count stands still: nobody can press a line that is gone in a second. */
  const tellFrom = () => $('from').classList.toggle('is-on', held !== null);
  const turnTo = (next: Mode) => {
    if (mode === 'intro' || mode === 'end') uchi.forget();
    mode = next;
    $('intro').hidden = next !== 'intro';
    $('run').hidden = next !== 'rehearsal' && next !== 'real';
    $('end').hidden = next !== 'end';
    stopButton.hidden = next === 'real';
    tellFrom();
    awake.check();
  };
  const finish = (real: boolean) => {
    show(0);
    tick(0);
    // A moment past midnight, so that the date is the new one.
    const words = wordsAtZero(now() + (real ? 500 : 0), real);
    $('big').textContent = real ? words.big : uchi.askAtZero() || words.big;
    $('small').textContent = uchi.atZero() || words.small;
    if (uchi.fromFriend) $('send').textContent = 'うちの数字で送りかえす';
    const inside = $('run').contains(document.activeElement);
    turnTo('end');
    if (inside) $('big').focus({ preventScroll: true });
  };
  const wait = () => {
    const last = lastOf(now());
    $('when').textContent = dayOf(now()).m === 12 ? `${last}のさいごの1分まで` : 'ほんとうの1分は、毎晩23時59分。それまで';
    $('wait').textContent = waitWords(now());
  };

  const beat = () => {
    clearTimeout(timer);
    if (signal.aborted) return;
    const left = toMidnight(now());
    let next = 1000 - (now() % 1000);
    if (mode === 'real' && left > 60_000) finish(true);
    else if (left <= 60_000) {
      if (mode !== 'real') {
        held = null;
        turnTo('real');
        $('note').textContent = `${lastOf(now())}の、ほんとうのさいごの1分です。`;
      }
      const n = numberAt(left);
      if (n !== shown) tick(n);
      show(n);
      next = left % 1000 || 1000;
    } else if (mode === 'rehearsal' && held === null) {
      const rest = ends - performance.now();
      const n = numberAt(rest);
      if (n === 0) finish(false);
      else {
        if (n !== shown) tick(n);
        show(n);
        next = rest % 1000 || 1000;
      }
    } else if (mode === 'intro') {
      wait();
      // Every minute has sixty seconds: until somebody presses, the wall counts the one that is passing.
      if (!still && seen) show(60 - (Math.floor(now() / 1000) % 60));
    }
    timer = window.setTimeout(beat, next + 4);
  };

  const uchi = ownNumbers(root, signal, () => { shown = -1; if (mode === 'intro') beat(); }, () => {
    start();
    wall.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  });
  const awake = keepAwake(() => (mode === 'rehearsal' && held === null) || mode === 'real' || toMidnight(now()) < 15 * 60_000, signal);
  const start = () => {
    if (toMidnight(now()) <= 60_000) return beat();
    held = null;
    stopButton.textContent = '止める';
    $('note').textContent = '';
    ends = performance.now() + 60_000;
    turnTo('rehearsal');
    shown = -1;
    beat();
    stopButton.focus({ preventScroll: true });
  };
  const hold = () => {
    if (mode === 'real') {
      $('note').textContent = 'ほんとうの1分は止まりません。';
      return;
    }
    if (mode !== 'rehearsal') return;
    if (held === null) held = Math.max(1, ends - performance.now());
    else {
      ends = performance.now() + held;
      held = null;
    }
    stopButton.textContent = held === null ? '止める' : 'つづける';
    tellFrom();
    awake.check();
    beat();
  };

  $('go').addEventListener('click', start);
  $('again').addEventListener('click', start);
  stopButton.addEventListener('click', hold);
  wall.addEventListener('click', hold);
  soundButton.addEventListener('click', () => {
    sounding = !sounding;
    audio ??= new AudioContext();
    void audio.resume();
    soundButton.textContent = sounding ? '音を消す' : '音を出す';
    if (sounding) tick(20);
  });
  $('send').addEventListener('click', async () => {
    if (uchi.fromFriend || uchi.count) return uchi.send($('sent'));
    const text = `${dayOf(now()).m === 12 ? '12月31日' : 'きょう'}の23時59分に、これを開いておいて。60から0まで、いっしょに数えない？`;
    const url = location.origin + location.pathname;
    const told = $('sent');
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        told.textContent = 'コピーしました。貼りつけて送れます。';
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') told.textContent = '送れませんでした。アドレスをコピーして送ってください。';
    }
  });
  const eye = new IntersectionObserver(([entry]) => { seen = !!entry?.isIntersecting; });
  eye.observe(wall);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); }, { signal });
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    eye.disconnect();
    void audio?.close();
  });

  if (fixed >= 0 && fixed <= 60) {
    ends = performance.now() + fixed * 1000;
    turnTo('rehearsal');
    show(fixed);
    held = Math.max(1, fixed * 1000);
    stopButton.textContent = 'つづける';
    tellFrom();
  }
  beat();
}
