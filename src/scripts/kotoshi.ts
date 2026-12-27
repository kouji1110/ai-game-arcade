/** 今年の漢字 (src/lib/kotoshi-no-kanji.ts): three sheets of paper, the dark, and the tortoise on one of them. */
import { chosen, deedsOf, voicesOf, type Voice } from '../lib/kotoshi-no-kanji';
import { futariOf, openLetter, packLetter, type Letter, type Names } from '../lib/kotoshi-futari';
import type { Room, Stock } from '../lib/heya';
import { TOWNSPEOPLE } from '../lib/soudan';
import { drawnOf } from '../lib/soudan-bodies';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), { className, textContent: text });
/** カメの部長, asleep on the paper: head and feet in once he lies. */
export const KAME = '<path d="M-15 0v-7h6v7zM5 0v-7h6v7zM14-8q8-9 13-5t-1 8t-12 3z" fill="#7f9a4c"/><path d="M-20-6q2-19 18-19t18 19z" fill="#5b6b34"/><path d="M-10-8l4-10h8l4 10" fill="none" stroke="#a9bf72" stroke-width="2.5"/><circle cx="23" cy="-11" r="1.6" fill="#14161b"/>';
const kame = () => {
  const box = el('span', 'hk-kame');
  box.innerHTML = `<svg viewBox="-24 -28 56 30" aria-hidden="true">${KAME}</svg>`;
  return box;
};
/** Shorter than this and he is caught on his way. */
const WALK = 1600;

/** The picture to send: the wall, the sheet, the letter, and why. */
async function card(year: number, v: Voice): Promise<Blob | null> {
  const [W, H] = [1080, 1350];
  const canvas = Object.assign(el('canvas'), { width: W, height: H });
  const g = canvas.getContext('2d')!;
  await Promise.all([document.fonts.load('600px "hk-fude"', v.kanji), document.fonts.load('800 50px "M PLUS Rounded 1c"', v.why)]).catch(() => []);
  const sans = getComputedStyle(document.body).fontFamily;
  g.fillStyle = '#2c564c';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#c08a4e';
  g.fillRect(0, H - 210, W, 210);
  g.fillStyle = '#fffdf6';
  g.fillRect(190, 190, 700, 760);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#16171b';
  g.font = '600px "hk-fude", serif';
  g.fillText(v.kanji, W / 2, 595);
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#fff6e3';
  g.font = `700 46px ${sans}`;
  g.fillText(`${year}年の、わたしの漢字`, W / 2, 110);
  // The reason in at most two lines.
  const text = `${v.why}。`;
  let size = 46;
  g.font = `700 ${size}px ${sans}`;
  const half = Math.ceil(text.length / 2);
  const cut = text.indexOf('、') > 3 && text.indexOf('、') < text.length - 4 ? text.indexOf('、') + 1 : half;
  const lines = g.measureText(text).width <= 940 ? [text] : [text.slice(0, cut), text.slice(cut)];
  while (size > 30 && Math.max(...lines.map((l) => g.measureText(l).width)) > 940) g.font = `700 ${(size -= 2)}px ${sans}`;
  lines.forEach((l, i) => g.fillText(l, W / 2, 1020 + i * size * 1.4 + (lines.length === 1 ? 26 : 0)));
  g.fillStyle = '#2a1b0e';
  g.font = `700 34px ${sans}`;
  g.fillText('決めた人: 町の3人と、カメの部長', W / 2, H - 115);
  g.font = `500 30px ${sans}`;
  g.fillText(`となり町　${location.host}/heya/`, W / 2, H - 62);
  const him = new Image();
  him.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -28 56 30" width="336" height="180">${KAME}</svg>`)}`;
  await him.decode().catch(() => undefined);
  g.drawImage(him, 372, 62 + 70, 336, 180);
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}

const namesIn = (stock: Stock): Names => {
  const works = [...stock.games, ...stock.books, ...stock.lives];
  return { idOf: (title) => works.find((w) => w.title === title)?.id, titleOf: (id) => works.find((w) => w.id === id)?.title };
};

/** Somebody sent their letter (`#k=…`): it hangs first in the room, whether or not anything of one's own is in it yet. */
export function openFriend(box: HTMLElement, room: HTMLElement, stock: Stock, things: number, inSeason: boolean, signal: AbortSignal): Letter | undefined {
  const letter = openLetter(location.hash.slice(3), namesIn(stock));
  if (!letter) return undefined;
  const at = (name: string) => box.querySelector<HTMLElement>(`[data-hk-${name}]`)!;
  at('year').textContent = String(letter.year);
  at('paper').replaceChildren(document.createTextNode(letter.kanji), kame());
  at('won').textContent = `「${letter.kanji}」`;
  at('why').textContent = `${letter.why}。`;
  at('then').textContent = !inSeason ? '' : things ? 'あなたの漢字も決まると、2文字の言葉ができます。' : '何か1つ、30秒ほど遊ぶか読むかしてから、このリンクをもう一度開いてください。町の人が、あなたの漢字も決めに来ます。';
  const go = at('mine');
  go.hidden = !inSeason;
  if (!things) go.textContent = '1つえらぶ';
  go.addEventListener('click', () => room.querySelector(things ? '#kanji' : '[data-hy-empty]')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), { signal });
  box.hidden = false;
  return letter;
}

