import { WISHES, captionOf, shotDays, type Shot } from '../lib/album';
import { onPage } from '../lib/page-life';
import { pictureOf, readShots, removeShot, sweep } from './album-store';

const FIRST = 24;
const dayLabel = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}）`;
};

onPage('album', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-album]');
  const box = root?.querySelector<HTMLElement>('[data-album-days]');
  const one = root?.querySelector<HTMLDialogElement>('[data-album-one]');
  const more = root?.querySelector<HTMLButtonElement>('[data-album-more]');
  if (!root || !box || !one || !more) return;
  const games = JSON.parse(root.dataset.games ?? '{}') as Record<string, { title: string; href: string }>;
  const none = box.firstElementChild!;
  const empty = new Map([...root.querySelectorAll<HTMLElement>('[data-wish]')].map((li) => [li.dataset.wish ?? '', li.firstElementChild!]));
  const urls = new Map<string, Promise<string | undefined>>();
  signal.addEventListener('abort', () => urls.forEach((u) => void u.then((url) => url && URL.revokeObjectURL(url))));
  const put = (sel: string, text: string) => (one.querySelector<HTMLElement>(sel)!.textContent = text);
  let all = false;
  let shown: Shot | null = null;

  /** The picture as an address, once; undefined when the browser has thrown it away. */
  const urlOf = (id: string) => {
    const url = urls.get(id) ?? pictureOf(id).then((blob) => (blob ? URL.createObjectURL(blob) : undefined));
    urls.set(id, url);
    return url;
  };
  const nameOf = (s: Shot) => WISHES.find((w) => w.id === s.wish)?.say ?? games[s.slug]?.title ?? '';
  const openOne = async (s: Shot) => {
    const url = await urlOf(s.id);
    if (!url) return;
    shown = s;
    const img = one.querySelector<HTMLImageElement>('[data-one-pic]')!;
    img.src = url;
    put('[data-one-title]', nameOf(s));
    put('[data-one-text]', captionOf(s.text, games[s.slug]?.title ?? ''));
    put('[data-one-day]', `${dayLabel(s.day)}${s.wish ? `　${games[s.slug]?.title ?? ''}` : ''}`);
    put('[data-one-send]', navigator.canShare?.({ files: [new File([], 'a.jpg', { type: 'image/jpeg' })] }) && matchMedia('(pointer: coarse)').matches ? '送る・保存する' : '保存する');
    const play = one.querySelector<HTMLAnchorElement>('[data-one-play]')!;
    play.hidden = !games[s.slug];
    play.href = games[s.slug]?.href ?? '';
    one.showModal();
  };
  const button = (s: Shot, under: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    const pic = Object.assign(document.createElement('span'), { className: 'alb-pic is-shot' });
    const img = Object.assign(document.createElement('img'), { alt: '' });
    pic.append(img);
    b.append(pic, Object.assign(document.createElement('span'), { className: 'alb-from', textContent: under }));
    b.addEventListener('click', () => void openOne(s));
    void urlOf(s.id).then((url) => {
      if (url) img.src = url;
      else if (!signal.aborted) pic.classList.add('is-gone');
    });
    return b;
  };
  const render = () => {
    const every = readShots();
    // With photographs one's own come first, all of them and large; the frames still empty follow, small.
    const mine = every.length > 0;
    root.classList.toggle('has-shots', mine);
    const [wishSec, daySec] = [root.querySelector('[data-album-wish]')!, root.querySelector('[data-album-mine]')!];
    if ((wishSec.compareDocumentPosition(daySec) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 === mine) {
      if (mine) wishSec.before(daySec);
      else daySec.before(wishSec);
    }
    const list = every;
    let filled = 0;
    for (const [id, link] of empty) {
      const li = root.querySelector(`[data-wish="${id}"]`)!;
      const s = every.find((x) => x.wish === id);
      li.classList.toggle('is-filled', !!s);
      li.replaceChildren(s ? button(s, nameOf(s)) : link);
      if (s) filled++;
    }
    root.querySelector('[data-album-count]')!.textContent = filled === empty.size ? `${empty.size}枚ぜんぶ撮れました` : filled ? `${empty.size}枚のうち${filled}枚撮れました` : `${empty.size}枚。まだどれも空です`;
    root.querySelector('[data-album-mine] h2')!.textContent = mine ? '撮った写真' : 'そのほかの写真';
    root.querySelector('[data-album-all]')!.textContent = list.length ? `${list.length}枚` : '';
    more.hidden = all || list.length <= FIRST;
    if (!list.length) return box.replaceChildren(none);
    let left = all ? Infinity : FIRST;
    box.replaceChildren(
      ...shotDays(list).flatMap(({ day, shots }) => {
        if (left <= 0) return [];
        const now = shots.slice(0, left);
        left -= now.length;
        const sec = document.createElement('div');
        sec.className = 'alb-day';
        const ul = document.createElement('ul');
        for (const s of now) {
          const li = document.createElement('li');
          li.append(button(s, nameOf(s)));
          ul.append(li);
        }
        sec.append(Object.assign(document.createElement('h3'), { textContent: dayLabel(day) }), ul);
        return [sec];
      }),
    );
  };

  more.addEventListener('click', () => {
    all = true;
    render();
    box.querySelectorAll<HTMLElement>('.alb-day button')[FIRST]?.focus({ preventScroll: true });
  });
  one.querySelector('[data-one-shut]')!.addEventListener('click', () => one.close());
  // A press beside the picture closes it.
  one.addEventListener('click', (event) => event.target === one && one.close());
  one.querySelector('[data-one-drop]')!.addEventListener('click', async () => {
    if (!shown || !confirm('この写真をアルバムから消します。元には戻せません。')) return;
    await removeShot(shown.id);
    one.close();
    render();
  });
  one.querySelector('[data-one-send]')!.addEventListener('click', async () => {
    const s = shown;
    const blob = s && (await pictureOf(s.id));
    if (!s || !blob) return;
    const file = new File([blob], `${s.slug}-${s.day}.jpg`, { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        return await navigator.share({ files: [file] });
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return;
      }
    }
    const a = Object.assign(document.createElement('a'), { href: (await urlOf(s.id)) ?? '', download: file.name });
    document.body.append(a);
    a.click();
    a.remove();
  });
  render();
  void sweep();
});
