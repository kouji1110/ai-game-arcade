/* 練習を、裏ではじめる。ゲームと「歩いてとどく年賀状」で使う。 */
import { practice } from './practice.js';

/** 練習をはじめる。Worker が使えないときは、画面の合間に少しずつ。 */
export function startWork(data, onNote) {
  let live = true;
  const slow = async () => {
    let t = performance.now();
    const rest = async () => {
      if (performance.now() - t < 7) return;
      await new Promise((ok) => setTimeout(ok, 0));
      t = performance.now();
    };
    for await (const n of practice(data, rest)) {
      if (!live) return;
      onNote(n);
    }
  };
  let worker = null;
  let heard = false;
  try {
    worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      heard = true;
      if (live) onNote(e.data);
    };
    worker.onerror = () => {
      worker.terminate();
      if (live && !heard) slow();
    };
    worker.postMessage(data);
  } catch {
    slow();
  }
  return { stop: () => {
    live = false;
    worker?.terminate();
  } };
}
