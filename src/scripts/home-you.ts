import { jstDayKey } from '../lib/artworks';
import { currentStreak, dailyKey, parseDays } from '../lib/daily';
import { dayOf, parseMine } from '../lib/kuma/days';
import { kanjiYear } from '../lib/kotoshi-days';
import { LIFE_SHIORI_KEY, parseLifeShiori } from '../lib/life-shiori';
import { VOTES_KEY, parseVotes } from '../lib/predictions';
import { CARDS_KEY, MOST, RUSU_BASE_KEY, RUSU_KEY, UWASA_KEY, addTold, cardRow, diaryRow, islandRow, kanjiRow, noteRow, kumaRow, paperRow, parseIds, parseTold, phoneRow, promiseRow, reijiRow, relayRow, uwasaRow, type Reply, type Row, type Settled } from '../lib/rusu';
import { RECENT_KEY, SHOW, parseLast } from '../lib/last-seen';
import { MACHI_KEY, parseBeen } from '../lib/machi-been';
import { joinBase } from '../lib/paths';
import { SHIORI_KEY, parseShiori, resumePosition } from '../lib/shiori';
import { ANA_KEY, HEARD_KEY, ITTE_KEY, KASA_KEY, KUMA_KEY, NIKKI_KEY, NOTES_KEY, OTOSHI_KEY, RELAY_KEY, SEN_KEY, SHINBUN_KEY, TECHO_KEY, VOTER_KEY } from '../lib/storage-keys';
import { YOU_HIDE_KEY, anyDays, lastWeek, lifeToRead, runWords, type LifeInfo } from '../lib/streak';

interface Data {
  daily: string[];
  lives: (LifeInfo & { slug: string; hue: number; href: string; face: string })[];
  go: Record<Exclude<Row['about'], 'life' | 'kuma' | 'kanji' | 'reiji' | 'kome' | 'sen'>, string>;
  promises: string;
  replies: string;
  /** The poster of the game a word is sent round the town in, and a sheep on its way with a card. */
  uwasa: string;
  card: string;
  walker: string;
  /** How many lines 「三時間おきに生きています」 has. */
  relay: number;
  island: string;
  /** The game's own reckoning of how long an island has waited (public/play/ichiman-nen/away.js). */
  away: string;
}
/** A row, where it leads, and its picture. */
type Found = Row & { href: string; paint: (box: HTMLElement) => void };

/** A bear asleep, seen from the front: ears, closed eyes, muzzle. */
const BEAR =
  '<svg viewBox="0 0 72 72"><g fill="var(--text)"><circle cx="19" cy="23" r="9"/><circle cx="53" cy="23" r="9"/><circle cx="36" cy="40" r="23"/><ellipse cx="36" cy="49" rx="11" ry="9" fill="var(--bg)"/><ellipse cx="36" cy="45" rx="4.5" ry="3"/></g><path d="M23 37q4 4 8 0M41 37q4 4 8 0" fill="none" stroke="var(--bg)" stroke-width="2.5" stroke-linecap="round"/></svg>';
const picture = (src: string) => (box: HTMLElement) => box.replaceChildren(Object.assign(new Image(), { src, alt: '', decoding: 'async' }));
const read = (store: () => Storage, key: string): string | null => {
  try {
    return store().getItem(key);
  } catch {
    return null;
  }
};
const write = (store: () => Storage, key: string, value: string): void => {
  try {
    store().setItem(key, value);
  } catch {
    /* told again next time */
  }
};
const here = () => localStorage;
const visit = () => sessionStorage;
const words = (text: string, hi = false) => (box: HTMLElement) => {
  box.textContent = text;
  box.classList.toggle('is-hi', hi);
};

/** The notes sent from here. Those from before the browser kept a list are asked for once. */
async function myNotes(signal: AbortSignal): Promise<number[]> {
  const kept = parseIds(read(here, NOTES_KEY));
  const writer = read(here, VOTER_KEY);
  if (kept || !writer) return kept ?? [];
  const res = await fetch('/api/notes/mine', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writer }), signal });
  if (!res.ok) return [];
  const ids = parseIds(JSON.stringify(((await res.json()) as { ids?: unknown }).ids)) ?? [];
  write(here, NOTES_KEY, JSON.stringify(ids));
  return ids;
}

