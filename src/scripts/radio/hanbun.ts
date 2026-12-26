import { setCaption } from '../../lib/film/caption';
import { drawHalves } from '../../lib/radio/hanbun/draw';
import { halvesHeard, nextStart, saidAt, type Said } from '../../lib/radio/hanbun/plan';
import { CALLS, type Side } from '../../lib/radio/hanbun/words';
import { pausedNow, playingKeys, showPlaying } from '../../lib/radio/now-playing';
import { radioNow } from '../../lib/radio/set';
import { speakerOf } from '../../lib/radio/speaker';
import { HALVES_KEY } from '../../lib/storage-keys';
import { keepAwake } from '../awake';
import { fullView } from './full';
import { HalfPlayer, type Dial } from './hanbun-player';

const NAME: Record<Side, string> = { a: '川のこっち', b: '川のむこう' };
const ASK = '片方だけで、何の電話か分かりますか。';
const other = (side: Side): Side => (side === 'a' ? 'b' : 'a');
type Marks = Record<string, string>;

/** 「半分だけ聞こえる電話」 on /radio/hanbun/. */
export function halves(root: HTMLElement, signal: AbortSignal): void {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-half-canvas]');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-half-${name}]`)!;
  const play = $<HTMLButtonElement>('play');
  const dials = [...root.querySelectorAll<HTMLButtonElement>('[data-half-dial]')];
  const cards = [...root.querySelectorAll<HTMLButtonElement>('[data-half-call]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /** For each call `a`, `b` (that half was heard) and `t` (it was heard whole). */
  let marks: Marks = {};
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(HALVES_KEY) ?? '{}');
    if (kept && typeof kept === 'object') marks = Object.fromEntries(CALLS.map((c) => [c.id, String((kept as Marks)[c.id] ?? '').replace(/[^abt]/g, '')]));
  } catch {
    // Private windows, or something else under that name: nothing was heard yet.
  }
  const has = (m: Side | 't') => (marks[CALLS[n].id] ?? '').includes(m);
  const mark = (m: Side | 't') => {
    if (has(m)) return;
    marks[CALLS[n].id] = `${marks[CALLS[n].id] ?? ''}${m}`;
    try {
      localStorage.setItem(HALVES_KEY, JSON.stringify(marks));
    } catch {
      // It is forgotten with the page.
    }
  };

  let n = 0;
  let dial: Dial = 'a';
  let pair = false;
  let ac: AudioContext | undefined;
  let player: HalfPlayer | undefined;
  let busy = false;
  let ended = false;
  let heard = new Set<number>();
  /** Lines heard while both were on. */
  let whole = 0;
  let up = 0;
  let shown = '';

  const asked = new URLSearchParams(location.search);
  const wanted = Number(asked.get('n'));
  if (Number.isInteger(wanted) && wanted >= 1 && wanted <= CALLS.length) n = wanted - 1;
  else n = Math.max(0, CALLS.findIndex((c) => !(marks[c.id] ?? '').includes('t')));
  if (asked.has('2dai')) pair = true;
  if (asked.get('side') === 'b') dial = 'b';

  const say = (who: string, words: string) => {
    if (shown === who + words) return;
    shown = who + words;
    $('who').textContent = who;
    setCaption($('words'), words);
  };
  const awake = keepAwake(() => Boolean(player?.playing) || full.open, signal);
  const full = fullView(root.querySelector<HTMLElement>('.radio-set')!, signal, () => awake.check());
  const open = () => has('t') || (has('a') && has('b'));
  /** Whoever has heard one half may go on with the whole; hearing the other half alone first is the better way, not a duty. */
  const free = () => !pair && (open() || has('a') || has('b'));
  /** The one thing to do next. */
  const next = (): { say: string; dial?: Dial; call?: number } => {
    if (pair) return ended && n < CALLS.length - 1 ? { say: 'つぎの電話を2台で', call: n + 1 } : { say: '次の0秒か30秒に始める' };
    if (!ended) return { say: 'この電話を聞く' };
    if (has('t')) return n < CALLS.length - 1 ? { say: 'つぎの電話へ', call: n + 1 } : { say: 'もう一度聞く' };
    if (open()) return { say: '両方いっしょに聞く', dial: 'both' };
    if (has('a') || has('b')) return { say: 'もう片方を聞く', dial: has('a') ? 'b' : 'a' };
    return { say: 'もう一度聞く' };
  };
  const keys = () => {
    awake.check();
    play.textContent = busy ? '電話をつないでいます' : player?.playing ? '止める' : next().say;
    const at = dials.findIndex((b) => b.dataset.halfDial === dial);
    root.querySelector<HTMLElement>('.half-tuner')!.style.setProperty('--at', String(at));
    for (const b of dials) {
      b.setAttribute('aria-pressed', String(b.dataset.halfDial === dial));
      if (b.dataset.halfDial === 'both') b.setAttribute('aria-disabled', String(!free()));
    }
    $('no').textContent = `${n + 1}本め`;
    $('hint').textContent = pair
      ? 'もう1台で同じ電話の反対がわをえらび、2台とも押してください。'
      : '聞いているとちゅうでも、局をかえられます。';
    cards.forEach((b, i) => {
      const m = marks[CALLS[i].id] ?? '';
      if (i === n) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
      b.dataset.heard = m;
      b.querySelector<HTMLElement>('[data-half-truth]')!.textContent = m.includes('t') ? CALLS[i].truth : m.includes('a') && m.includes('b') ? 'あとは、両方いっしょに' : m ? '片方だけ聞きました' : 'まだ聞いていません';
    });
    $('pair').setAttribute('aria-pressed', String(pair));
    $('pair').textContent = pair ? '1台で聞くのにもどす' : '2台で聞く';
    $('pair-link').hidden = !pair;
  };
  const choose = (call: number) => {
    player?.close();
    player = undefined;
    n = call;
    ended = false;
    heard = new Set();
    whole = 0;
    if (dial === 'both') dial = 'a';
    say('', has('t') ? CALLS[n].truth : ASK);
    up = has('t') ? up : 0;
    keys();
  };
  const turn = (to: Dial) => {
    if (to === 'both' && !free()) {
      $('hint').textContent = pair ? '2台で聞くときは、どちらかの局をえらびます。' : '「両方」は、先に片方をさいごまで聞くと押せます。';
      return;
    }
    dial = to;
    player?.turn(to);
    shown = '';
    keys();
  };
  /** Inside a click. */
  const wake = () => {
    radioNow()?.stop();
    playingKeys({ play: () => play.click(), pause: () => play.click() });
    try {
      ac ??= new AudioContext();
      speakerOf(ac).wake();
      void ac.resume();
    } catch {
      // No sound here: the words still run.
    }
  };
  const start = async () => {
    if (busy) return;
    busy = true;
    ended = false;
    heard = new Set();
    whole = 0;
    player?.close();
    const mine = (player = new HalfPlayer(CALLS[n], ac, dial));
    keys();
    await mine.load();
    busy = false;
    if (signal.aborted || mine !== player) return mine.close();
    const sec = Date.now() / 1000;
    mine.start(pair ? nextStart(sec, 2) - sec : 0.1);
    showPlaying({ title: `半分だけ聞こえる電話 ${n + 1}本め`, by: 'となり町ラジオ' });
    keys();
  };
  const stop = () => {
    player?.close();
    player = undefined;
    if (ac) speakerOf(ac).rest();
    pausedNow();
  };
  const finish = () => {
    const said = player!.said;
    stop();
    ended = true;
    const part = halvesHeard(said, heard);
    if (part.a) mark('a');
    if (part.b) mark('b');
    if (pair || whole >= said.length * 0.5) for (const m of ['a', 'b', 't'] as const) mark(m);
    // Somebody who kept turning the dial has heard enough of both.
    else if (heard.size >= said.length * 0.6 && !part.a && !part.b) for (const m of ['a', 'b'] as const) mark(m);
    if (pair || (whole >= said.length * 0.5)) say('', CALLS[n].truth);
    else if (has('t')) say('', CALLS[n].truth);
    else if (open()) say('', '2つの電話を重ねてみます。');
    else say('', '何の電話でしょう。もう片方を聞くと、分かります。');
    keys();
  };

  play.addEventListener('click', () => {
    if (busy) return;
    if (player?.playing) {
      stop();
      ended = false;
      say('', ASK);
      keys();
      return;
    }
    wake();
    const todo = next();
    if (todo.call !== undefined) choose(todo.call);
    if (todo.dial) dial = todo.dial;
    void start();
  });
  for (const b of dials) b.addEventListener('click', () => turn(b.dataset.halfDial as Dial));
  cards.forEach((b, i) => b.addEventListener('click', () => {
    if (busy) return;
    if (player?.playing) stop();
    choose(i);
    root.querySelector<HTMLElement>('.radio-set')!.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
    if (pair) return;
    wake();
    void start();
  }));
  $('pair').addEventListener('click', () => {
    pair = !pair;
    if (player?.playing) stop();
    choose(n);
    if (pair) root.querySelector<HTMLElement>('.radio-set')!.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  });
  const link = $<HTMLButtonElement>('pair-link');
  link.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin);
    url.search = `?2dai=1&n=${n + 1}&side=${dial === 'both' ? 'b' : other(dial)}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: '半分だけ聞こえる電話', url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        link.textContent = 'アドレスをコピーしました';
      }
    } catch {
      // Put away without sending.
    }
  });

  /** The words of what is on the air. */
  const caption = (t: number, said: readonly Said[]) => {
    if (t < 0) return say(pair ? '2台いっしょに' : '', pair ? `あと${Math.ceil(-t)}秒で始まります。` : '');
    const [a, b] = (['a', 'b'] as const).map((s) => saidAt(said, s, t));
    if (dial !== 'both') {
      const mine = dial === 'a' ? a : b;
      return say(NAME[dial], mine ? mine.text : '……');
    }
    const twin = [a, b].find((x) => x && said.some((y) => y.side !== x.side && y.at === x.at));
    if (twin) {
      // Said at the same moment: it stays one caption until the slower one is through.
      const [here, there] = said.filter((x) => x.at === twin.at);
      return here.text === there.text ? say('ふたりとも', here.text) : say('こっちと、むこう', `${here.text}\n${there.text}`);
    }
    const last = [a, b].filter((x) => x !== undefined).toSorted((x, y) => y.at - x.at)[0];
    if (last) say(NAME[last.side], last.text);
  };
  const tick = () => {
    if (!player?.playing) return;
    const { t, said } = player;
    said.forEach((s, i) => {
      if (heard.has(i) || t < s.at + s.len * 0.6 || t > s.at + s.len + 1.5 || (dial !== 'both' && dial !== s.side)) return;
      heard.add(i);
      if (dial === 'both') whole += 1;
    });
    if (t >= player.length) finish();
  };
  const timer = window.setInterval(tick, 200);
  let frame = 0;
  let painted = 0;
  const paint = (now: number) => {
    frame = requestAnimationFrame(paint);
    if (now - painted < (calm.matches ? 250 : 32)) return;
    const step = Math.min(0.1, (now - painted) / 1000);
    painted = now;
    const t = player?.playing ? player.t : -1;
    if (player?.playing) caption(t, player.said);
    const goal = (player?.playing && !pair ? dial === 'both' : ended && has('t')) ? 1 : 0;
    up = calm.matches ? goal : up + Math.sign(goal - up) * Math.min(Math.abs(goal - up), step / 1.6);
    const talk = (side: Side) => {
      const s = player?.playing ? player.said.find((x) => x.side === side && t >= x.at && t < x.at + x.len) : undefined;
      return s && { since: t - s.at, words: !s.taps };
    };
    drawHalves(ctx, canvas.width, canvas.height, now / 1000, {
      call: CALLS[n].id, up, on: { a: dial !== 'b', b: dial !== 'a' }, talk: { a: talk('a'), b: talk('b') },
    }, calm.matches);
  };
  const watch = new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    painted = 0;
  });
  watch.observe(canvas);
  signal.addEventListener('abort', () => {
    window.clearInterval(timer);
    cancelAnimationFrame(frame);
    watch.disconnect();
    player?.close();
    playingKeys({});
    if (ac) speakerOf(ac).rest();
    void ac?.close();
  });
  choose(n);
  frame = requestAnimationFrame(paint);
}