export function openKanji(box: HTMLElement, room: HTMLElement, mine: Room, stock: Stock, things: number, year: number, friend: Letter | undefined, signal: AbortSignal): void {
  const deeds = deedsOf(mine, things, Object.keys(localStorage), (k) => localStorage.getItem(k));
  const voices = voicesOf(deeds);
  const pick = chosen(voices);
  const won = voices[pick]!;
  const at = <T extends HTMLElement>(name: string) => box.querySelector<T>(`[data-hk-${name}]`)!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nameOf = (v: Voice) => TOWNSPEOPLE.find((p) => p.id === v.who)!.name;
  at('year').textContent = String(year);

  const sheets = voices.map((v) => {
    const li = el('li');
    const paper = el('b', 'hk-paper', v.kanji);
    const body = el('span', 'hk-body');
    body.innerHTML = `<svg viewBox="-42 -88 84 90" aria-hidden="true">${drawnOf(v.who)}</svg>`;
    const says = el('p', `hk-says${v.say.startsWith('（') ? ' is-seen' : ''}`);
    says.append(el('small', '', nameOf(v)), v.say);
    li.append(paper, body, says);
    return li;
  });
  at('list').replaceChildren(...sheets);

  const lamp = room.querySelector<HTMLButtonElement>('[data-hy-lamp]')!;
  const button = at<HTMLButtonElement>('lamp');
  const say = at('say');
  const dark = at('dark');
  let since = 0;
  let caught = 0;
  let over = false;
  let rustle = 0;
  /** He stands before the sheets, half-way, and pretends that he has always been there. */
  const onHisWay = () => {
    at('list').querySelector('.hk-kame')?.remove();
    const him = kame();
    him.classList.add('is-late');
    sheets[(pick + caught) % sheets.length]!.append(him);
    say.textContent = caught === 1 ? 'あ、まだ歩いているところでした。もう少し長く消してください。' : 'また早すぎました。カメです。';
  };
  const finish = () => {
    over = true;
    at('vote').hidden = true;
    at('paper').replaceChildren(document.createTextNode(won.kanji), kame());
    at('won').textContent = `「${won.kanji}」`;
    at('why').textContent = `${won.why}。`;
    at('rest').textContent = `ほかに出た字は${voices.filter((v) => v !== won).map((v) => `「${v.kanji}」（${nameOf(v)}）`).join('と')}。部長がもう動かないので、これに決まりました。`;
    if (friend) {
      at('two').hidden = false;
      at('word').textContent = two?.word ?? friend.kanji + won.kanji;
      at('yomi').textContent = two ? `（${two.yomi}）` : '';
      at('means').textContent = two ? `友だちの字とならべてできた言葉。${two.means}辞書には、まだありません。` : '2人とも同じ字でした。部長はどちらにも乗れず、あいだの床にいます。';
    }
    const end = at('end');
    end.hidden = false;
    if (!calm) end.classList.add('is-new');
    end.focus({ preventScroll: true });
    if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  // The cord of the room and the button here are one lamp.
  button.addEventListener('click', () => lamp.click(), { signal });
  signal.addEventListener('abort', () => clearTimeout(rustle));
  lamp.addEventListener(
    'click',
    () => {
      if (over) return;
      clearTimeout(rustle);
      if (room.classList.contains('is-off')) {
        since = performance.now();
        at('list').querySelector('.hk-kame')?.remove();
        button.textContent = '電気をつける';
        say.textContent = '';
        dark.textContent = 'のそ、のそ……';
        rustle = window.setTimeout(() => {
          dark.textContent = '……ぺた。';
          say.textContent = '決まったようです。電気をつけてください。';
        }, WALK);
        return;
      }
      dark.textContent = '';
      button.textContent = 'もう一度、電気を消す';
      if (performance.now() - since >= WALK) return finish();
      caught++;
      onHisWay();
    },
    { signal },
  );

  const two = friend && futariOf(friend.kanji, won.kanji);
  const link = at<HTMLButtonElement>('link');
  link.addEventListener(
    'click',
    async () => {
      const text = `わたしの${year}年の漢字は「${won.kanji}」。${won.why}。${two ? `「${friend.kanji}」とならべたら「${two.word}」（${two.yomi}）。${two.means}` : 'あなたのは？'} ${location.origin}${location.pathname}#k=${packLetter(year, won.kanji, deeds, namesIn(stock))}`;
      try {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text }));
        await navigator.clipboard.writeText(text);
        at('sent').textContent = `コピーしました。はりつけて送ってください。「${text}」`;
      } catch (e) {
        if ((e as Error).name !== 'AbortError') at('sent').textContent = `この文を送ってください。「${text}」`;
      }
    },
    { signal },
  );
  const send = at<HTMLButtonElement>('send');
  // Named for what it does here: phones that can, hand the picture on.
  const hands = matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  if (hands) send.textContent = '画像を送る';
  send.addEventListener(
    'click',
    async () => {
      const blob = await card(year, won);
      if (!blob || signal.aborted) return;
      const file = new File([blob], `kanji-${year}.png`, { type: 'image/png' });
      if (hands) {
        try {
          await navigator.share({ files: [file], text: `町の人とカメが決めた、わたしの${year}年の漢字は「${won.kanji}」。${won.why}だそうです。 ${location.origin}/heya/#k=${packLetter(year, won.kanji, deeds, namesIn(stock))}` });
          return;
        } catch (e) {
          if ((e as Error).name === 'AbortError') return;
        }
      }
      const a = Object.assign(el('a'), { href: URL.createObjectURL(file), download: file.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      at('sent').textContent = '画像を保存しました。';
    },
    { signal },
  );
  box.hidden = false;
  if (location.hash === '#kanji') box.scrollIntoView({ block: 'start' });
}
