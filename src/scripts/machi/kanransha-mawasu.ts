/** 観覧車を回す: the button, the wheel and the six. How it moves and is judged: src/lib/kanransha-mawasu.ts. */
import {
  COUNT, GENTLE, LAST_WORDS, NEAR_ROUND, RIDERS, ROUND, SHIP_AT, VMAX, advance, apart, canWake, newTurn, tally, wake, type Turn,
} from '../../lib/kanransha-mawasu';

const WHEEL = { x: 200, y: 188, r: 156 };

export function openBooth(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-mw]');
  if (!root) return;
  const el = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-mw-${name}]`)!;
  const [play, end, push, latch, next, meter] = [el('play'), el('end'), el<HTMLButtonElement>('push'), el<HTMLButtonElement>('latch'), el<HTMLButtonElement>('next'), el('meter')];
  const [say, label, speed, ship] = [el('say'), el('label'), el('speed'), el<SVGGElement>('ship')];
  const spokes = el<SVGGElement>('spokes');
  const gondolas = [...root.querySelectorAll<SVGGElement>('[data-mw-gon]')];
  const figures = [...root.querySelectorAll<SVGSVGElement>('[data-mw-figure]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let t: Turn = newTurn(0);
  let finished: Turn[] = [];
  /** The finger, or the key, is down; or the button stays down by itself. */
  let finger = false;
  let key = false;
  let latched = false;
  let swing = 0;
  let spin = 0;
  let frame = 0;
  let before = 0;
  /** When the last words of 部長 have been said after what he saw. */
  let after = 0;
  /** Whoever uses keys is led on by the focus; a finger is not, or a ring would stay round what it pressed. */
  let byKeys = false;

  const rider = () => RIDERS[t.rider]!;
  const held = () => !t.done && (latch.getAttribute('aria-pressed') === 'true' ? latched : finger || key);

  const draw = () => {
    spokes.setAttribute('transform', `rotate(${-t.turn * 360} ${WHEEL.x} ${WHEEL.y})`);
    gondolas.forEach((g, i) => {
      const a = (t.turn + Number(g.dataset.place)) * Math.PI * 2;
      g.setAttribute('transform', `translate(${(WHEEL.x + Math.sin(a) * WHEEL.r).toFixed(2)} ${(WHEEL.y + Math.cos(a) * WHEEL.r).toFixed(2)})`);
      (g.firstElementChild as SVGGElement).setAttribute('transform', `rotate(${(i ? swing * 0.7 : swing).toFixed(2)})`);
    });
    const passing = rider().ask === 'ship' && t.clock >= 0 && !t.done;
    ship.setAttribute('display', rider().ask === 'ship' && !t.done ? 'inline' : 'none');
    ship.setAttribute('transform', `translate(${passing ? 200 + (t.clock - SHIP_AT) * 15 : 6} 0)`);
    speed.style.width = `${Math.round((t.v / VMAX) * 100)}%`;
    meter.classList.toggle('is-over', t.v > GENTLE);
  };

  const words = (): string => {
    const r = rider();
    if (t.done) return r.told[t.grade ?? 2];
    if (r.ask === 'top') {
      if (t.grade !== null) return t.turn < 1 && t.rest >= COUNT ? 'はい、3つ数えました。下まで回してください。' : '上を通りすぎました。このまま下まで回してください。';
      if (t.turn > 0.72) return '上を通りすぎました。このまま下まで回してください。';
      if (t.rest > 0.25 && t.turn < 1 && apart(t.turn, 0.5) <= 0.22) return ['いち。', 'いち、に。', 'いち、に、さん。'][Math.min(2, Math.floor(t.rest))]!;
      if (t.rest > 1 && t.turn > 0.05 && t.turn < 0.5) return 'まだ低いです。もう少し押して、上まで。';
    }
    if (r.ask === 'nonstop' && t.stops > 0) return t.v > 0 ? 'もう見ました。いまは目をつぶっています。下まで止めずにお願いします。' : 'と、止まりました！ 見てしまいました。早く動かしてください。';
    if (r.ask === 'gentle') {
      if (t.over > 5) return '起きました。もう泣いているので、速くても同じです。';
      if (t.v > GENTLE) return 'ふえ……。いったん、はなしてください！';
      if (t.clock >= 0) return t.v < GENTLE / 3 ? 'しーっ。ちょんちょんと押すくらいで。' : 'しーっ。そのくらいで。';
    }
    if (r.ask === 'ship') {
      if (t.grade !== null) return t.grade === 0 ? '見えました！ 下まで回してください。' : '印とずれているうちに船が行ってしまいました。下まで回してください。';
      if (t.clock > SHIP_AT - 6) return 'もうすぐ下を通ります！';
      if (t.clock >= 0) return '船が来ました。右の印で止めて待ってください。';
    }
    if (r.ask === 'clock' && t.clock >= 0) {
      if (t.clock > ROUND + NEAR_ROUND.off) return '30秒は、だいぶ前にすぎた気がします。';
      if (t.v === 0) return '止まっていても、時間は進んでいます。いま、ふたを開けたところです。';
      return 'カチ、カチ、カチ。いまのは口で言いました。';
    }
    if (r.ask === 'free') {
      if (t.v > 0) return 'むにゃ……続けたまえ。';
      if (t.turn > 0.01 && !canWake(t)) return 'まだかね。（下まで回すと降りられます）';
    }
    return r.request;
  };

  const tell = () => {
    const text = words();
    if (say.textContent !== text) say.textContent = text;
    const free = rider().ask === 'free';
    next.hidden = !(t.done || canWake(t));
    next.textContent = !t.done ? '部長に声をかける' : !free ? 'つぎの人' : after ? '6人の話を読む' : 'つぎへ';
    push.disabled = t.done;
    label.textContent = t.done ? '降りました' : latch.getAttribute('aria-pressed') === 'true' ? (latched ? '押すと止まる' : '押すと回る') : held() ? '回っています' : '押して回す';
    push.classList.toggle('is-down', held());
  };

  /** Whether anything still moves or counts; otherwise nothing is drawn again until the next press. */
  const busy = () => {
    if (held() || t.v > 0 || Math.abs(swing) > 0.05 || Math.abs(spin) > 0.2) return true;
    if (t.done) return false;
    if (rider().ask === 'ship') return t.clock >= 0 && t.grade === null;
    if (rider().ask === 'clock') return t.clock >= 0;
    return rider().ask === 'top' && t.grade === null && t.turn < 1 && apart(t.turn, 0.5) <= 0.22 && t.rest < COUNT + 1;
  };
  const loop = (now: number) => {
    frame = 0;
    const dt = Math.min(0.1, Math.max(0, (now - before) / 1000));
    before = now;
    const was = t;
    for (let left = dt; left > 0; left -= 1 / 60) t = advance(t, held(), Math.min(left, 1 / 60));
    // The gondolas hang: they swing when the wheel starts or stops.
    if (!still && dt > 0) {
      const push = (t.v - was.v) / dt;
      spin += (-30 * swing - 2.4 * spin - push * 4200) * dt;
      swing += spin * dt;
      if (rider().ask === 'gentle' && t.v > GENTLE) swing += Math.sin(now / 90) * 1.4;
      swing = Math.max(-18, Math.min(18, swing));
    }
    if (t.done && !was.done) got();
    draw();
    tell();
    if (busy()) frame = requestAnimationFrame(loop);
    else {
      swing = spin = 0;
      draw();
    }
  };
  const wakeUp = () => {
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const release = () => {
    if (!finger && !key && !latched) return;
    finger = key = latched = false;
    tell();
    wakeUp();
  };
  const got = () => {
    finger = key = latched = false;
    finished.push(t);
    // The button can do nothing now; whoever uses keys goes on from the next one.
    if (byKeys) requestAnimationFrame(() => next.focus({ preventScroll: true }));
  };

  const board = (n: number) => {
    t = newTurn(n);
    finger = key = latched = false;
    swing = spin = after = 0;
    el('name').textContent = rider().name;
    el('nth').textContent = `${n + 1}人目`;
    el('face').innerHTML = figures[n]!.innerHTML;
    const waiting = figures[n + 1];
    el('queue').querySelector('g')!.innerHTML = waiting?.innerHTML ?? '';
    el<SVGElement>('queue').style.visibility = waiting ? '' : 'hidden';
    el('waiting').textContent = waiting ? 'つぎの人' : 'これで最後';
    meter.hidden = rider().ask !== 'gentle';
    el<SVGGElement>('head').querySelector('circle')!.setAttribute('fill', rider().ask === 'free' ? '#9fc089' : '#f0c29a');
    for (const mark of root.querySelectorAll<SVGGElement>('[data-mw-mark]')) mark.setAttribute('display', mark.dataset.mwMark === rider().ask ? 'inline' : 'none');
    draw();
    tell();
  };

  const finish = () => {
    const n = tally(finished);
    el('count').textContent = `うまくいった ${n.ok}人・ずれた ${n.off}人・大きくずれた ${n.far}人`;
    el('told').replaceChildren(...finished.map((done) => {
      const r = RIDERS[done.rider]!;
      const li = document.createElement('li');
      const how = r.ask === 'free' ? `${Math.round(done.turn)}周` : ['うまくいった', 'ずれた', '大きくずれた'][done.grade ?? 2]!;
      const miss = r.ask === 'clock' ? `（${Math.round(done.clock)}秒）` : done.miss === null || done.miss === 0 ? '' : `（${r.ask === 'top' ? 'てっぺん' : '印'}まで${done.miss}度）`;
      li.append(
        Object.assign(document.createElement('b'), { textContent: r.name }),
        Object.assign(document.createElement('small'), { textContent: how + miss }),
        Object.assign(document.createElement('p'), { textContent: r.told[done.grade ?? 2] }),
      );
      return li;
    }));
    play.hidden = true;
    end.hidden = false;
    el('sent').textContent = '';
    end.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  next.addEventListener('click', (e) => {
    byKeys = e.detail === 0;
    if (!t.done) {
      t = wake(t);
      if (t.done) got();
      draw();
      tell();
    } else if (rider().ask !== 'free') {
      board(t.rider + 1);
      if (byKeys) push.focus({ preventScroll: true });
    } else if (!after) {
      after = 1;
      say.textContent = LAST_WORDS;
      next.textContent = '6人の話を読む';
    } else finish();
  }, { signal });
  el('again').addEventListener('click', (e) => {
    finished = [];
    end.hidden = true;
    play.hidden = false;
    board(0);
    window.scrollTo({ top: 0 });
    if (e.detail === 0) push.focus({ preventScroll: true });
  }, { signal });
  el('send').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}`;
    const n = tally(finished);
    const first = finished[0];
    const text = `観覧車を回す係をしました。うまくいった${n.ok}人、ずれた${n.off + n.far}人。\n降りてきた人「${first ? RIDERS[first.rider]!.told[first.grade ?? 2] : ''}」`;
    const told = el('sent');
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        told.textContent = 'コピーしました。貼りつけて送れます。';
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') told.textContent = '送れませんでした。アドレスをコピーして送ってください。';
    }
  }, { signal });

  /* ---------- the button ---------- */
  const latching = () => latch.getAttribute('aria-pressed') === 'true';
  const toggle = () => {
    latched = !latched;
    tell();
    wakeUp();
  };
  push.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || t.done) return;
    e.preventDefault();
    byKeys = false;
    if (latching()) return toggle();
    try { push.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
    finger = true;
    tell();
    wakeUp();
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    push.addEventListener(type, () => {
      if (!finger) return;
      finger = false;
      tell();
      wakeUp();
    }, { signal });
  }
  // A press that comes with no finger and no key, as from a screen reader: it stays down until the next one.
  push.addEventListener('click', (e) => {
    if (e.detail !== 0 || t.done) return;
    if (!latching()) latch.setAttribute('aria-pressed', 'true');
    toggle();
  }, { signal });
  push.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  latch.addEventListener('click', () => {
    latch.setAttribute('aria-pressed', String(!latching()));
    finger = key = latched = false;
    tell();
    wakeUp();
  }, { signal });

  const forWheel = (e: KeyboardEvent) =>
    (e.code === 'Space' || e.key === 'Enter') && !play.hidden && !e.altKey && !e.ctrlKey && !e.metaKey &&
    // Anywhere but on another thing that a key presses (after a change of page the focus may rest on <main>).
    (e.target === push || !(e.target as Element).closest('a, button, input, textarea, select, summary'));
  document.addEventListener('keydown', (e) => {
    if (!forWheel(e)) return;
    e.preventDefault();
    byKeys = true;
    if (e.repeat || t.done) return;
    if (latching()) return toggle();
    key = true;
    tell();
    wakeUp();
  }, { signal });
  document.addEventListener('keyup', (e) => {
    if (e.code !== 'Space' && e.key !== 'Enter') return;
    if (forWheel(e)) e.preventDefault();
    if (!key) return;
    key = false;
    tell();
    wakeUp();
  }, { signal });
  window.addEventListener('blur', release, { signal });
  window.addEventListener('pagehide', release, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); }, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));

  board(0);
  root.dataset.ready = '';
}