/** Each of the visitor's things loads what it needs only when there is something of theirs to look up. */
async function news(data: Data, told: readonly string[], signal: AbortSignal): Promise<Found[]> {
  const jobs: Promise<Found | undefined>[] = [];
  jobs.push(
    myNotes(signal).then(async (mine) => {
      if (!mine.length) return undefined;
      const res = await fetch(data.replies, { signal });
      const row = res.ok ? noteRow(mine, (await res.json()) as Record<string, Reply>, told) : undefined;
      return row && { ...row, href: `${data.go.note}${row.id}`, paint: words('返事', true) };
    }),
  );
  const kanji = kanjiRow(kanjiYear(jstDayKey(new Date())), parseBeen(read(here, MACHI_KEY)).length, told);
  if (kanji) jobs.push(Promise.resolve({ ...kanji, href: joinBase(import.meta.env.BASE_URL, 'heya/#kanji'), paint: words('漢字', true) }));
  const tonight = reijiRow(read(here, 'tool:reiji:rows'), new Date());
  if (tonight) jobs.push(Promise.resolve({ ...tonight, href: joinBase(import.meta.env.BASE_URL, 'tools/reiji/'), paint: words('今夜', true) }));
  const uwasa = uwasaRow(read(here, UWASA_KEY), Date.now(), told);
  if (uwasa) jobs.push(Promise.resolve({ ...uwasa, href: data.go.uwasa, paint: picture(data.uwasa) }));
  const card = cardRow(read(here, CARDS_KEY), Date.now(), told);
  if (card) jobs.push(Promise.resolve({ ...card, href: `${data.go.card}?dashita#${card.code}`, paint: picture(data.card) }));
  // Its address is put together here: the home page's own text never names a page that is not open yet.
  const bear = kumaRow(parseMine(read(here, KUMA_KEY)), dayOf(Date.now()), told);
  if (bear) jobs.push(Promise.resolve({ ...bear, href: joinBase(import.meta.env.BASE_URL, 'kuma/'), paint: (box) => ((box.innerHTML = BEAR), box.classList.add('is-hi')) }));
  const walk = relayRow(read(here, RELAY_KEY), data.relay);
  if (walk) jobs.push(Promise.resolve({ ...walk, href: `${data.go.relay}#r${data.relay - (walk.fresh - 1)}`, paint: picture(data.walker) }));
  const techo = read(here, TECHO_KEY);
  if (techo)
    jobs.push(
      import('../lib/techo').then(({ techoRow }) => {
        const row = techoRow(techo, Date.now());
        return row && { about: 'techo', kind: 'とくになし、2冊め', line: row.line, more: row.more, href: joinBase(import.meta.env.BASE_URL, `stories/tokuni-nashi-2/#d-${row.day}`), paint: words('血圧') };
      }),
    );
  const board = read(here, ITTE_KEY);
  if (board)
    jobs.push(
      import('../lib/shogi-itte').then(({ itteRow }) => {
        const row = itteRow(board, Date.now(), told);
        return row && { about: 'itte', kind: '正月に1手だけ', ...row, href: joinBase(import.meta.env.BASE_URL, 'stories/shogatsu-ni-itte/#ban'), paint: words('1手') };
      }),
    );
  const faces = read(here, 'tool:kao-hanbun:books');
  if (faces)
    jobs.push(
      import('../lib/kao-hanbun').then(({ waiting }) => {
        const row = waiting(faces, Date.now());
        return row && { about: 'kao', kind: '半分ずつの顔', line: row.line, more: row.more, href: joinBase(import.meta.env.BASE_URL, `tools/kao-hanbun/#b=${row.id}`), paint: words('半分') };
      }),
    );
  const lent = read(here, SEN_KEY);
  if (lent)
    jobs.push(
      import('../lib/sen').then(({ lentRow }) => {
        const row = lentRow(lent, Object.keys(parseShiori(read(here, SHIORI_KEY))));
        return row && { about: 'sen', kind: '友だちの本', line: row.line, more: row.more, href: joinBase(import.meta.env.BASE_URL, `stories/${row.story}/`), paint: words('借りた本') };
      }),
    );
  const rice = read(here, ANA_KEY);
  if (rice)
    jobs.push(
      import('../lib/zukan/ana').then(({ anaPath, grainRow }) => {
        const row = grainRow(rice, Date.now(), told);
        return row && { ...row, href: `${anaPath(import.meta.env.BASE_URL)}#kora`, paint: words('米1つぶ') };
      }),
    );
  const isles = read(here, 'ichiman-nen:save');
  if (isles && isles.includes('"past"'))
    jobs.push(
      import(/* @vite-ignore */ data.away).then(({ waiting }) => {
        const isle = waiting(JSON.parse(isles).past, JSON.parse(read(here, 'ichiman-nen:run') ?? 'null'), Date.now());
        const row = islandRow(isle ? { gens: isle.gens, name: String(isle.p.name || 'かいた子') } : undefined, Date.now(), told);
        return row && { ...row, href: data.go.island, paint: picture(data.island) };
      }),
    );
  const pocket = read(here, OTOSHI_KEY);
  if (pocket)
    jobs.push(
      Promise.all([import('../lib/otoshimono'), import('../lib/otoshimono-draw'), import('../lib/paths')]).then(([{ lostRow }, { drawLost }, { placePath }]) => {
        const row = lostRow(pocket, Date.now(), told);
        return row && { ...row, href: row.ref ? placePath(import.meta.env.BASE_URL, row.ref) : data.go.lost, paint: (box) => (box.innerHTML = drawLost(row.item)) };
      }),
    );
  const diary = read(here, NIKKI_KEY);
  if (diary)
    jobs.push(
      Promise.all([import('../lib/nikki'), import('../lib/nikki-draw')]).then(([{ parseBook, platformDay, waiting }, { doodle }]) => {
        const book = parseBook(diary);
        const row = diaryRow(waiting(book, platformDay(Date.now())), book.length, { last: book.at(-1)?.on, today: platformDay(Date.now()), told });
        return row && { ...row, href: data.go.diary, paint: (box) => ((box.innerHTML = `<svg viewBox="130 0 360 360" preserveAspectRatio="xMidYMid slice">${doodle([], 0)}</svg>`), box.classList.add('is-hi')) };
      }),
    );
  const paper = read(here, SHINBUN_KEY);
  if (paper)
    jobs.push(
      Promise.all([import('../lib/shinbun'), import('../lib/shinbun/load'), import('../lib/shinbun/issues'), import('../lib/shinbun/draw')]).then(async ([{ newest, parseMine }, { loadDecisions }, { ISSUES }, { hangIssue }]) => {
        const { decisions, online } = await loadDecisions(signal);
        if (!online) return undefined;
        const out = newest(Date.now(), decisions);
        const row = paperRow(parseMine(paper), decisions, out, ISSUES.map((i) => i.ask), told);
        return row && { ...row, href: data.go.paper, paint: (box) => signal.addEventListener('abort', hangIssue(box, out, decisions.map((d) => d.pick))) };
      }),
    );
  const votes = parseVotes(read(here, VOTES_KEY));
  if (Object.keys(votes).length)
    jobs.push(
      fetch(data.promises, { signal })
        .then((res) => (res.ok ? res.json() : {}))
        .then((book: { settled?: Record<string, Settled> }) => {
          const row = promiseRow(votes, book.settled ?? {}, told);
          return row && { ...row, href: data.go.promise, paint: words(row.more.includes('当たり') ? '当たり' : row.more.includes('はずれ') ? 'はずれ' : '結果', row.more.includes('当たり')) };
        }),
    );
  if (read(here, HEARD_KEY) || read(here, KASA_KEY))
    jobs.push(
      import('../lib/radio/serials').then(({ SERIALS }) => {
        for (const s of SERIALS.toReversed()) {
          const heard = read(here, s.key);
          const row = phoneRow(heard, s.out(Date.now() / 1000), s.title);
          if (row) return { ...row, href: `${data.go.phone}${s.page}/`, paint: words(`第${Number(heard) + 1}回`) };
        }
        return undefined;
      }),
    );
  const life = lifeToRead(parseLifeShiori(read(here, LIFE_SHIORI_KEY)), new Map(data.lives.map((l) => [l.slug, l])));
  const person = life && data.lives.find((l) => l.slug === life.slug);
  if (life && person)
    jobs.push(
      Promise.resolve({
        about: 'life',
        kind: 'いくつもの一生',
        line: life.line,
        more: '',
        href: `${person.href}#age-${life.age}`,
        paint: (box) => box.replaceChildren(Object.assign(new Image(), { src: person.face, alt: '', decoding: 'async' })),
      }),
    );
  const done = await Promise.allSettled(jobs);
  return done.flatMap((d) => (d.status === 'fulfilled' && d.value ? [d.value] : [])).slice(0, MOST);
}

