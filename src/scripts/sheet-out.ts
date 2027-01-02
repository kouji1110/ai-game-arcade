/** A sheet of A4 that is one picture on the page: on paper, or kept as a PDF (冷蔵庫に貼る紙, 恵方の紙). */
import { jpegPdf } from '../lib/calendar/pdf';

const done = () => {
  document.documentElement.classList.remove('sheet-printing');
  document.getElementById('sheet-page')?.remove();
  document.querySelector('.sheet-print')?.remove();
};

export async function printSheet(img: HTMLImageElement, signal: AbortSignal): Promise<void> {
  done();
  // Beside the page, not in it, so that everything else can be left out.
  const out = Object.assign(document.createElement('div'), { className: 'sheet-print' });
  const sheet = Object.assign(new Image(), { src: img.src, alt: '' });
  out.append(sheet);
  await sheet.decode().catch(() => undefined);
  if (signal.aborted) return;
  document.head.append(Object.assign(document.createElement('style'), { id: 'sheet-page', textContent: '@page{size:A4 portrait;margin:0}' }));
  document.body.append(out);
  document.documentElement.classList.add('sheet-printing');
  window.addEventListener('afterprint', done, { once: true, signal });
  signal.addEventListener('abort', done, { once: true });
  window.print();
}

/** Gives back what to tell the visitor. */
export async function keepSheet(img: HTMLImageElement, name: string, size: { width: number; height: number }): Promise<string> {
  const c = Object.assign(document.createElement('canvas'), { width: size.width * 2, height: size.height * 2 });
  await img.decode().catch(() => undefined);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
  if (!blob) return 'うまく作れませんでした。もう一度押してください。';
  const url = URL.createObjectURL(new Blob([jpegPdf([{ jpeg: new Uint8Array(await blob.arrayBuffer()), width: c.width, height: c.height }], name) as BlobPart], { type: 'application/pdf' }));
  Object.assign(document.createElement('a'), { href: url, download: `${name}.pdf` }).click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return `${name}.pdf を保存しました。コンビニでも印刷できます。`;
}
