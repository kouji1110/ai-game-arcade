import { CHECKS, KAGI_KEY, ago, another, clock, parseKagi, settle, sitterOf, undo, whichDay, type Kagi } from '../../lib/kagi';
import { ANIMAL, PEEK } from './art';

/** A second press of the same spot must not undo the first: the big button rests this long after it has changed. */
const REST_MS = 1200;

export function startKagi(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kg]');
  if (!root) return;
  const el = <T extends HTMLElement = HTMLElement>(name: string): T => root.querySelector<T>(`[data-${name}]`)!;
  const animal = root.querySelector<SVGElement>('[data-animal]')!;
  const peek = root.querySelector<SVGElement>('[data-peek]')!;
  const main = el<HTMLButtonElement>('main');
  const more = el<HTMLButtonElement>('more');
  const chips = el('chips');

  let kept = true;
  const read = (): Kagi | null => {
    try {
      return parseKagi(localStorage.getItem(KAGI_KEY));
    } catch {
      kept = false;
      return null;
    }
  };
  const write = () => {
    try {
      localStorage.setItem(KAGI_KEY, JSON.stringify(state));
      kept = true;
    } catch {
      kept = false;
    }
  };

  let state = settle(read(), Date.now(), Math.random());
  let said = '';
  let resting = 0;

  const render = () => {
    const now = Date.now();
    const s = sitterOf(state.sitter);
    const { phase } = state;
    root.dataset.phase = phase;
    root.dataset.sitter = s.id;
    root.style.setProperty('--wall', s.wall);
    root.style.setProperty('--door', s.door);
    root.style.setProperty('--inside', s.inside);
    root.style.setProperty('--on-wall', s.ink);
    if (animal.dataset.id !== s.id) {
      animal.dataset.id = s.id;
      animal.innerHTML = ANIMAL[s.id]!;
      peek.innerHTML = PEEK[s.id]!;
    }
    el('picture').setAttribute('aria-label', phase === 'out' ? `閉まったドア。${s.peek}` : `開いた玄関に、${s.name}がいます。`);
    for (const part of root.querySelectorAll<HTMLElement>('[data-in]')) part.hidden = !part.dataset.in!.split(' ').includes(phase);
    for (const name of root.querySelectorAll<HTMLElement>('[data-name]')) name.textContent = s.name;
    el('now').textContent = s.now;
    el('say').textContent = `「${s.say}」`;
    el('back').textContent = `「${s.back}」`;
    if (state.lockedAt) {
      el('day').textContent = whichDay(state.lockedAt, now);
      el('time').textContent = clock(state.lockedAt);
      el('ago').textContent = ago(state.lockedAt, now);
    }
    main.textContent = phase === 'ready' ? '鍵をしめた' : phase === 'out' ? 'ただいま' : 'また出かける';
    el('unkept').hidden = kept;

    const chosen = CHECKS.filter((c) => state.checks.includes(c.id));
    for (const chip of chips.querySelectorAll<HTMLButtonElement>('button')) chip.setAttribute('aria-pressed', String(state.checks.includes(chip.dataset.check!)));
    const mine = el('mine');
    mine.hidden = phase !== 'ready' || chosen.length === 0;
    for (const button of mine.querySelectorAll<HTMLButtonElement>('button')) {
      const id = button.dataset.check!;
      const at = state.done[id];
      button.hidden = !state.checks.includes(id);
      button.setAttribute('aria-pressed', String(at !== undefined));
      button.querySelector('small')!.textContent = at === undefined ? '' : clock(at);
    }
    el('watch').textContent = said;
    el('watch').hidden = phase !== 'ready' || !said;
    const list = el('list');
    list.hidden = phase !== 'out' || chosen.length === 0;
    list.replaceChildren(
      ...chosen.map((c) => {
        const li = document.createElement('li');
        const at = state.done[c.id];
        li.className = at === undefined ? 'kg-not' : 'kg-did';
        li.textContent = at === undefined ? `${c.name}は、押していません` : `${c.name} ${clock(at)}`;
        return li;
      }),
    );
  };

  const change = (next: Kagi) => {
    state = next;
    write();
    render();
  };

  const refresh = () => {
    // Another tab may have locked the door since.
    const stored = read();
    const next = settle(stored ?? state, Date.now(), Math.random());
    if (next.sitter !== state.sitter || next.phase !== state.phase) said = '';
    state = next;
    render();
  };

  main.addEventListener('click', () => {
    const now = Date.now();
    if (now < resting) return;
    resting = now + REST_MS;
    said = '';
    if (state.phase === 'ready') {
      change({ ...state, phase: 'out', lockedAt: now, backAt: 0 });
      navigator.vibrate?.(30);
    } else if (state.phase === 'out') change({ ...state, phase: 'home', backAt: now });
    else change(another(state, now, Math.random()));
    // The words above and the door are what answers: bring them back if the page was scrolled.
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
  });

  el('other').addEventListener('click', () => {
    said = '';
    change(another(state, Date.now(), Math.random()));
  });
  el('undo').addEventListener('click', () => {
    resting = 0;
    change(undo(state));
  });
  more.addEventListener('click', () => {
    chips.hidden = !chips.hidden;
    more.setAttribute('aria-expanded', String(!chips.hidden));
    if (!chips.hidden) chips.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  chips.addEventListener('click', (e) => {
    const id = (e.target as Element).closest<HTMLElement>('[data-check]')?.dataset.check;
    if (!id) return;
    said = '';
    change({ ...state, checks: state.checks.includes(id) ? state.checks.filter((c) => c !== id) : [...state.checks, id] });
  });
  el('mine').addEventListener('click', (e) => {
    const id = (e.target as Element).closest<HTMLElement>('[data-check]')?.dataset.check;
    const check = CHECKS.find((c) => c.id === id);
    if (!check) return;
    const done = { ...state.done };
    if (done[check.id]) {
      delete done[check.id];
      said = '';
    } else {
      done[check.id] = Date.now();
      said = `${check.name}は、${sitterOf(state.sitter).name}が見ています`;
    }
    change({ ...state, done });
  });

  document.querySelector('[data-kg-clear]')?.addEventListener('click', () => {
    try {
      localStorage.removeItem(KAGI_KEY);
    } catch {
      /* nothing was kept */
    }
    state = settle(null, Date.now(), Math.random());
    said = '';
    render();
    document.querySelector('[data-kg-cleared]')!.textContent = '消しました。';
  });

  const timer = setInterval(refresh, 20_000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refresh(), { signal });
  window.addEventListener('pageshow', refresh, { signal });
  window.addEventListener('storage', (e) => e.key === KAGI_KEY && refresh(), { signal });
  signal.addEventListener('abort', () => clearInterval(timer));

  write();
  render();
  root.dataset.ready = '';
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('kg-live')));
}
