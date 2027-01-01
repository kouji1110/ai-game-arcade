/** The sheet on the refrigerator (/tools/breaker/). What it says: src/lib/breaker-paper.ts. */
import type { House } from '../lib/breaker';
import { hasNumber, paperOf, paperSvg, paperWords, SHEET, STANDING, USABLE } from '../lib/breaker-paper';
import { jpegPdf } from '../lib/calendar/pdf';

/** Gives back what to call when the contract or a number has changed. */
export function initPaper(root: HTMLElement, house: House, signal: AbortSignal): () => void {
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-bk-${name}]`)!;
  const img = $<HTMLImageElement>('sheet');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-bk-has]')];
  const chosen = (from: typeof USABLE) => from.filter((d) => chips.some((c) => c.dataset.bkHas === d.id && c.getAttribute('aria-pressed') === 'true' && !c.hidden)).map((d) => d.id);

  function draw() {
    for (const c of chips) c.hidden = !hasNumber(c.dataset.bkHas!, house);
    $('without').hidden = chips.every((c) => !c.hidden);
    const use = chosen(USABLE);
    const paper = paperOf(use, chosen(STANDING), house);
    img.hidden = $('out').hidden = !paper;
    $('none').hidden = Boolean(paper);
    $('told').textContent = '';
    if (!paper) {
      $('none').textContent = use.length < 2 ? '使うものを2つ以上えらんでください。' : `全部いっしょに使っても、目安では${house.amp}Aをこえません。ただし、台所だけ落ちることはあります。`;
      return;
    }
    const day = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', dateStyle: 'long' }).format(new Date());
    img.src = `data:image/svg+xml,${encodeURIComponent(paperSvg(paper, house, day))}`;
    img.alt = paperWords(paper);
  }

  for (const c of chips) c.addEventListener('click', () => {
    c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    draw();
  }, { signal });

  const done = () => {
    document.documentElement.classList.remove('bk-printing');
    document.getElementById('bk-page')?.remove();
    document.querySelector('.bk-print')?.remove();
  };
  $('print').addEventListener('click', async () => {
    done();
    // Beside the page, not in it, so that everything else can be left out.
    const out = Object.assign(document.createElement('div'), { className: 'bk-print' });
    const sheet = Object.assign(new Image(), { src: img.src, alt: '' });
    out.append(sheet);
    await sheet.decode().catch(() => undefined);
    if (signal.aborted) return;
    document.head.append(Object.assign(document.createElement('style'), { id: 'bk-page', textContent: '@page{size:A4 portrait;margin:0}' }));
    document.body.append(out);
    document.documentElement.classList.add('bk-printing');
    window.addEventListener('afterprint', done, { once: true, signal });
    window.print();
  }, { signal });
  $('pdf').addEventListener('click', async () => {
    const c = Object.assign(document.createElement('canvas'), { width: SHEET.width * 2, height: SHEET.height * 2 });
    await img.decode().catch(() => undefined);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
    if (!blob) return void ($('told').textContent = 'うまく作れませんでした。もう一度押してください。');
    const url = URL.createObjectURL(new Blob([jpegPdf([{ jpeg: new Uint8Array(await blob.arrayBuffer()), width: c.width, height: c.height }], 'breaker') as BlobPart], { type: 'application/pdf' }));
    Object.assign(document.createElement('a'), { href: url, download: 'breaker.pdf' }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    $('told').textContent = 'breaker.pdf を保存しました。コンビニでも印刷できます。';
  }, { signal });
  signal.addEventListener('abort', done);
  return draw;
}
