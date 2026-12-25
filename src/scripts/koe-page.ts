/** 「声に出すと何秒？」のページ。絵は koe-scene.ts、聞く人のようすは koe-hall.ts、時間は speech-pace.ts。 */
import { PLACES, atTheEnd, latest, type Place } from '../lib/koe-hall';
import { SAMPLES, TRIAL } from '../lib/koe-samples';
import {
  SPEEDS,
  buildTimeline,
  charCount,
  clock,
  compareTarget,
  cutIndex,
  formatDuration,
  markPositions,
  paceFrom,
  readCount,
  snapIndex,
  type SpeedId,
} from '../lib/speech-pace';
import { drawHall, hallKey, type View } from './koe-scene';

const DRAFT = 'tool:koe-no-jikan:draft';
const HABIT = 'tool:koe-no-jikan:settings';

interface Settings {
  place: Place;
  speed: SpeedId | 'own';
  own: number;
  limit: number;
}

function load(): { text: string; set: Settings } {
  const set: Settings = { place: 'enkai', speed: 'normal', own: 0, limit: 0 };
  try {
    const text = localStorage.getItem(DRAFT) ?? '';
    const kept = JSON.parse(localStorage.getItem(HABIT) ?? '{}') as Partial<Settings>;
    if (kept.place && kept.place in PLACES) set.place = kept.place;
    if (typeof kept.own === 'number' && kept.own >= 120 && kept.own <= 900) set.own = kept.own;
    if (kept.speed && (kept.speed in SPEEDS || (kept.speed === 'own' && set.own))) set.speed = kept.speed;
    if (typeof kept.limit === 'number' && kept.limit >= 0 && kept.limit <= 3600) set.limit = kept.limit;
    return { text, set };
  } catch {
    return { text: '', set };
  }
}
const keep = (key: string, value: string) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* 保存できなくても使える */
  }
};

