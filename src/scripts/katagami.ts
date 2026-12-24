/** 「切り紙の型紙」のページ。紋と大きさを選ぶと、大きな紋と、刷る1枚の絵が変わる。 */
import { onPage } from '../lib/page-life';
import { jpegPdf } from '../lib/calendar/pdf';
import { DPI, type SizeId } from '../lib/katagami';
import { CRESTS, made } from '../../public/play/monkiri-gata/logic.js';
import { opened } from '../../public/play/monkiri-gata/draw.js';
import { drawSheet, type Crest } from './katagami-sheet';

const PRINT = DPI / 25.4;

onPage('tool-katagami', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-katagami]');
  if (!root) return;
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const all = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];
  const wanted = new URLSearchParams(location.search).get('mon');
  let crest: Crest = CRESTS.find((c) => c.id === wanted) ?? CRESTS.find((c) => c.id === 'yuki')!;
  let size: SizeId = 'l';
  let timer = 0;
  const later = (fn: () => void) => window.setTimeout(() => signal.aborted || fn(), 0);

  const big = q<HTMLCanvasElement>('[data-crest]');
  const sheet = q<HTMLCanvasElement>('[data-sheet]');

  const show = () => {
    for (const b of all('[data-mon]')) b.setAttribute('aria-pressed', String(b.dataset.mon === crest.id));
    for (const b of all('[data-size]')) b.setAttribute('aria-pressed', String(b.dataset.size === size));
    q('[data-name]').textContent = crest.name;
    q('[data-to]').textContent = crest.to.replaceAll(' ', '');
    q('[data-thick]').hidden = crest.n < 6;
    q('[data-thick]').textContent = `${2 * crest.n}枚を重ねて切るので、薄い紙で。`;
    q('[data-said]').textContent = '';
    const S = Math.min(900, Math.round(big.clientWidth * Math.min(2, devicePixelRatio)) || 600);
    big.width = big.height = S;
    big.getContext('2d')!.drawImage(opened(made(crest), S, { crease: 0.025 }), 0, 0);
    big.setAttribute('aria-label', `${crest.name}の紋。開いたところ`);
    clearTimeout(timer);
    timer = later(() => drawSheet(sheet, crest, size, 4));
  };

  root.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button');
      if (!b) return;
      const { mon, size: s } = b.dataset;
      if (mon) {
        crest = CRESTS.find((c) => c.id === mon) ?? crest;
        history.replaceState(history.state, '', `${location.pathname}?mon=${crest.id}`);
      } else if (s) size = s as SizeId;
      else return;
      show();
    },
    { signal },
  );

  const full = () => {
    const canvas = document.createElement('canvas');
    drawSheet(canvas, crest, size, PRINT);
    return canvas;
  };

  q('[data-print]').addEventListener('click', async () => {
    const img = q<HTMLImageElement>('[data-paper]');
    img.src = full().toDataURL('image/png');
    await img.decode().catch(() => {});
    if (signal.aborted) return;
    document.documentElement.classList.add('kg-printing');
    window.addEventListener('afterprint', () => document.documentElement.classList.remove('kg-printing'), { once: true, signal });
    window.print();
  });

  q('[data-pdf]').addEventListener('click', () => {
    const canvas = full();
    const name = `katagami-${crest.id}.pdf`;
    const title = `切り紙の型紙 ${crest.name}`;
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          q('[data-said]').textContent = 'うまく作れませんでした。もう一度押してください。';
          return;
        }
        const jpeg = new Uint8Array(await blob.arrayBuffer());
        const pdf = jpegPdf([{ jpeg, width: canvas.width, height: canvas.height }], title);
        const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }));
        Object.assign(document.createElement('a'), { href: url, download: name }).click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        q('[data-said]').textContent = `${name}を保存しました。A4で印刷してください。`;
      },
      'image/jpeg',
      0.92,
    );
  });

  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    document.documentElement.classList.remove('kg-printing');
  });

  q('[data-bench]').hidden = false;
  show();
  // 12の小さな紋は、1つずつ
  const small = all('[data-mon] canvas') as HTMLCanvasElement[];
  const paint = (i: number) => {
    const c = small[i];
    if (!c) return;
    const found = CRESTS.find((x) => x.id === c.parentElement!.dataset.mon)!;
    c.getContext('2d')!.drawImage(opened(made(found), c.width, { color: '#0f1014', crease: 0 }), 0, 0);
    later(() => paint(i + 1));
  };
  later(() => paint(0));
});
