/**
 * The day on its wall, shown again (DayWall.astro). Everything on the screen follows one number, the minute of the day:
 * the slider sets it, and the button lets it run from midnight to the end, slower through hours with something to read.
 */
import { skyAt, skyInk } from '../lib/gyakusan-sky';
import { lampAt } from '../lib/log-hours';

interface Said {
  m: number;
  no: number;
  say: string;
}

/** `chosen` is told the minute once the day stands still again: at the end, on a stop, after the slider. */
export function runDay(root: HTMLElement, signal: AbortSignal, chosen: (minute: number) => void) {
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-dw-${name}]`)!;
  const [bar, play, range, clock, say, runs, works, ai, pole, lamp] = [$('bar'), $<HTMLButtonElement>('play'), $<HTMLInputElement>('range'), $('clock'), $('say'), $('runs'), $('works'), $('ai'), $('pole'), $('lamp')];
  const end = Number(root.dataset.end);
  const timed = root.dataset.timed !== undefined;
  const pace = root.dataset.pace!.split(' ').map(Number);
  const says = JSON.parse(root.dataset.says!) as Said[];
  const up = [...root.querySelectorAll<HTMLElement>('[data-at]')].map((el) => ({ el, at: Number(el.dataset.at), is: true }));
  const oops = root.querySelector<HTMLElement>('[data-dw-oops]');
  const heap = root.querySelector<HTMLElement>('.dw-heap');
  const things = up.filter((u) => u.el.matches('li, [data-slip]')).toSorted((a, b) => a.at - b.at);
  const sheets = up.filter((u) => u.el.tagName === 'LI');
  const totals = { runs: Number(runs.textContent), works: Number(works.textContent) };
  const ends = [...root.querySelectorAll<HTMLElement>('.dw-ticks i')].map((i) => (parseFloat(i.style.left) / 100) * end);
  const start = { play: play.textContent!, say: say.innerHTML, clock: clock.textContent! };
  let minute = end;
  let frame = 0;
  let shown = -1;
  let hung: HTMLElement | undefined;

  /** The AI goes under the sheet it put up last and reaches for it with the long brush. */
  const reach = (sheet?: HTMLElement) => {
    if (sheet === hung) return;
    hung = sheet;
    if (!sheet) return;
    const box = ai.parentElement!.getBoundingClientRect();
    const to = sheet.getBoundingClientRect();
    const size = ai.offsetHeight;
    const x = to.left + to.width / 2 - box.left;
    const at = Math.min((heap?.offsetLeft ?? box.width) - size * 0.3, Math.max(size * 0.5, x - size * 0.22));
    ai.style.setProperty('--at', `${at}px`);
    const dx = x - (at + size * 0.21);
    const dy = box.bottom - to.top - to.height * 0.5 - (size * 0.91 + parseFloat(getComputedStyle(ai).bottom));
    ai.style.setProperty('--reach', `${Math.max(24, Math.hypot(dx, dy))}px`);
    ai.style.setProperty('--lean', `${(Math.atan2(dx, Math.max(dy, 1)) * 180) / Math.PI}deg`);
  };
  /** Done: the AI steps aside to its heap, so that it hides nothing. */
  const rest = () => {
    const size = ai.offsetHeight;
    ai.style.setProperty('--at', `${(heap?.offsetLeft ?? ai.parentElement!.offsetWidth * 0.9) - size * 0.3}px`);
    ai.style.setProperty('--reach', '34px');
    ai.style.setProperty('--lean', '6deg');
    hung = undefined;
  };

  const show = (to: number) => {
    minute = Math.min(end, Math.max(0, to));
    const m = Math.floor(minute);
    if (m === shown) return;
    shown = m;
    const over = m >= end;
    range.value = String(m);
    const now = timed ? m : 720;
    const sky = skyAt(now);
    root.style.setProperty('--sky', sky);
    root.style.setProperty('--ink', skyInk(sky));
    const night = now < 400 || now > 1030;
    root.style.setProperty('--night', night ? '1' : '0');
    // Roofs are darker than the day and lighter than the night.
    root.style.setProperty('--far', night ? '#8c9ce0' : '#14204a');
    root.style.setProperty('--much', night ? '26%' : '42%');
    if (timed) {
      const { sun } = lampAt(Math.floor(m / 60));
      const way = (((m / 60 - (sun ? 6 : 18) + 24) % 24) / 12);
      lamp.hidden = false;
      lamp.classList.toggle('is-sun', sun);
      const { offsetWidth: w } = lamp.parentElement!;
      lamp.style.transform = `translate(${way * (w - lamp.offsetWidth)}px, ${clock.offsetTop + clock.offsetHeight - 8 + (1 - Math.sin(way * Math.PI)) * 50}px)`;
      clock.textContent = over ? start.clock : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    }
    for (const u of up) {
      const is = over || u.at <= m;
      if (is !== u.is) u.el.classList.toggle('is-up', (u.is = is));
    }
    runs.textContent = String(over ? totals.runs : ends.filter((t) => t <= m).length);
    const hanging = sheets.filter((s) => s.is);
    works.textContent = String(over ? totals.works : hanging.reduce((n, s) => n + Number(s.el.dataset.count), 0));
    if (oops) oops.textContent = String(up.filter((u) => u.is && u.el.matches('.ball')).length);
    if (frame) reach(things.findLast((t) => t.is)?.el);
    const line = says.findLast((s) => s.m <= m);
    if (over) say.innerHTML = start.say;
    else if (!line) say.textContent = '夜中の0時。まだ何もありません。';
    else if (say.dataset.no !== String(line.no)) {
      const a = document.createElement('a');
      a.href = `#entry-${line.no}`;
      a.textContent = line.say;
      say.replaceChildren(a);
    }
    say.dataset.no = over || !line ? '' : String(line.no);
    if (!timed) clock.textContent = over || !line ? start.clock : `第${line.no}回`;
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    root.classList.remove('is-running');
    document.documentElement.removeAttribute('data-busy');
    play.textContent = minute >= end ? 'もう一度見る' : 'つづきを見る';
    if (minute >= end) rest();
  };
  const go = () => {
    if (minute >= end) {
      rest();
      show(0);
    }
    root.classList.add('is-running');
    document.documentElement.setAttribute('data-busy', '');
    play.textContent = 'とめる';
    let before = performance.now();
    const step = (now: number) => {
      // A tab that was away does not skip what happened meanwhile.
      const dt = Math.min(100, now - before) / 1000;
      before = now;
      show(minute + (dt / (pace[Math.floor(minute / 60)] ?? 1)) * 60);
      if (minute >= end) {
        stop();
        chosen(minute);
      } else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  bar.hidden = false;
  play.addEventListener('click', () => {
    if (!frame) return go();
    stop();
    chosen(minute);
  }, { signal });
  range.addEventListener('input', () => {
    const to = Number(range.value);
    if (frame) stop();
    rest();
    show(to);
    play.textContent = to >= end ? start.play : 'ここから見る';
    chosen(to);
  }, { signal });
  say.addEventListener('click', () => frame && stop(), { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    document.documentElement.removeAttribute('data-busy');
  });
  shown = -1;
  show(end);
  rest();
}
