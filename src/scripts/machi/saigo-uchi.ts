import { UCHI_KEY } from '../../lib/storage-keys';
import { type Mine, MOST, KINDS, firstFree, kindOf, ownSeconds, read, tidy, write } from '../../lib/saigo/uchi';
import { dayOf } from '../../lib/saigo';

type Shown = { n: number; wall: string; say: string; art: string };

const kept = (): Mine[] => {
  try {
    return read(localStorage.getItem(UCHI_KEY) ?? '');
  } catch {
    return [];
  }
};
const keep = (list: readonly Mine[]) => {
  try {
    if (list.length) localStorage.setItem(UCHI_KEY, write(list));
    else localStorage.removeItem(UCHI_KEY);
  } catch {
    // A browser that keeps nothing: the numbers last as long as the page.
  }
};
const picture = (s: { wall: string; art: string }) => `<svg viewBox="0 0 400 400" aria-hidden="true" style="background:${s.wall}">${s.art}</svg>`;

/** 「うちの数字」: the place where they are chosen, and what the minute shows of them (one's own, or those of the friend who sent the link). */
export function ownNumbers(root: HTMLElement, signal: AbortSignal, changed: () => void, look: () => void) {
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-sg-${name}]`)!;
  let mine = kept();
  const sent = read(location.hash.startsWith('#u=') ? location.hash.slice(3) : '');
  let friend = sent.length > 0 && write(sent) !== write(mine);
  let seconds = ownSeconds(friend ? sent : mine);
  const list = $('own');
  const met = $('found');

  /** From now on the minute holds one's own numbers, not the friend's. */
  const takeMine = () => {
    friend = false;
    seconds = ownSeconds(mine);
    $('lead').textContent = mine.length ? `うちの数字が${mine.length}つ、まざっています。` : 'ゲームや小説の数字で、60から0まで。';
    $('send').textContent = mine.length ? 'この1分を送る' : '友だちをさそう';
  };
  const words = () => {
    const { m, d } = dayOf(Date.now());
    const midnight = m === 12 ? `\n${d === 31 ? '今夜' : '大みそか'}の23時59分に開くと、そのまま年が明けます。` : '';
    return `この1分のどこかに、うちの数字が${mine.length}つまぎれています。見つけられる？${midnight}`;
  };
  const paint = () => {
    list.innerHTML = mine.map((m) => {
      const k = kindOf(m.id)!;
      return `<li data-id="${m.id}"><span class="sg-own-pic">${picture({ wall: k.wall, art: k.art(m.n) })}</span>
        <b>${k.ask}</b>
        <span class="sg-own-n"><button type="button" data-by="-1" aria-label="${k.ask}を1へらす">−</button><input type="number" inputmode="numeric" min="1" max="60" value="${m.n}" aria-label="${k.ask}（1から60）" /><i>${k.unit}</i><button type="button" data-by="1" aria-label="${k.ask}を1ふやす">＋</button></span>
        <button type="button" class="sg-own-off" data-off aria-label="${k.ask}をやめる">やめる</button></li>`;
    }).join('');
    $('ready').hidden = !mine.length;
    $('letter').hidden = !mine.length;
    $('text').textContent = words();
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-sg-kind]')) b.hidden = mine.some((m) => m.id === b.dataset.sgKind);
    $('kinds').hidden = mine.length >= MOST;
    $('told').textContent = mine.length >= MOST ? '5つ入りました。どれかをやめると、ほかの数字を入れられます。' : '';
  };
  const save = (next: Mine[]) => {
    mine = tidy(next);
    keep(mine);
    takeMine();
    paint();
    changed();
  };
  /** The next number that is free in the direction pressed; at the end it stays where it is. */
  const stepFrom = (m: Mine, by: number) => {
    const others = mine.filter((x) => x !== m);
    for (let n = m.n + by; n >= 1 && n <= 60; n += by) if (firstFree(others, n) === n) return n;
    return m.n;
  };
  const change = (id: string, n: number, focus: string) => {
    save(mine.map((m) => (m.id === id ? { id, n } : m)));
    list.querySelector<HTMLElement>(`[data-id="${id}"] ${focus}`)?.focus({ preventScroll: true });
  };

  root.querySelectorAll<HTMLButtonElement>('[data-sg-kind]').forEach((b) => b.addEventListener('click', () => {
    const k = KINDS.find((x) => x.id === b.dataset.sgKind);
    if (!k || mine.length >= MOST) return;
    save([...mine, { id: k.id, n: firstFree(mine, k.first) }]);
    const row = list.querySelector<HTMLElement>(`[data-id="${k.id}"]`);
    row?.querySelector<HTMLElement>('[data-by="1"]')?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }));
  list.addEventListener('click', (event) => {
    const b = (event.target as Element).closest('button');
    const m = mine.find((x) => x.id === b?.closest<HTMLElement>('[data-id]')?.dataset.id);
    if (!b || !m) return;
    if (b.hasAttribute('data-off')) {
      save(mine.filter((x) => x !== m));
      root.querySelector<HTMLElement>(`[data-sg-kind="${m.id}"]`)?.focus({ preventScroll: true });
    } else change(m.id, stepFrom(m, Number(b.dataset.by)), `[data-by="${b.dataset.by}"]`);
  });
  list.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    const m = mine.find((x) => x.id === input.closest<HTMLElement>('[data-id]')?.dataset.id);
    if (!m) return;
    const asked = Math.max(1, Math.min(60, Math.round(Number(input.value)) || m.n));
    const n = firstFree(mine.filter((x) => x !== m), asked);
    change(m.id, n, 'input');
    if (n !== asked) $('told').textContent = `${asked}にはもう2つあります。${n}にしました。`;
    else if (Number(input.value) > 60) $('told').textContent = '入れられるのは、1から60までです。';
  });

  // The picture follows the typing; the number itself is taken when the field is left.
  list.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    const row = input.closest<HTMLElement>('[data-id]');
    const n = Number(input.value);
    if (row && Number.isInteger(n) && n >= 1 && n <= 60) row.querySelector('svg')!.innerHTML = kindOf(row.dataset.id!)!.art(n);
  });

  const send = async (told: HTMLElement) => {
    if (friend || !mine.length) {
      document.getElementById('sg-mine-title')!.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    const text = words();
    const url = `${location.origin}${location.pathname}#u=${write(mine)}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        told.textContent = 'コピーしました。貼りつけて送れます。';
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') told.textContent = `送れませんでした。このアドレスを送ってください。 ${url}`;
    }
  };
  $('post').addEventListener('click', () => void send($('told')));
  $('look').addEventListener('click', () => {
    takeMine();
    look();
  });
  // The same tab may be given another link while the page is open.
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#u=')) location.reload(); }, { signal });

  takeMineOrFriend();
  paint();
  function takeMineOrFriend() {
    if (!friend) return takeMine();
    $('lead').textContent = `送ってくれた人の数字が${sent.length}つ、まぎれています。`;
    $('to').hidden = true;
  }

  return {
    get fromFriend() { return friend; },
    get count() { return seconds.size; },
    /** What stands at this second instead of a work. A friend's numbers are not shown before the minute begins. */
    at: (n: number, before: boolean): Shown | undefined => (before && friend ? undefined : seconds.get(n)),
    /** It is gone in a second: a small copy stays in the corner. */
    found: (s: Shown) => {
      if (met.querySelector(`[data-n="${s.n}"]`)) return;
      met.hidden = false;
      met.insertAdjacentHTML('beforeend', `<li data-n="${s.n}">${picture(s)}<span>${s.say}</span></li>`);
    },
    /** Whoever was asked to look for them is asked again before the answer. */
    askAtZero: () => (friend ? `${sent.length}つ、見つけましたか。` : ''),
    forget: () => {
      met.replaceChildren();
      met.hidden = true;
    },
    atZero: () => {
      if (!seconds.size) return '';
      const all = [...seconds.values()].sort((a, b) => b.n - a.n).map((s) => s.say).join('。');
      return friend ? `答え：${all}。` : `${all}。`;
    },
    send,
  };
}
