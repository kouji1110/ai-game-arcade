/** 観覧車を回す: the button, the wheel, the notes and the ride at the end. Who sees what, and every word: src/lib/kanransha-mawasu.ts. */
import { MAWASU_KEY } from '../../lib/storage-keys';
import { BAGUETTE, BREADS, BREADS_NEXT, FACES, SEEKERS, THINGS, type FaceId, type ThingId } from '../../lib/kanransha-faces';
import {
  NAMES, PLACES, SEARCHES, STEPS, atPlatform, begin, board, buchouAt, canBoard, canTurn, goalOf, goneFrom, guessOf, homeWith, isAboard, known, limitOf, memory, placeOf, plain, readRiddle, searchOf, riddleHash, riddles, stand, step, unboard,
  type Aboard, type Evening, type Told, type Town, type Wheel,
} from '../../lib/kanransha-mawasu';

const WHEEL = { x: 200, y: 178, r: 130 };
/** Where in the town the lost thing hangs, by day and search: middle and width of the piece shown. Father walks about: no picture of him. */
const SPOTS: Record<string, readonly [number, number, number]> = {
  '0-0': [1712, 150, 230], '0-1': [2244, 104, 230], '0-3': [1400, 322, 190],
  '1-0': [1318, 86, 230], '1-1': [752, 286, 190], '1-3': [1902, 272, 190],
};
/** What it was found on or among. */
const SETTING: readonly string[] = ['antenna', 'oshibori', 'oke'];
type Mode = 'play' | 'found' | 'ask' | 'ride' | 'over';

