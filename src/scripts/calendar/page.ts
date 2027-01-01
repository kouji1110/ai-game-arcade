import { YEAR, daysIn, openMonth } from '../../lib/calendar/year';
import { jpegPdf } from '../../lib/calendar/pdf';
import { WEEK, weekdayOf } from '../../lib/calendar/year';
import { NAMES, marksOf, notesOf } from '../../lib/calendar/story';
import { PAPER, drawSheet, placeAt, type SheetLook } from './sheet';
import { kitchen } from './wall';
import { icsOf } from '../../lib/ics';
import { saveCalendar } from '../calendar-file';

interface Picture {
  id: string;
  title: string;
  src: string;
}
interface Kept {
  pictures: string[];
  first: 0 | 1;
  story: boolean;
  own: Record<string, string>;
}
const KEY = 'tool:calendar';
/** その月に合いそうな絵。前に人が選びなおすまでは、これ。 */
const USUAL = ['takoage', 'yuki-no-ashiato', 'tanuki-ga-tooru', 'sekigae', 'ki-no-tonari', 'kousui-kakuritsu', 'nagashi-somen', 'poi-ichimai', 'hinata-neko', 'yofuke-oden', 'kotatsu-kara', 'kitta-hito'].map((s) => `game:${s}`);
/** 印刷の細かさ: A4 で 200dpi。 */
const PRINT = 1654;

