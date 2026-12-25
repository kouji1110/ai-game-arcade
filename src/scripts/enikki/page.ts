/** The diary on /kodomo/: shows a page, draws what is new before the child's eyes, turns pages, gives the はなまる. */
import { pagesOf, placesOf, skyOf, threeOf, todayOf, dateWords, addDays, PLACES, type Book, type Entry } from '../../lib/enikki';
import { DAY, JI, NIGHT, drawSheet, layout, type Shape, type Sheet, type View } from './sheet';
import { atQuery, keepBook, nowMs, readBook } from './store';
import { shutEyes } from './eyes';
import { dropPrint, printBook } from './print';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function startDiary(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-ki]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const games: Record<string, { name: string; href: string }> = JSON.parse(root.dataset.games!);
  const ids = Object.keys(games);
  const canvas = $<HTMLCanvasElement>('[data-ki-paper]');
  const box = $('[data-ki-sheet]');
  const goes = [...root.querySelectorAll<HTMLAnchorElement>('[data-ki-go]')];
  const [eye, end, hand, back, next, send, print] = ['eye', 'end', 'hand', 'back', 'next', 'send', 'print'].map((n) => $(`[data-ki-${n}]`)) as HTMLButtonElement[];
  const eyes = document.querySelector<HTMLElement>('[data-ki-eyes]')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');

  let book: Book = readBook() ?? {};
  let today = todayOf(nowMs());
  let ymd = today;
  let sheet: Sheet;
  /** He is seen going home only right after his はなまる. */
  let leaving = false;
  const pics = new Map<string, HTMLImageElement>();
  const wet = new Map<Entry, number>();

  /* ---------- drawing ---------- */
  const three = (day: string) => threeOf(day, ids);
  const entries = (day = ymd) => book[day]?.p ?? [];
  const viewOf = (day: string): View => ({
    ymd: day,
    sky: skyOf(day, root.dataset.skyFrom!, root.dataset.sky!),
    places: placesOf(three(day), entries(day)),
    entries: entries(day),
    open: day === today,
    bucho: book[day]?.h ? (leaving && day === ymd ? 4 : 5) : (entries(day).length as 0 | 1 | 2 | 3),
    pic: (e) => (e.i ? pics.get(e.i) : undefined),
    wet: (e) => wet.get(e) ?? (e.n ? 0 : 1),
  });
  const shape = (w: number): Shape => (w >= 960 ? 'spread' : w >= 600 ? 'side' : 'stack');
  function size(): void {
    const w = box.clientWidth;
    if (!w) return;
    const px = Math.min(2, devicePixelRatio || 1);
    sheet = layout(w, shape(w));
    canvas.width = Math.round(w * px);
    canvas.height = Math.round(sheet.h * px);
    box.style.height = `${sheet.h}px`;
  }
  function paint(): void {
    if (!sheet) return;
    const px = canvas.width / sheet.w;
    const g = canvas.getContext('2d')!;
    g.setTransform(px, 0, 0, px, 0, 0);
    drawSheet(g, sheet, viewOf(ymd), dark.matches ? NIGHT : DAY, px);
  }
  /** The pictures of a day, ready to be drawn. */
  async function fetchPics(day: string): Promise<void> {
    await Promise.all(entries(day).map(async (e) => {
      if (!e.i || pics.has(e.i)) return;
      const img = new Image();
      img.src = e.i;
      try {
        await img.decode();
        pics.set(e.i, img);
      } catch {
        /* its outline stands there instead */
      }
    }));
  }

  /* ---------- what can be pressed ---------- */
  const titleOf = (day: string) => {
    const { month, day: d } = dateWords(day);
    return day === today ? 'きょうの えにっき' : day === addDays(today, -1) ? 'きのうの えにっき' : `${month}がつ ${d}にちの えにっき`;
  };
  function controls(): void {
    const view = viewOf(ymd);
    $('[data-ki-title]').textContent = titleOf(ymd);
    canvas.setAttribute('aria-label', `${titleOf(ymd)}。${view.entries.map((e) => e.s).join('') || 'まだ なにも かいて いません。'}`);
    view.places.forEach((p, i) => {
      const a = goes[i];
      const b = sheet.pics[i];
      a.hidden = !view.open;
      a.href = games[p.game].href + atQuery();
      a.classList.toggle('is-done', Boolean(p.entry));
      a.firstElementChild!.textContent = games[p.game].name;
      a.setAttribute('aria-label', p.entry ? `${p.entry.s} もういちど あそぶ` : `${games[p.game].name}を あそぶ`);
      Object.assign(a.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    });
    // A finger shows where to press, once, to somebody who has never written a page.
    hand.hidden = !(view.open && Object.keys(book).length === 0);
    const name = goes[0].firstElementChild as HTMLElement;
    Object.assign(hand.style, { left: `${sheet.pics[0].x + name.offsetLeft + name.offsetWidth - 34}px`, top: `${sheet.pics[0].y + name.offsetTop + name.offsetHeight * 0.5}px` });
    const pages = pagesOf(book, today);
    back.classList.toggle('is-none', ymd === pages[0]);
    next.classList.toggle('is-none', ymd === today);
    send.hidden = !view.entries.length;
    const n = written().length;
    print.hidden = !n;
    print.querySelector('span')!.textContent = `えにっきを印刷する（${n}日ぶん）`;
    const full = view.entries.length === PLACES;
    eye.hidden = !(full && !book[ymd]?.h);
    end.hidden = !(book[ymd]?.h && ymd === today);
    end.textContent = 'きょうは おしまい。 また あした。';
  }

  /* ---------- new on the page ---------- */
  let drawing = false;
  /** Colours in what was played since the page was last looked at, one after the other, and writes the words. */
  async function drawNew(): Promise<void> {
    const list = entries().filter((e) => e.n);
    if (!list.length || drawing) return;
    drawing = true;
    if (!still.matches) await wait(350);
    for (const e of list) {
      const sec = still.matches ? 0 : 2.1;
      const t0 = performance.now();
      while (!signal.aborted) {
        const u = sec ? Math.min(1, (performance.now() - t0) / 1000 / sec) : 1;
        wet.set(e, u);
        paint();
        if (u >= 1) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      delete e.n;
      wet.delete(e);
    }
    drawing = false;
    keepBook(book);
    paint();
  }
  async function show(day: string): Promise<void> {
    ymd = day;
    await fetchPics(day);
    if (signal.aborted) return;
    controls();
    paint();
    void drawNew();
  }

  /* ---------- turning pages ---------- */
  async function turn(by: number): Promise<void> {
    const pages = pagesOf(book, today);
    const to = pages[pages.indexOf(ymd) + by];
    if (!to || drawing) return;
    leaving = false;
    const leaf = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height, className: 'ki-leaf' });
    leaf.setAttribute('aria-hidden', 'true');
    if (by > 0) leaf.getContext('2d')!.drawImage(canvas, 0, 0);
    await show(to);
    if (still.matches) return;
    if (by < 0) leaf.getContext('2d')!.drawImage(canvas, 0, 0);
    // Forward the sheet is lifted away; back it comes down again over the one that lay there.
    box.append(leaf);
    const flat = { transform: 'rotateX(0)' };
    const up = { transform: 'rotateX(88deg)' };
    const a = leaf.animate(by > 0 ? [flat, up] : [up, flat], { duration: 360, easing: by > 0 ? 'ease-in' : 'ease-out' });
    a.finished.catch(() => {}).finally(() => leaf.remove());
  }
  back.addEventListener('click', () => void turn(-1));
  next.addEventListener('click', () => void turn(1));

  /* ---------- はなまる ---------- */
  eye.addEventListener('click', async () => {
    eye.hidden = true;
    await shutEyes(eyes, () => {
      book = { ...book, [ymd]: { ...book[ymd], h: 1 } };
      leaving = true;
      keepBook(book);
      paint();
      controls();
      end.hidden = true;
    });
    if (signal.aborted) return;
    if (!still.matches) box.animate([{ transform: 'scale(1.015)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    controls();
    canvas.setAttribute('aria-label', `${canvas.getAttribute('aria-label')} はなまるを もらいました。`);
  });

  /* ---------- one picture of the page ---------- */
  const share = matchMedia('(hover: none)').matches && typeof navigator.canShare === 'function';
  send.querySelector('span')!.textContent = share ? 'おくる' : 'しゃしんに する';
  function sheetOf(day: string): HTMLCanvasElement {
    const W = 1240;
    const s = layout(W, 'stack', 14, 8);
    const foot = 74;
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: Math.round(s.h + foot) });
    const g = cv.getContext('2d')!;
    g.fillStyle = DAY.paper;
    g.fillRect(0, 0, cv.width, cv.height);
    const view = viewOf(day);
    drawSheet(g, s, { ...view, wet: () => 1, open: false, bucho: view.bucho >= 4 ? 5 : 0 }, DAY);
    g.fillStyle = '#5b5e6a';
    g.font = '700 26px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(root!.dataset.foot!, W / 2, s.h + foot * 0.42);
    return cv;
  }
  const photo = (): Promise<Blob | null> => new Promise((r) => sheetOf(ymd).toBlob(r, 'image/jpeg', 0.9));
  /** The days with something on them, oldest first. */
  function written(): string[] {
    return Object.keys(book).filter((d) => entries(d).length).sort();
  }
  print.addEventListener('click', async () => {
    print.disabled = true;
    try {
      await printBook(written(), async (day) => {
        await fetchPics(day);
        return sheetOf(day);
      });
    } catch {
      /* no printer, or no room for the pictures */
    } finally {
      print.disabled = false;
    }
  });
  signal.addEventListener('abort', dropPrint);
  send.addEventListener('click', async () => {
    send.disabled = true;
    try {
      const blob = await photo();
      if (!blob) return;
      const file = new File([blob], `enikki-${ymd}.jpg`, { type: 'image/jpeg' });
      if (share && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    } catch {
      /* closed again */
    } finally {
      send.disabled = false;
    }
  });

  /* ---------- the day goes on ---------- */
  for (const a of root.querySelectorAll<HTMLAnchorElement>('[data-ki-link]')) a.href += atQuery();
  const again = () => {
    if (document.hidden || drawing) return;
    const day = todayOf(nowMs());
    book = readBook() ?? book;
    const was = today;
    today = day;
    void show(ymd === was || !pagesOf(book, today).includes(ymd) ? today : ymd);
  };
  addEventListener('pageshow', (e) => e.persisted && again(), { signal });
  document.addEventListener('visibilitychange', again, { signal });
  dark.addEventListener('change', paint, { signal });
  let wide = innerWidth;
  addEventListener('resize', () => {
    // On a phone the bar of the browser comes and goes: only the width counts.
    if (innerWidth === wide) return;
    wide = innerWidth;
    size();
    controls();
    paint();
  }, { signal });

  size();
  void show(today);
  document.fonts.load(`400 20px ${JI}`, 'あ').then(() => signal.aborted || drawing || paint()).catch(() => {});
}
