/** その貼り紙、何m先から読める？ (`/tools/harigami/`): sums in src/lib/harigami.ts, pictures in harigami-draw.ts. Nothing is kept or sent. */
import { jpegPdf } from '../lib/calendar/pdf';
import { EYES, ROAD, SAMPLES, cuts, keepDates, lay, linesOf, metres, readAt, say, shortest, smear, type Line, type Sheet } from '../lib/harigami';
import { phrasesOf } from '../lib/phrase-break';
import { EDGE, READER, drawHanging, pagesOf, street, type Street } from './harigami-draw';

const split = (text: string) => keepDates(phrasesOf(text));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initHarigami(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-harigami]');
  if (!root) return;
  const q = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-hg-${name}]`)!;
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-hg-${name}]`)];
  const paper = q<HTMLCanvasElement>('paper');
  const walk = q<HTMLInputElement>('walk');
  const text = q<HTMLTextAreaElement>('text');
  const road = q<SVGSVGElement>('road');

  let lines: Line[] = linesOf(SAMPLES[0]!);
  let first = lines;
  let sheets: 1 | 2 | 4 = 1;
  let kame = false;
  let tate = false;
  let eye = 1;
  let sheet: Sheet | undefined;
  let town: Street | undefined;
  let at: number = ROAD[1];
  let going = 0;

  const far = (l: readonly Line[], k = kame) => {
    const s = lay(l, sheets, k, split, tate);
    return s ? metres(s.big, eye) : 0;
  };
  const end = () => (sheet ? metres(sheet.big, eye) : 0);

  /* ---------- where the reader stands ---------- */
  function stand(d: number) {
    at = Math.max(0.5, Math.min(ROAD[sheets], d));
    walk.value = String(Math.round((1 - at / ROAD[sheets]) * 1000));
    if (!town || !sheet) return;
    const px = town.x(at);
    road.querySelector('[data-who]')?.setAttribute('transform', `translate(${px} ${town.ground})`);
    const eyeAt = town.ground - 56;
    road.querySelector('[data-sight]')?.setAttribute('d', `M${Math.min(px + 24, town.x(0))} ${eyeAt}L${town.x(0) + 1} ${town.ground - 37}`);
    const mm = paper.clientWidth / (sheet.w + 20);
    paper.style.filter = `blur(${Math.max(0, smear(at, eye) * mm - 0.25).toFixed(2)}px)`;
    const told = readAt(sheet, at, eye);
    const voice = q('voice');
    if (voice.textContent !== told) voice.textContent = told;
    const room = road.clientWidth;
    const half = voice.offsetWidth / 2;
    voice.style.left = `${Math.max(half + 8, Math.min(room - half - 8, px + 6))}px`;
    q('from').textContent = `${say(at)}mはなれた人に見える貼り紙`;
    walk.setAttribute('aria-valuetext', `${say(at)}m先。${told}`);
  }
  function go(to: number, ms: number) {
    cancelAnimationFrame(going);
    if (calm()) return stand(to);
    const [from, began] = [at, performance.now()];
    road.classList.add('is-walking');
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / ms);
      stand(from + (to - from) * (t * (2 - t)));
      if (t < 1 && !signal.aborted) going = requestAnimationFrame(step);
      else road.classList.remove('is-walking');
    };
    going = requestAnimationFrame(step);
  }

  /* ---------- the picture ---------- */
  function build() {
    const [w, h] = [road.clientWidth, road.clientHeight];
    if (!w || !h) return;
    town = street(w, h, ROAD[sheets]);
    road.setAttribute('viewBox', `0 0 ${w} ${h}`);
    root!.style.setProperty('--edge', `${EDGE}px`);
    const f = end();
    const x = town.x(Math.min(f, ROAD[sheets]));
    // The part of the street from which the notice can be read lies in the light.
    const lit = f ? `<path d="M${x} ${town.ground}H${town.x(0)}v6H${x}z" fill="#fff"/><path d="M${x} ${town.ground + 6}V${town.ground - 78}" stroke="#fff" stroke-width="3"/>` : '';
    road.innerHTML = `${town.html}${lit}<path data-sight fill="none" stroke="#1d1c2a" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><g data-who>${READER}</g>`;
  }
  /** `move`: the reader goes to the farthest place from which it can be read. */
  function show(move: number) {
    const before = Number(q('far').dataset.at ?? 0);
    sheet = lay(lines, sheets, kame, split, tate);
    const f = end();
    q('far').textContent = sheet ? (f > ROAD[4] ? '50' : say(f)) : '0';
    q('far').dataset.at = String(f);
    const plus = Math.round((f - before) * 10) / 10;
    q('plus').textContent = before && plus ? `${plus > 0 ? '+' : '−'}${Math.abs(plus)}m` : '';
    const rest = sheet && sheet.least < sheet.big ? metres(sheet.least, eye) : 0;
    q('rest').textContent = rest ? `小さい字は${say(rest)}m先から` : '';
    q('live').textContent = sheet ? `${say(f)}m先から読めます。${rest ? `小さい字は${say(rest)}m先から。` : ''}` : '';
    if (sheet) drawHanging(paper, sheet, kame, 1100);
    paper.hidden = !sheet;
    paper.setAttribute('aria-label', `貼り紙。${lines.map((l) => l.text).join('。')}`);
    fit();
    build();
    offer();
    q('kame-cost').textContent = sheet && !kame ? `−${Math.max(0.5, Math.round((far(lines, false) - far(lines, true)) * 2) / 2)}m` : '';
    const small = q('small');
    small.hidden = lines.length < 2;
    small.replaceChildren(...lines.map((l, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.line = String(i);
      b.setAttribute('aria-pressed', String(l.small));
      b.textContent = `${i + 1}行めを小さく`;
      return b;
    }));
    if (move) go(Math.max(0.5, f), move);
    else stand(at);
  }
  function fit() {
    // The field is as tall as its words: a box that scrolls by itself would hold the finger.
    text.style.height = 'auto';
    text.style.height = `${text.scrollHeight}px`;
    if (!sheet) return;
    const wall = q('wall');
    const k = Math.min((wall.clientWidth - 32) / (sheet.w + 20), (wall.clientHeight - 54) / (sheet.h + 20));
    paper.style.width = `${(sheet.w + 20) * k}px`;
  }
  function offer() {
    const box = q('cuts');
    const list = sheet ? cuts(lines, far) : [];
    const least = shortest(lines);
    const allGain = sheet ? far(least) - end() : 0;
    const button = (words: string, gain: string, next: Line[]) => {
      const b = document.createElement('button');
      b.type = 'button';
      const s = document.createElement('span');
      s.textContent = words;
      const n = document.createElement('b');
      n.textContent = gain;
      b.append(s, n);
      b.addEventListener('click', () => {
        lines = next;
        text.value = lines.map((l) => l.text).join('\n');
        show(700);
        (box.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
      });
      return b;
    };
    const metresOf = (g: number) => `+${Math.max(0.1, Math.round(g * 10) / 10)}m`;
    const short = (t: string) => (t.length > 10 ? `${t.slice(0, 6)}…${t.slice(-3)}` : t);
    const chips = list.slice(0, 3).map((c) => button(c.ask ? `もう始まっているなら「${short(c.from)}」` : c.to ? `「${short(c.from)}」→「${c.to}」` : `「${short(c.from)}」`, metresOf(c.gain), c.next));
    if (allGain >= 0.5 && (list.length > 1 || !list.length)) chips.push(button(list.length ? 'ぜんぶけずる' : 'のこりの言葉もけずる', metresOf(allGain), least));
    const cut = first.map((l) => l.text).join('\n') !== lines.map((l) => l.text).join('\n');
    if (cut) {
      const back = button('もとの文にもどす', '', first);
      back.className = 'is-back';
      chips.push(back);
    }
    box.replaceChildren(...chips);
    q('cut-head').textContent = chips.length && !(chips.length === 1 && cut) ? 'けずると、遠くから読める' : cut ? 'けずれる言葉は、もうありません' : sheet ? 'けずれるあいさつはありません' : '下に、貼り紙の言葉を書いてください';
  }

  /* ---------- what is pressed ---------- */
  q('own').addEventListener('click', () => {
    text.focus({ preventScroll: true });
    text.select();
    root!.querySelector('.hg-desk')!.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  }, { signal });
  walk.addEventListener('input', () => {
    cancelAnimationFrame(going);
    road.classList.remove('is-walking');
    stand((1 - Number(walk.value) / 1000) * ROAD[sheets]);
  }, { signal });
  text.addEventListener('input', () => {
    const rows = text.value.split('\n').filter((t) => t.trim()).slice(0, 8);
    lines = rows.map((t, i) => ({ text: t, small: lines[i]?.small ?? false }));
    first = lines;
    show(500);
  }, { signal });
  const press = (name: string, chosen: HTMLElement) => all(name).forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    if (d.hgSample) {
      first = lines = linesOf(SAMPLES.find((s) => s.id === d.hgSample)!);
      text.value = lines.map((l) => l.text).join('\n');
    } else if (d.line) {
      const n = Number(d.line);
      lines = lines.map((l, i) => (i === n ? { ...l, small: !l.small } : l));
    } else if (d.hgSheets) {
      sheets = Number(d.hgSheets) as 1 | 2 | 4;
      press('sheets', b);
    } else if (d.hgWay) {
      tate = d.hgWay === 'tate';
      press('way', b);
    } else if (d.hgEye) {
      eye = EYES.find((x) => x.id === d.hgEye)!.eye;
      press('eye', b);
    } else if ('hgKame' in d) {
      kame = !kame;
      b.setAttribute('aria-pressed', String(kame));
    } else return;
    show(700);
    if (d.line) root.querySelector<HTMLElement>(`[data-line="${d.line}"]`)?.focus({ preventScroll: true });
  }, { signal });

  const done = () => {
    document.documentElement.classList.remove('hg-printing');
    document.getElementById('hg-page')?.remove();
    document.querySelector('.hg-print')?.remove();
  };
  const told = (words: string) => (q('told').textContent = words);
  q('print').addEventListener('click', async () => {
    if (!sheet) return told('先に、貼り紙の言葉を書いてください。');
    done();
    // Beside the page, not in it, so that everything else can be left out.
    const out = Object.assign(document.createElement('div'), { className: 'hg-print' });
    out.replaceChildren(...pagesOf(sheet, kame).map((c) => Object.assign(new Image(), { src: c.toDataURL('image/png'), alt: '' })));
    await Promise.all([...out.children].map((i) => (i as HTMLImageElement).decode().catch(() => undefined)));
    if (signal.aborted) return;
    const page = Object.assign(document.createElement('style'), { id: 'hg-page', textContent: `@page{size:A4 ${sheet.wide ? 'landscape' : 'portrait'};margin:0}` });
    document.head.append(page);
    document.body.append(out);
    document.documentElement.classList.add('hg-printing');
    window.addEventListener('afterprint', done, { once: true, signal });
    window.print();
  }, { signal });
  q('pdf').addEventListener('click', async () => {
    if (!sheet) return told('先に、貼り紙の言葉を書いてください。');
    const pages = [];
    for (const c of pagesOf(sheet, kame)) {
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
      if (!blob) return told('うまく作れませんでした。もう一度押してください。');
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: c.width, height: c.height });
    }
    const url = URL.createObjectURL(new Blob([jpegPdf(pages, '貼り紙') as BlobPart], { type: 'application/pdf' }));
    Object.assign(document.createElement('a'), { href: url, download: 'harigami.pdf' }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    told(`harigami.pdf を保存しました。${pages.length > 1 ? '点線で切って、テープでつなぎます。' : 'A4で、拡大も縮小もせずに印刷してください。'}`);
  }, { signal });

  const size = new ResizeObserver(() => {
    fit();
    build();
    stand(at);
  });
  size.observe(road);
  size.observe(q('wall'));
  signal.addEventListener('abort', () => {
    size.disconnect();
    cancelAnimationFrame(going);
    done();
  });
  text.value = lines.map((l) => l.text).join('\n');
  root.dataset.ready = '';
  show(0);
  stand(Math.min(ROAD[1], end() * 2.2));
  go(end(), 2600);
}
