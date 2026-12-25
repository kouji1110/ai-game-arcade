import {
  MAX_KIDS,
  MONEY,
  TIERS,
  YEAR,
  MAX_AMOUNT,
  amountOf,
  forAll,
  future,
  gradeLabel,
  kidName,
  knobFor,
  knobMax,
  knobStep,
  memo,
  moneyName,
  newYear,
  parseAmount,
  readKnob,
  readState,
  sampleState,
  setOwn,
  split,
  turnKnob,
  yen,
  type Kid,
  type Knob,
  type Limit,
  type Mode,
  type State,
} from '../../lib/otoshidama';
import { bagSvg, paperOf, pileSvg } from './bag';

const KEY = 'tool:otoshidama:state';
/** How long one year stays when the years go by. */
const YEAR_MS = 900;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};

export function startOtoshidama(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-otoshidama]');
  if (!root) return;
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const all = <T extends HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const bagsEl = q('[data-bags]');
  const editEl = q<HTMLFormElement>('[data-edit]');
  const goneEl = q('[data-gone]');
  const range = q<HTMLInputElement>('[data-range]');
  const playBtn = q<HTMLButtonElement>('[data-play]');

  let saved: unknown = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    /* 読めなければ見本から */
  }
  let state: State = readState(saved);
  /** Years after YEAR that lie on the cloth. */
  let after = 0;
  /** The envelope being changed. */
  let open: number | null = null;
  /** The one just taken away, until something else is changed. */
  let gone: { kid: Kid; index: number } | null = null;
  let timer = 0;

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* 保存できなくても、開いているあいだは使える */
    }
  };
  const isSample = () => JSON.stringify(state) === JSON.stringify(sampleState());

  // ---- The cloth ----

  /** What each envelope showed last, so that only a changed one is drawn again and lets its money slide out. */
  const shown = new Map<number, string>();

  const renderBags = () => {
    const now = newYear(state, after);
    const list: HTMLElement[] = state.kids.map((kid, i) => {
      const share = now.shares.find((s) => s.index === i);
      const old = bagsEl.querySelector<HTMLElement>(`[data-bag="${i}"]`);
      const li = old ?? el('li');
      const name = kidName(kid, i);
      const key = share ? `${name}|${share.level}|${share.amount}|${state.thousandOnly}` : `${name}|-`;
      if (!old || shown.get(i) !== key) {
        li.dataset.bag = String(i);
        const b = li.querySelector('button') ?? el('button');
        b.type = 'button';
        if (share) {
          const counts = split(share.amount, state.thousandOnly);
          b.className = 'od-bag';
          b.innerHTML = bagSvg(i, name, gradeLabel(share.level), counts);
          b.append(el('b', '', yen(share.amount)));
          b.setAttribute('aria-label', `${name}、${gradeLabel(share.level)}、${yen(share.amount)}。この袋を直す`);
        } else {
          b.className = 'od-bag is-over';
          b.replaceChildren(el('span', '', name), el('small', '', 'おしまい'));
          b.setAttribute('aria-label', `${name}には、もうあげない年。この袋を直す`);
        }
        if (!li.contains(b)) li.replaceChildren(b);
        shown.set(i, key);
      }
      li.querySelector('button')!.setAttribute('aria-pressed', String(open === i));
      return li;
    });
    if (state.kids.length < MAX_KIDS && after === 0) {
      const li = el('li');
      const b = el('button', 'od-bag od-add');
      b.type = 'button';
      b.dataset.add = '';
      b.append(el('span', '', '＋'), el('small', '', '子どもを足す'));
      li.append(b);
      list.push(li);
    }
    bagsEl.replaceChildren(...list);
    bagsEl.dataset.n = String(list.length);
    bagsEl.style.setProperty('--n', String(list.length));
  };

  const renderSum = () => {
    const now = newYear(state, after);
    for (const e of all('[data-example]')) e.hidden = !isSample() || (after > 0 && e.closest('[data-hint]') !== null);
    q('[data-when]').textContent = `${YEAR + after}年`;
    q('[data-total]').textContent = yen(now.total);
    const purse = MONEY.filter((m) => now.counts[m]).map((m) => {
      const li = el('li');
      li.innerHTML = pileSvg(m, now.counts[m]);
      li.append(el('span', '', moneyName(m)), el('b', '', `${now.counts[m]}枚`));
      return li;
    });
    q('[data-purse]').replaceChildren(...purse);
    q('[data-purse]').dataset.n = String(purse.length);
    q('[data-memo]').textContent = memo(state);
  };

  const renderYears = () => {
    const f = future(state);
    const n = f.years.length;
    q('[data-years]').hidden = open !== null || !n;
    const last = f.last;
    const names = last?.shares.map((x) => x.name).join('と') ?? '';
    q('[data-last]').textContent = last && after > 0 && after === n - 1 ? `この年でさいご。${names}へ。` : '';
    if (!n || !f.max) return;
    const ahead = q('[data-ahead]');
    ahead.replaceChildren(el('span', '', n > 1 ? `${last!.year}年までぜんぶで` : '今年でさいご。'), el('b', '', yen(f.total)));
    if (n > 1 && after === 0) ahead.append(el('small', '', '棒の色は袋の色。押すと、その年へ。'));
    q('[data-bars]').replaceChildren(
      ...f.years.map((y, i) => {
        const bar = el('span', i === after ? 'is-now' : '');
        const pile = el('i');
        for (const x of y.shares) {
          const part = el('em');
          part.style.height = `${(x.amount / f.max!.total) * 100}%`;
          part.style.background = paperOf(x.index).paper;
          pile.append(part);
        }
        const word = i === after || i === 0 || i === n - 1 ? String(y.year) : '';
        bar.append(pile, el('small', '', Math.abs(i - after) === 1 && word && n > 8 ? '' : word));
        return bar;
      }),
    );
    range.max = String(n - 1);
    range.value = String(after);
    range.disabled = n < 2;
    range.setAttribute('aria-valuetext', `${YEAR + after}年、${yen(newYear(state, after).total)}`);
    q('[data-table]').replaceChildren(
      ...f.years.map((y) => {
        const tr = el('tr');
        const th = el('th', '', String(y.year));
        th.scope = 'row';
        const who = el('td');
        for (const x of y.shares) who.append(el('span', 'nw', `${x.name} ${yen(x.amount)}`), ' ');
        tr.append(th, who, el('td', '', yen(y.total)));
        return tr;
      }),
    );
  };

  // ---- Changing ----

  let typing: HTMLInputElement | null = null;
  const put = (input: HTMLInputElement, text: string) => {
    // Not under somebody's fingers: the sum follows while they type.
    if (input !== typing) input.value = text;
  };

  const renderEdit = () => {
    const kid = open === null ? undefined : state.kids[open];
    editEl.hidden = !kid;
    if (!kid) return;
    put(q<HTMLInputElement>('[data-name]'), kid.name);
    q<HTMLInputElement>('[data-name]').placeholder = `${open! + 1}人目`;
    q<HTMLSelectElement>('[data-grade]').value = String(kid.level);
    const knob = knobFor(kid.level, state);
    q('[data-all]').hidden = !kid.extra || knob === 'perAge';
    q('[data-all]').textContent = knob === 'same' ? 'みんな、この金額にする' : `${typeof knob === 'number' ? TIERS[knob]!.label : ''}はみんな、この金額にする`;
    put(q<HTMLInputElement>('[data-amount]'), amountOf(kid, kid.level, state).toLocaleString('ja-JP'));
  };

  const renderRule = () => {
    const rule = state.mode;
    for (const e of all('[data-rule]')) e.hidden = e.dataset.rule !== rule;
    for (const li of all('[data-step]')) {
      const knob = knobOfRow(li);
      const v = readKnob(knob, state);
      put(li.querySelector('input')!, v.toLocaleString('ja-JP'));
      const [less, more] = li.querySelectorAll('button');
      less!.disabled = v <= 0;
      more!.disabled = v >= knobMax(knob);
    }
    for (const r of all<HTMLInputElement>('input[name="od-mode"]')) r.checked = r.value === state.mode;
    q('[data-thousand]').setAttribute('aria-pressed', String(state.thousandOnly));
    q('[data-thousand]').textContent = `${state.thousandOnly ? '✓ ' : ''}千円札だけで入れる`;
    for (const b of all('[data-limit]')) b.setAttribute('aria-pressed', String(b.dataset.limit === state.limit));
  };
  const knobOfRow = (li: HTMLElement): Knob => (li.dataset.step === 'same' || li.dataset.step === 'perAge' ? li.dataset.step : Number(li.dataset.step));

  const render = () => {
    after = Math.min(after, Math.max(0, future(state).years.length - 1));
    renderBags();
    renderSum();
    renderYears();
    renderEdit();
    renderRule();
    goneEl.hidden = !gone;
    if (gone) goneEl.querySelector('span')!.textContent = `${kidName(gone.kid, gone.index)}の袋をなくしました。`;
  };
  const changed = () => {
    save();
    render();
  };
  const stop = () => {
    window.clearTimeout(timer);
    timer = 0;
    playBtn.textContent = after > 0 && after >= Number(range.max) ? 'はじめの年へ' : '年を進める';
  };
  signal.addEventListener('abort', () => window.clearTimeout(timer));

  const openBag = (i: number | null) => {
    stop();
    if (i !== null) after = 0;
    open = i;
    render();
    stop();
    if (i !== null) editEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  bagsEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    gone = null;
    if (b.dataset.add !== undefined) {
      state.kids.push({ name: '', level: 1 });
      save();
      openBag(state.kids.length - 1);
      return;
    }
    const i = Number(b.closest<HTMLElement>('[data-bag]')!.dataset.bag);
    openBag(open === i ? null : i);
    bagsEl.querySelector<HTMLElement>(`[data-bag="${i}"] button`)?.focus({ preventScroll: true });
  });

  editEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const i = open;
    openBag(null);
    bagsEl.querySelector<HTMLElement>(`[data-bag="${i}"] button`)?.focus({ preventScroll: true });
  });
  q<HTMLInputElement>('[data-name]').addEventListener('input', (e) => {
    if (open === null) return;
    typing = e.target as HTMLInputElement;
    state.kids[open]!.name = typing.value;
    changed();
    typing = null;
  });
  q('[data-grade]').addEventListener('change', (e) => {
    if (open === null) return;
    const { name } = state.kids[open]!;
    state.kids[open] = { name, level: Number((e.target as HTMLSelectElement).value) };
    changed();
  });
  // The three of the sample are nobody's children: one press, and the first envelope waits for a name.
  q('[data-own]').addEventListener('click', () => {
    state.kids = [{ name: '', level: 1 }];
    shown.clear();
    save();
    openBag(0);
    root.querySelector<HTMLInputElement>('[data-name]')!.focus({ preventScroll: true });
  });
  q('[data-remove]').addEventListener('click', () => {
    if (open === null) return;
    gone = { kid: state.kids.splice(open, 1)[0]!, index: open };
    shown.clear();
    save();
    openBag(null);
    goneEl.querySelector('button')!.focus({ preventScroll: true });
  });
  goneEl.querySelector('button')!.addEventListener('click', () => {
    if (!gone) return;
    state.kids.splice(gone.index, 0, gone.kid);
    gone = null;
    shown.clear();
    changed();
  });

  /** An amount with − and ＋ beside it: in the open envelope and in the list of the rules. */
  const amountField = (box: HTMLElement, input: HTMLInputElement, max: number, by: number, now: () => number, turn: (v: number) => State) => {
    const set = (v: number) => {
      gone = null;
      state = turn(v);
      changed();
    };
    input.addEventListener('focus', () => input.select());
    input.addEventListener('blur', () => {
      const v = parseAmount(input.value, max);
      if (v !== null && v !== now()) set(v);
      input.value = now().toLocaleString('ja-JP');
    });
    input.addEventListener('input', (e) => {
      const v = (e as InputEvent).isComposing ? null : parseAmount(input.value, max);
      if (v === null || v === now()) return;
      typing = input;
      set(v);
      typing = null;
    });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      input.blur();
    });
    box.addEventListener('click', (e) => {
      const way = Number((e.target as HTMLElement).closest<HTMLElement>('[data-turn]')?.dataset.turn);
      if (way) set(now() + way * by);
    });
  };
  amountField(
    editEl,
    q<HTMLInputElement>('[data-amount]'),
    MAX_AMOUNT,
    500,
    () => (open === null ? 0 : amountOf(state.kids[open]!, state.kids[open]!.level, state)),
    (v) => (open === null ? state : setOwn(open, v, state)),
  );
  for (const li of all('[data-step]')) {
    const knob = knobOfRow(li);
    amountField(li, li.querySelector('input')!, knobMax(knob), knobStep(knob), () => readKnob(knob, state), (v) => turnKnob(knob, v, state));
  }
  q('[data-all]').addEventListener('click', () => {
    if (open === null) return;
    state = forAll(open, state);
    changed();
  });

  for (const r of all<HTMLInputElement>('input[name="od-mode"]')) {
    r.addEventListener('change', () => {
      state.mode = r.value as Mode;
      changed();
    });
  }
  q('[data-thousand]').addEventListener('click', () => {
    state.thousandOnly = !state.thousandOnly;
    changed();
  });
  for (const b of all<HTMLButtonElement>('[data-limit]')) {
    b.addEventListener('click', () => {
      state.limit = b.dataset.limit as Limit;
      changed();
      stop();
    });
  }
  q('[data-reset]').addEventListener('click', () => {
    if (!window.confirm('入れた子どもと金額をはじめの見本にもどしますか？')) return;
    state = sampleState();
    gone = null;
    after = 0;
    shown.clear();
    save();
    openBag(null);
  });

  // ---- The years ----

  range.addEventListener('input', () => {
    after = Number(range.value);
    gone = null;
    render();
    stop();
  });
  const step = () => {
    if (after >= Number(range.max)) return stop();
    after++;
    render();
    timer = window.setTimeout(step, YEAR_MS);
  };
  playBtn.addEventListener('click', () => {
    if (timer) return stop();
    if (after >= Number(range.max)) {
      after = 0;
      render();
      return stop();
    }
    gone = null;
    playBtn.textContent = '止める';
    step();
  });

  // ---- The note, and sending ----

  let copyTimer = 0;
  const copyBtn = q<HTMLButtonElement>('[data-copy]');
  copyBtn.addEventListener('click', async () => {
    const text = memo(state);
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = 'コピーしました';
    } catch {
      // Marked for them, so that the device's own copy is one press away.
      window.getSelection()?.selectAllChildren(q('[data-memo]'));
      copyBtn.textContent = '上の文を選びました';
    }
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => (copyBtn.textContent = 'メモをコピー'), 2000);
  });
  signal.addEventListener('abort', () => window.clearTimeout(copyTimer));

  const sendBtn = q<HTMLButtonElement>('[data-send]');
  sendBtn.addEventListener('click', async () => {
    // 送るのは題名とアドレスだけ。入れた名前や金額は、どこにも足さない。
    const title = sendBtn.dataset.title!;
    const url = `${location.origin}${location.pathname}`;
    const said = q('[data-sent]');
    said.textContent = '';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      said.textContent = 'このページのアドレスをコピーしました。LINEなどに貼れます。';
    } catch {
      said.textContent = `このページのアドレス: ${url}`;
    }
  });

  render();
  root.dataset.ready = '';
}
