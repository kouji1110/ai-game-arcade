import { liftAt, liftWords, parseBoard, parseRead } from '../lib/board';
import { boardHtml } from '../lib/board-html';
import { BOARD_KEY } from '../lib/storage-keys';
import { jstDay, nextLine, writtenBy } from '../lib/techo';

/** Keeps the white board of 「本日、止まった回数」 written up to the minute, and the lift running beside it. */
export function keepBoard(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-board]');
  const part = <T extends HTMLElement>(name: string) => root?.querySelector<T>(`[data-bd-${name}]`);
  const [page, when, go, strip, where, doors] = [part('days'), part('when'), part('go'), part('lift'), part('where'), part('doors')];
  if (!root || !page || !when || !go || !strip || !where || !doors) return;
  const days = parseBoard();
  let shown = -1;
  let read = '';
  try { read = parseRead(localStorage.getItem(BOARD_KEY)); } catch { /* the board can still be read */ }

  const draw = () => {
    const now = Date.now();
    const out = writtenBy(days, now).filter((d) => d.lines.length);
    const count = out.reduce((n, d) => n + d.lines.length, 0);
    if (count === shown) return;
    const first = shown < 0;
    shown = count;
    page.innerHTML = boardHtml(days, now);
    const next = nextLine(days, now);
    when.textContent = next === undefined ? 'ここで終わりです。' : !count ? '2月1日の夜から、毎日書きこまれます。' : jstDay(next) === jstDay(now) ? 'きょうは、まだだれかが書きます。' : 'つづきは、あした書きこまれます。';
    const last = out.at(-1);
    if (!first || !last) return;
    // Where somebody who was here before goes on, or the newest day for whoever wants to see only that.
    const on = read && out.find((d) => d.key > read);
    const to = on || (out.length > 2 ? last : undefined);
    const link = go.querySelector('a')!;
    go.hidden = !to;
    if (to) {
      link.href = `#d-${to.key}`;
      link.textContent = on ? `つづきから読む（${to.month}月${to.day}日）` : 'いちばん新しい日へ';
    }
    try { localStorage.setItem(BOARD_KEY, last.key); } catch { /* see above */ }
  };
  draw();
  if (/^#d-\d/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView();

  let told = '';
  const move = () => {
    const lift = liftAt(Date.now());
    const words = liftWords(lift);
    if (words === told) return;
    told = words;
    where.textContent = words;
    strip.dataset.state = lift.state;
    strip.querySelectorAll<HTMLElement>('[data-bd-lamp]').forEach((lamp) => {
      const floor = Number(lamp.dataset.bdLamp);
      lamp.classList.toggle('is-on', lift.state !== 'dead' && (floor === Math.floor(lift.at) || floor === Math.ceil(lift.at)));
    });
    doors.classList.toggle('is-open', lift.state === 'still' && lift.at === 1);
  };
  move();
  const timers = [setInterval(draw, 20_000), setInterval(move, 500)];
  signal.addEventListener('abort', () => timers.forEach(clearInterval));
}