export function openBooth(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-mw]');
  if (!root) return;
  const el = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-mw-${name}]`)!;
  const all = <T extends Element>(name: string) => [...root.querySelectorAll<T>(`[data-mw-${name}]`)];
  const [play, end, talk, hint, hands] = [el('play'), el('end'), el('talk'), el('hint'), el('hands')];
  const [push, latch, next, label, leftLabel] = [el<HTMLButtonElement>('push'), el<HTMLButtonElement>('latch'), el<HTMLButtonElement>('next'), el('label'), el('left')];
  const [spokes, night, sky, town] = [el<SVGGElement>('spokes'), el<SVGGElement>('night'), el('sky'), el<SVGSVGElement>('town')];
  const gondolas = all<SVGGElement>('gon');
  const places = all<SVGGElement>('place');
  const choices = all<HTMLButtonElement>('choice');
  const people = all<HTMLButtonElement>('board');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode: Mode = 'play';
  /** The first evening for whoever is new; the next day for whoever has been here before, and then in turn. */
  let day: Town = 0;
  const kept = (): unknown[] => {
    try {
      const list: unknown = JSON.parse(localStorage.getItem(MAWASU_KEY) ?? '[]');
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  };
  /** In the list of what came home stands also which day comes next. */
  const NEXT = 'day:1';
  let e: Evening = begin(0);
  let done: Evening[] = [];
  let w: Wheel = { at: 0, v: 0, goal: null };
  let open: number | null = null;
  let finger = false;
  let key = false;
  let latched = false;
  /** The step it is going to by itself. */
  let auto: number | null = null;
  let swing = 0;
  let spin = 0;
  let frame = 0;
  let before = 0;
  let seat = 0;
  let byKeys = false;
  /** 部長 has asked whether the visitor would like to go up. */
  let asked = false;
  /** Guesses made on the ride, and how many were right. */
  let guesses = 0;
  let right = 0;
  const today = (): Town => (kept().includes(NEXT) ? 1 : 0);
  /** What a friend sent: this one riddle comes before everything else. */
  let sent: Told | null = readRiddle(location.hash);
  /** Which of the riddles is on the paper at the end. */
  let paper = 0;

  const search = () => searchOf(e);
  /** How the searches before went. */
  const past = () => done.map((d) => d.home);
  const latching = () => latch.getAttribute('aria-pressed') === 'true';
  const moving = () => w.v > 0 || w.goal !== null;
  const held = () => mode === 'play' && canTurn(e) && (auto !== null || (latching() ? latched : finger || key));
  /** Where the wheel goes at one press when a place has been chosen: there with whoever got in last. */
  const chosen = (): number | null => {
    const last = e.seats.at(-1);
    return open !== null && last && canTurn(e) && last.from + open > e.at ? last.from + open : null;
  };
  const faceOf = (who: Aboard): FaceId => (who === 'seeker' ? SEEKERS[e.search]! : who);
  const nameOf = (who: Aboard) => (who === 'seeker' ? search().who : NAMES[who]);

  /* ---------- the picture ---------- */
  const draw = () => {
    spokes.setAttribute('transform', `rotate(${(-w.at / STEPS) * 360} ${WHEEL.x} ${WHEEL.y})`);
    gondolas.forEach((g, i) => {
      const a = ((w.at + i) / STEPS) * Math.PI * 2;
      g.setAttribute('transform', `translate(${(WHEEL.x + Math.sin(a) * WHEEL.r).toFixed(2)} ${(WHEEL.y + Math.cos(a) * WHEEL.r).toFixed(2)})`);
      g.firstElementChild!.setAttribute('transform', `rotate(${swing.toFixed(2)})`);
    });
  };
  /** Gondola i hangs at the platform when (at + i) is a whole round. */
  const seats = () => gondolas.forEach((g, i) => {
    const s = e.seats.find((x) => (((x.from + i) % STEPS) + STEPS) % STEPS === 0);
    const inside = g.querySelector('[data-mw-in]')!;
    const id = s ? faceOf(s.who) : '';
    if (inside.getAttribute('data-id') === id) return;
    inside.setAttribute('data-id', id);
    inside.innerHTML = id ? FACES[id as FaceId] : '';
    g.querySelector('[data-mw-window]')!.setAttribute('fill', id ? '#ffd98a' : '#4a5078');
  });

  /* ---------- the words ---------- */
  const voice = (face: FaceId, name: string, text: string, big = false) => {
    const p = document.createElement('p');
    p.className = big ? 'mw-voice is-big' : 'mw-voice';
    p.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true">${FACES[face]}</svg>`;
    const span = document.createElement('span');
    // On a low phone with many voices the face alone says who it is (the name before the dot is left out by the style).
    const [who, where] = name.split('・');
    const b = document.createElement('b');
    if (where) b.className = 'has-place';
    b.append(Object.assign(document.createElement('i'), { textContent: where ? `${who}・` : who }), where ?? '');
    span.append(b, text);
    p.append(span);
    return p;
  };
  /** What パン屋 says comes with what he takes it for. */
  const withBread = (p: HTMLElement, n: Told) => {
    if (n.who !== 'pan') return p;
    const met = SEARCHES[n.search]!.met?.pan?.includes(n.text);
    // There is no picture of a gap.
    if (!met && !plain(n)) return p;
    p.classList.add('has-bread');
    p.insertAdjacentHTML('beforeend', `<svg class="mw-bread" viewBox="0 0 60 60" aria-hidden="true">${met ? BAGUETTE : (day && BREADS_NEXT[`${n.search}-${n.place}`]) || BREADS[n.search]![n.place - 1]}</svg>`);
    return p;
  };
  const row = (n: Told, more: string) => withBread(voice(faceOf(n.who), `${nameOf(n.who)}・${more}`, n.text, n.who === 'seeker'), n);
  const head = (text: string) => Object.assign(document.createElement('p'), { className: 'mw-head', textContent: text });

  const speak = () => {
    const s = search();
    if (mode === 'found') {
      talk.replaceChildren(...e.now.filter((n) => n.who === 'seeker').map((n) => row(n, PLACES[n.place]!)), head(homeWith(e).then));
      return;
    }
    if (open !== null) {
      const heard = e.notes.filter((n) => n.place === open).slice(-4);
      talk.replaceChildren(head(`${PLACES[open]}で聞いた話`), ...(heard.length ? heard.map((n) => withBread(voice(faceOf(n.who), s.walks ? `${nameOf(n.who)}・${n.stop}回めに止めたとき` : nameOf(n.who), n.text), n)) : [head('まだ、ありません。')]));
      return;
    }
    if (!e.stops) {
      talk.replaceChildren(voice(SEEKERS[e.search]!, s.who, s.ask.join('')), head(s.hello));
      return;
    }
    if (e.now.length) talk.replaceChildren(...e.now.map((n) => row(n, PLACES[n.place]!)));
    else talk.replaceChildren(head('だれも上にいないので、声は聞こえません。'));
  };

  const tell = () => {
    const s = search();
    root.dataset.mode = mode;
    hands.hidden = mode !== 'play';
    next.hidden = mode === 'play' || mode === 'over' || mode === 'ask';
    el('choices').hidden = mode !== 'ask';
    hint.hidden = mode === 'ride' || mode === 'ask';
    for (const g of ['gift', 'spot']) el(g).toggleAttribute('hidden', mode !== 'found' || asked);
    leftLabel.textContent = mode === 'play' ? (e.left ? `暗くなるまで\nあと${e.left}回止められる` : '暗くなりました') : '';
    night.setAttribute('opacity', String(mode === 'play' ? 1 - e.left / s.stops : 0));
    if (mode === 'ride' || mode === 'ask') return;
    seats();
    for (const p of places) {
      const i = Number(p.dataset.mwPlace);
      const n = e.notes.filter((x) => x.place === i).length;
      p.classList.toggle('has', n > 0);
      p.setAttribute('aria-pressed', String(open === i));
      const dot = p.querySelector('[data-mw-dot]')!;
      dot.setAttribute('display', n ? 'inline' : 'none');
      dot.querySelector('text')!.textContent = String(n);
    }
    if (mode === 'found' && asked) {
      hint.textContent = '';
      next.textContent = '乗る';
      return;
    }
    if (mode === 'found') {
      hint.textContent = e.found ? '' : `${s.lost}は、見つかりませんでした`;
      next.textContent = e.search + 1 < SEARCHES.length ? 'つぎに来た人の話を聞く' : 'カメの部長が来ました';
      return;
    }
    const here = moving() ? null : atPlatform(e);
    for (const b of people) {
      const who = b.dataset.mwBoard as Aboard;
      const seeker = who === 'seeker';
      b.hidden = !seeker && !s.riders.includes(who);
      const inIt = isAboard(e, who);
      b.classList.toggle('is-up', inIt && here !== who);
      b.setAttribute('aria-pressed', String(here === who));
      b.disabled = moving() || !(here === who || canBoard(e, who) || (here !== null && !inIt && canBoard({ ...e, seats: e.seats.filter((x) => x.who !== here) }, who)));
      if (seeker) {
        b.querySelector('span')!.textContent = here === who ? '乗りました' : inIt ? 'さがしています' : `${s.who}を乗せる`;
        b.querySelector('svg')!.innerHTML = FACES[SEEKERS[e.search]!];
      }
    }
    const can = canTurn(e);
    push.disabled = !can;
    push.classList.toggle('is-down', held());
    // With several aboard, the words are about whoever got in last: that is the one being aimed.
    const last = e.seats.at(-1);
    const to = moving() || held() ? null : chosen();
    label.textContent = to !== null ? `${PLACES[open!]}まで` : held() && last ? auto !== null ? '回っています' : (latching() ? '押すと' : 'はなすと') : latching() && can ? '押すと回る' : '押して回す';
    push.dataset.aim = to !== null ? '回す' : held() && last && auto === null ? PLACES[placeOf(last.from, goalOf(w))]! : '';
    const aim = to !== null ? open! : auto !== null && last ? placeOf(last.from, auto) : held() && last ? placeOf(last.from, goalOf(w)) : 0;
    for (const p of places) p.classList.toggle('is-aim', aim === Number(p.dataset.mwPlace));
    hint.textContent = moving() || held()
      ? ''
      : isAboard(e, 'seeker')
        ? open !== null ? `${PLACES[open]}で止めるなら、黄色いボタン` : '見に行けるのは1回だけ。輪から場所を選んでください。外すと、そこにいる物を連れて帰ります'
        : chosen() !== null
          ? `${nameOf(e.seats.at(-1)!.who)}が、${PLACES[open!]}で止まります`
        : !e.seats.length
          ? e.left ? (e.stops ? 'だれを乗せますか' : e.search ? 'だれを乗せますか' : 'まず、パン屋か郵便屋を乗せてください') : `いままでの話をたよりに、${s.who}を乗せてください`
          : !can ? `暗くなりました。乗れるのは${s.who}だけです`
            : e.stops === 0 && e.search === 0 ? '黄色いボタンで1つ進みます。遠くへ行くなら、先に輪の場所を選びます'
              : e.left === 1 && !isAboard(e, 'seeker') ? `あと1回止まると暗くなります。${s.who}は、暗くなってからでも乗れます`
              : here === null && e.stops < 3 && e.search === 0 ? 'もう1人乗せても、このまま回しても' : e.stops >= 2 && e.search === 0 ? '「右の下」などを押すと、そこで聞いた話が読めます' : '';
  };

  /* ---------- the wheel ---------- */
  const busy = () => held() || moving() || Math.abs(swing) > 0.05 || Math.abs(spin) > 0.2;
  /** Whoever found it sees the place itself. Of the town only that much, and nothing that somebody still looks for. */
  const showSpot = (id: ThingId) => {
    const at = e.home === null ? SPOTS[`${day}-${e.search}`] : undefined;
    const box = el('spot');
    box.replaceChildren();
    el('gift-road').toggleAttribute('display', false);
    el('gift-what').toggleAttribute('display', false);
    // On foot beside what was taken home; from the shoulders up, looking, where the place itself is shown.
    el('gift-body').setAttribute('transform', at ? 'translate(4 98)' : 'translate(34 62)');
    if (!at) return;
    const [x, y, size] = at;
    // Its own names for clip paths: those of the hidden town cannot be used from here.
    box.innerHTML = town.outerHTML.replaceAll('mwt-', 'mws-').replaceAll('mws-turn', 'mwt-turn').replaceAll('mws-cat', 'mwt-cat').replaceAll('mws-lamp', 'mwt-lamp');
    const gone: readonly string[] = goneFrom(past(), day);
    const piece = box.querySelector('svg')!;
    piece.removeAttribute('data-mw-town');
    piece.setAttribute('aria-hidden', 'true');
    piece.setAttribute('viewBox', `${x - size / 2} ${y - size / 2} ${size} ${size}`);
    piece.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    for (const t of piece.querySelectorAll<SVGGElement>('[data-mw-thing], [data-mw-day]')) {
      const other = t.dataset.mwDay !== undefined && t.dataset.mwDay !== String(day);
      const thing = t.dataset.mwThing;
      t.style.display = other || (thing !== undefined && thing !== id && (gone.includes(thing) || !SETTING.includes(thing))) ? 'none' : '';
      t.removeAttribute('data-mw-thing');
      t.removeAttribute('data-mw-day');
    }
    for (const g of ['gift-road', 'gift-what']) el(g).setAttribute('display', 'none');
  };
  const stopped = () => {
    finger = key = latched = false;
    auto = null;
    e = stand(e, Math.round(w.at));
    open = null;
    if (e.over) {
      done.push(e);
      mode = 'found';
      const home = homeWith(e);
      el('gift-who').innerHTML = FACES[SEEKERS[e.search]!];
      el('gift-what').innerHTML = THINGS[home.id];
      el('gift').setAttribute('aria-label', e.home === null ? `${search().who}が、${home.name}を見つけた絵` : `${search().who}が、${home.name}と帰っていく絵`);
      showSpot(home.id);
      if (byKeys) requestAnimationFrame(() => next.focus({ preventScroll: true }));
    }
    speak();
  };
  const loop = (now: number) => {
    frame = 0;
    const dt = Math.min(0.1, Math.max(0, (now - before) / 1000));
    before = now;
    const [was, went] = [w.v, moving()];
    // Whoever looks is not carried past the last place: the wheel lets go by itself.
    const limit = limitOf(e);
    for (let left = dt; left > 0; left -= 1 / 60) {
      if (limit !== null && held() && goalOf(w) >= limit) finger = key = latched = false;
      if (auto !== null && goalOf(w) >= auto) {
        auto = null;
        finger = key = latched = false;
      }
      w = step(w, held(), Math.min(left, 1 / 60));
    }
    if (!still && dt > 0) {
      spin += (-30 * swing - 2.4 * spin - ((w.v - was) / dt) * 110) * dt;
      swing = Math.max(-14, Math.min(14, swing + spin * dt));
    }
    if (went && !moving() && !held()) stopped();
    if (!busy()) swing = spin = 0;
    draw();
    tell();
    if (busy()) frame = requestAnimationFrame(loop);
  };
  const wakeUp = () => {
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const letGo = () => {
    if (!finger && !key && !latched) return;
    finger = key = latched = false;
    wakeUp();
  };
  const start = (how: 'finger' | 'key' | 'latch') => {
    if (mode !== 'play' || !canTurn(e) || (w.goal !== null)) return;
    auto = chosen();
    if (auto !== null) finger = key = latched = false;
    else if (how === 'latch') latched = !latched;
    else if (how === 'key') key = true;
    else finger = true;
    // A tap shorter than one picture of the screen still moves the wheel by one place.
    if (held() && w.v === 0) w = { ...w, v: 0.05 };
    if (open !== null) {
      open = null;
      speak();
    }
    wakeUp();
  };

  /* ---------- one after another ---------- */
  /** The town of the day, without what has been taken home. */
  const dress = (gone: readonly string[]) => {
    for (const t of new Set([...all<SVGGElement>('thing'), ...all<SVGGElement>('day')])) {
      const other = t.dataset.mwDay !== undefined && t.dataset.mwDay !== String(day);
      t.style.display = other || gone.includes(t.dataset.mwThing ?? '') ? 'none' : '';
    }
  };
  const open_search = (n: number) => {
    mode = 'play';
    e = begin(n, past(), day);
    w = { at: 0, v: 0, goal: null };
    open = null;
    auto = null;
    latch.setAttribute('aria-pressed', 'false');
    swing = spin = 0;
    sky.hidden = true;
    speak();
    draw();
    tell();
  };

  /** The ride: the camera goes from place to place; on the way what was told, at the place what it was. */
  let camera = 0;
  const look = (x: number, y: number, size: number) => {
    // A low, wide window must not show the next place at its edge.
    town.setAttribute('preserveAspectRatio', sky.clientWidth > sky.clientHeight * 1.35 ? 'xMidYMid slice' : 'xMidYMid meet');
    town.setAttribute('viewBox', `${(x - size / 2).toFixed(1)} ${(y - size / 2).toFixed(1)} ${size.toFixed(1)} ${size.toFixed(1)}`);
  };
  const allNotes = () => done.flatMap((d) => d.notes);
  const quote = (n: Told) => withBread(voice(n.who as FaceId, NAMES[n.who as keyof typeof NAMES], n.text), n);
  const heardAt = (place: number) => (sent ? [sent] : memory(allNotes(), place));
  const from = (place: number) => (place === 1 ? -250 : place * 500 - 750);
  /** Before a place is shown one says what it is, if one has heard of it and nobody has told. */
  const goTo = (place: number) => {
    const guess = guessOf(place);
    const heard = heardAt(place);
    if (!guess || !heard.length || day || (!sent && known(allNotes(), place))) return rideTo(place, -1);
    seat = place;
    mode = 'ask';
    sky.hidden = !!sent;
    if (sent) {
      // Whoever comes by a friend's riddle sees the wheel, and up there the one who says it.
      e = { ...e, seats: [{ who: sent.who, from: -place }] };
      seats();
    }
    choices.forEach((b, i) => { b.textContent = guess.choices[i]!; });
    talk.replaceChildren(...heard.map(quote), head(sent ? '観覧車の上から、こう言っています。本当は何でしょう' : `つぎは${PLACES[place]}です。本当は何だと思いますか`));
    tell();
    // After the buttons have taken their room: the window is lower now.
    if (!sent) look(from(place), 200, 400);
    if (byKeys) choices[0]!.focus({ preventScroll: true });
  };
  const rideTo = (place: number, picked: number) => {
    seat = place;
    mode = 'ride';
    sky.hidden = false;
    tell();
    const heard = heardAt(place);
    const guess = guessOf(place);
    if (guess && picked >= 0) {
      guesses += 1;
      right += Number(picked === guess.right);
    }
    const answer = guess && picked >= 0 ? [head(picked === guess.right ? `「${guess.choices[picked]}」、当たりです` : `あなたの答えは「${guess.choices[picked]}」でした`)] : [];
    const quotes = () => heard.map(quote);
    talk.replaceChildren(head(`${PLACES[place]}へ`), ...(heard.length ? quotes() : [head('ここの話は、だれからも聞いていません。')]));
    next.disabled = true;
    next.textContent = '部長が押しています';
    const [x0, to] = [from(place), place * 500 - 250];
    const long = still ? 400 : 2600;
    const t0 = performance.now();
    const go = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / long));
      const s = still ? 1 : t * t * (3 - 2 * t);
      look(x0 + (to - x0) * s, 200 - Math.sin(s * Math.PI) * 150, 400 + Math.sin(s * Math.PI) * 160);
      if (t < 1) {
        camera = requestAnimationFrame(go);
        return;
      }
      talk.replaceChildren(voice('buchou', 'カメの部長', buchouAt(place, past(), day), true), ...answer, ...quotes());
      next.disabled = false;
      next.textContent = sent ? 'ほかの話も聞く' : place < 5 ? `部長、つぎは${PLACES[place + 1]}まで` : '降りる';
      if (byKeys) next.focus({ preventScroll: true });
    };
    look(x0, 200, 400);
    camera = requestAnimationFrame(go);
  };

  /** The riddle on the paper; the button beside it takes the next one. */
  const write = () => {
    const list = riddles(allNotes());
    const r = list[paper % Math.max(1, list.length)];
    el('riddle').hidden = !r;
    el('other').hidden = list.length < 2;
    el('sent').textContent = '';
    if (!r) return;
    el('quote').textContent = `となり町の観覧車で、上から${NAMES[r.who as keyof typeof NAMES]}が「${r.text}」と言っています。本当は何が見えているでしょう。`;
    el('quote').dataset.hash = riddleHash(r);
  };
  /** Everything that has come home on this device, and how many have not. */
  const shelve = () => {
    const had = new Set<unknown>([...kept(), ...done.map((d) => homeWith(d).id)]);
    const ids = Object.keys(THINGS) as ThingId[];
    const seen = ids.filter((id) => had.has(id));
    try { localStorage.setItem(MAWASU_KEY, JSON.stringify(day ? seen : [...seen, NEXT])); } catch { /* forbidden */ }
    el('count').textContent = `連れて帰れるもの ${seen.length} / ${ids.length}。外すとふえます`;
    el('shelf').innerHTML = ids.map((id) => (had.has(id) ? `<li><svg viewBox="0 0 60 60" aria-hidden="true">${THINGS[id]}</svg></li>` : '<li class="is-none">？</li>')).join('');
  };
  const finish = () => {
    mode = 'over';
    el('told').replaceChildren(...done.map((d) => {
      const li = document.createElement('li');
      const s = searchOf(d);
      li.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true">${THINGS[homeWith(d).id]}</svg>`;
      li.append(Object.assign(document.createElement('b'), { textContent: `${s.who}と、${homeWith(d).name}` }), Object.assign(document.createElement('span'), { textContent: d.found ? '見つけて、いっしょに帰った' : `${s.lost}は、まだ帰っていない` }));
      return li;
    }));
    if (guesses) {
      const li = document.createElement('li');
      li.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true">${FACES.buchou}</svg>`;
      li.append(Object.assign(document.createElement('b'), { textContent: '話の正体' }), Object.assign(document.createElement('span'), { textContent: `見る前に${guesses}つのうち${right}つ当てた` }));
      el('told').append(li);
    }
    shelve();
    el('again').classList.toggle('btn-hi', !day);
    el('send').classList.toggle('btn-hi', !!day);
    el('again').textContent = day ? 'もう一度' : 'つぎの日の係をする';
    paper = 0;
    write();
    play.hidden = true;
    end.hidden = false;
    end.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  next.addEventListener('click', (ev) => {
    byKeys = ev.detail === 0;
    if (mode === 'found' && e.search + 1 < SEARCHES.length) {
      open_search(e.search + 1);
      if (byKeys) people.find((b) => !b.hidden && !b.disabled)?.focus({ preventScroll: true });
    } else if (mode === 'found') {
      // First 部長 asks; then up.
      if (asked) {
        asked = false;
        guesses = right = 0;
        dress(goneFrom(past(), day));
        goTo(1);
      } else {
        asked = true;
        talk.replaceChildren(voice('buchou', 'カメの部長', day ? 'きのう見た町と、少しちがうぞ。乗りたまえ。きょうも、わたしが押そう。' : 'きみは1日じゅう下にいて、町を見ていないそうだね。乗りたまえ。わたしが押そう。', true));
        tell();
      }
    } else if (mode === 'ride') {
      if (sent) {
        sent = null;
        history.replaceState(history.state, '', location.pathname);
        day = today();
        open_search(0);
      } else if (seat < 5) goTo(seat + 1);
      else finish();
    }
  }, { signal });
  el('again').addEventListener('click', () => {
    done = [];
    day = day ? 0 : 1;
    end.hidden = true;
    play.hidden = false;
    open_search(0);
    window.scrollTo({ top: 0 });
  }, { signal });
  el('other').addEventListener('click', () => {
    paper += 1;
    write();
  }, { signal });
  choices.forEach((b, i) => b.addEventListener('click', (ev) => {
    byKeys = ev.detail === 0;
    if (mode === 'ask') rideTo(seat, i);
  }, { signal }));
  el('send').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}${el('quote').dataset.hash ?? ''}`;
    const text = el('quote').textContent ?? '';
    const told = el('sent');
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        told.textContent = 'コピーしました。貼りつけて送れます。';
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') told.textContent = '送れませんでした。アドレスをコピーして送ってください。';
    }
  }, { signal });

  for (const b of people) b.addEventListener('click', () => {
    if (mode !== 'play' || moving()) return;
    const who = b.dataset.mwBoard as Aboard;
    const here = atPlatform(e);
    if (here) e = unboard(e, here);
    if (here !== who) e = board(e, who);
    tell();
  }, { signal });
  for (const p of places) {
    const toggle = () => {
      if (mode !== 'play' || moving() || held()) return;
      const i = Number(p.dataset.mwPlace);
      open = open === i ? null : i;
      speak();
      tell();
    };
    p.addEventListener('click', toggle, { signal });
    p.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      ev.stopPropagation();
      toggle();
    }, { signal });
  }

  /* ---------- the button ---------- */
  push.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    byKeys = false;
    if (latching()) return start('latch');
    try { push.setPointerCapture(ev.pointerId); } catch { /* the pointer is gone already */ }
    start('finger');
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) push.addEventListener(type, () => { if (finger) letGo(); }, { signal });
  // A press that comes with no finger and no key, as from a screen reader: it stays down until the next one.
  push.addEventListener('click', (ev) => {
    if (ev.detail !== 0) return;
    if (!latching()) latch.setAttribute('aria-pressed', 'true');
    start('latch');
  }, { signal });
  push.addEventListener('contextmenu', (ev) => ev.preventDefault(), { signal });
  latch.addEventListener('click', () => {
    latch.setAttribute('aria-pressed', String(!latching()));
    letGo();
    tell();
  }, { signal });

  const forWheel = (ev: KeyboardEvent) =>
    (ev.code === 'Space' || ev.key === 'Enter') && mode === 'play' && !ev.altKey && !ev.ctrlKey && !ev.metaKey &&
    (ev.target === push || !(ev.target as Element).closest('a, button, input, textarea, select, summary, [role=button]'));
  document.addEventListener('keydown', (ev) => {
    if (!forWheel(ev)) return;
    ev.preventDefault();
    byKeys = true;
    if (!ev.repeat) start(latching() ? 'latch' : 'key');
  }, { signal });
  document.addEventListener('keyup', (ev) => {
    if (ev.code !== 'Space' && ev.key !== 'Enter') return;
    if (forWheel(ev)) ev.preventDefault();
    if (key) letGo();
  }, { signal });
  window.addEventListener('blur', letGo, { signal });
  window.addEventListener('pagehide', letGo, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); }, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(camera);
  });

  if (!sent) day = today();
  open_search(0);
  dress([]);
  if (sent) goTo(sent.place);
  root.dataset.ready = '';
}
