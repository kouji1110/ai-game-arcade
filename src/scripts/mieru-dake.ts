/** お客さんに見える所だけ、大そうじ (/tools/mieru-dake/). Sums: src/lib/mieru-dake.ts; pictures: src/lib/mieru-dake-art.ts. */
import { askOf, FIRST, GUESTS, hashOf, HOUSE, letter, light, minutesText, ORDER, plan, roomName, seenIn, sees, SPOTS, viewsIn, whoSees, type Ask, type GuestId, type RoomId, type Seen, type View } from '../lib/mieru-dake';
import { darkness, figure } from '../lib/mieru-dake-art';

const KEY = 'tool:mieru-dake:ask';
const DONE = 'tool:mieru-dake:done';
/** One room after the other looks up; each has about three seconds. */
const TICK = 500;

export function initMieruDake(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-mrd]');
  if (!root) return;
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-mrd-${name}]`)!;
  const room = (id: RoomId) => root.querySelector<HTMLElement>(`[data-mrd-room="${id}"]`)!;
  let ask: Ask = FIRST;
  let done = new Set<string>();
  try {
    ask = askOf(location.hash) ?? askOf(localStorage.getItem(KEY) ?? '') ?? FIRST;
    const kept: unknown = JSON.parse(localStorage.getItem(DONE) ?? '[]');
    if (Array.isArray(kept)) done = new Set(kept.filter((x): x is string => typeof x === 'string'));
  } catch { /* begins with the usual visit */ }
  if (askOf(location.hash)) history.replaceState(history.state, '', location.pathname);
  const at = new Map<RoomId, number>();
  /** The spot somebody pressed: the house holds still and shows whose eye meets it. */
  let held: string | null = null;

  const keep = () => { try { localStorage.setItem(KEY, hashOf(ask)); localStorage.setItem(DONE, JSON.stringify([...done])); } catch { /* then not */ } };
  const viewsOf = (id: RoomId): View[] => ask.guests.flatMap((g) => viewsIn(id, g));

  function look(id: RoomId, view: View | undefined) {
    const el = room(id);
    el.classList.toggle('is-empty', !view);
    if (!view) return;
    el.querySelector('[data-mrd-dark]')!.setAttribute('d', darkness(light(view, id)));
    el.querySelector('[data-mrd-guest-in]')!.innerHTML = figure(view);
    for (const s of SPOTS) if (s.room === id) el.querySelector(`[data-mrd-spot="${s.id}"]`)!.classList.toggle('is-on', sees(view, s));
  }
  const turn = (id: RoomId, step = 0) => {
    const views = viewsOf(id);
    const n = views.length ? ((at.get(id) ?? 0) + step) % views.length : 0;
    at.set(id, n);
    look(id, views[n]);
  };

  const row = (s: Seen, box: boolean) => {
    const li = document.createElement('li');
    const name = document.createElement(box ? 'label' : 'p');
    if (box) {
      const tick = Object.assign(document.createElement('input'), { type: 'checkbox', checked: done.has(s.spot.id) });
      tick.dataset.mrdDone = s.spot.id;
      name.append(tick);
    }
    const words = document.createElement('span');
    words.append(Object.assign(document.createElement('b'), { textContent: s.spot.name }), Object.assign(document.createElement('small'), { textContent: `${s.spot.min}分・${whoSees(s, ask.guests)}` }));
    name.append(words);
    const show = Object.assign(document.createElement('button'), { type: 'button', textContent: '見る' });
    show.dataset.mrdShow = s.spot.id;
    show.setAttribute('aria-label', `${s.spot.name}を図で見る`);
    li.append(name, show);
    return li;
  };

  function count() {
    const p = plan(ask);
    const left = p.todo.filter((s) => !done.has(s.spot.id));
    const title = $('title');
    const all = p.later.length === 0;
    title.textContent = p.todo.length > 0 && left.length === 0 ? '終わりです。もう、どこも見えません' : all ? `見える所は${minutesText(p.minutes)}で全部終わります` : `${minutesText(p.minutes)}でやる${p.todo.length}か所`;
    $('lead').textContent = left.length === 0 ? 'お茶でも飲んで待ってください。' : left.length < p.todo.length ? `のこり${left.length}か所、${minutesText(left.reduce((a, s) => a + s.spot.min, 0))}です。` : '上から下へ、奥の部屋から玄関へ。この順にやると、二度手間になりません。';
  }

  function draw() {
    const p = plan(ask);
    for (const el of root!.querySelectorAll<HTMLElement>('[data-mrd-guest]')) el.setAttribute('aria-pressed', String(ask.guests.includes(el.dataset.mrdGuest as GuestId)));
    for (const el of root!.querySelectorAll<HTMLElement>('[data-mrd-min]')) el.setAttribute('aria-pressed', String(Number(el.dataset.mrdMin) === ask.min));
    for (const { id } of HOUSE) {
      const [el, open] = [room(id), ask.rooms.includes(id)];
      const seen = seenIn(id, ask.guests);
      el.classList.toggle('is-shut', !open);
      const pass = el.querySelector<HTMLElement>('[data-mrd-pass]')!;
      pass.setAttribute('aria-label', `${roomName(id)}: ${open ? 'ドアを閉める' : 'ドアを開けて、お客さんを通す'}`);
      pass.classList.toggle('is-open', open);
      pass.textContent = open ? '閉める' : '開ける';
      el.querySelector('[data-mrd-count]')!.textContent = open ? `見える ${seen.filter((s) => s.by.length > 0).length}・見えない ${seen.filter((s) => s.by.length === 0).length}` : 'ドアを閉めておく';
      for (const s of SPOTS) {
        if (s.room !== id) continue;
        const mark = el.querySelector(`[data-mrd-spot="${s.id}"]`)!;
        mark.classList.toggle('is-out', (!!s.only && !ask.guests.includes(s.only)) || done.has(s.id));
        mark.classList.toggle('is-never', !seen.some((x) => x.spot.id === s.id && x.by.length > 0));
      }
      if (!held) turn(id);
    }
    const parts = ORDER.filter((id) => p.todo.some((s) => s.spot.room === id)).map((id) => {
      const box = document.createElement('section');
      const list = document.createElement('ul');
      list.append(...p.todo.filter((s) => s.spot.room === id).map((s) => row(s, true)));
      box.append(Object.assign(document.createElement('h3'), { textContent: roomName(id) }), list);
      return box;
    });
    $('todo').replaceChildren(...parts);
    $('later-box').hidden = p.later.length === 0;
    $('later-title').textContent = `見えるけれど、時間がたりない${p.later.length}か所（${minutesText(p.later.reduce((a, s) => a + s.spot.min, 0))}）`;
    $('later').replaceChildren(...p.later.map((s) => row(s, false)));
    $('never-title').textContent = 'やらなくていいそうじ';
    $('saved').textContent = minutesText(p.saved);
    $('never').replaceChildren(...p.never.map((s) => {
      const li = document.createElement('li');
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: s.name });
      b.dataset.mrdShow = s.id;
      li.append(b);
      return li;
    }));
    $('shut').replaceChildren(...p.shut.filter((s) => s.min > 0).map((s) => Object.assign(document.createElement('p'), { textContent: `${roomName(s.room)}のドアは閉めておきます。ここにも通すなら、そうじは${minutesText(s.min)}ふえます。` })));
    count();
  }

  const HINT = $('say').textContent;
  function change(next: Ask) {
    $('say').textContent = HINT;
    ask = next;
    held = null;
    root!.querySelector('.is-held')?.classList.remove('is-held');
    draw();
    keep();
  }
  const now = (id: RoomId) => { for (const el of root!.querySelectorAll<HTMLElement>('[data-mrd-room]')) el.classList.toggle('is-now', el.dataset.mrdRoom === id); };

  function show(spotId: string) {
    const spot = SPOTS.find((s) => s.id === spotId)!;
    now(spot.room);
    held = spotId;
    root!.querySelector('.is-held')?.classList.remove('is-held');
    room(spot.room).querySelector(`[data-mrd-spot="${spotId}"]`)!.classList.add('is-held');
    const seen = seenIn(spot.room, ask.guests).find((s) => s.spot.id === spotId);
    const by = seen ? [...seen.by].sort((a, b) => b.long - a.long)[0] : undefined;
    look(spot.room, by ?? viewsOf(spot.room)[at.get(spot.room) ?? 0]);
    $('say').textContent = !ask.rooms.includes(spot.room) ? `${spot.name}。${roomName(spot.room)}のドアは閉めておくので、やりません。` : by ? `${spot.name}（${spot.min}分）。${whoSees(seen!, ask.guests)}。` : `${spot.name}。だれがどこから見ても見えません。やらなくて${spot.min}分うきます。`;
  }

  root.addEventListener('click', (event) => {
    const target = event.target as Element;
    const { mrdGuest, mrdMin, mrdPass, mrdLook, mrdShow, mrdSend } = target.closest<HTMLElement>('button')?.dataset ?? {};
    if (mrdGuest) {
      const guests = GUESTS.map((g) => g.id).filter((g) => (g === mrdGuest) !== ask.guests.includes(g));
      if (guests.length === 0) { $('say').textContent = 'だれも来ないなら、そうじはしなくて大丈夫です。1人はえらんでください。'; return; }
      change({ ...ask, guests });
    } else if (mrdMin) change({ ...ask, min: Number(mrdMin) });
    else if (mrdPass) {
      const rooms = HOUSE.map((r) => r.id).filter((r) => (r === mrdPass) !== ask.rooms.includes(r));
      if (rooms.length === 0) { $('say').textContent = '全部閉めると、お客さんは外で待つことになります。1つはあけておいてください。'; return; }
      change({ ...ask, rooms });
    } else if (mrdLook) {
      const id = mrdLook as RoomId;
      const el = room(id);
      const small = !el.classList.contains('is-now') && el.offsetWidth < 200;
      now(id);
      if (small || el.classList.contains('is-shut')) {
        held = null;
        root.querySelector('.is-held')?.classList.remove('is-held');
        $('say').textContent = el.classList.contains('is-shut') ? `${roomName(id)}のドアは閉めてあります。「開ける」を押すと、お客さんを通します。` : HINT;
        return;
      }
      const svg = el.querySelector('svg')!.getBoundingClientRect();
      const { clientX, clientY } = event as MouseEvent;
      const [x, y] = [((clientX - svg.left) / svg.width) * 320, ((clientY - svg.top) / svg.height) * 254];
      const near = SPOTS.filter((s) => s.room === id && !el.querySelector(`[data-mrd-spot="${s.id}"]`)!.classList.contains('is-out')).map((s) => ({ s, far: Math.hypot(s.x - x, 240 - s.h - y) })).sort((a, b) => a.far - b.far)[0];
      if (near && near.far < 32) show(near.s.id);
      else { held = null; $('say').textContent = HINT; el.querySelector('.is-held')?.classList.remove('is-held'); turn(id, 1); }
    } else if (mrdShow) {
      show(mrdShow);
      $('house').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } else if (mrdSend !== undefined) void send();
  }, { signal });

  root.addEventListener('change', (event) => {
    const { mrdDone } = (event.target as HTMLElement).dataset;
    if (!mrdDone) return;
    if ((event.target as HTMLInputElement).checked) done.add(mrdDone); else done.delete(mrdDone);
    root.querySelector(`[data-mrd-spot="${mrdDone}"]`)!.classList.toggle('is-out', done.has(mrdDone));
    count();
    keep();
  }, { signal });

  async function send() {
    const text = letter(ask, plan(ask), `${location.origin}${location.pathname}${hashOf(ask)}`, done);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text }));
      await navigator.clipboard.writeText(text);
      $('sent').textContent = 'コピーしました。トークに貼って送れます。';
    } catch (err) {
      if ((err as Error).name !== 'AbortError') $('sent').textContent = text;
    }
  }

  draw();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let visible = false;
  const watch = new IntersectionObserver(([e]) => { visible = e!.isIntersecting; });
  watch.observe($('house'));
  let tick = 0;
  const timer = setInterval(() => {
    if (!visible || held || document.hidden) return;
    const { id } = HOUSE[tick++ % HOUSE.length]!;
    if (ask.rooms.includes(id)) turn(id, 1);
  }, TICK);
  signal.addEventListener('abort', () => { clearInterval(timer); watch.disconnect(); });
}
