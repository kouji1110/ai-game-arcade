import { addShot, parseShots, wishFor, type Shot, type Wish } from '../lib/album';
import { jstDayKey } from '../lib/artworks';
import { ALBUM_KEY } from '../lib/storage-keys';

/** The pictures of アルバム, in this browser only: IndexedDB `aga-album`, one Blob an id. */
const STORE = 'shots';
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const ask = indexedDB.open(ALBUM_KEY, 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore(STORE);
    ask.onsuccess = () => resolve(ask.result);
    ask.onerror = () => reject(ask.error);
  });
async function use<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const ask = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(ask.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const readShots = (): Shot[] => {
  try {
    return parseShots(localStorage.getItem(ALBUM_KEY));
  } catch {
    return [];
  }
};
const write = (list: readonly Shot[]) => localStorage.setItem(ALBUM_KEY, JSON.stringify(list));

export const pictureOf = (id: string): Promise<Blob | undefined> => use<Blob | undefined>('readonly', (s) => s.get(id)).catch(() => undefined);

export async function removeShot(id: string): Promise<void> {
  write(readShots().filter((s) => s.id !== id));
  await use('readwrite', (s) => s.delete(id)).catch(() => undefined);
}

/** Pictures nobody has a line for any more: the list was deleted on /about/. */
export async function sweep(): Promise<void> {
  const kept = new Set(readShots().map((s) => s.id));
  const ids = await use('readonly', (s) => s.getAllKeys()).catch(() => []);
  for (const id of ids) if (!kept.has(String(id))) await use('readwrite', (s) => s.delete(id)).catch(() => undefined);
}

/** 960 px wide is enough for the largest it is ever shown, and a third of the bytes. */
async function small(url: string): Promise<Blob> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const k = Math.min(1, 960 / img.naturalWidth);
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/jpeg', 0.84));
  if (!blob) throw new Error('no picture');
  return blob;
}

/** Puts the round into the album. Undefined when this browser cannot keep it. */
export async function keepShot(slug: string, text: string, image: string): Promise<{ wish?: Wish } | undefined> {
  try {
    const blob = await small(image);
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    await use('readwrite', (s) => s.put(blob, id));
    // Read after waiting: another round may have come in meanwhile.
    const before = readShots();
    const wish = wishFor(before, slug, text);
    const { list, gone } = addShot(before, { id, slug, day: jstDayKey(new Date()), text, ...(wish ? { wish: wish.id } : {}) });
    write(list);
    for (const old of gone) await use('readwrite', (s) => s.delete(old)).catch(() => undefined);
    return { wish };
  } catch {
    return undefined;
  }
}
