/**
 * うそさがし (/mysteries/uso/<slug>/): a line that is pressed is held up in the bar at the foot of the window, in the hand
 * of its own paper, while the other records are read. Two held lines are compared (src/lib/uso.ts).
 */
import { decodeSealed } from '../lib/sealed';
import { USO_KEY, judge, parseUso, usoResult, type UsoAnswer, type UsoState } from '../lib/uso';

const el = (tag: string, props: Record<string, string>, ...inside: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) e.setAttribute(k, v);
  e.append(...inside);
  return e;
};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The letter size of the page: 「文字を大きく」 makes it larger. */
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

/** How many columns the words of an entry fill. */
function columnsOf(entry: HTMLElement, pitch: number): number {
  const rects = [...entry.querySelectorAll('.uso-text, .is-genkou .uso-at')].flatMap((e) => [...e.getClientRects()]);
  return Math.round((Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left))) / pitch);
}

/**
 * Records written from top to bottom: as tall as it takes for all their columns to stand side by side on the paper.
 * Every width is counted and written down, because browsers do not agree on how wide an upright box comes out by itself.
 * A browser that cannot turn a button upright keeps the record level.
 */
function standUp(sheet: HTMLElement): void {
  const body = sheet.querySelector<HTMLElement>('.uso-body')!;
  const kind = sheet.dataset.usoUpright;
  const entries = [...body.querySelectorAll<HTMLElement>('li')];
  sheet.classList.add('is-up');
  const room = body.clientWidth;
  // ledger: ruled columns; genkou: squares; kisoku: free columns
  // Every entry is at least two columns wide: enough for a finger, and none looks different from the others.
  const free = kind === 'kisoku' ? 1 : 0;
  const columns = Math.max(entries.length * 2 + free, Math.floor(room / (rem() * (kind === 'genkou' ? 1.5 : 1.62))));
  const pitch = room / columns;
  const step = kind === 'genkou' ? pitch : rem();
  body.style.setProperty('--p', `${pitch}px`);
  body.style.setProperty('--gap', '0px');
  for (const li of entries) li.style.width = `${room}px`;
  let rows = 12;
  let wide: number[] = [];
  for (; rows < 60; rows++) {
    body.style.setProperty('--h', `${rows * step}px`);
    wide = entries.map((li) => Math.max(2, columnsOf(li, pitch)));
    if (wide.reduce((a, n) => a + n, 0) + free <= columns) break;
  }
  const line = entries[0]!.querySelector('.uso-text')!.getClientRects()[0]!;
  if (rows === 60 || line.height < line.width) {
    sheet.classList.remove('is-up');
    for (const li of entries) li.style.width = '';
    return;
  }
  entries.forEach((li, i) => (li.style.width = `${wide[i]! * pitch}px`));
  // On a board the columns are spread over its whole width.
  if (free) body.style.setProperty('--gap', `${((columns - wide.reduce((a, n) => a + n, 0)) * pitch) / (entries.length - 1) / 2}px`);
}

