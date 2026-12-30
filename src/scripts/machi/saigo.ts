import { dayOf, lastOf, numberAt, toMidnight, waitWords, wordsAtZero } from '../../lib/saigo';
import { keepAwake } from '../awake';
import { hand, ownNumbers } from './saigo-uchi';
import { questions } from './saigo-mon';
import { catsLeft } from '../../lib/saigo/mon';
import { KINDS, THINGS, readAt, yearWord } from '../../lib/saigo/uchi';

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
  // The buttons were built with 今年 on them.
  readAt(now());
  for (const b of root.querySelectorAll<HTMLElement>('[data-sg-kind]')) b.querySelector('span')!.textContent = KINDS.find((k) => k.id === b.dataset.sgKind)!.ask;
  $('mine-lead').textContent = $('mine-lead').textContent!.replace(/^今年/, yearWord(now()));
  const fixed = asked.has('n') ? Number(asked.get('n')) : NaN;

  type Mode = 'intro' | 'ready' | 'rehearsal' | 'real' | 'end';
  let mode: Mode = 'intro';
  /** With the five questions, or only to look at. */
  let asking = false;
  /** When a rehearsal comes to 0; while it is stopped, how much is left. */
  let ends = 0;
  let held: number | null = null;
  let shown = -1;
  /** The heap that is on the wall, so that it is not drawn again each second. */
  let lying = '';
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
    const wide = Math.min(1800, (wall.clientWidth / Math.max(1, wall.clientHeight * 0.96 - 70)) * 400 * 0.94);
    const heap = asking ? mon.heap(n, wide, still) : undefined;
    const plain = heap ? undefined : asking ? mon.own(n) : mode === 'intro' ? { n, wall: THINGS.cat.wall, say: '', art: catsLeft(n, wide) } : uchi.at(n, false);
    const own = heap ?? plain;
    const from = (tile ?? $('zero')).querySelector('svg')!;
    const same = !!heap && heap.key === lying;
    if (!same) art.innerHTML = heap?.art() ?? plain?.art ?? from.innerHTML;
    art.classList.toggle('is-growing', heap?.way === 'grow');
    if (heap?.way === 'grow') art.querySelectorAll('.sg-thing').forEach((g) => g.classList.toggle('is-here', Number(g.getAttribute('data-i')) < heap.here));
    wall.style.background = own?.wall ?? tile?.dataset.wall ?? $('zero').dataset.wall ?? '';
    lying = heap?.key ?? '';
    wall.classList.toggle('is-heap', !!heap?.open);
    if (!same) {
      art.classList.remove('is-in');
      void art.getBoundingClientRect();
      art.classList.add('is-in');
    }
    if (plain && mode === 'rehearsal' && !asking) uchi.found(plain);
    if (mode === 'intro') {
      $('strip-n').textContent = String(n);
      $('strip-say').textContent = `ねこが${n}匹。1秒に1匹ずつ帰ります。`;
    }
    if (asking) mon.at(n, heap);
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
    const running = next === 'rehearsal' || next === 'real';
    $('run').hidden = !running;
    $('end').hidden = next !== 'end';
    $('ready-go').hidden = next !== 'ready';
    $('key').hidden = !asking || next !== 'end';
    $('key-from').textContent = String(mon.start);
    $('mon').hidden = !asking || next === 'intro';
    $('strip').hidden = next !== 'intro' && (!asking || (next !== 'ready' && !running));
    root.classList.toggle('is-intro', next === 'intro');
    $('say').hidden = asking;
    root.classList.toggle('is-asking', asking && next !== 'intro');
    root.classList.toggle('is-over', next === 'end');
    stopButton.hidden = next === 'real' || asking;
    $('quit').hidden = !asking || next !== 'rehearsal';
    tellFrom();
    awake.check();
  };
  const finish = (real: boolean) => {
    show(0);
    tick(0);
    // A moment past midnight, so that the date is the new one.
    const words = wordsAtZero(now() + (real ? 500 : 0), real);
    const told = asking ? mon.over() : undefined;
    $('big').textContent = real ? words.big : (told?.big ?? uchi.big ?? words.big);
    $('small').textContent = told ? (real ? `${words.small}あなたは「${told.big}」。${told.small}` : told.small) : uchi.atZero() || words.small;
    $('sent').textContent = '';
    $('send').textContent = asking && mon.fromFriend ? '返事を送る' : !asking && uchi.toSend ? uchi.sendWords : '友だちに送る';
    $('make').textContent = !asking && uchi.toSend && uchi.within ? '自分の数字をかえる' : uchi.makeWords;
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
        // Whoever only looks goes on looking; everybody else gets the five of this evening.
        if (mode !== 'rehearsal') ask(mode !== 'ready');
        turnTo('real');
        $('note').textContent = `${lastOf(now())}の、ほんとうのさいごの1分です。`;
      }
      const n = numberAt(left);
      if (n !== shown) tick(n);
      show(n);
      next = left % 1000 || 1000;
    } else if (mode === 'rehearsal' && held === null) {
      // Nothing is left to press or to wait for: the last seconds only.
      if (asking && mon.settled(shown) && ends - performance.now() > 3000) ends = performance.now() + 3000;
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
    asking = false;
    start();
    wall.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  });
  const mon = questions(root, signal, { sent: uchi.sent, seconds: () => shown, now, running: () => mode === 'rehearsal' || mode === 'real', pressed: () => tick(20) });
  const ask = (tonight: boolean) => {
    asking = true;
    mon.lay(tonight);
  };
  const awake = keepAwake(() => (mode === 'rehearsal' && held === null) || mode === 'real' || toMidnight(now()) < 15 * 60_000, signal);
  /** The five questions, to be read before the count. */
  const ready = () => {
    if (toMidnight(now()) <= 60_000) return beat();
    ask(false);
    turnTo('ready');
    $('ready-go').textContent = `読んだら、${mon.start}から数える`;
    shown = -1;
    show(mon.start);
    $('ready-go').focus({ preventScroll: true });
    wall.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  const start = () => {
    if (toMidnight(now()) <= 60_000) return beat();
    held = null;
    stopButton.textContent = '止める';
    $('note').textContent = '';
    ends = performance.now() + (asking ? mon.start : uchi.from) * 1000;
    turnTo('rehearsal');
    shown = -1;
    beat();
    if (!asking) stopButton.focus({ preventScroll: true });
    else mon.focus();
  };
  const hold = () => {
    if (mode === 'real') {
      $('note').textContent = 'ほんとうの1分は止まりません。';
      return;
    }
    if (mode !== 'rehearsal' || asking) return;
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

  $('go').addEventListener('click', ready);
  $('again').addEventListener('click', () => {
    mon.leaveLink();
    ready();
  });
  $('ready-go').addEventListener('click', start);
  $('watch').addEventListener('click', () => {
    asking = false;
    start();
  });
  $('quit').addEventListener('click', () => {
    turnTo('intro');
    asking = false;
    shown = -1;
    beat();
    $('go').focus({ preventScroll: true });
  });
  stopButton.addEventListener('click', hold);
  wall.addEventListener('click', () => (asking ? mon.pressWall() : hold()));
  soundButton.addEventListener('click', () => {
    sounding = !sounding;
    audio ??= new AudioContext();
    void audio.resume();
    soundButton.textContent = sounding ? '音を消す' : '音を出す';
    if (sounding) tick(20);
  });
  $('send').addEventListener('click', () => {
    const told = $('sent');
    if (asking) {
      const { text, url } = mon.letter();
      return void hand(text, url, told);
    }
    if (uchi.toSend) return void hand(uchi.letter!.text, uchi.letter!.url, told);
    return void hand(`${dayOf(now()).m === 12 ? '12月31日' : 'きょう'}の23時59分に、これを開いておいて。60から0まで、いっしょに数えない？`, location.origin + location.pathname, told);
  });
  $('make').addEventListener('click', () => (!asking && uchi.toSend ? uchi.toChoose() : uchi.toMine()));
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
  // Somebody answered the questions I made of my own numbers: only the answers, no minute.
  const answer = mon.answered();
  if (answer) {
    asking = true;
    $('big').textContent = answer.big;
    $('small').textContent = answer.small;
    turnTo('end');
    show(1);
  }
  beat();
}
