/** 「半分ずつの顔」 (docs/works/tools/kao-hanbun.md). */
import { BOOKS_KEY, EMPTY_HALF, KINDS, dayNo, dayToPress, dayWords, halfSvg, hashOf, isWhole, kindOf, merge, newId, other, parseBooks, press, putBook, readHash, sendWords, sheet, wholeDays, type Book, type Pair, type Side } from '../lib/kao-hanbun';

const SIDES = ['a', 'b'] as const;

export function startKao(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kh]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-kh-${name}]`)!;
  const touch = matchMedia('(pointer: coarse)').matches;
  const [face, big] = [$('face'), $<SVGElement>('big')];

  let books: Book[] = [];
  try { books = parseBooks(localStorage.getItem(BOOKS_KEY)); } catch { /* the link holds the notebook too */ }
  const fresh = (): Book => ({ id: newId(), me: 'a', days: {} });
  let book: Book = fresh();
  let today = dayNo(Date.now());
  let day = today;
  /** Something was pressed here that the other has not seen. */
  let mineNew = false;
  let came = false;

  const save = () => {
    books = putBook(books, book);
    try { localStorage.setItem(BOOKS_KEY, JSON.stringify(books)); } catch { /* this visit only */ }
  };
  const half = (p: Pair | undefined, side: Side, name: string) => {
    const kind = kindOf(p?.[side]);
    return `<g class="kh-${side}${kind ? '' : ' is-open'}">${kind ? halfSvg(kind, side, name) : `<path d="${EMPTY_HALF[side]}"/>`}</g>`;
  };

  /** `fell`: the half that has just been pressed comes down like a stamp. */
  function show(fell?: Side): void {
    const p = book.days[day];
    const [me, you] = [book.me, other(book.me)];
    const [mine, theirs] = [kindOf(p?.[me]), kindOf(p?.[you])];
    const whole = isWhole(p);
    // Before anything was pressed the example stands there, with whose halves they are.
    if (p || Object.keys(book.days).length) {
      big.innerHTML = SIDES.map((s) => half(p, s, `kh-0${s}`)).join('');
      big.setAttribute('aria-label', `${dayWords(day)}の顔。あなたの半分は${mine?.say ?? 'まだ'}、相手の半分は${theirs?.say ?? 'まだ'}`);
      for (const s of SIDES) {
        const who = document.createElement('i');
        who.textContent = s === me ? 'あなた' : '相手';
        root!.querySelector(`[data-kh-say="${s}"]`)!.replaceChildren(who, kindOf(p?.[s])?.say ?? 'まだ');
      }
      face.classList.toggle('is-whole', whole);
    }
    if (fell) big.querySelector(`.kh-${fell}`)?.classList.add('is-fresh');
    const same = whole && p!.a === 'a' && p!.b === 'a';
    const when = day === today ? 'きょう' : dayWords(day);
    $('lead').textContent = whole
      ? p!.a === 'j' && p!.b === 'j' ? '2人とも声がききたい日です。' : theirs!.id === 'j' ? '相手は、あなたの声がききたいそうです。'
        : same ? `2人とも「とくになし」。${when}の顔がそろいました。` : came && !mineNew ? `返事がきました。${when}の顔がそろいました。` : `${when}の顔がそろいました。`
      : theirs ? 'とどいた顔は半分だけです。残りを押してください。'
        : mine ? '送った相手が残りの半分を押すと、1つの顔になります。'
          : Object.keys(book.days).length ? `${when}は、まだだれも押していません。` : '離れている人と1日1回、半分ずつ押します。2人そろうと1つの顔になります。';
    $('ask').textContent = `${when}のあなたは？`;
    $('choose').hidden = whole && !mineNew;
    for (const b of root!.querySelectorAll<HTMLElement>('[data-kh-kind]')) b.setAttribute('aria-pressed', String(b.dataset.khKind === mine?.id));
    const go = $('go');
    const next = whole && !mineNew && day !== today;
    go.hidden = !(next || (mine && mineNew));
    go.dataset.khGo = next ? 'next' : 'send';
    go.textContent = next ? 'きょうの半分を押す' : whole ? 'この顔を送り返す' : 'この半分を送る';
    $('again').hidden = !mine || mineNew;
    drawBook();
  }

  function drawBook(): void {
    const days = sheet(book, today);
    $('book').hidden = !days.length;
    const n = wholeDays(book);
    $('count').textContent = n ? `そろった顔 ${n}つ` : '2人の手帳';
    $('days').innerHTML = days.map((d) => {
      const p = book.days[d];
      const label = `${dayWords(d)}。${SIDES.map((s) => `${s === book.me ? 'あなた' : '相手'}は${kindOf(p?.[s])?.say ?? '空き'}`).join('、')}`;
      const date = dayWords(d);
      return `<li${d === day ? ' aria-current="date"' : ''}><svg viewBox="-24 -26 248 234" role="img" aria-label="${label}">${SIDES.map((s) => half(p, s, `kh-${d}${s}`)).join('')}</svg><span aria-hidden="true">${date.endsWith('月1日') || d === days[0] ? date.replace('月', '/').replace('日', '') : date.split('月')[1]!.replace('日', '')}</span></li>`;
    }).join('');
    const rest = books.filter((b) => b.id !== book.id && Object.keys(b.days).length);
    $('others').replaceChildren(...rest.map((b) => {
      const to = document.createElement('button');
      to.type = 'button';
      to.dataset.khTo = b.id;
      to.textContent = `${dayWords(Number(Object.keys(b.days)[0]))}に始めた手帳へ`;
      return to;
    }));
  }

  function drawKinds(): void {
    for (const k of KINDS) {
      const svg = root!.querySelector(`[data-kh-kind="${k.id}"] svg`)!;
      svg.setAttribute('viewBox', book.me === 'a' ? '-24 -26 128 234' : '96 -26 128 234');
      svg.innerHTML = halfSvg(k, book.me, `kh-k${k.id}`);
    }
    root!.dataset.me = book.me;
  }

  function turnTo(b: Book): void {
    book = b;
    day = dayToPress(b, today);
    // The answer that has just come is looked at first; today's own half comes after it.
    const last = Math.max(0, ...Object.keys(b.days).map(Number));
    if (came && last && isWhole(b.days[last]) && !b.days[day]) day = last;
    mineNew = false;
    drawKinds();
    show();
  }

  async function send(): Promise<void> {
    const url = `${location.origin}${location.pathname}${hashOf(book)}`;
    const text = `${sendWords(book, day, today)}\n${url}`;
    try {
      if (navigator.share && touch) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        $('told').textContent = 'コピーしました。トークに貼って送れます。';
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') $('told').textContent = text;
    }
  }

  function open(): boolean {
    const link = readHash(location.hash, today);
    const asked = /^#b=([a-z0-9]{4})$/.exec(location.hash)?.[1];
    came = !!link;
    if (link) {
      const here = books.find((b) => b.id === link.id);
      const joined = merge(here, link);
      book = joined;
      save();
      turnTo(joined);
    } else {
      const kept = books.find((b) => b.id === asked) ?? books[0];
      if (kept) turnTo(kept);
      else return false;
    }
    return true;
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    $('told').textContent = '';
    if (b.dataset.khKind) {
      book = press(book, day, b.dataset.khKind);
      mineNew = true;
      save();
      show(book.me);
      // On a phone the face is above the buttons: what was just made is to be seen, and the button to send it under it.
      const top = face.getBoundingClientRect().top;
      if (top < 60) window.scrollBy({ top: top - 76, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } else if (b.dataset.khGo === 'next') {
      came = false;
      day = today;
      show();
      root.querySelector<HTMLElement>('[data-kh-kind]')?.focus({ preventScroll: true });
    } else if ('khGo' in b.dataset || 'khAgain' in b.dataset) void send();
    else if (b.dataset.khTo || 'khNew' in b.dataset) {
      came = false;
      turnTo(books.find((x) => x.id === b.dataset.khTo) ?? fresh());
      if ('khNew' in b.dataset) {
        big.innerHTML = SIDES.map((s) => half(undefined, s, '')).join('');
        face.classList.remove('is-whole');
        for (const s of SIDES) root.querySelector(`[data-kh-say="${s}"]`)!.textContent = '';
      }
      root.scrollIntoView({ block: 'start' });
    }
  });
  window.addEventListener('hashchange', open, { signal });
  // A page left open overnight.
  document.addEventListener('visibilitychange', () => {
    const now = dayNo(Date.now());
    if (document.hidden || now === today) return;
    today = now;
    if (Object.keys(book.days).length) turnTo(book);
  }, { signal });

  open();
}
