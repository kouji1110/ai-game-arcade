import { Brush, Paper, SHEETS, TICKS, type SheetState } from '../../lib/kakizome/ink';
import { MOST_STROKES, pack, unpack, type Stroke, type Writing } from '../../lib/kakizome/code';
import { GUIDES, report, squares, verdict, type Mark } from '../../lib/kakizome/marks';
import { Player } from '../../lib/kakizome/play';
import { MIRAI } from '../../lib/kakizome/sample';
import { shutOutside, type InertNode } from '../../lib/modal';
import { sheetPicture } from './picture';

const KEEP_KEY = 'tool:kakizome:sheets';
const KEEP = 8;
const RED = '#d8432b';
interface Kept { at: number; code: string; pic: string }
type Mode = 'write' | 'done' | 'watch';
/** What can lie under the sheet: a word, or nothing (on either sheet). */
const UNDER: readonly { word: string; sheet: number; strokes?: number }[] = [
  ...GUIDES.map((g) => ({ word: g.text, strokes: g.strokes, sheet: squares(g.text).sheet })),
  { word: 'なし', sheet: 0 }, { word: 'なし（長い紙）', sheet: 1 },
];
const INK = [23, 22, 27] as const;

export function startKakizome(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kz]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string, from: ParentNode = document): T => from.querySelector<T>(`[data-kz-${name}]`)!;
  const desk = $('desk');
  const sheetBox = $('paper');
  const felt = $('felt');
  const under = $<HTMLCanvasElement>('under');
  const ink = $<HTMLCanvasElement>('ink');
  const red = $<HTMLCanvasElement>('red');
  const brushPic = $('brush');
  const say = $('say');
  const note = $('note');
  const words = $('words');
  const guideButton = $<HTMLButtonElement>('guide');
  const level = $('level');
  const dipButton = $<HTMLButtonElement>('dip');
  const doneButton = $<HTMLButtonElement>('done');
  const sizeButton = $<HTMLButtonElement>('size');
  const fastButton = $<HTMLButtonElement>('fast');
  const inkCtx = ink.getContext('2d')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode: Mode = 'write';
  let guide = 0;
  let paper = new Paper(SHEETS[0]!);
  let picture = new ImageData(1, 1);
  let brushes: readonly [Brush, Brush] = [new Brush(paper, 0), new Brush(paper, 1)];
  let player: Player | null = null;
  /** What is being written, or was. */
  let strokes: Stroke[] = [];
  let open: Stroke | null = null;
  let shown: Writing | null = null;
  let marks: Mark[] = [];
  /** The sheet before each of the last strokes. */
  let past: { sheet: SheetState; ink: [number, number]; pixels: Uint8ClampedArray; dipped: boolean; waited: number }[] = [];
  let wrote = false;
  let kind = 0;
  let dipped = true;
  let waited = 0;
  let finger = { x: 0, y: 0, id: -1 };
  let frame = 0;
  let last = 0;
  let owed = 0;
  let ticks = 0;
  let speed = 1;
  let reopen: (() => void) | null = null;
  let opener: HTMLElement | null = null;
  let timers: number[] = [];

  /* ---------- the sheet on the screen ---------- */
  const fit = () => {
    if (desk.hidden) return;
    const box = felt.getBoundingClientRect();
    const k = Math.min((box.width - 16) / paper.w, (box.height - 4) / paper.h);
    sheetBox.style.width = `${paper.w * k}px`;
    sheetBox.style.height = `${paper.h * k}px`;
  };
  const drawUnder = () => {
    const ctx = under.getContext('2d')!;
    ctx.clearRect(0, 0, paper.w, paper.h);
    const g = UNDER[guide]!;
    if (mode !== 'write' || g.strokes === undefined) return;
    ctx.fillStyle = '#e3ddcf';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const { at } = squares(g.word);
    [...g.word].forEach((c, k) => {
      const s = at[k]!;
      ctx.font = `${s.size * 0.98}px Fude`;
      const m = ctx.measureText(c);
      // In the middle by its own shape, not by the line of the font.
      ctx.fillText(c, s.x, s.y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    });
  };
  const lay = (sheet: number) => {
    const size = SHEETS[sheet]!;
    paper = new Paper(size);
    brushes = [new Brush(paper, 0), new Brush(paper, 1)];
    picture = new ImageData(size.w, size.h);
    for (let i = 0; i < picture.data.length; i += 4) {
      picture.data[i] = INK[0];
      picture.data[i + 1] = INK[1];
      picture.data[i + 2] = INK[2];
    }
    for (const c of [under, ink, red]) {
      c.width = size.w;
      c.height = size.h;
    }
    drawUnder();
    fit();
  };
  const paint = () => {
    const box = paper.changed((i) => { picture.data[i * 4 + 3] = paper.black(i) * 255; });
    if (box) inkCtx.putImageData(picture, 0, 0, box.x, box.y, box.w, box.h);
  };
  const showBrush = (x: number, y: number, down: boolean) => {
    const k = sheetBox.clientWidth / paper.w;
    const wide = brushPic.clientWidth || sheetBox.clientWidth * 0.28;
    // The tip of the picture is at (64, 262) of 120×300; the handle leans to the lower right, away from the word.
    const s = wide / 120;
    const up = down ? 0 : 26 * k;
    brushPic.style.transformOrigin = `${64 * s}px ${262 * s}px`;
    brushPic.style.transform = `translate(${x * k - 64 * s}px, ${y * k - 262 * s - up}px) rotate(28deg)${kind === 1 ? ' scale(.55)' : ''}`;
  };

  /* ---------- time ---------- */
  const tickWriting = () => {
    const b = brushes[kind]!;
    if (open) {
      const t = open.points.at(-1)!.t + 1;
      open.points.push({ t, x: finger.x, y: finger.y });
      b.move(finger.x, finger.y);
      if (t > 110 * TICKS) lift();
    } else if (strokes.length) waited++;
    for (const other of brushes) if (!other.down) other.move(other.x, other.y);
    if (++ticks % 2 === 0) paper.step();
  };
  const tickPlayer = (p: Player) => {
    p.tick();
    const rest = p.resting;
    const word = rest >= 4 ? `ここで${rest}秒、筆が止まっていました` : '';
    if (say.textContent !== word && mode === 'watch') say.textContent = word;
    if (p.done && !p.told) {
      p.told = true;
      if (mode === 'watch') note.textContent = 'おしまい。つぎは、あなたの番です。';
      brushPic.hidden = true;
      if (mode === 'done') redMarks(0);
    }
  };
  const run = (now: number) => {
    frame = requestAnimationFrame(run);
    owed = Math.min(owed + (now - last) * speed, 130 * speed);
    last = now;
    while (owed >= 1000 / TICKS) {
      owed -= 1000 / TICKS;
      if (player) tickPlayer(player);
      else tickWriting();
    }
    paint();
    if (player && !player.done) {
      const h = player.hand();
      kind = h.brush;
      showBrush(h.x, h.y, h.down);
    }
    if (mode === 'write') {
      const left = brushes[kind]!.ink;
      level.style.transform = `scaleY(${left.toFixed(2)})`;
      const dry = left < 0.34;
      if (dry && !dipButton.classList.contains('is-dry')) note.textContent = '墨がへりました。「墨」を押すと、つけなおせます。';
      else if (!dry && dipButton.classList.contains('is-dry')) note.textContent = '';
      dipButton.classList.toggle('is-dry', dry);
    }
  };
  const go = () => {
    cancelAnimationFrame(frame);
    last = performance.now();
    owed = 0;
    frame = requestAnimationFrame(run);
  };

  /* ---------- the red brush ---------- */
  const redMarks = (pause: number) => {
    const ctx = red.getContext('2d')!;
    ctx.strokeStyle = ctx.fillStyle = RED;
    ctx.lineCap = 'round';
    ctx.textBaseline = 'middle';
    const written: { x: number; y: number; w: number }[] = [];
    marks.forEach((m, k) => {
      timers.push(window.setTimeout(() => {
        ctx.lineWidth = 5;
        ctx.beginPath();
        // Round by hand: it does not quite close.
        for (let a = 0; a <= 58; a++) {
          const w = (a / 58) * Math.PI * 2.12 - 1.9;
          const r = m.r * (1 + 0.05 * Math.sin(w * 2 + k) + a * 0.0016);
          ctx.lineTo(m.x + Math.cos(w) * r, m.y + Math.sin(w) * r * 0.94);
        }
        ctx.stroke();
        ctx.font = '37px Fude';
        const wide = ctx.measureText(m.text).width;
        // Over, under, or beside the ring: wherever the sheet is whitest.
        const spots = [[m.x - wide / 2, m.y - m.r - 26], [m.x - wide / 2, m.y + m.r + 28], [m.x + m.r + 10, m.y], [m.x - m.r - wide - 10, m.y], [m.x, m.y - m.r - 70], [m.x - wide, m.y + m.r + 70]]
          .map(([px, py]) => {
            const x = Math.min(paper.w - wide - 10, Math.max(10, px!));
            const y = Math.min(paper.h - 26, Math.max(26, py!));
            let dark = Math.abs(x - px!) + Math.abs(y - py!) > 1 ? 12 : 0;
            for (let gx = 0; gx <= wide; gx += 12) for (let gy = -18; gy <= 18; gy += 9) dark += paper.black(Math.round(y + gy) * paper.w + Math.round(x + gx));
            for (const o of written) if (Math.abs(o.y - y) < 42 && x < o.x + o.w && o.x < x + wide) dark += 200;
            return { x, y, w: wide, dark };
          });
        const { x, y } = spots.reduce((best, p) => (p.dark < best.dark ? p : best));
        written.push({ x, y, w: wide });
        // Over black ink red would drown: the sheet shows round the letters.
        ctx.strokeStyle = '#fbf9f2';
        ctx.lineWidth = 9;
        ctx.lineJoin = 'round';
        ctx.strokeText(m.text, x, y);
        ctx.fillText(m.text, x, y);
        ctx.strokeStyle = RED;
      }, pause + k * (calm ? 0 : 650)));
    });
  };

  let clean = false;
  const rub = (on: boolean) => {
    clean = on;
    sheetBox.classList.toggle('is-clean', on);
    $('rub').textContent = on ? '赤い字を出す' : '赤い字を消す';
    $('rub').setAttribute('aria-pressed', String(on));
  };

  /* ---------- the ways through the desk ---------- */
  const newButton = desk.querySelector<HTMLButtonElement>('[data-kz-bar="write"] [data-kz-new]')!;
  const backButton = $<HTMLButtonElement>('back');
  /** A sheet with something on it is thrown away only by a second press. */
  let asked = false;
  const askNew = (on: boolean) => {
    asked = on;
    newButton.textContent = on ? 'すてる？' : '新しい紙';
    newButton.setAttribute('aria-pressed', String(on));
  };
  const pickWords = (on: boolean) => {
    words.hidden = !on;
    guideButton.setAttribute('aria-expanded', String(on));
    for (const [k, b] of [...words.children].entries()) b.setAttribute('aria-pressed', String(k === guide));
  };
  const setMode = (next: Mode) => {
    mode = next;
    for (const bar of desk.querySelectorAll<HTMLElement>('[data-kz-bar]')) bar.hidden = bar.dataset.kzBar !== next;
    guideButton.hidden = next !== 'write' || strokes.length > 0;
    pickWords(false);
    note.textContent = next === 'done' ? '送ると、相手の画面で、この速さのまま筆が動きます。' : '';
    for (const t of timers) clearTimeout(t);
    timers = [];
    sheetBox.style.cursor = next === 'write' ? '' : 'default';
  };
  const started = () => {
    const any = strokes.length > 0 || open !== null;
    guideButton.hidden = any;
    note.textContent = any ? '' : UNDER[guide]!.strokes === undefined ? '好きな字を、指で。止まると、にじみます。' : '指でなぞって書く。止まると、にじみます。';
    askNew(false);
    doneButton.disabled = !any;
    newButton.disabled = !any;
    backButton.disabled = past.length === 0;
  };
  const fresh = () => {
    player = null;
    strokes = [];
    past = [];
    open = null;
    shown = null;
    marks = [];
    kind = 0;
    dipped = true;
    waited = 0;
    speed = 1;
    rub(false);
    say.textContent = '';
    sizeButton.setAttribute('aria-pressed', 'false');
    brushPic.hidden = true;
    setMode('write');
    $('word').textContent = UNDER[guide]!.word;
    lay(UNDER[guide]!.sheet);
    pickWords(false);
    started();
    go();
  };
  const watch = (writing: Writing, next: Mode) => {
    player = new Player(writing);
    shown = writing;
    setMode(next);
    say.textContent = '';
    speed = next === 'watch' && fastButton.getAttribute('aria-pressed') === 'true' ? 3 : 1;
    const { paper: its } = player;
    lay(writing.sheet);
    paper = its;
    brushPic.hidden = false;
    go();
  };
  const show = (from: HTMLElement) => {
    if (!desk.hidden) return;
    opener = from;
    desk.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    reopen = shutOutside(desk as unknown as InertNode, document.body as unknown as InertNode);
    desk.focus({ preventScroll: true });
  };
  const close = () => {
    if (desk.hidden) return;
    cancelAnimationFrame(frame);
    for (const t of timers) clearTimeout(t);
    desk.hidden = true;
    document.documentElement.style.overflow = '';
    reopen?.();
    reopen = null;
    opener?.focus({ preventScroll: true });
    shelf();
    if (wrote) $('kept').scrollIntoView({ block: 'center' });
    wrote = false;
  };

  /* ---------- writing ---------- */
  const where = (e: PointerEvent) => {
    const box = sheetBox.getBoundingClientRect();
    const edge = (v: number, most: number) => Math.min(most + 40, Math.max(-40, v));
    return { x: edge(((e.clientX - box.left) / box.width) * paper.w, paper.w), y: edge(((e.clientY - box.top) / box.height) * paper.h, paper.h) };
  };
  const lift = () => {
    if (!open) return;
    brushes[kind]!.release();
    strokes.push(open);
    open = null;
    finger.id = -1;
    waited = 0;
    started();
  };
  sheetBox.addEventListener('pointerdown', (e) => {
    if (mode !== 'write' || !words.hidden || open || finger.id !== -1 || strokes.length >= MOST_STROKES || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    past = [...past, { sheet: paper.copy(), ink: [brushes[0].ink, brushes[1].ink] as [number, number], pixels: picture.data.slice(), dipped, waited }].slice(-4);
    const p = where(e);
    finger = { ...p, id: e.pointerId };
    sheetBox.setPointerCapture(e.pointerId);
    const b = brushes[kind]!;
    if (dipped) b.dip();
    open = { brush: kind, dip: dipped, wait: strokes.length ? waited : 0, points: [{ t: 0, ...p }] };
    dipped = false;
    b.press(p.x, p.y);
    started();
  });
  sheetBox.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger.id) return;
    Object.assign(finger, where(e));
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    sheetBox.addEventListener(type, (e) => { if (e.pointerId === finger.id) lift(); });
  }

  /* ---------- keeping ---------- */
  const kept = (): Kept[] => {
    try {
      const list: unknown = JSON.parse(localStorage.getItem(KEEP_KEY) ?? '[]');
      return Array.isArray(list) ? list.filter((k): k is Kept => typeof k?.code === 'string' && typeof k.at === 'number' && typeof k.pic === 'string' && k.pic.startsWith('data:image/')) : [];
    } catch {
      return [];
    }
  };
  const shelf = () => {
    const list = kept();
    $('kept').hidden = list.length === 0;
    $('shelf').replaceChildren(...list.map((k) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      const img = document.createElement('img');
      const day = new Date(k.at).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' });
      img.src = k.pic;
      img.alt = '';
      button.type = 'button';
      button.setAttribute('aria-label', `${day}に書いた紙を、書いたときの速さで見る`);
      button.append(img, day);
      button.addEventListener('click', () => {
        const w = unpack(k.code);
        if (!w) return;
        show(button);
        watch(w, 'watch');
      });
      li.append(button);
      return li;
    }));
  };
  const keep = () => {
    const code = shown && pack(shown);
    if (!code) return;
    const small = document.createElement('canvas');
    small.height = 220;
    small.width = Math.round((220 * paper.w) / paper.h);
    const ctx = small.getContext('2d')!;
    ctx.fillStyle = '#fbf9f2';
    ctx.fillRect(0, 0, small.width, small.height);
    ctx.drawImage(ink, 0, 0, small.width, small.height);
    try {
      localStorage.setItem(KEEP_KEY, JSON.stringify([{ at: Date.now(), code, pic: small.toDataURL('image/jpeg', 0.7) }, ...kept()].slice(0, KEEP)));
      wrote = true;
    } catch { /* A full or closed storage: the sheet can still be sent. */ }
  };

  /* ---------- buttons ---------- */
  const on = (name: string, fn: (el: HTMLElement) => void) => {
    for (const el of document.querySelectorAll<HTMLElement>(`[data-kz-${name}]`)) el.addEventListener('click', () => fn(el));
  };
  on('write', (el) => { show(el); fresh(); });
  on('new', (el) => {
    if (el !== newButton || asked) fresh();
    else {
      askNew(true);
      timers.push(window.setTimeout(() => askNew(false), 4000));
    }
  });
  on('close', close);
  UNDER.forEach((u, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = u.word;
    b.className = u.strokes === undefined ? 'is-none' : '';
    b.addEventListener('click', () => { guide = k; fresh(); });
    words.append(b);
  });
  on('guide', () => pickWords(words.hidden !== false));
  on('back', () => {
    lift();
    const before = past.pop();
    if (!before) return;
    strokes.pop();
    // It may still be sweeping out, onto a sheet where that stroke never was.
    for (const b of brushes) b.stop();
    paper.restore(before.sheet);
    picture.data.set(before.pixels);
    inkCtx.putImageData(picture, 0, 0);
    before.ink.forEach((left, k) => { brushes[k]!.ink = left; });
    // Whoever dipped it, dipped it: the next stroke starts with that ink again.
    ({ dipped, waited } = before);
    started();
  });
  on('dip', () => {
    lift();
    dipped = true;
    brushes[kind]!.dip();
  });
  on('size', (el) => {
    lift();
    kind = kind === 0 ? 1 : 0;
    dipped = true;
    brushes[kind]!.dip();
    el.setAttribute('aria-pressed', String(kind === 1));
  });
  on('done', () => {
    lift();
    if (!strokes.length) return;
    shown = { sheet: UNDER[guide]!.sheet, strokes };
    const told = report(shown);
    marks = told.marks;
    const g = UNDER[guide]!;
    setMode('done');
    drawUnder();
    say.textContent = verdict(told, g.strokes === undefined ? undefined : { text: g.word, strokes: g.strokes });
    redMarks(calm ? 0 : 500);
    // By then the last strokes have left the brush.
    timers.push(window.setTimeout(keep, 400));
  });
  on('again', () => { if (shown) watch(shown, mode); });
  on('fast', (el) => {
    const fast = el.getAttribute('aria-pressed') !== 'true';
    el.setAttribute('aria-pressed', String(fast));
    speed = fast ? 3 : 1;
  });
  on('sample', (el) => { show(el); watch(unpack(MIRAI)!, 'watch'); });
  on('open', (el) => { if (came) { show(el); watch(came, 'watch'); } });
  on('rub', (el) => rub(el.getAttribute('aria-pressed') !== 'true'));
  on('clear', (el) => {
    if (el.dataset.sure !== '1') {
      el.dataset.sure = '1';
      el.textContent = '本当に、全部すてる？';
      return;
    }
    try { localStorage.removeItem(KEEP_KEY); } catch { /* nothing to remove */ }
    shelf();
  });
  on('send', async () => {
    const code = shown && pack(shown);
    if (!code) {
      note.textContent = '長すぎてリンクに入りません。画像で送ってください。';
      return;
    }
    const url = `${location.origin}${location.pathname}#${code}`;
    const text = '書き初めを書きました。ひらくと、書いたときの速さのまま、筆が動きます。';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      note.textContent = 'リンクをコピーしました。送りたい所に貼ってください。';
    } catch {
      // The link itself, already selected: a phone then offers to copy it.
      const box = Object.assign(document.createElement('input'), { value: `${text} ${url}`, readOnly: true, className: 'kz-link' });
      box.setAttribute('aria-label', '送るリンク');
      note.replaceChildren('この1行をコピーして送ってください。', box);
      box.focus({ preventScroll: true });
      box.select();
    }
  });
  on('save', async () => {
    const file = await sheetPicture(ink, clean ? null : red);
    if (!file) return;
    if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    note.textContent = '画像を保存しました。';
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); }, { signal });
  window.addEventListener('resize', fit, { signal });
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) lift(); }, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    for (const t of timers) clearTimeout(t);
    document.documentElement.style.overflow = '';
  });

  /* ---------- a sheet that came by link ---------- */
  let came: Writing | null = null;
  const arrive = () => {
    const code = location.hash.slice(1);
    came = code ? unpack(code) : null;
    $('own').hidden = came !== null;
    $('came').hidden = came === null;
    $('broken').hidden = came !== null || code.length < 40;
    $('hang').classList.toggle('is-back', came !== null);
  };
  $('hang').append(...[brushPic.cloneNode(true) as HTMLElement].map((b) => { b.hidden = false; b.removeAttribute('data-kz-brush'); return b; }));
  arrive();
  window.addEventListener('hashchange', arrive, { signal });
  shelf();
  // The letters under the sheet and the red ones; the sheet may be open before they are here.
  void document.fonts.load('40px Fude', '未').then(() => { if (!desk.hidden && !strokes.length) drawUnder(); });
}