export function startKoe(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-koe]');
  if (!root) return;
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const all = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const text = q<HTMLTextAreaElement>('[data-input]');
  const svg = q<SVGSVGElement>('[data-hall]');
  const slider = q<HTMLInputElement>('[data-slider]');
  const go = q<HTMLButtonElement>('[data-go]');
  const paper = q('[data-text]');
  const timeEl = q('[data-time]');
  const endEl = q('[data-end]');
  const after = document.querySelector<HTMLElement>('.kj-after')!;
  const preview = after.querySelector<HTMLElement>('[data-preview]')!;
  const diff = after.querySelector<HTMLElement>('[data-diff]')!;

  const kept = load();
  const set = kept.set;
  text.value = kept.text;

  const guest = () => charCount(text.value) === 0;
  const source = () => (guest() ? SAMPLES[set.place].text : text.value);
  const cpm = () => (set.speed === 'own' ? set.own : SPEEDS[set.speed].cpm);

  let line = buildTimeline('', 300);
  let letters: HTMLElement[] = [];
  /** 話しはじめてからの秒。はじめは、読み終わったところを見せておく。 */
  let at = 0;
  let from = 0;
  let frame = 0;
  let running = false;
  let done = false;
  let read = 0;
  let drawn = '';

  /** 持ち時間とくらべて、ひとこと。長いときは、けずる字数も。 */
  const verdict = () => {
    const { message, kind } = compareTarget(line.total, set.limit);
    const cut = kind === 'over' ? cutIndex(line, set.limit) : undefined;
    return cut === undefined ? message : `${message}。約${charCount([...source()].slice(cut).join(''))}字けずると、収まります`;
  };
  /** 係の人の紙。持ち時間がないときは、出ない。 */
  const board = (): View['board'] => {
    if (!set.limit) return undefined;
    const left = Math.round(set.limit) - (running ? Math.floor(at) : Math.round(at));
    return left >= 0 ? { text: left === 0 ? 'ちょうど' : `あと${formatDuration(left)}`, over: false } : { text: `${formatDuration(-left)}長い`, over: true };
  };
  const paint = () => {
    const [hall, room] = [svg.getBoundingClientRect(), q('[data-fit]').getBoundingClientRect()];
    if (!hall.width || !room.height) return;
    const view: View = {
      w: hall.width,
      h: hall.height,
      // 前の人の胸から下は、原稿のうしろにかくれる
      fit: { x: Math.max(0, (hall.width - 1000) / 2), y: room.top - hall.top, w: Math.min(hall.width, 1000), h: room.height },
      place: set.place,
      t: at,
      cheer: done,
      toast: source().includes('乾杯'),
      board: board(),
    };
    const key = hallKey(view);
    if (key === drawn) return;
    drawn = key;
    svg.setAttribute('viewBox', `0 0 ${view.w} ${view.h}`);
    svg.innerHTML = drawHall(view);
  };

  /** 原稿の、いま読んでいる字を黄色くし、その行を紙の上のほうへ送る。 */
  const follow = () => {
    const shown = running || (at > 0 && at < line.total);
    const now = shown ? readCount(line, at) : 0;
    paper.classList.toggle('is-on', shown);
    for (let i = read; i < now; i++) letters[i]?.classList.add('is-read');
    for (let i = now; i < read; i++) letters[i]?.classList.remove('is-read');
    letters[read - 1]?.classList.remove('is-now');
    const cur = letters[now - 1];
    cur?.classList.add('is-now');
    read = now;
    const high = letters[0]?.offsetHeight ?? 0;
    const room = Math.max(0, paper.offsetHeight - paper.parentElement!.clientHeight);
    const up = cur ? Math.min(room, Math.max(0, cur.offsetTop - (letters[0]?.offsetTop ?? 0) - high * 1.6)) : 0;
    paper.style.transform = `translateY(${-up}px)`;
  };
  const show = () => {
    const whole = at >= line.total;
    const big = running || !whole ? clock(at) : formatDuration(line.total);
    if (timeEl.textContent !== big) timeEl.textContent = big;
    const end = set.place === 'enkai' && !source().includes('乾杯') ? '拍手' : PLACES[set.place].end;
    const words = done ? end : whole ? (set.limit ? verdict() : atTheEnd(set.place, line.total)) : latest(set.place, at);
    if (endEl.textContent !== words) endEl.textContent = words;
    const part = line.total > 0 ? Math.min(1, at / line.total) : 0;
    slider.value = String(Math.round(part * 1000));
    slider.style.setProperty('--at', `${part * 100}%`);
    slider.setAttribute('aria-valuetext', `${formatDuration(at)}。${words}`);
    const midway = running || !whole;
    q('[data-clock]').hidden = !midway;
    q('[data-down]').hidden = midway;
    q('[data-clock]').textContent = `全部で${formatDuration(line.total)}`;
    go.textContent = running ? 'とめる' : done ? 'もう一度' : whole || at === 0 ? '練習する' : 'つづける';
    follow();
    paint();
  };
  const halt = () => {
    running = false;
    timeEl.setAttribute('aria-live', 'polite');
    cancelAnimationFrame(frame);
  };
  const tick = (now: number) => {
    if (!running) return;
    at = Math.min(line.total, (now - from) / 1000);
    if (at >= line.total) {
      halt();
      done = true;
    }
    show();
    if (running) frame = requestAnimationFrame(tick);
  };
  const play = () => {
    if (at >= line.total) at = 0;
    done = false;
    running = true;
    // 1秒ごとに読み上げないように
    timeEl.setAttribute('aria-live', 'off');
    from = performance.now() - at * 1000;
    frame = requestAnimationFrame(tick);
  };
  signal.addEventListener('abort', halt);

  /** 下の「どこで何秒か」: 30秒ごとの印と、時間切れの所。 */
  const mark = (src: string) => {
    const chars = [...src];
    const goal = set.limit;
    const cut = goal > 0 ? cutIndex(line, goal) : undefined;
    const events = markPositions(line).map((m) => ({ index: snapIndex(src, m.index), label: formatDuration(m.seconds), cut: false }));
    if (cut !== undefined) events.push({ index: cut, label: 'ここから先は、時間切れ', cut: true });
    events.sort((a, b) => a.index - b.index || Number(a.cut) - Number(b.cut));
    const out: Node[] = [];
    let pos = 0;
    let over = false;
    const add = (to: number) => {
      if (to <= pos) return;
      const span = document.createElement('span');
      span.textContent = chars.slice(pos, to).join('');
      if (over) span.className = 'is-over';
      out.push(span);
      pos = to;
    };
    for (const e of events) {
      add(e.index);
      const flag = document.createElement('b');
      flag.textContent = e.label;
      over ||= e.cut;
      flag.className = e.cut ? 'kj-cut' : 'kj-mark';
      out.push(flag);
    }
    add(chars.length);
    preview.replaceChildren(...out);
    diff.hidden = !goal;
    if (goal) diff.textContent = verdict();
  };

  const render = () => {
    halt();
    done = false;
    drawn = '';
    const src = source();
    line = buildTimeline(src, cpm());
    at = line.total;
    read = 0;
    letters = [...src].map((c) => {
      const i = document.createElement('i');
      i.textContent = c;
      return i;
    });
    paper.replaceChildren(...letters);
    const mine = !guest();
    q('[data-whose] b').hidden = mine;
    q('[data-whose-text]').textContent = `${mine ? '自分の原稿' : SAMPLES[set.place].label}・${charCount(src)}字`;
    q('[data-edit]').textContent = mine ? '原稿を直す' : '自分の原稿にする';
    q('[data-use]').hidden = mine;
    q('[data-clear]').hidden = !text.value;
    q('[data-speed-name]').textContent = set.speed === 'own' ? `自分 ${set.own}` : SPEEDS[set.speed].label;
    q('[data-limit-name]').textContent = set.limit ? formatDuration(set.limit) : 'なし';
    q('[data-own]').hidden = !set.own;
    q('[data-own-cpm]').textContent = `1分に${set.own}字`;
    root.dataset.place = set.place;
    svg.setAttribute('aria-label', `話す人から見た、${PLACES[set.place].name}の人たち`);
    for (const b of all('[data-set-place]')) b.setAttribute('aria-pressed', String(b.dataset.setPlace === set.place));
    for (const b of all('[data-set-speed]')) b.setAttribute('aria-pressed', String(b.dataset.setSpeed === set.speed));
    for (const b of all('[data-set-limit]')) b.setAttribute('aria-pressed', String(Number(b.dataset.setLimit) === set.limit));
    mark(src);
    show();
  };
  const changed = () => {
    keep(HABIT, JSON.stringify(set));
    render();
  };

  // ---- 引き出し ----
  let measuring = 0;
  const measureBtn = q<HTMLButtonElement>('[data-measure]');
  const measured = q('[data-measured]');
  const endMeasure = () => {
    measuring = 0;
    measureBtn.textContent = '声に出して読みはじめる';
    measureBtn.classList.remove('is-on');
  };
  const tray = (name: string | null) => {
    endMeasure();
    for (const t of all('[data-tray]')) t.hidden = t.dataset.tray !== name;
    for (const b of all('[data-open]')) b.setAttribute('aria-expanded', String(b.dataset.open === name));
    root.toggleAttribute('data-picking', !!name);
    if (name) halt();
    // 引き出しの高さで、人の立つ所が変わる
    show();
  };

  let saving: number | undefined;
  const typed = () => {
    render();
    window.clearTimeout(saving);
    saving = window.setTimeout(() => keep(DRAFT, text.value), 400);
  };
  text.addEventListener('input', typed);

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    const { open, setPlace, setSpeed, setLimit } = b.dataset;
    if (open) return tray(b.getAttribute('aria-expanded') === 'true' ? null : open);
    if (b.hasAttribute('data-close')) {
      const name = b.closest<HTMLElement>('[data-tray]')!.dataset.tray;
      tray(null);
      return q(`[data-open="${name}"]`).focus({ preventScroll: true });
    }
    if (b === go) {
      tray(null);
      if (running) {
        halt();
        return show();
      }
      return play();
    }
    if (b === measureBtn) {
      if (!measuring) {
        measuring = performance.now();
        measureBtn.textContent = '読み終わった';
        measureBtn.classList.add('is-on');
        measured.textContent = '上の文を、いつもの声で読んでください。';
        return;
      }
      const seconds = (performance.now() - measuring) / 1000;
      const pace = paceFrom(TRIAL, seconds);
      endMeasure();
      if (!pace) {
        measured.textContent = 'うまくはかれませんでした。声に出して、もう一度どうぞ。';
        return;
      }
      set.own = pace;
      set.speed = 'own';
      changed();
      measured.textContent = `${Math.round(seconds)}秒で読みました。「。」や「、」で止まる間をのぞくと、1分に${pace}字です。`;
      return;
    }
    if (setPlace) set.place = setPlace as Place;
    else if (setSpeed) set.speed = setSpeed as SpeedId | 'own';
    else if (setLimit) {
      set.limit = Number(setLimit);
      q<HTMLInputElement>('[data-free]').value = '';
    } else if (b.hasAttribute('data-use')) {
      text.value = source();
      typed();
      return text.focus();
    } else if (b.hasAttribute('data-clear')) {
      if (!window.confirm('原稿を消しますか？')) return;
      text.value = '';
      typed();
      return text.focus();
    } else return;
    changed();
  }, { signal });

  const free = q<HTMLInputElement>('[data-free]');
  free.addEventListener('input', () => {
    const minutes = Number(free.value.normalize('NFKC'));
    if (!(minutes > 0 && minutes <= 60)) return;
    set.limit = Math.round(minutes * 60);
    changed();
  });
  slider.addEventListener('input', () => {
    halt();
    done = false;
    at = (Number(slider.value) / 1000) * line.total;
    show();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') tray(null);
  });
  window.addEventListener('resize', () => show(), { signal });
  render();
}
