/** 「紙をのせると字が光る」 (docs/works/tools/nazori.md). */
import { fit, kindOf, LINES_MAX, MM_MAX, MM_MIN, missing, mmOf, mmPerPx, rangesOf, sheetsOf, withWord, WORDS, type Kind, type Way } from '../lib/nazori';
import { keepAwake } from './awake';

/** How long a finger has to stay on a button while the paper lies there: a resting hand must not press it. */
const HOLD_MS = 700;
const FACES = { fude: 'Yuji Syuku', pen: 'Klee One' } as const;
type Pen = keyof typeof FACES;

export function startNazori(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-nz]');
  const lit = document.querySelector<HTMLElement>('[data-nz-lit]');
  if (!root || !lit) return;
  const $ = <T extends HTMLElement>(name: string, from: ParentNode = document) => from.querySelector<T>(`[data-nz-${name}]`)!;
  const field = $<HTMLTextAreaElement>('text');
  const told = $('told');
  const line = $('line');
  const paper = document.querySelector<HTMLElement>('[data-nz-sheet]')!;

  let kind: Kind = kindOf('hashi');
  let way: Way = kind.way;
  let mm = kind.mm;
  let pen: Pen = 'fude';
  let at = 0;
  /** The timer that waits for the typing to stop. */
  let wait = 0;
  const awake = keepAwake(() => !lit.hidden, signal);

  const lines = () => {
    const own = sheetsOf(field.value);
    return own.length > 0 ? own : sheetsOf(kind.sample);
  };

  /** Both hands of letters come in small pieces: only the ones with the letters asked for are fetched. */
  const styles = Promise.all([import('@fontsource/yuji-syuku/index.css'), import('@fontsource/klee-one/600.css')]);
  const loaded = async (text: string) => {
    await styles;
    await document.fonts.load(`${pen === 'pen' ? 600 : 400} 40px '${FACES[pen]}'`, text).catch(() => []);
  };
  function without(text: string): string[] {
    const faces = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === FACES[pen]);
    return faces.length === 0 ? [] : missing(text, faces.flatMap((f) => rangesOf(f.unicodeRange)));
  }

  function press(name: string, value: string): void {
    for (const b of root!.querySelectorAll<HTMLElement>(`[data-nz-${name}]`)) b.setAttribute('aria-pressed', String(b.getAttribute(`data-nz-${name}`) === value));
  }

  let turn = 0;
  async function show(): Promise<void> {
    const mine = ++turn;
    const all = lines();
    Object.assign(root!.dataset, { kind: kind.id, way, pen });
    root!.style.setProperty('--w', String(kind.w));
    root!.style.setProperty('--h', String(kind.h));
    press('kind', kind.id);
    press('way', way);
    press('pen', pen);
    $('mm').textContent = `${mm}mm`;
    field.placeholder = kind.sample;
    const chosen = WORDS.find((w) => w.kind === kind.id && w.text === sheetsOf(field.value)[0]);
    press('say', chosen?.text ?? '');
    $('hint').textContent = chosen?.hint ?? kind.hint;
    await loaded(all.join(''));
    if (mine !== turn || signal.aborted) return;
    // On the desk: a のし袋 carries both lines, everything else the first. One that is too long for the paper gets smaller there too.
    const both = kind.id === 'noshi';
    $('words').replaceChildren(
      ...all.slice(0, both ? 2 : 1).map((words, i) => {
        const size = fit(words, way, mmOf(kind, mm, i), kind.w * 0.92, kind.h * (both ? 0.4 : 0.8), 1).px;
        const box = document.createElement('div');
        box.className = 'nz-word';
        box.style.setProperty('--mm', String(size));
        for (const c of ['nz-glow', 'nz-ink']) box.append(Object.assign(document.createElement('span'), { className: c, textContent: words }));
        if (i === 0) box.append(Object.assign(document.createElement('i'), { className: 'nz-brush' }));
        return box;
      }),
    );
    const none = without(all.join(''));
    const typed = field.value.split('\n').map((l) => l.replace(/\s/gu, '')).filter(Boolean);
    told.textContent = none.length > 0
      ? `「${none.join('')}」は、この字の形にはありません。スマホの字で出ます。`
      : typed.length > LINES_MAX ? `一度に${LINES_MAX}行までです。` : typed.some((l) => [...l].length > 16) ? '1行は16字までです。長い行は、うしろを切りました。' : '';
  }

  /** The line `at`, as large as it will be on the paper. */
  function light(): void {
    const all = lines();
    const words = all[at] ?? '';
    const perPx = mmPerPx(Math.min(screen.width, screen.height));
    // 76px above and 40 below stay free of the letters.
    const now = fit(words, way, mmOf(kind, mm, at), lit!.clientWidth - 16, lit!.clientHeight - 124, perPx);
    line.textContent = words;
    line.style.fontSize = `${now.px}px`;
    const wide = kind.w / perPx;
    const edge = $('edge');
    edge.style.width = `${wide}px`;
    edge.hidden = wide > lit!.clientWidth - 12;
    $('count').textContent = all.length > 1 ? `${at + 1} / ${all.length}` : '';
    const next = all[at + 1];
    const button = $('next');
    button.hidden = all.length < 2;
    $('next-name').textContent = next === undefined ? 'はじめへ' : `次は ${next}`;
$('lie').textContent = `${now.shrunk ? `画面に入る大きさ（${now.mm}mm）にしました。` : ''}${edge.hidden ? 'この上に紙をのせてください。' : '点線に紙のふちを合わせてのせてください。'}手がふれても字は動きません。`;
  }

  async function open(): Promise<void> {
    at = 0;
    lit!.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.dataset.busy = '';
    awake.check();
    // Whole screen where the browser knows it (not on an iPhone).
    if (matchMedia('(pointer: coarse)').matches) void lit!.requestFullscreen?.().catch(() => undefined);
    lit!.focus();
    light();
    await loaded(lines().join(''));
    if (!lit!.hidden) light();
  }
  function close(): void {
    if (lit!.hidden) return;
    lit!.hidden = true;
    document.documentElement.style.overflow = '';
    delete document.documentElement.dataset.busy;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    awake.check();
    $('open').focus();
  }
  const next = () => {
    at = (at + 1) % lines().length;
    light();
  };

  /** Pressed long by a finger; at once by a keyboard or a screen reader. */
  function held(button: HTMLElement, act: () => void): void {
    let timer = 0;
    const small = button.querySelector('small')!;
    const off = () => {
      small.textContent = '長く押す';
      clearTimeout(timer);
      timer = 0;
      button.classList.remove('is-held');
    };
    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      off();
      button.classList.add('is-held');
      small.textContent = 'そのまま…';
      timer = window.setTimeout(() => {
        off();
        act();
      }, HOLD_MS);
    });
    for (const end of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(end, off);
    button.addEventListener('click', (e) => e.detail === 0 && act());
    signal.addEventListener('abort', off);
  }
  held($('close'), close);
  held($('next'), next);
  lit.addEventListener('contextmenu', (e) => e.preventDefault());
  lit.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next();
    if (e.key !== 'Tab') return;
    const all = [...lit.querySelectorAll<HTMLElement>('button')].filter((b) => !b.hidden);
    const last = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === last || (e.shiftKey && document.activeElement === lit)) {
      e.preventDefault();
      (e.shiftKey ? all.at(-1) : all[0])?.focus();
    }
  });
  window.addEventListener('resize', () => !lit.hidden && light(), { signal });

  async function print(): Promise<void> {
    const all = lines();
    await loaded(all.join(''));
    paper.replaceChildren(
      ...all.map((words, i) => {
        const size = fit(words, way, mmOf(kind, mm, i), way === 'tate' ? kind.w : 180, way === 'tate' ? 240 : 60, 1).px;
        const p = Object.assign(document.createElement('p'), { textContent: words, className: way });
        p.style.fontSize = `${size}mm`;
        return p;
      }),
    );
    paper.className = `nz-print ${pen}`;
    document.body.append(paper);
    paper.hidden = false;
    document.documentElement.classList.add('nz-printing');
    window.print();
  }
  const printed = () => {
    document.documentElement.classList.remove('nz-printing');
    paper.hidden = true;
  };
  window.addEventListener('afterprint', printed, { signal });
  signal.addEventListener('abort', () => {
    printed();
    paper.remove();
    document.documentElement.style.overflow = '';
    delete document.documentElement.dataset.busy;
  });

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    const word = WORDS.find((w) => w.text === d.nzSay);
    if (word) {
      field.value = withWord(word, field.value, kind.id);
      kind = kindOf(word.kind);
      ({ way, mm } = word);
      clearTimeout(wait);
      grow();
    } else if (d.nzKind) {
      kind = kindOf(d.nzKind);
      ({ way, mm } = kind);
    } else if (d.nzWay) way = d.nzWay as Way;
    else if (d.nzPen) pen = d.nzPen as Pen;
    else if (d.nzStep) mm = Math.max(MM_MIN, Math.min(MM_MAX, mm + Number(d.nzStep)));
    else if (d.nzGlow) {
      root.dataset.glow = lit.dataset.glow = d.nzGlow;
      press('glow', d.nzGlow);
      return;
    } else if ('nzOpen' in d) return void open();
    else if ('nzPrint' in d) return void print();
    else return;
    lit.dataset.way = way;
    lit.dataset.pen = pen;
    void show();
  });
  Object.assign(lit.dataset, { way, pen, glow: 'moji' });
  // It grows with its lines: a box that scrolls by itself would hold the finger.
  const grow = () => {
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  };
  field.addEventListener('input', () => {
    grow();
    clearTimeout(wait);
    wait = window.setTimeout(() => void show(), 250);
  });
  signal.addEventListener('abort', () => clearTimeout(wait));
  void show();
}