function rowOf(row: Found): HTMLLIElement {
  const li = document.createElement('li');
  const a = Object.assign(document.createElement('a'), { href: row.href });
  const pic = Object.assign(document.createElement('span'), { className: 'you-pic' });
  pic.setAttribute('aria-hidden', 'true');
  row.paint(pic);
  const text = Object.assign(document.createElement('span'), { className: 'you-words' });
  text.append(Object.assign(document.createElement('small'), { textContent: row.kind }), Object.assign(document.createElement('strong'), { textContent: row.line }));
  if (row.more) text.append(Object.assign(document.createElement('small'), { textContent: row.more }));
  a.append(pic, text);
  li.append(a);
  return li;
}

/** The box on the home page for somebody who has been here before (HomeYou.astro). */
export async function showYou(signal: AbortSignal): Promise<void> {
  const box = document.querySelector<HTMLElement>('[data-you]');
  const today = jstDayKey(new Date());
  if (!box || read(here, YOU_HIDE_KEY) === today) return;
  const data = JSON.parse(box.querySelector('[data-you-data]')?.textContent ?? '{}') as Data;
  const at = <T extends HTMLElement>(name: string) => box.querySelector<T>(`[data-you-${name}]`)!;
  const show = (on: boolean) => {
    box.hidden = !on;
  };

  const solved = data.daily.map((slug) => parseDays(read(here, dailyKey(slug))));
  const days = anyDays(solved).filter((d) => d <= today);
  if (days.length) {
    const run = runWords(currentStreak(days, today), solved.filter((d) => d.includes(today)).length, today, days);
    at('n').textContent = String(run.n);
    at('unit').textContent = run.unit;
    at('note').textContent = run.note;
    at('week').replaceChildren(
      ...lastWeek(today, days).map((d) => Object.assign(document.createElement('i'), { textContent: d.week, className: `${d.done ? 'is-done' : ''} ${d.today ? 'is-today' : ''}`.trim() })),
    );
    at('run').hidden = false;
    show(true);
  }
  at('hide').addEventListener(
    'click',
    () => {
      write(here, YOU_HIDE_KEY, today);
      show(false);
    },
    { signal },
  );

  const last = parseLast(read(here, RECENT_KEY)).slice(0, SHOW);
  const shiori = parseShiori(read(here, SHIORI_KEY));
  if (last.length) {
    at('last').querySelector('ul')!.replaceChildren(
      ...last.map((w) => {
        const [li, a, frame] = ['li', 'a', 'span'].map((tag) => document.createElement(tag)) as [HTMLLIElement, HTMLAnchorElement, HTMLSpanElement];
        // A story half read opens where it was left, without a stop at its cover.
        const story = /\/stories\/([^/]+)\/$/.exec(w.href)?.[1];
        a.href = story && resumePosition(shiori[story]) !== undefined ? `${w.href}#tsuzuki` : w.href;
        if (w.pic) frame.append(Object.assign(new Image(), { src: w.pic, alt: '', decoding: 'async', className: w.up ? 'is-up' : '' }));
        else frame.textContent = w.shelf ?? '';
        a.append(frame, Object.assign(document.createElement('strong'), { textContent: w.title }));
        li.append(a);
        return li;
      }),
    );
    at('last').hidden = false;
    show(true);
  }

  // What has been told stays to be seen for the rest of this visit, and is gone at the next.
  let base = read(visit, RUSU_BASE_KEY);
  if (base === null) {
    base = read(here, RUSU_KEY) ?? '[]';
    write(visit, RUSU_BASE_KEY, base);
  }
  const rows = await news(data, parseTold(base), signal);
  if (signal.aborted || !rows.length) return;
  at('news').replaceChildren(...rows.map(rowOf));
  at('news').hidden = false;
  at('say').hidden = false;
  if (rows.some((r) => r.told)) write(here, RUSU_KEY, addTold(read(here, RUSU_KEY), rows));
  show(true);
}
