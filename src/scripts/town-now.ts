/** The line over the houses at the foot of a page: what happens in the town in this minute (「1440分の町」). */
import { minuteInJapan, type Hour } from '../lib/machi-1440';

export function showNow(town: HTMLElement, signal: AbortSignal): void {
  const link = town.querySelector<HTMLAnchorElement>('[data-town-now]');
  if (!link) return;
  const [time, who, text] = [...link.querySelectorAll('span')] as [HTMLElement, HTMLElement, HTMLElement];
  let had = -1;
  let hour: Hour = [];
  let timer = 0;
  const tick = async () => {
    const { h, m } = minuteInJapan(Date.now());
    if (had !== h) {
      const got = await fetch(`${link.dataset.townNow}${h}.json`, { signal }).then((r) => (r.ok ? (r.json() as Promise<Hour>) : undefined)).catch(() => undefined);
      if (signal.aborted) return;
      hour = got ?? [];
      had = got ? h : -1;
    }
    const line = hour[m];
    link.hidden = !line;
    if (line) {
      time.textContent = `${h}:${String(m).padStart(2, '0')}`;
      [who.textContent, text.textContent] = line;
    }
    timer = window.setTimeout(() => void tick(), 60_300 - (Date.now() % 60_000));
  };
  void tick();
  signal.addEventListener('abort', () => clearTimeout(timer));
}
