import { CHART, LINE, LINES, chartRows, decodeKnit, encodeKnit, linesOf } from '../lib/knit';

/** What the work in the frame offers (public/art/hodoite-amu/index.html). */
interface Needles {
  say(words: { lines: string[]; chart: string[] | null }, now?: boolean): void;
  tell?: (what: 'knit' | 'done', wool?: string[]) => void;
}
const HEART = ['', '', '...##...##', '..####.####', '..#########', '..#########', '...#######', '....#####', '.....###', '......#'];
const EMPTY = '.'.repeat(CHART.cols * CHART.rows);

/** The desk beside 「ほどいて、編む」 (src/components/KnitDesk.astro). */
export function knitDesk(signal: AbortSignal): void {
  const form = document.querySelector<HTMLFormElement>('[data-knit]');
  const frame = document.getElementById('art-frame') as HTMLIFrameElement | null;
  if (!form || !frame) return;
  const at = <T extends HTMLElement>(name: string) => form.querySelector<T>(`[data-knit-${name}]`)!;
  const field = form.querySelector('textarea')!;
  const more = form.querySelector('details')!;
  const canvas = at<HTMLCanvasElement>('chart');
  const g = canvas.getContext('2d')!;
  const say = at('say');
  const send = at<HTMLButtonElement>('send');
  const on = { signal };

  let wool = ['#e8ddc4', '#2e3a55', '#a3463b'];
  let pick = '#';
  let cells = [...EMPTY];
  /** A picture came with the parcel: it stays in, though its drawer is shut. */
  let sent = false;
  let cursor = -1;
  let asked: { text: string; chart: string } | null = null;

  const paint = () => {
    const [w, h] = [canvas.width / CHART.cols, canvas.height / CHART.rows];
    for (const [i, c] of cells.entries()) {
      const [x, y] = [(i % CHART.cols) * w, Math.floor(i / CHART.cols) * h];
      g.fillStyle = wool['.#o'.indexOf(c)]!;
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgb(120 110 95 / 0.35)';
      g.fillRect(x, y, w, 1);
      g.fillRect(x, y, 1, h);
      if (i !== cursor) continue;
      g.lineWidth = 3;
      for (const [d, col] of [[1.5, '#fff'], [4.5, '#14181a']] as const) {
        g.strokeStyle = col;
        g.strokeRect(x + d, y + d, w - 2 * d, h - 2 * d);
      }
    }
    for (const b of form.querySelectorAll<HTMLElement>('[data-wool]')) b.style.setProperty('--wool', wool['.#o'.indexOf(b.dataset.wool!)]!);
  };
  const cellAt = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * CHART.cols);
    const y = Math.floor(((e.clientY - box.top) / box.height) * CHART.rows);
    return x < 0 || y < 0 || x >= CHART.cols || y >= CHART.rows ? -1 : y * CHART.cols + x;
  };

  // A stroke paints; a finger that goes up or down moves the page, and what it had touched stays as it was.
  let before: string[] | null = null;
  let ink = pick;
  canvas.addEventListener('pointerdown', (e) => {
    const i = cellAt(e);
    if (i < 0 || !e.isPrimary) return;
    before = [...cells];
    // The same colour once more takes the stitch away.
    ink = cells[i] === pick ? '.' : pick;
    cells[i] = ink;
    cursor = -1;
    paint();
  }, on);
  canvas.addEventListener('pointermove', (e) => {
    const i = cellAt(e);
    if (!before || i < 0) return;
    cells[i] = ink;
    paint();
  }, on);
  window.addEventListener('pointerup', () => (before = null), on);
  canvas.addEventListener('pointercancel', () => {
    if (before) cells = before;
    before = null;
    paint();
  }, on);
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -CHART.cols, ArrowDown: CHART.cols }[e.key];
    if (step) cursor = cursor < 0 ? 0 : (cursor + step + cells.length) % cells.length;
    else if (e.key === ' ' && cursor >= 0) cells[cursor] = cells[cursor] === pick ? '.' : pick;
    else return;
    e.preventDefault();
    paint();
  }, on);
  canvas.addEventListener('blur', () => { cursor = -1; paint(); }, on);

  for (const b of form.querySelectorAll<HTMLButtonElement>('[data-wool]')) {
    b.addEventListener('click', () => {
      pick = b.dataset.wool!;
      for (const o of form.querySelectorAll('[data-wool]')) o.setAttribute('aria-pressed', String(o === b));
    }, on);
  }
  at('heart').addEventListener('click', () => {
    cells = [...HEART.map((r) => r.padEnd(CHART.cols, '.')).join('').padEnd(EMPTY.length, '.')];
    paint();
  }, on);
  at('clear').addEventListener('click', () => {
    cells = [...EMPTY];
    paint();
  }, on);

  const needles = () => (frame.contentWindow as (Window & { __knit?: Needles }) | null)?.__knit;
  const words = (k: { text: string; chart: string }) => ({ lines: linesOf(k.text) ?? [], chart: chartRows(k.chart) });
  const knit = (now = false) => {
    const n = needles();
    if (!n || !asked) return;
    n.tell = (what, colours) => {
      if (colours) {
        wool = colours;
        paint();
      }
      if (what === 'knit') say.textContent = '下の段から編んでいます。';
      if (what === 'done') {
        say.textContent = '編みあがりました。';
        send.hidden = false;
      }
    };
    n.say(words(asked), now);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const lines = linesOf(field.value);
    const chart = more.open || sent ? cells.join('') : '';
    if (!lines) return void (say.textContent = `長すぎて入りません。${LINE}字ずつ${LINES}行までです。`);
    if (!lines.length && !chartRows(chart)) {
      say.textContent = '言葉か絵を入れてください。';
      return field.focus();
    }
    asked = { text: lines.join('\n'), chart };
    field.value = asked.text; // as it was broken into lines
    history.replaceState(history.state, '', `#ami=${encodeKnit(asked)}`);
    send.hidden = true;
    say.textContent = 'いまの編みものをほどいています。';
    at('got').hidden = true;
    field.blur();
    knit();
    const stage = document.getElementById('art-stage');
    if (stage && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, on);

  send.addEventListener('click', async () => {
    const url = location.href;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text: '編みものを送ります。', url });
      await navigator.clipboard.writeText(`編みものを送ります。\n${url}`);
      say.textContent = 'リンクをコピーしました。開いた人の前で、はじめから編まれます。';
    } catch (e) {
      if ((e as Error).name !== 'AbortError') say.textContent = 'コピーできませんでした。上のアドレスをそのまま送ってください。';
    }
  }, on);

  // A parcel: the wool lies there for a moment as it is, then it is undone and knitted into the words before their eyes.
  const got = decodeKnit(/^#ami=([\w-]+)$/.exec(location.hash)?.[1] ?? '');
  if (got) {
    asked = got;
    at('got').hidden = false;
    field.value = got.text;
    if (got.chart) {
      cells = [...got.chart];
      sent = true;
    }
  }
  let fresh = Boolean(got);
  const arrived = () => {
    if (!needles()) return;
    if (fresh) {
      fresh = false;
      setTimeout(() => { if (!signal.aborted) knit(); }, 1400);
    } else knit(true); // another number: the same words in other colours
  };
  frame.addEventListener('load', arrived, on);
  if (frame.contentDocument?.readyState === 'complete') arrived();
  paint();
}
