/** 予告状を作る (`/tools/yokokujou/`): which letters in src/lib/yokokujou/cut.ts, how they look in draw.ts. What is typed stays in the page. */
import { LONGEST, REPLIES, SAMPLES, add, again, cut, plain, textOf, usedOf, type Piece } from '../lib/yokokujou/cut';
import { MARKS, SHEET, SHEETS, loadFaces, paintHoles, paintLetter, paintPage, placed, type Letter, type MarkId, type SheetId } from '../lib/yokokujou/draw';
import { GLYPHS, PAGE } from '../lib/yokokujou/paper';

const DESK = '#5a2f22';

export function initYokokujou(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-yokoku]');
  if (!root) return;
  const q = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-yk-${name}]`)!;
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-yk-${name}]`)];
  const sheet = q<HTMLCanvasElement>('sheet');
  const page = q<HTMLCanvasElement>('page');
  const words = q<HTMLTextAreaElement>('words');
  const told = q('told');
  let turn = 0;
  let letter: Letter = { pieces: cut(SAMPLES[0].text), sheet: 'shiro', mark: 'tsuki' };

  function fit(c: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D | null {
    const wide = c.getBoundingClientRect().width;
    if (!wide) return null;
    const k = Math.min(2.5, devicePixelRatio || 1) * (wide / w);
    const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
    if (c.width !== cw || c.height !== ch) [c.width, c.height] = [cw, ch];
    const p = c.getContext('2d');
    p?.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    return p;
  }
  function draw(): void {
    const p = fit(sheet, SHEET.w, SHEET.h);
    if (p) paintLetter(p, letter, sheet.width / SHEET.w);
    const n = fit(page, PAGE.w, PAGE.h);
    if (n) {
      paintPage(n);
      paintHoles(n, letter.pieces, DESK);
    }
    const text = textOf(letter.pieces);
    sheet.setAttribute('aria-label', `${letter.reply ? '予告状への返事' : '予告状'}。${text.replaceAll('\n', '、')}`);
    const flyers = [...new Set(letter.pieces.flatMap((x) => (x.kind === 'flyer' ? [x.text] : [])))];
    const holes = usedOf(letter.pieces).size;
    q('holes').textContent = `${holes}文字ぶんの穴があきました。${flyers.length ? `「${flyers.slice(0, 6).join('')}」${flyers.length > 6 ? 'など' : ''}は、のこっていなかったので、チラシから切りました。` : 'ぜんぶ、この1枚から切れました。'}`;
    for (const b of all('sheet-is')) b.setAttribute('aria-pressed', String(b.dataset.ykSheetIs === letter.sheet));
    for (const b of all('mark')) b.setAttribute('aria-pressed', String(b.dataset.ykMark === letter.mark));
    q<HTMLButtonElement>('save').disabled = !text.trim();
  }
  const set = (pieces: readonly Piece[]) => {
    letter = { ...letter, pieces };
    draw();
  };
  const write = (text: string) => {
    words.value = text;
    set(cut(text, turn));
  };

  words.addEventListener('input', () => set(cut(words.value, turn)));
  for (const b of all('sample'))
    b.addEventListener('click', () => {
      letter = { ...letter, mark: letter.reply ? 'tsuki' : letter.mark, reply: false };
      write(SAMPLES[Number(b.dataset.ykSample)]!.text);
    });
  for (const b of all('reply'))
    b.addEventListener('click', () => {
      letter = { ...letter, mark: 'tantei', reply: true };
      write(REPLIES[Number(b.dataset.ykReply)]!.text);
      sheet.scrollIntoView({ block: 'nearest' });
    });
  q('again').addEventListener('click', () => {
    turn += 1;
    set(cut(words.value, turn));
  });
  for (const b of all('sheet-is'))
    b.addEventListener('click', () => {
      letter = { ...letter, sheet: b.dataset.ykSheetIs as SheetId };
      draw();
    });
  for (const b of all('mark'))
    b.addEventListener('click', () => {
      letter = { ...letter, mark: b.dataset.ykMark as MarkId };
      draw();
    });

  const spot = (e: MouseEvent, c: HTMLCanvasElement, w: number, h: number) => {
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h };
  };
  sheet.addEventListener('click', (e) => {
    const { x, y } = spot(e, sheet, SHEET.w, SHEET.h);
    const hit = placed(letter.pieces, letter.mark).findLast((a) => Math.abs(x - a.x) < (a.n * a.z) / 2 + 12 && Math.abs(y - a.y) < a.z / 2 + 14);
    if (hit) set(again(letter.pieces, hit.at));
  });
  page.addEventListener('click', (e) => {
    const { x, y } = spot(e, page, PAGE.w, PAGE.h);
    const used = usedOf(letter.pieces);
    const g = GLYPHS.find((a) => x >= a.x && x < a.x + a.z && y >= a.y && y < a.y + a.z);
    if (!g || used.has(g.id)) return;
    if ([...words.value].length >= LONGEST) return void (q('page-told').textContent = `予告状は${LONGEST}文字までです。`);
    letter = { ...letter, pieces: add(letter.pieces, g.id) };
    words.value = textOf(letter.pieces);
    q('page-told').textContent = `「${g.ch}」を切って、予告状のおわりに貼りました。`;
    draw();
  });
  q('empty').addEventListener('click', () => {
    write('');
    q('page-told').textContent = '予告状は白紙です。新聞の字を押すと、1文字ずつ貼れます。';
  });

  q('save').addEventListener('click', async () => {
    const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1210 });
    const p = c.getContext('2d');
    if (!p) return;
    p.scale(1080 / SHEET.w, 1210 / SHEET.h);
    paintLetter(p, letter, 1.08);
    const blob = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/jpeg', 0.92));
    if (!blob || signal.aborted) return;
    const file = new File([blob], 'yokokujou.jpg', { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    told.textContent = '画像を保存しました。';
  });

  words.value = plain(SAMPLES[0].text);
  const see = new ResizeObserver(draw);
  see.observe(sheet);
  see.observe(page);
  signal.addEventListener('abort', () => see.disconnect());
  void loadFaces(import.meta.env.BASE_URL).then(() => !signal.aborted && draw());
}
