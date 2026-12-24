import { TANPEN_KEY } from '../lib/storage-keys';

/** 「読んだ」 beside the scenes of 「1編だけ読むなら」 this browser has been through; on the shelf their bands are off. */
export function tanpenRead(): void {
  let read: unknown;
  try { read = JSON.parse(localStorage.getItem(TANPEN_KEY) ?? '[]'); } catch { /* no marks */ }
  if (!Array.isArray(read) || read.length === 0) return;
  for (const a of document.querySelectorAll<HTMLElement>('[data-tanpen-id]')) a.querySelector('i')!.hidden = !read.includes(a.dataset.tanpenId!);
  for (const shelf of document.querySelectorAll('[data-tanpen-shelf]')) {
    const books = [...shelf.querySelectorAll<HTMLElement>('[data-tanpen-id]')];
    // The yellow band goes round the next one, in the order of the list.
    const next = books.find((a) => !(read as unknown[]).includes(a.dataset.tanpenId!));
    for (const a of books) {
      a.closest('li')!.classList.toggle('is-read', read.includes(a.dataset.tanpenId!));
      a.closest('li')!.classList.toggle('is-first', a === next);
      a.querySelector('[data-tanpen-tag]')!.textContent = 'つぎはこれ';
    }
  }
}