export function calendar(box: HTMLElement, signal: AbortSignal): void {
  const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
  const list = JSON.parse(box.dataset.list ?? '[]') as Picture[];
  const by = new Map(list.map((p) => [p.id, p]));
  const kept = stored();
  // 2027年になったら、その月から始まる
  let month = Array.from({ length: 12 }, (_, i) => 12 - i).find((m) => openMonth(m, new Date())) ?? 1;
  if (openMonth(12, new Date(Date.now() - 31 * 864e5))) month = 1;
  /** いま近づいて読んでいる書きこみ。-1 は、離れて見ている。 */
  let reading = -1;
  let made: Blob[] = [];
  let urls: string[] = [];
  const big = $<HTMLCanvasElement>('[data-big]');
  const wall = kitchen(big, () => $('[data-bar]').offsetHeight, signal);
  const minis = [...box.querySelectorAll<HTMLCanvasElement>('[data-year] canvas')];
  const say = $('[data-say]');
  const picker = $<HTMLDialogElement>('[data-picker]');
  const planner = $<HTMLDialogElement>('[data-planner]');

  function stored(): Kept {
    let d: Partial<Kept> = {};
    try {
      d = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>;
    } catch {
      /* 前の記録が読めなくても、はじめから使える */
    }
    const own = Object.fromEntries(Object.entries(d.own ?? {}).filter(([k, v]) => /^\d+-\d+$/.test(k) && typeof v === 'string'));
    return { pictures: USUAL.map((id, i) => (by.has(d.pictures?.[i] ?? '') ? d.pictures![i]! : by.has(id) ? id : list[i % list.length]!.id)), first: d.first === 1 ? 1 : 0, story: d.story !== false, own };
  }
  function keep() {
    try {
      localStorage.setItem(KEY, JSON.stringify(kept));
    } catch {
      /* 残せなくても、印刷はできる */
    }
    stale();
  }
  /** 何か変えたら、作った12枚は古い。 */
  function stale() {
    made = [];
    for (const u of urls) URL.revokeObjectURL(u);
    urls = [];
    $('[data-paper]').replaceChildren();
    $('[data-ready]').hidden = true;
    $('[data-make]').hidden = false;
  }

  const loaded = new Map<string, Promise<HTMLImageElement | null>>();
  const load = (src: string) => {
    if (!loaded.has(src)) {
      const img = new Image();
      img.src = src;
      loaded.set(src, img.decode().then(() => img, () => null));
    }
    return loaded.get(src)!;
  };
  const pictureOf = (m: number) => by.get(kept.pictures[m - 1]!)!;
  /** 小さく見せる絵は、小さい写しで足りる（ダイアログの中の絵と同じもの）。 */
  const smallSrc = (id: string) => document.querySelector<HTMLImageElement>(`[data-use="${id}"] img`)?.src ?? by.get(id)!.src;
  const ownOf = (m: number) => Object.fromEntries(Object.entries(kept.own).filter(([k]) => k.startsWith(`${m}-`)).map(([k, v]) => [Number(k.split('-')[1]), v]));

  const fonts = (async () => {
    const dir = box.dataset.fonts!;
    const hands = [['Calendar Child', 'yomogi'], ['Calendar Red', 'klee-one'], ['Calendar Blue', 'yusei-magic'], ['Calendar Brush', 'yuji-syuku']] as const;
    await Promise.all([
      ...hands.map(async ([name, file]) => {
        const face = await new FontFace(name, `url(${dir}${file}.woff2)`).load();
        document.fonts.add(face);
      }),
      document.fonts.load('800 100px "Bricolage Grotesque Variable"', '0123456789'),
    ]).catch(() => undefined);
  })();

  async function lookOf(m: number, how: 'wall' | 'mini' | 'print'): Promise<SheetLook> {
    const p = pictureOf(m);
    const [img] = await Promise.all([load(how === 'mini' ? smallSrc(p.id) : p.src), fonts]);
    const story = kept.story && (how === 'print' || (how === 'wall' && openMonth(m, new Date())));
    return { month: m, first: kept.first, picture: img, credit: p.title, story, own: ownOf(m) };
  }
  async function paint(canvas: HTMLCanvasElement, m: number, how: 'mini' | 'print') {
    const look = await lookOf(m, how);
    if (signal.aborted) return;
    canvas.height = Math.round((canvas.width * PAPER.h) / PAPER.w);
    drawSheet(canvas.getContext('2d')!, canvas.width, look);
  }
  const isOpen = () => kept.story && openMonth(month, new Date());
  const notes = () => (isOpen() ? notesOf(month) : []);

  /** 帯の言葉とボタンを、いま見ている所に合わせる。 */
  function label() {
    const list = notes();
    const note = list[reading];
    box.classList.toggle('is-near', !!note);
    for (const el of box.querySelectorAll('[data-month]')) el.textContent = `${month}月`;
    $('[data-said]').textContent = note ? `${month}月${note.day}日（${WEEK[weekdayOf(month, note.day)]!}）` : '';
    $('[data-count]').textContent = note ? `${reading + 1} / ${list.length}` : '';
    $('[data-aloud]').textContent = note ? `${month}月${note.day}日、${NAMES[note.who]}で「${note.text.replaceAll('\n', ' ')}」` : '';
    const last = reading === list.length - 1;
    $('[data-next]').textContent = !last ? 'つぎ' : month < 12 && openMonth(month + 1, new Date()) ? `${month + 1}月へ` : '読みおわる';
    $<HTMLButtonElement>('[data-prev]').disabled = reading === 0;
    const read = $<HTMLButtonElement>('[data-read]');
    // 読みおわった人と、まだ読めない月を見ている人には、読める日を予定に入れるボタンを
    const ahead = !kept.story ? 0 : !list.length ? month : done === month && month < 12 ? month + 1 : 0;
    read.hidden = !list.length || !!ahead;
    const remind = $('[data-remind]');
    remind.hidden = !ahead;
    remind.textContent = `${ahead}月1日を予定に入れる`;
    remind.dataset.month = String(ahead);
    delete remind.dataset.usual;
    const hint = $('[data-hint]');
    hint.textContent = !kept.story
      ? '書きこみは「なし」にしてあります。'
      : !list.length
        ? `${month}月の書きこみは${month}月1日から読めます。紙に印刷すると12月まで先に読めます。`
        : done === month
          ? month < 12
            ? `つづきは${month + 1}月1日に。紙に印刷すると12月まで先に読めます。`
            : 'これで1年ぶんです。'
          : 'よその家の1年を、予定で読むカレンダー。自分の予定を書いて印刷もできます。';
    big.setAttribute('aria-label', `台所の壁にかかった${YEAR}年${month}月のカレンダー。絵は「${pictureOf(month).title}」`);
  }
  let done = 0;
  function read(i: number) {
    const note = notes()[i];
    reading = note ? i : -1;
    if (note) wall.near(note.day, !!note.wide);
    else wall.far();
    label();
  }
  function show(turn: -1 | 0 | 1 = 0) {
    const m = month;
    void lookOf(m, 'wall').then((look) => m === month && !signal.aborted && wall.show(look, turn));
    // 画面の紙が読めない人のために、書きこみを文字でも
    $('[data-notes]').replaceChildren(...notes().map((n) => {
      const mark = { o: '○', c: '○', p: '○', x: '×' }[marksOf(month)[n.day - 1]!] ?? '';
      return Object.assign(document.createElement('li'), { textContent: `${n.day}日 ${mark} ${NAMES[n.who]}: ${n.text.replaceAll('\n', ' ')}` });
    }));
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-go]')) b.setAttribute('aria-pressed', String(Number(b.dataset.go) === month));
    label();
  }
  function turnTo(m: number) {
    if (m === month) return;
    const turn = m > month ? 1 : -1;
    month = m;
    reading = -1;
    wall.far();
    show(turn);
  }
  const mini = (m: number) => void paint(minis[m - 1]!, m, 'mini');
  const all = () => {
    show();
    for (let m = 1; m <= 12; m++) mini(m);
  };

  const on = (sel: string, run: (e: MouseEvent) => void) => $(sel).addEventListener('click', run as EventListener, { signal });
  for (const b of box.querySelectorAll<HTMLButtonElement>('[data-turn]')) b.addEventListener('click', () => turnTo(((month - 1 + Number(b.dataset.turn) + 12) % 12) + 1), { signal });
  for (const b of box.querySelectorAll<HTMLButtonElement>('[data-go]')) b.addEventListener('click', () => turnTo(Number(b.dataset.go)), { signal });
  on('[data-read]', () => {
    read(0);
    $('[data-next]').focus({ preventScroll: true });
  });
  on('[data-remind]', () => {
    const button = $('[data-remind]');
    const m = Number(button.dataset.month);
    const day = `${YEAR}-${String(m).padStart(2, '0')}-01`;
    saveCalendar(icsOf(day, { ch: 'read', min: 8 * 60, len: 10, title: `よその家のカレンダー、${m}月ぶん`, href: location.pathname }, location.origin, Date.now()), `calendar-${m}gatsu.ics`, button);
  });
  on('[data-prev]', () => read(reading - 1));
  on('[data-next]', () => {
    if (reading < notes().length - 1) return read(reading + 1);
    done = month;
    if (month < 12 && openMonth(month + 1, new Date())) {
      turnTo(month + 1);
      return read(0);
    }
    read(-1);
  });
  on('[data-far]', () => read(-1));
  on('[data-down]', () => $('[data-own]').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  for (const r of box.querySelectorAll<HTMLInputElement>('[name="cal-story"], [name="cal-first"]')) {
    r.checked = r.name === 'cal-story' ? (r.value === '1') === kept.story : Number(r.value) === kept.first;
    r.addEventListener('change', () => {
      if (r.name === 'cal-story') kept.story = r.value === '1';
      else kept.first = r.value === '1' ? 1 : 0;
      keep();
      read(-1);
      all();
    }, { signal });
  }

  // 絵をえらぶ
  function pick() {
    $('[data-pick-month]').textContent = `${month}月`;
    for (const b of picker.querySelectorAll<HTMLButtonElement>('[data-use]')) b.setAttribute('aria-pressed', String(b.dataset.use === kept.pictures[month - 1]));
    picker.showModal();
  }
  on('[data-pick]', pick);
  on('[data-close]', () => picker.close());
  for (const d of [picker, planner]) d.addEventListener('click', (e) => e.target === d && d.close('no'), { signal });
  picker.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-use]')?.dataset.use;
    if (!id) return;
    kept.pictures[month - 1] = id;
    picker.close();
    keep();
    show();
    mini(month);
  }, { signal });

  // 自分の予定
  const day = $<HTMLSelectElement>('[data-day]');
  const words = $<HTMLInputElement>('[data-words]');
  function plan(at = 1) {
    day.replaceChildren(...Array.from({ length: daysIn(month) }, (_, i) => new Option(`${month}月${i + 1}日`, String(i + 1))));
    day.value = String(at);
    words.value = kept.own[`${month}-${at}`] ?? '';
    planner.returnValue = '';
    planner.showModal();
    words.focus();
  }
  on('[data-plan]', () => plan());
  day.addEventListener('change', () => (words.value = kept.own[`${month}-${day.value}`] ?? ''), { signal });
  planner.addEventListener('close', () => {
    if (planner.returnValue !== 'ok') return;
    const key = `${month}-${day.value}`;
    const text = words.value.trim().slice(0, 10);
    if (text) kept.own[key] = text;
    else delete kept.own[key];
    keep();
    show();
    mini(month);
  }, { signal });
  // 離れているとき: 絵を押すと絵、ますを押すとそこへ近づく。近いとき: 書きこみのない日を押すと、自分の予定を書ける
  big.addEventListener('click', (e) => {
    const at = placeAt(month, kept.first, ...wall.at(e.clientX, e.clientY));
    if (at === null) return read(-1);
    if (at === 'picture') return reading < 0 ? pick() : read(-1);
    const list = notes();
    const hit = list.findIndex((n) => n.day === at || (n.wide && n.day + 1 === at));
    if (reading < 0 && list.length) return read(hit >= 0 ? hit : list.reduce((best, n, i) => (Math.abs(n.day - at) < Math.abs(list[best]!.day - at) ? i : best), 0));
    if (hit >= 0 && hit !== reading) read(hit);
    else if (hit < 0) plan(at);
  }, { signal });

  // 紙にする
  async function sheet(m: number): Promise<Blob> {
    const c = document.createElement('canvas');
    c.width = PRINT;
    await paint(c, m, 'print');
    const blob = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/jpeg', 0.9));
    c.width = c.height = 0; // iPhone は、大きな canvas をためておけない
    if (!blob) throw new Error('no picture');
    return blob;
  }
  function save(blob: Blob, name: string) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  }
  const hand = async (blob: Blob, name: string) => {
    const file = new File([blob], name, { type: blob.type });
    // スマホでは、送る画面から「写真に保存」や「プリント」へ
    if (matchMedia('(hover: none)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    save(blob, name);
  };
  const make = $<HTMLButtonElement>('[data-make]');
  on('[data-make]', async () => {
    make.disabled = true;
    const done: Blob[] = [];
    try {
      for (let m = 1; m <= 12; m++) {
        say.textContent = `${m}月を作っています（${m} / 12）`;
        done.push(await sheet(m));
        await new Promise((r) => setTimeout(r));
      }
      made = done;
      urls = made.map((b) => URL.createObjectURL(b));
      $('[data-paper]').replaceChildren(...urls.map((u) => Object.assign(new Image(), { src: u, alt: '' })));
      say.textContent = 'できました。A4のたて、余白なしで印刷してください。';
      make.hidden = true;
      $('[data-ready]').hidden = false;
      say.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch {
      say.textContent = 'うまく作れませんでした。もう一度、押してみてください。';
    }
    make.disabled = false;
  });
  on('[data-print]', () => {
    document.documentElement.classList.add('cal-printing');
    window.addEventListener('afterprint', () => document.documentElement.classList.remove('cal-printing'), { once: true });
    window.print();
  });
  on('[data-pdf]', async () => {
    const pages = await Promise.all(made.map(async (b) => ({ jpeg: new Uint8Array(await b.arrayBuffer()), width: PRINT, height: Math.round((PRINT * PAPER.h) / PAPER.w) })));
    const pdf = jpegPdf(pages, `${YEAR}年のカレンダー`);
    await hand(new Blob([pdf as BlobPart], { type: 'application/pdf' }), `calendar-${YEAR}.pdf`);
  });
  on('[data-one]', async () => {
    const m = month;
    await hand(await sheet(m), `calendar-${YEAR}-${String(m).padStart(2, '0')}.jpg`);
  });

  all();
  signal.addEventListener('abort', stale);
}
