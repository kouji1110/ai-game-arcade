import { TANPEN_KEY } from '../lib/storage-keys';

/** 「読んだ」 beside the scenes of 「1編だけ読むなら」 this browser has been through. */
export function tanpenRead(): void {
  let read: unknown;
  try { read = JSON.parse(localStorage.getItem(TANPEN_KEY) ?? '[]'); } catch { /* no marks */ }
  if (!Array.isArray(read)) return;
  for (const a of document.querySelectorAll<HTMLElement>('[data-tanpen-id]')) a.querySelector('i')!.hidden = !read.includes(a.dataset.tanpenId!);
}
