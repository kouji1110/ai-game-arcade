/** 「半分ずつの顔」 (docs/works/tools/kao-hanbun.md). */
import { BOOKS_KEY, KINDS, clash, dayNo, dayToPress, dayWords, hashOf, isWhole, kindOf, merge, moveTo, newId, openSeats, other, parseBooks, partOf, pieceSvg, press, putBook, readLink, seatsOf, sendWords, sheet, sizeOf, viewOf, wholeDays, type Book, type Came, type Pair, type Seat } from '../lib/kao-hanbun';

export function startKao(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kh]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-kh-${name}]`)!;
  const touch = matchMedia('(pointer: coarse)').matches;
  const [face, big] = [$('face'), $<SVGElement>('big')];

  let books: Book[] = [];
  try { books = parseBooks(localStorage.getItem(BOOKS_KEY)); } catch { /* the link holds the notebook too */ }
  const fresh = (n = 2): Book => ({ id: newId(), ...(n > 2 && { n }), me: 'a', days: {} });
  let book: Book = fresh();
  let today = dayNo(Date.now());
  let day = today;
  /** Something was pressed here that the other has not seen. */
  let mineNew = false;
  let came = false;
  /** A family's face: which piece is mine is still open, and which pieces may be taken. */
  let picking: readonly Seat[] = [];
  /** The link that was sent from my own place by somebody else. */
  let rival: Came | undefined;

  const save = () => {
    books = putBook(books, book);
    try { localStorage.setItem(BOOKS_KEY, JSON.stringify(books)); } catch { /* this visit only */ }
  };
  const piece = (p: Pair | undefined, seat: Seat, name: string) => {
    const kind = kindOf(p?.[seat]);
    return `<g class="kh-${seat}${kind ? '' : ' is-open'}">${pieceSvg(kind, seat, sizeOf(book), name)}</g>`;
  };
  const pieces = (p: Pair | undefined, name: string) => seatsOf(sizeOf(book)).map((s) => piece(p, s, `${name}${s}`)).join('');
  const nameOf = (s: Seat) => (sizeOf(book) > 2 ? partOf(s, sizeOf(book)) : '相手');

  /** `fell`: the half that has just been pressed comes down like a stamp. */
  function show(fell?: Seat): void {
    const p = book.days[day];
    const n = sizeOf(book);
    const seats = seatsOf(n);
    const me = book.me;
    const mine = kindOf(p?.[me]);
    const whole = isWhole(p, n);
    const begun = Object.keys(book.days).length > 0;
    root!.dataset.n = String(n);
    // Before anything was pressed the example stands there, with whose halves they are.
    if (begun || n > 2) {
      big.innerHTML = pieces(p, 'kh-0');
      big.setAttribute('aria-label', `${dayWords(day)}の顔。${seats.map((s) => `${s === me && !picking.length ? 'あなた' : nameOf(s)}は${kindOf(p?.[s])?.say ?? 'まだ'}`).join('、')}`);
      $('says').replaceChildren(...seats.map((s) => {
        const [say, who] = [document.createElement('span'), document.createElement('i')];
        const mineHere = s === me && !picking.length;
        say.dataset.khSay = s;
        who.textContent = n === 2 ? (mineHere ? 'あなた' : '相手') : `${partOf(s, n)}${mineHere ? '（あなた）' : ''}`;
        say.append(who, kindOf(p?.[s])?.say ?? 'まだ');
        return say;
      }));
      face.classList.toggle('is-whole', whole);
    }
    if (fell) big.querySelector(`.kh-${fell}`)?.classList.add('is-fresh');
    const when = day === today ? 'きょう' : dayWords(day);
    $('lead').textContent = n > 2 ? leadOfMany(p, n, when, whole, !!mine, begun) : leadOfTwo(p, when, whole, begun);
    $('size').hidden = begun || came;
    for (const b of root!.querySelectorAll<HTMLElement>('[data-kh-n]')) b.setAttribute('aria-pressed', String(b.dataset.khN === String(n)));
    drawSeats(n);
    $('ask').textContent = `${when}のあなたは？`;
    $('choose').hidden = (whole && !mineNew) || picking.length > 0 || !!rival;
    for (const b of root!.querySelectorAll<HTMLElement>('[data-kh-kind]')) b.setAttribute('aria-pressed', String(b.dataset.khKind === mine?.id));
    const go = $('go');
    const next = whole && !mineNew && day !== today;
    go.hidden = picking.length > 0 || !!rival || !(next || (mine && mineNew));
    go.dataset.khGo = next ? 'next' : 'send';
    go.textContent = next ? (n > 2 ? 'きょうのぶんを押す' : 'きょうの半分を押す') : whole ? 'この顔を送り返す' : n > 2 ? 'この顔を送る' : 'この半分を送る';
    $('again').hidden = !mine || mineNew || picking.length > 0 || !!rival;
    drawBook();
  }

  function leadOfTwo(p: Pair | undefined, when: string, whole: boolean, begun: boolean): string {
    const theirs = kindOf(p?.[other(book.me)]);
    if (whole) {
      if (p!.a === 'j' && p!.b === 'j') return '2人とも声がききたい日です。';
      if (theirs!.id === 'j') return '相手は、あなたの声がききたいそうです。';
      if (p!.a === 'a' && p!.b === 'a') return `2人とも「とくになし」。${when}の顔がそろいました。`;
      return came && !mineNew ? `返事がきました。${when}の顔がそろいました。` : `${when}の顔がそろいました。`;
    }
    if (theirs) return 'とどいた顔は半分だけです。残りを押してください。';
    if (p?.[book.me]) return '送った相手が残りの半分を押すと、1つの顔になります。';
    return begun ? `${when}は、まだだれも押していません。` : 'きょうの気分を1つ選んで送ると、相手の半分とで1つの顔になります。';
  }

  function leadOfMany(p: Pair | undefined, n: number, when: string, whole: boolean, mine: boolean, begun: boolean): string {
    if (rival) return `${partOf(book.me, n)}を、ほかの人も押していました。`;
    if (picking.length && !openSeats(book).length) return `${n}人で1つの顔にしている手帳です。`;
    if (picking.length) return begun ? `${n}人で1つの顔にします。空いている所を1つ選んでください。` : `${n}人で1つの顔にします。`;
    if (whole) {
      const calls = seatsOf(n).filter((s) => s !== book.me && p![s] === 'j');
      return calls.length ? `${n}人そろいました。${calls.map((s) => partOf(s, n)).join('と')}の人は、声がききたいそうです。` : `${n}人そろって、${when}の顔ができました。`;
    }
    const left = seatsOf(n).filter((s) => !p?.[s]).length;
    if (mine) return `あと${left}人で、1つの顔になります。`;
    return left < n ? `あなたの${partOf(book.me, n)}がまだです。1つ押してください。` : `${when}は、まだだれも押していません。`;
  }

  /** Which piece is mine: asked once, and again when two took the same one. */
  function drawSeats(n: number): void {
    const free = rival ? openSeats(book) : picking;
    $('seats').hidden = !(picking.length || rival);
    $('seats-ask').textContent = rival ? (free.length ? 'あなたがほかの所へ移りますか？' : `${n}人ぶんは、もう全部だれかが押しています。`) : openSeats(book).length ? '顔のどこになりますか？' : 'あなたはどれですか？';
    const list = seatsOf(n).map((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.khSeat = s;
      b.className = `kh-${s}`;
      b.disabled = !free.includes(s);
      b.innerHTML = `<svg viewBox="-24 -26 248 234" aria-hidden="true">${seatsOf(n).map((t) => `<g class="${t === s ? '' : 'is-open'}">${pieceSvg(t === s ? KINDS[0] : undefined, t, n, `kh-s${s}${t}`)}</g>`).join('')}</svg>`;
      const [name, state] = [document.createElement('span'), document.createElement('small')];
      name.textContent = partOf(s, n);
      state.textContent = b.disabled ? '押してある' : '';
      b.append(name, state);
      return b;
    });
    if (rival) {
      const stay = document.createElement('button');
      stay.type = 'button';
      stay.dataset.khStay = '';
      stay.textContent = 'このままにする';
      list.push(stay);
    }
    $('seat-list').replaceChildren(...list);
  }

  function drawBook(): void {
    const days = sheet(book, today);
    $('book').hidden = !days.length;
    const n = wholeDays(book);
    $('open').hidden = days.every((d) => isWhole(book.days[d], sizeOf(book)));
    $('count').textContent = n ? `そろった顔 ${n}つ` : `${sizeOf(book)}人の手帳`;
    $('days').innerHTML = days.map((d) => {
      const p = book.days[d];
      const label = `${dayWords(d)}。${seatsOf(sizeOf(book)).map((s) => `${s === book.me ? 'あなた' : nameOf(s)}は${kindOf(p?.[s])?.say ?? '空き'}`).join('、')}`;
      const date = dayWords(d);
      return `<li${d === day ? ' aria-current="date"' : ''}><svg viewBox="-24 -26 248 234" role="img" aria-label="${label}">${pieces(p, `kh-${d}`)}</svg><span aria-hidden="true">${date.endsWith('月1日') || d === days[0] ? date.replace('月', '/').replace('日', '') : date.split('月')[1]!.replace('日', '')}</span></li>`;
    }).join('');
    const rest = books.filter((b) => b.id !== book.id && Object.keys(b.days).length);
    $('others').replaceChildren(...rest.map((b) => {
      const to = document.createElement('button');
      to.type = 'button';
      to.dataset.khTo = b.id;
      to.textContent = `${dayWords(Number(Object.keys(b.days)[0]))}に始めた${sizeOf(b)}人の手帳へ`;
      return to;
    }));
  }

  function drawKinds(): void {
    for (const k of KINDS) {
      const svg = root!.querySelector(`[data-kh-kind="${k.id}"] svg`)!;
      svg.setAttribute('viewBox', viewOf(book.me, sizeOf(book)));
      svg.innerHTML = pieceSvg(k, book.me, sizeOf(book), `kh-k${k.id}`);
    }
    root!.dataset.me = book.me;
  }

  function turnTo(b: Book): void {
    book = b;
    day = dayToPress(b, today);
    // The answer that has just come is looked at first; today's own half comes after it.
    const last = Math.max(0, ...Object.keys(b.days).map(Number));
    if (came && last && isWhole(b.days[last], sizeOf(b)) && !b.days[day]) day = last;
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
    const link = readLink(location.hash, today);
    const asked = /^#b=([a-z0-9]{4})$/.exec(location.hash)?.[1];
    came = !!link;
    picking = [];
    rival = undefined;
    if (link) {
      const here = books.find((b) => b.id === link.book.id);
      const joined = merge(here, link);
      if (!here && sizeOf(joined) > 2) {
        // Kept only once a piece is chosen. Where all are taken it is somebody with a new telephone.
        const free = openSeats(joined);
        picking = free.length ? free : seatsOf(sizeOf(joined));
      }
      if (clash(here, link)) rival = link;
      book = joined;
      if (!picking.length) save();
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
    if (b.dataset.khN) {
      book = fresh(Number(b.dataset.khN));
      picking = sizeOf(book) > 2 ? seatsOf(sizeOf(book)) : [];
      if (sizeOf(book) === 2) {
        big.innerHTML = pieces(undefined, 'kh-0');
        face.classList.remove('is-whole');
        $('says').replaceChildren();
      }
      drawKinds();
      show();
    } else if (b.dataset.khSeat || 'khStay' in b.dataset) {
      const seat = b.dataset.khSeat as Seat | undefined;
      if (seat) {
        if (rival) {
          book = moveTo(book, seat, rival);
          mineNew = true;
        } else book = { ...book, me: seat };
      }
      const moved = !!rival && !!seat;
      picking = [];
      rival = undefined;
      if (Object.keys(book.days).length) save();
      if (moved) {
        drawKinds();
        show(book.me);
      } else turnTo(book);
      root.querySelector<HTMLElement>(moved ? '[data-kh-go]' : '[data-kh-kind]')?.focus({ preventScroll: true });
    } else if (b.dataset.khKind) {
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
      picking = [];
      rival = undefined;
      turnTo(books.find((x) => x.id === b.dataset.khTo) ?? fresh());
      if ('khNew' in b.dataset) {
        big.innerHTML = pieces(undefined, 'kh-0');
        face.classList.remove('is-whole');
        $('says').replaceChildren();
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
