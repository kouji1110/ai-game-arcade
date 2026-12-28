import { jstDayKey } from '../lib/artworks';
import {
  BOUTS, FEWEST, ME, MOST, banzuke, calledAs, chooser, eventOf, gotOf, isOver, keepContest, next, offers, parseContest, sayGot, standings, starsOf,
  type Contest, type Player,
} from '../lib/banzuke';
import { FONT, SHEET, drawBanzuke, wordsOf } from '../lib/banzuke-draw';
import { gameZoom } from '../lib/game-zoom';
import { shutOutside } from '../lib/modal';

/** Listed on the about page with what the tools keep. */
const KEY = 'tool:banzuke:now';
type Shown = Record<string, { title: string; zoom: boolean; poster: string; src: string }>;

export function openBanzuke(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-banzuke]');
  if (!root) return;
  const shown = JSON.parse(root.dataset.events ?? '{}') as Shown;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-bz-${name}]`)!;
  const page = document.documentElement;
  const load = () => {
    try {
      return parseContest(localStorage.getItem(KEY));
    } catch {
      return null;
    }
  };
  const save = () => {
    try {
      localStorage.setItem(KEY, keepContest(contest));
    } catch {
      /* no storage: it lasts as long as the page */
    }
  };
  const kept = load();
  let players: Player[] = kept?.players ?? [{ name: ME }];
  let contest: Contest = kept ?? { day: jstDayKey(new Date()), players, bouts: [], seed: 1 };
  /** 「1番だけ」 or three, as chosen on the first screen. */
  let single = kept?.one === true;
  /** The flag whose settings are open. */
  let open = -1;
  let sheetFile: File | null = null;

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const show = (name: string, focus = true) => {
    for (const s of root.querySelectorAll<HTMLElement>('[data-bz]')) s.hidden = s.dataset.bz !== name;
    root.dataset.at = name;
    if (!focus) return;
    root.querySelector<HTMLElement>(`[data-bz="${name}"] [tabindex="-1"]`)?.focus({ preventScroll: true });
    const top = root.getBoundingClientRect().top + scrollY - (document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0);
    scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  };

  /* ---------- who ---------- */
  const paintWho = () => {
    const flags = $('flags');
    // Everybody's banner, and one of white cloth for whoever comes next: a row of bare poles looked like something missing.
    const all = Math.min(MOST, players.length + 1);
    flags.style.setProperty('--all', String(Math.max(4, all)));
    flags.replaceChildren(...Array.from({ length: all }, (_, i) => {
      const p = players[i];
      const li = make('li', p ? '' : 'is-free');
      li.style.setProperty('--n', String(i));
      if (!p) {
        const blank = make('div', 'bz-flag');
        blank.append(make('span', '', 'だれか'));
        blank.setAttribute('aria-hidden', 'true');
        li.append(blank);
        return li;
      }
      const b = make('button', 'bz-flag');
      b.type = 'button';
      b.append(make('span', '', p.name));
      if (p.small) b.append(make('small', '', '1.5倍'));
      b.setAttribute('aria-label', `${p.name}の設定`);
      b.setAttribute('aria-expanded', String(open === i));
      b.addEventListener('click', () => { open = open === i ? -1 : i; paintWho(); (flags.children[i]?.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true }); });
      li.append(b);
      return li;
    }));
    const one = $('one');
    const p = players[open];
    one.hidden = !p;
    if (p) {
      const small = make('button', 'btn btn-quiet', p.small ? 'ハンデをやめる' : '小さい子なので1.5倍にする');
      small.type = 'button';
      small.addEventListener('click', () => { p.small = !p.small; paintWho(); one.querySelector('button')?.focus({ preventScroll: true }); });
      const off = make('button', 'btn btn-quiet', 'この人を外す');
      off.type = 'button';
      off.addEventListener('click', () => { players.splice(open, 1); open = -1; paintWho(); $('start').focus({ preventScroll: true }); });
      one.replaceChildren(make('b', '', p.name), small, off);
    }
    const start = $<HTMLButtonElement>('start');
    start.disabled = players.length < FEWEST;
    start.textContent = players.length < FEWEST ? 'あと1人入れてください' : `${players.length}人で${single ? '1番だけ' : `${BOUTS}番勝負を`}はじめる`;
    for (const b of root.querySelectorAll<HTMLElement>('[data-bz-length]')) b.setAttribute('aria-pressed', String((b.dataset.bzLength === '1') === single));
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-bz-call], [data-bz-form] button')) b.disabled = players.length >= MOST;
    root.querySelector<HTMLElement>(`[data-bz-call="${ME}"]`)!.hidden = players.some((q) => q.name === ME);
  };
  const add = (name: string) => {
    const said = calledAs(name, players.map((p) => p.name));
    if (!said || players.length >= MOST) return;
    players.push({ name: said });
    open = -1;
    paintWho();
    $('flags').children[players.length - 1]?.classList.add('is-new');
    $('heard').textContent = `${said}が入りました。いま${players.length}人`;
  };
  for (const b of root.querySelectorAll<HTMLElement>('[data-bz-call]')) b.addEventListener('click', () => add(b.dataset.bzCall!));
  for (const b of root.querySelectorAll<HTMLElement>('[data-bz-length]')) b.addEventListener('click', () => { single = b.dataset.bzLength === '1'; paintWho(); });
  $<HTMLFormElement>('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const field = $<HTMLFormElement>('form').querySelector('input')!;
    add(field.value);
    field.value = '';
    // The keyboard of a phone goes away; with a real one the next name can be typed at once.
    if (matchMedia('(pointer: coarse)').matches) field.blur();
  });
  const begin = () => {
    contest = { day: jstDayKey(new Date()), players: players.map((p) => ({ ...p })), bouts: [], seed: Math.floor(Math.random() * 2 ** 31) + 1, ...(single && { one: true }) };
    save();
    paintPick();
  };
  $('start').addEventListener('click', begin);

  /* ---------- which game ---------- */
  const paintPick = () => {
    const n = contest.bouts.length;
    const who = chooser(contest);
    $('pick-title').textContent = contest.one ? 'この一番' : n + 1 === BOUTS ? 'さいごの一番' : ['はじめの一番', '二番め'][n]!;
    $('pick-say').textContent = n === 0 ? 'いちばん年下の人が、えらんでください。' : who === null ? '同じ星の人がいます。じゃんけんで勝った人が、えらんでください。' : `いまいちばん下の「${contest.players[who]!.name}」が、えらんでください。`;
    $('posters').replaceChildren(...offers(contest).map((e) => {
      const b = make('button');
      b.type = 'button';
      const img = make('img');
      img.src = shown[e.slug]!.poster;
      img.alt = shown[e.slug]!.title;
      img.width = 420;
      img.height = 560;
      b.append(img, make('span', '', e.how));
      b.addEventListener('click', () => {
        contest.bouts.push({ slug: e.slug, got: [] });
        save();
        openLayer();
      });
      return b;
    }));
    show('pick');
  };
  $('reset').addEventListener('click', () => { forget(); paintWho(); show('who'); });
  const forget = () => {
    players = contest.players.map((p) => ({ ...p }));
    open = -1;
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* no storage */
    }
  };

  /* ---------- somebody's turn, over the whole screen ---------- */
  const layer = $('layer');
  let reopen: (() => void) | null = null;
  let frame: HTMLIFrameElement | null = null;
  let turn = -1;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  /** 「休みにする」 asks once more: a finger on the bar must not cost somebody the round. */
  let sure = false;
  const sizes = new ResizeObserver(() => zoom());
  const zoom = () => {
    if (!frame) return;
    const box = $('frame');
    const z = shown[contest.bouts.at(-1)!.slug]!.zoom ? gameZoom(box.clientWidth, box.clientHeight, page.dataset.text === 'large') : 1;
    frame.style.cssText = `width:${100 / z}%;height:${100 / z}%;transform:scale(${z})`;
  };
  const dropFrame = () => {
    clearTimeout(waiting);
    frame?.remove();
    frame = null;
  };
  const closeLayer = () => {
    dropFrame();
    layer.hidden = true;
    reopen?.();
    reopen = null;
    page.classList.remove('bz-open');
    delete page.dataset.busy;
  };
  const openLayer = () => {
    const i = next(contest);
    if (i === null) {
      closeLayer();
      // One game only: no star table in between, the sheet is the result.
      return contest.one ? void paintEnd() : paintTable();
    }
    turn = i;
    dropFrame();
    const { slug } = contest.bouts.at(-1)!;
    const p = contest.players[i]!;
    layer.style.setProperty('--n', String(i));
    $('turn-name').textContent = p.name;
    $('turn-name').style.setProperty('--len', String([...p.name].length));
    $('turn-game').textContent = shown[slug]!.title;
    $('turn-how').textContent = eventOf(slug)!.how;
    $('turn').hidden = false;
    $('play').hidden = true;
    // Only before anybody has played can another game be chosen.
    $('back').hidden = contest.bouts.at(-1)!.got.some((g) => g !== undefined);
    layer.hidden = false;
    page.classList.add('bz-open');
    page.dataset.busy = '';
    reopen?.();
    reopen = shutOutside(layer);
    $('turn-name').focus({ preventScroll: true });
  };
  $('back').addEventListener('click', () => { contest.bouts.pop(); save(); closeLayer(); paintPick(); });
  $('take').addEventListener('click', () => {
    const { slug } = contest.bouts.at(-1)!;
    sure = false;
    $('bar').textContent = `${contest.players[turn]!.name}の番`;
    $('rest').textContent = '休みにする';
    $('rest').hidden = false;
    $('got').hidden = true;
    $('turn').hidden = true;
    $('play').hidden = false;
    const f = make('iframe');
    f.title = shown[slug]!.title;
    f.allow = 'autoplay';
    // The poster is known by now: only the round itself is seen.
    f.style.opacity = '0';
    f.addEventListener('load', () => {
      f.contentDocument?.getElementById(eventOf(slug)!.start)?.click();
      requestAnimationFrame(() => { f.style.opacity = ''; f.focus({ preventScroll: true }); });
    }, { once: true });
    f.src = shown[slug]!.src;
    frame = f;
    $('frame').replaceChildren(f);
    zoom();
    f.style.opacity = '0';
  });
  const settle = (n: number | null) => {
    const bout = contest.bouts.at(-1)!;
    if (bout.got[turn] !== undefined) return;
    bout.got[turn] = n;
    save();
    $('rest').hidden = true;
    const after = next(contest);
    $('next').textContent = after === null ? (contest.one ? '番付を見る' : '星取表を見る') : `つぎは「${contest.players[after]!.name}」`;
    $('got-who').textContent = contest.players[turn]!.name;
    $('got-n').textContent = sayGot(n, eventOf(bout.slug)!);
    if (n === null) return openLayer();
    // Taps of a quick game go on for a moment: they must neither begin it again nor press what comes up under the finger.
    if (frame) frame.inert = true;
    $<HTMLButtonElement>('next').disabled = true;
    // The game says it first in its own way; then the bar comes up below it.
    waiting = setTimeout(() => {
      $('got').hidden = false;
      waiting = setTimeout(() => {
        $<HTMLButtonElement>('next').disabled = false;
        $('next').focus({ preventScroll: true });
      }, 700);
    }, 1600);
  };
  $('rest').addEventListener('click', () => {
    if (sure) return settle(null);
    sure = true;
    $('rest').textContent = 'もう1回押すと休み';
  });
  $('next').addEventListener('click', openLayer);
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || !frame || event.source !== frame.contentWindow) return;
    const n = gotOf(event.data, contest.bouts.at(-1)?.slug ?? '');
    if (n !== null) settle(n);
  }, { signal });
  sizes.observe($('frame'));

  /* ---------- after a bout ---------- */
  const paintTable = () => {
    const bout = contest.bouts.at(-1)!;
    const e = eventOf(bout.slug)!;
    const stars = starsOf(bout, contest.players);
    const table = standings(contest.bouts, contest.players);
    const wins = stars.map((r) => r.filter((s) => s === 'win').length);
    const most = Math.max(...wins);
    const top = wins.flatMap((w, i) => (w === most ? [i] : []));
    $('table-title').textContent = most && top.length === 1 ? `「${contest.players[top[0]!]!.name}」の勝ち` : '引き分け';
    $('table-say').textContent = most && top.length === 1 ? `決まり手は、${e.move}。` : '行司のカメが、軍配を上げられません。';
    $('poles').style.setProperty('--all', String(Math.max(4, contest.players.length)));
    $('poles').classList.toggle('is-many', contest.players.length > 6);
    $('poles').replaceChildren(...contest.players.map((p, i) => {
      const li = make('li');
      li.style.setProperty('--n', String(i));
      // The more people one has beaten in this bout, the higher the flag.
      li.style.setProperty('--up', String(wins[i]! / Math.max(1, contest.players.length - 1)));
      const flag = make('div', 'bz-flag');
      flag.append(make('span', '', p.name));
      const row = table.find((r) => r.i === i)!;
      const under = make('p');
      under.append(make('b', '', sayGot(bout.got[i], e)), make('span', '', `${row.win}勝${row.lose}敗`), make('span', '', row.even ? `引き分け${row.even}` : ''));
      li.append(flag, under);
      return li;
    }));
    $('onward').textContent = contest.bouts.length < BOUTS ? `${contest.bouts.length === 1 ? '二番め' : 'さいごの一番'}へ` : '番付を見る';
    $('enough').hidden = contest.bouts.length >= BOUTS;
    show('table');
  };
  $('enough').addEventListener('click', () => { contest.ended = true; save(); void paintEnd(); });
  $('onward').addEventListener('click', () => (contest.bouts.length < BOUTS ? paintPick() : void paintEnd()));

  /* ---------- the sheet ---------- */
  const paintEnd = async () => {
    const rows = banzuke(contest);
    const canvas = root.querySelector<HTMLCanvasElement>('[data-bz-sheet]')!;
    canvas.width = SHEET.w;
    canvas.height = SHEET.h;
    canvas.setAttribute('aria-label', `番付表。${wordsOf(rows).replaceAll('\n', '、')}`);
    const champs = rows.filter((r) => r.place === 0);
    $('champ').textContent = champs.length > 1 ? `横綱が${champs.length}人` : rows[0]!.ring;
    $('champ-say').textContent = champs.length > 1 ? `${champs.map((r) => `「${r.name}」`).join('と')}が、同じ星でならびました。` : `「${rows[0]!.name}」が横綱です。`;
    // With one game there was no star table to say how it was won.
    if (contest.one && champs.length === 1) $('champ-say').textContent += `決まり手は、${eventOf(contest.bouts[0]!.slug)!.move}。`;
    $('why').replaceChildren(...rows.map((r) => {
      const li = make('li');
      li.append(make('b', '', r.ring), make('span', '', `${r.name}。「${shown[r.best.slug]!.title}」で${sayGot(r.got, r.best)}`));
      return li;
    }));
    show('end');
    await document.fonts.load(`400 40px ${FONT}`, '横綱').catch(() => undefined);
    drawBanzuke(canvas.getContext('2d')!, contest, rows);
    sheetFile = null;
    // Made before the press: a phone opens its share sheet only right after a tap.
    canvas.toBlob((blob) => { if (blob) sheetFile = new File([blob], `uchi-no-banzuke-${contest.day}.png`, { type: 'image/png' }); }, 'image/png');
  };
  const said = (text: string) => { $('said').textContent = text; };
  $('send').addEventListener('click', async () => {
    if (!sheetFile) return;
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [sheetFile] })) {
      try {
        await navigator.share({ files: [sheetFile], text: `うちの番付\n${location.origin}${root.dataset.url}` });
        return;
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return;
      }
    }
    const a = make('a');
    a.href = URL.createObjectURL(sheetFile);
    a.download = sheetFile.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    said('番付を画像で保存しました');
  });
  $('again').addEventListener('click', () => { players = contest.players.map((p) => ({ ...p })); single = contest.one === true; begin(); });
  $('new').addEventListener('click', () => { forget(); paintWho(); show('who'); });

  signal.addEventListener('abort', () => { closeLayer(); sizes.disconnect(); });
  // The phone was locked or the page loaded again in the middle: go on where it was.
  paintWho();
  if (!kept) show('who', false);
  else if (isOver(kept)) void paintEnd();
  else if (!kept.bouts.length || next(kept) === null) (kept.bouts.length ? paintTable : paintPick)();
  else openLayer();
}
