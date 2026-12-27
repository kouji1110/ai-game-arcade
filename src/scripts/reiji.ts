/** 0時ちょうどに、サビ (/tools/reiji/): the page. Sums and words: src/lib/reiji.ts; the strips: reiji-draw.ts. */
import {
  KINDS, MAX_LEAD, MAX_ROWS, READY, cleanLead, cleanName, cleanRows, clockSec, counter, fromHash, hourWords, inOrder, kindOf, leftWords, markOf, nextMidnight, nextRow, nextYear,
  offsetOf, offsetWords, phaseOf, placeNow, practice, pressAt, sendText, toHash, wayOf, type Kind, type Row, type Sample,
} from '../lib/reiji';
import { keepAwake } from './awake';
import { drawStrip } from './reiji-draw';

const KEY = 'tool:reiji:rows';
/** How long 「いま！」 stands, and how long the morning after the moment. */
const NOW_MS = 1400;
const AFTER_MS = 25_000;
type When = 'year' | 'night' | 'own';

export function initReiji(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-rj]');
  if (!root) return;
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-rj-${name}]`)!;
  const hall = $('hall');
  const field = { h: $<HTMLInputElement>('h'), m: $<HTMLInputElement>('m'), s: $<HTMLInputElement>('s') };
  const own = $<HTMLInputElement>('own');

  let offset: number | undefined;
  const now = () => Date.now() + (offset ?? 0);

  let rows: Row[] = [{ kind: 'uta', name: '', lead: kindOf('uta').usual }];
  let at = 0;
  let when: When = new Date().getMonth() === 11 ? 'year' : 'night';
  let ownTime = 0;
  /** A practice, or the moment that has just been: it goes before what was chosen. */
  let trial = 0;
  let measuring = 0;
  let audio: AudioContext | undefined;
  let sound = false;

  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { rows?: unknown } | null;
    const list = cleanRows(kept?.rows);
    if (list.length) rows = list;
  } catch { /* the example, then */ }
  const given = fromHash(location.hash);
  if (given) {
    rows = given.rows;
    if (given.target > now()) {
      when = 'own';
      ownTime = given.target;
    }
  }
  const keep = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ rows }));
    } catch { /* gone with the page */ }
  };

  let chosen = 0;
  /** What was chosen stays until it is over; only then the next midnight or year is looked for. */
  function choose() {
    const t = now();
    chosen = when === 'own' && ownTime > t ? ownTime : when === 'year' ? nextYear(t) : nextMidnight(t);
    if (when === 'own' && ownTime <= t) when = 'night';
  }
  const target = () => trial || chosen;

  /* ---------- words ---------- */
  const put = (el: Element, words: string) => el.textContent !== words && (el.textContent = words);
  const say = (words: string) => put($('status'), words);

  function strips() {
    const box = $('rows');
    box.replaceChildren(...rows.map((r, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rj-row';
      b.setAttribute('aria-pressed', String(i === at));
      b.innerHTML = '<span class="rj-press"><b></b><i></i></span><span class="rj-mark"></span><canvas aria-hidden="true"></canvas>';
      b.querySelector('b')!.textContent = clockSec(pressAt(target(), r));
      b.querySelector('i')!.textContent = `${r.name ? `${r.name} ` : ''}${kindOf(r.kind).act}`;
      b.querySelector('.rj-mark')!.textContent = kindOf(r.kind).mark;
      b.addEventListener('click', () => {
        at = i;
        measuring = 0;
        draw();
        $('rows').querySelectorAll<HTMLElement>('.rj-row')[i]?.focus({ preventScroll: true });
      });
      return b;
    }));
    box.classList.toggle('is-one', rows.length === 1);
    fit();
  }
  let line = 0;
  function fit() {
    const d = Math.min(2, devicePixelRatio || 1);
    $('rows').querySelectorAll('canvas').forEach((c) => {
      const box = c.getBoundingClientRect();
      c.width = Math.round(box.width * d);
      c.height = Math.round(box.height * d);
      c.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0);
      line = box.width * (parseFloat(getComputedStyle(hall).getPropertyValue('--at')) || 0.7);
    });
  }
  /** The fields of the strip in hand. Not while somebody types in them. */
  function desk() {
    const r = rows[at]!;
    const k = kindOf(r.kind);
    put($('ask'), k.ask);
    const set = (el: HTMLInputElement, v: number) => document.activeElement !== el && (el.value = String(v));
    set(field.h, Math.floor(r.lead / 3600));
    set(field.m, Math.floor(r.lead / 60) % 60);
    set(field.s, r.lead % 60);
    $('hours').hidden = r.kind !== 'eiga' && r.lead < 3600;
    const name = $<HTMLInputElement>('name');
    if (document.activeElement !== name) name.value = r.name;
    name.placeholder = { uta: '曲の名前', eiga: '映画の名前', soba: 'だれのそば', aruku: 'どこへ', gohan: '何合' }[r.kind];
    $('drop').hidden = rows.length === 1;
    put($('measure'), measuring ? `${k.mark}が来たら押す` : `${k.mark}まで計る`);
    $('measure').classList.toggle('is-on', measuring > 0);
    $('hint').hidden = !measuring;
    put($('note'), `${k.skips ? `${k.add}は、いつものアプリで流します。` : ''}練習は${leftWords((READY + r.lead) * 1000).slice(2)}で終わります。`);
    root!.querySelectorAll<HTMLButtonElement>('[data-rj-add]').forEach((b) => (b.disabled = rows.length >= MAX_ROWS));
    root!.querySelectorAll<HTMLElement>('[data-rj-when]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rjWhen === when)));
    $('own-label').classList.toggle('is-on', when === 'own');
  }
  function draw() {
    choose();
    strips();
    desk();
    said = '';
    write();
  }

  /** What stands in large letters. */
  let said = '';
  let beeped = 0;
  function write() {
    const t = now();
    const goal = target();
    const next = nextRow(goal, rows, t);
    const goalDay = new Date(goal);
    put($('zero'), trial ? '0秒' : `${goalDay.getHours()}:${String(goalDay.getMinutes()).padStart(2, '0')}`);
    const lastPress = Math.max(...rows.filter((r) => pressAt(goal, r) <= t).map((r) => pressAt(goal, r)), 0);
    const pressed = rows.find((r) => pressAt(goal, r) === lastPress);
    let is: string;
    if (t >= goal) {
      is = 'done';
      put($('lead'), clockSec(goal));
      put($('time'), goal === nextYear(goal - 1000) ? `${goalDay.getFullYear()}年` : '0秒！');
      put($('act'), inOrder(rows).map(markOf).join('・'));
      put($('left'), goal === nextYear(goal - 1000) ? 'あけましておめでとう' : 'いまのが、ちょうどです');
    } else if (pressed && t - lastPress < NOW_MS) {
      is = 'now';
      put($('lead'), kindOf(pressed.kind).act);
      put($('time'), 'いま！');
      put($('act'), pressed.name);
      put($('left'), '');
    } else if (next && phaseOf(goal, next, t) === 'soon') {
      is = 'soon';
      put($('lead'), next.name || (trial && kindOf(next.kind).skips ? `${kindOf(next.kind).add}を頭で止めて、待っていてください` : `${clockSec(pressAt(goal, next))}に`));
      put($('time'), String(Math.ceil((pressAt(goal, next) - t) / 1000)));
      put($('act'), `秒後に、${kindOf(next.kind).act}`);
      put($('left'), '');
    } else if (next) {
      is = 'wait';
      put($('lead'), `${markOf(next)}が${hourWords(goal)}ちょうどに来るのは`);
      put($('time'), clockSec(pressAt(goal, next)));
      put($('act'), kindOf(next.kind).did);
      put($('left'), leftWords(pressAt(goal, next) - t));
    } else {
      is = 'on';
      const r = rows.toSorted((a, b) => a.lead - b.lead)[0]!;
      const left = Math.ceil((goal - t) / 1000);
      put($('lead'), `${markOf(r)}まで`);
      put($('time'), left > 60 ? counter(left) : String(left));
      put($('act'), left > 60 ? '' : '秒');
      put($('left'), kindOf(r.kind).skips ? `いま、${counter(placeNow(goal, r, t))}の所` : hourWords(goal));
    }
    hall.dataset.is = is;
    hall.classList.toggle('is-trial', trial > 0);
    $('stop').hidden = !trial || is === 'done';
    $('desk').hidden = trial > 0;
    $('after').hidden = is !== 'done' || !rows.some((r) => kindOf(r.kind).skips);
    // Spoken once for each thing that happens, not every second.
    if (said !== `${is}${next?.lead ?? ''}`) {
      said = `${is}${next?.lead ?? ''}`;
      if (is === 'soon') say(`もうすぐ、${kindOf(next!.kind).act}`);
      else if (is === 'now') say(`いま。${kindOf(pressed!.kind).act}`);
      else if (is === 'done') say('ちょうどです');
      awake.check();
    }
    if (measuring) {
      const sec = (Date.now() - measuring) / 1000;
      put($('hint'), `${counter(sec)}　曲といっしょに押しましたか？ ${kindOf(rows[at]!.kind).mark}が来たら、もう一度押します。`);
    }
    // Three short ones before each press and before the moment, and a long one at it.
    if (sound && audio) {
      const goalOf = next && pressAt(goal, next) - t <= 4000 ? pressAt(goal, next) : 0;
      const tick = goalOf ? Math.ceil((goalOf - t) / 1000) : is === 'now' ? 0 : -1;
      const id = tick < 0 ? 0 : (goalOf || lastPress) - tick * 1000;
      if (id && id !== beeped && tick <= 3) {
        beeped = id;
        beep(tick === 0 ? 1318 : 880, tick === 0 ? 0.5 : 0.09);
      }
    }
    if (t - goal > AFTER_MS) end();
  }
  function beep(hz: number, long: number) {
    if (!audio) return;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + long);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + long);
  }
  const awake = keepAwake(() => trial > 0 || (hall.dataset.is !== 'wait' && hall.dataset.is !== undefined), signal);

  function end() {
    trial = 0;
    draw();
  }

  /* ---------- pressing ---------- */
  function change(row: Partial<Row>) {
    rows = rows.map((r, i) => (i === at ? { ...r, ...row } : r));
    keep();
    choose();
    strips();
    desk();
    write();
  }
  const typed = () => {
    const v = (el: HTMLInputElement) => Math.max(0, Math.floor(Number(el.value) || 0));
    change({ lead: cleanLead(v(field.h) * 3600 + v(field.m) * 60 + v(field.s)) });
  };
  for (const el of Object.values(field)) {
    el.addEventListener('input', typed);
    el.addEventListener('focus', () => el.select());
    // 75 seconds become 1 minute 15 when the field is left.
    el.addEventListener('blur', () => queueMicrotask(desk));
  }
  $<HTMLInputElement>('name').addEventListener('input', (e) => change({ name: cleanName((e.target as HTMLInputElement).value) }));
  $('measure').addEventListener('click', () => {
    if (!measuring) measuring = Date.now();
    else {
      const sec = (Date.now() - measuring) / 1000;
      measuring = 0;
      if (sec >= 1) return change({ lead: Math.min(MAX_LEAD, cleanLead(sec)) });
    }
    desk();
    write();
  });
  $('drop').addEventListener('click', () => {
    rows = rows.filter((_, i) => i !== at);
    at = 0;
    measuring = 0;
    keep();
    draw();
  });
  root.querySelectorAll<HTMLButtonElement>('[data-rj-add]').forEach((b) =>
    b.addEventListener('click', () => {
      if (rows.length >= MAX_ROWS) return;
      const kind = KINDS.find((k) => k.id === (b.dataset.rjAdd as Kind))!;
      rows = [...rows, { kind: kind.id, name: '', lead: kind.usual }];
      at = rows.length - 1;
      measuring = 0;
      keep();
      draw();
      $('rows').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }),
  );
  root.querySelectorAll<HTMLButtonElement>('[data-rj-when]').forEach((b) =>
    b.addEventListener('click', () => {
      when = b.dataset.rjWhen as When;
      draw();
    }),
  );
  own.addEventListener('input', () => {
    const t = new Date(own.value).getTime();
    if (!(t > now())) return;
    ownTime = t;
    when = 'own';
    draw();
  });
  $('try').addEventListener('click', () => {
    measuring = 0;
    // One thing at a time: nobody has an hour and forty minutes for a practice of a song.
    trial = practice(now(), rows[at]!);
    draw();
    rows.forEach((r, i) => i !== at && r.lead > rows[at]!.lead && $('rows').children[i]?.classList.add('is-late'));
    hall.scrollIntoView({ block: 'start' });
    $('stop').focus({ preventScroll: true });
  });
  $('stop').addEventListener('click', () => {
    end();
    $('try').focus({ preventScroll: true });
  });
  root.querySelectorAll<HTMLButtonElement>('[data-rj-shift]').forEach((b) =>
    b.addEventListener('click', () => {
      const by = Number(b.dataset.rjShift);
      const i = kindOf(rows[at]!.kind).skips ? at : rows.findIndex((r) => kindOf(r.kind).skips);
      trial = 0;
      if (by) {
        rows = rows.map((r, n) => (n === i ? { ...r, lead: cleanLead(r.lead + by) } : r));
        keep();
      }
      draw();
      put($('note'), by ? `${markOf(rows[i]!)}までを${counter(rows[i]!.lead)}に直しました。` : 'ぴったりなら、このまま本番で使えます。');
      $('try').focus({ preventScroll: true });
    }),
  );
  $('sound').addEventListener('click', () => {
    sound = !sound;
    if (sound) {
      audio ??= new AudioContext();
      void audio.resume();
      beep(1318, 0.3);
    }
    $('sound').setAttribute('aria-pressed', String(sound));
    put($('sound'), sound ? '✓ ピッと音で知らせる' : 'ピッと音で知らせる');
  });
  $('send').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}${toHash(chosen, rows)}`;
    const text = sendText(chosen, rows);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      put($('sent'), 'コピーしました。トークに貼って送れます。');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') put($('sent'), url);
    }
  });

  /* ---------- time ---------- */
  async function ask() {
    const samples: Sample[] = [];
    for (let i = 0; i < 4 && !signal.aborted; i += 1) {
      const sent = Date.now();
      try {
        const res = await fetch('/api/time', { signal, cache: 'no-store' });
        const there = Number(((await res.json()) as { now?: unknown }).now);
        if (res.ok && there > 0) samples.push({ sent, got: Date.now(), there });
      } catch {
        break;
      }
    }
    if (signal.aborted) return;
    offset = offsetOf(samples);
    put($('clock'), offsetWords(offset));
    // Not in the middle of a practice: the numbers would jump.
    if (!trial) draw();
  }

  let frame = 0;
  const step = () => {
    frame = requestAnimationFrame(step);
    write();
    const t = now();
    const goal = target();
    $('rows').querySelectorAll('canvas').forEach((c, i) => {
      const r = rows[i];
      const d = Math.min(2, devicePixelRatio || 1);
      if (r) drawStrip(c.getContext('2d')!, c.width / d, c.height / d, line, r.kind, i * 7 + r.lead, wayOf(goal, r, t), t >= pressAt(goal, r), t / 1000);
    });
  };
  const watch = new ResizeObserver(fit);
  draw();
  if (given) {
    $('from').hidden = false;
    put($('from'), ownTime ? '友だちから届きました。この時刻に2人で押すと、同じ瞬間に来ます。' : '友だちが決めた時刻は、もうすぎました。次の0時に合わせています。');
  }
  watch.observe($('rows'));
  frame = requestAnimationFrame(step);
  void ask();
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    void audio?.close();
  });
}
