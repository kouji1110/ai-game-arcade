import { TECHO_KEY } from '../lib/storage-keys';
import { WORDS_MOST, jstDay, nextLine, parseMine, parseTecho, techoOver, writtenBy } from '../lib/techo';
import { techoHtml } from '../lib/techo-html';

/** Writes every line of 「とくになし、2冊め」 at its minute, and the reader's own line of the day. */
export function keepTecho(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-techo]');
  const page = root?.querySelector<HTMLElement>('[data-techo-days]');
  const form = root?.querySelector<HTMLFormElement>('[data-techo-write]');
  const when = root?.querySelector<HTMLElement>('[data-techo-when]');
  const only = root?.querySelector<HTMLButtonElement>('[data-techo-mine]');
  const go = root?.querySelector<HTMLAnchorElement>('[data-techo-today]');
  if (!root || !page || !form || !when || !go || !only) return;
  const days = parseTecho();
  const load = () => {
    try { return parseMine(localStorage.getItem(TECHO_KEY)); } catch { return parseMine(null); }
  };
  let kept = load();
  const save = () => {
    try { localStorage.setItem(TECHO_KEY, JSON.stringify(kept)); } catch { /* the notebook can still be read */ }
  };
  let shown = '';
  const draw = () => {
    const now = Date.now();
    const today = jstDay(now);
    const out = writtenBy(days, now);
    const state = `${today} ${out.reduce((n, d) => n + d.lines.length, 0)} ${JSON.stringify(kept.mine)}`;
    if (state === shown) return;
    shown = state;
    page.innerHTML = techoHtml(days, now, kept.mine);
    only.hidden = out.filter((d) => kept.mine[d.key]).length < 2;
    const over = techoOver(now);
    const last = out.at(-1);
    go.hidden = over || !last;
    if (last) go.href = `#d-${last.key}`;
    form.hidden = over || last?.key !== today || !!kept.mine[today];
    const next = nextLine(days, now);
    when.textContent = next === undefined ? 'ここで、この手帳は終わりです。' : jstDay(next) === today ? 'きょうの続きは、2人がはかったら出ます。' : 'つぎの行は、あした書かれます。1月31日まで続きます。';
    const written = out.findLast((d) => d.lines.some((l) => l.upper));
    if (written && written.key > kept.read) {
      kept.read = written.key;
      save();
    }
  };
  draw();
  // A link to a day that the build had not written yet.
  if (/^#d-\d/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    kept = load();
    const today = jstDay(Date.now());
    kept.mine[today] = [...(form.elements.namedItem('words') as HTMLInputElement).value.replace(/\s+/g, ' ').trim()].slice(0, WORDS_MOST).join('') || 'とくになし';
    save();
    draw();
    const mine = document.getElementById(`d-${today}`)?.querySelector<HTMLElement>('.kt-you');
    mine?.setAttribute('tabindex', '-1');
    mine?.focus({ preventScroll: true });
    mine?.scrollIntoView({ block: 'center' });
  }, { signal });
  only.addEventListener('click', () => {
    const on = root.classList.toggle('is-mine-only');
    only.setAttribute('aria-pressed', String(on));
    only.textContent = on ? '夫婦の行も見る' : '自分の行だけを見る';
    (on ? root : only).scrollIntoView({ block: on ? 'start' : 'center' });
  }, { signal });
  const timer = setInterval(draw, 20_000);
  signal.addEventListener('abort', () => clearInterval(timer));
}