export function usoPage(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-uso]');
  if (!root) return;
  const slug = root.dataset.uso!;
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-uso-${name}]`)!;
  const unseal = (id: string) => decodeSealed(document.getElementById(id)!.textContent ?? '');
  const answer = JSON.parse(unseal('uso-answer')) as UsoAnswer;
  const lines = [...root.querySelectorAll<HTMLButtonElement>('[data-line]')];
  const lineOf = (id: string) => lines.find((l) => l.dataset.line === id)!;
  const textOf = (id: string) => lineOf(id).querySelector('.uso-text')!.textContent!;
  const [bar, say, held, picked, open, share] = ['bar', 'say', 'held', 'picked', 'open', 'share'].map((n) => $(n));
  const check = $<HTMLButtonElement>('check');
  const hint = $<HTMLButtonElement>('hint');
  let picks: string[] = [];

  /* ---------- the papers that stand upright ---------- */
  const upright = [...root.querySelectorAll<HTMLElement>('[data-uso-upright]')];
  let fitted = '';
  const fit = (again = false) => {
    const now = `${root.clientWidth}/${rem()}`;
    if (now === fitted && !again) return;
    fitted = now;
    upright.forEach(standUp);
  };
  fit();
  const watch = new ResizeObserver(() => {
    fit();
    root.style.setProperty('--bar', `${bar.offsetHeight}px`);
  });
  watch.observe(root);
  watch.observe(bar);
  signal.addEventListener('abort', () => watch.disconnect());
  // Another font, other columns.
  document.fonts?.addEventListener('loadingdone', () => fit(true), { signal });

  /* ---------- what is kept ---------- */
  const load = () => {
    try {
      return parseUso(localStorage.getItem(USO_KEY));
    } catch {
      return {};
    }
  };
  let state: UsoState = load()[slug] ?? { tries: 0, hints: 0, done: '' };
  const save = () => {
    try {
      localStorage.setItem(USO_KEY, JSON.stringify({ ...load(), [slug]: state }));
    } catch {
      // Private windows: the page still works, it only forgets.
    }
  };

  /* ---------- holding lines up ---------- */
  const go = (to: Element) => to.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  /** Back to a line: into the middle of what the bar leaves free. (`scrollIntoView` turns its axes for an upright line.) */
  const goBack = (line: HTMLElement) => {
    const r = line.getBoundingClientRect();
    const free = innerHeight - bar.offsetHeight;
    scrollTo({ top: scrollY + r.top - Math.max(12, (free - r.height) / 2), behavior: calm() ? 'auto' : 'smooth' });
  };
  /** Who says it, or where and when it is written. */
  const source = (line: HTMLElement) => {
    const paper = line.closest('.uso-doc')!;
    const text = (from: Element | null | undefined, name: string) => from?.querySelector(name)?.textContent?.trim() ?? '';
    return text(line.closest('.uso-person'), '.uso-who') || [text(paper, 'h2'), text(line, '.uso-at')].filter(Boolean).join('・');
  };
  const slip = (id: string) => {
    const line = lineOf(id);
    const paper = line.closest('.uso-doc')!;
    const back = el('button', { type: 'button', class: 'uso-slip-line' }, el('small', {}, source(line)), el('span', {}, textOf(id)));
    back.setAttribute('aria-label', `${source(line)}「${textOf(id)}」の所へもどる`);
    back.addEventListener('click', () => goBack(line));
    const drop = el('button', { type: 'button', class: 'uso-slip-drop', 'aria-label': `「${textOf(id)}」を選ぶのをやめる` }, '×');
    drop.addEventListener('click', () => {
      press(id);
      line.focus({ preventScroll: true });
    });
    return el('div', { class: 'uso-slip', 'data-hand': (paper as HTMLElement).dataset.usoHand ?? '' }, back, drop);
  };
  const showPicks = () => {
    for (const l of lines) l.setAttribute('aria-pressed', String(picks.includes(l.dataset.line!)));
    held.replaceChildren(...picks.map(slip));
    check.disabled = picks.length < 2;
    picked.hidden = picks.length > 0;
    bar.dataset.held = String(picks.length);
  };
  const quiet = () => say.replaceChildren();
  function press(id: string): void {
    if (state.done) return;
    // A third line takes the place of the older one.
    picks = picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id].slice(-2);
    quiet();
    showPicks();
  }
  for (const l of lines) l.addEventListener('click', () => press(l.dataset.line!));

  /* ---------- from one record to the next ---------- */
  const tabs = [...root.querySelectorAll<HTMLAnchorElement>('.uso-tabs a')];
  const papers = tabs.map((t) => document.getElementById(t.hash.slice(1))!);
  tabs.forEach((t, i) =>
    t.addEventListener('click', (e) => {
      e.preventDefault();
      go(papers[i]!);
    }),
  );
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const tab = tabs[papers.indexOf(e.target as HTMLElement)]!;
        if (e.isIntersecting) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
      }
    },
    { rootMargin: '-30% 0px -69% 0px' },
  );
  papers.forEach((p) => seen.observe(p));
  signal.addEventListener('abort', () => seen.disconnect());

  /* ---------- answering ---------- */
  const tell = (label: string, text: string[]) => {
    const close = el('button', { type: 'button', class: 'uso-slip-drop', 'aria-label': 'とじる' }, '×');
    close.addEventListener('click', quiet);
    say.replaceChildren(el('div', {}, el('strong', {}, label), ...text.map((t) => el('p', {}, t))), close);
  };
  const hintLabel = () => {
    hint.textContent = state.hints >= answer.hints.length ? '答えを見る' : state.hints ? `ヒント ${state.hints + 1}` : 'ヒント';
  };
  const reveal = (move: boolean) => {
    picks = [answer.lie, answer.proofs[0]!];
    showPicks();
    root.classList.add('is-done');
    bar.hidden = true;
    $('how').textContent = state.done === 'found' ? `${state.tries}回目で見つけました` : '答えを見ました';
    $('lie').textContent = textOf(answer.lie);
    $('truth').innerHTML = unseal('uso-truth');
    share.hidden = state.done !== 'found';
    open.hidden = false;
    if (move) {
      open.focus({ preventScroll: true });
      go(open);
    }
  };
  check.addEventListener('click', () => {
    if (picks.length < 2 || state.done) return;
    const verdict = judge(answer, picks[0]!, picks[1]!);
    state = { ...state, tries: state.tries + 1, done: verdict.solved ? 'found' : '' };
    save();
    if (verdict.solved) reveal(true);
    else tell('まだ、くずせません', verdict.say);
  });
  hint.addEventListener('click', () => {
    if (state.hints >= answer.hints.length) {
      state = { ...state, done: 'shown' };
      save();
      reveal(true);
      return;
    }
    tell(`ヒント ${state.hints + 1}`, [answer.hints[state.hints]!]);
    state = { ...state, hints: state.hints + 1 };
    save();
    hintLabel();
  });
  $('again').addEventListener('click', () => {
    state = { tries: 0, hints: 0, done: '' };
    save();
    picks = [];
    root.classList.remove('is-done');
    open.hidden = true;
    bar.hidden = false;
    quiet();
    showPicks();
    hintLabel();
    root.scrollIntoView();
  });
  share.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`${usoResult(root.dataset.title!, state)}\n${location.origin}${location.pathname}`);
      share.textContent = 'コピーしました';
    } catch {
      share.textContent = 'コピーできませんでした';
    }
  });
  hintLabel();
  showPicks();
  if (state.done) reveal(false);
}
