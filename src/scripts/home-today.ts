import { jstDayKey } from '../lib/artworks';
import { STAND, STOPS, busAt, nextStop } from '../lib/bus/route';
import { STROKES, daysToEve, parseState } from '../lib/kane';
import { NIKKI_KEY, parseBook, platformDay, waiting } from '../lib/nikki';
import { drawTown } from '../lib/radio/draw';
import { hallNews, nextStart } from '../lib/radio/hall/times';
import { onAir, type NowList, type OnAir } from '../lib/radio/now';
import { SHINBUN_KEY, closesAt, dayOf, newest, parseMine } from '../lib/shinbun';
import { hangIssue } from '../lib/shinbun/draw';
import { ISSUES } from '../lib/shinbun/issues';
import { loadDecisions } from '../lib/shinbun/load';

/** From the short list of the build; from the programme itself only when that list has run out. */
async function onTheRadio(signal: AbortSignal): Promise<OnAir | undefined> {
  const sec = Date.now() / 1000;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}radio-now.json`, { signal });
    const now = res.ok ? onAir((await res.json()) as NowList, sec) : undefined;
    if (now) return now;
    const { slotNumber, slotOf } = await import('../lib/radio/schedule');
    return slotOf(slotNumber(sec));
  } catch {
    return undefined;
  }
}

/** 「毎日かわるもの」 on the home page: what is on now, on each of the four cards. */
export function fillToday(signal: AbortSignal): void {
  const card = (name: string) => document.querySelector<HTMLElement>(`[data-td="${name}"]`);
  const put = (el: Element, line: string, more: string) => {
    el.querySelector('[data-td-line]')!.textContent = line;
    el.querySelector('[data-td-more]')!.textContent = more;
  };

  const radio = card('radio');
  if (radio) void onTheRadio(signal).then((now) => {
    if (!now || signal.aborted) return;
    put(radio, now.title, now.story ? `毎時48分は${now.story}` : '放送中。だれが聞いても同じ話');
    // Before a concert the card leads to the hall instead: it is open only then.
    const sec = Date.now() / 1000;
    const hall = hallNews(sec);
    if (hall || nextStart(sec).at - sec < 3 * 3600) {
      const at = new Date((nextStart(sec).at + 9 * 3600) * 1000).toISOString().slice(11, 16);
      put(radio, hall?.words ?? `きょう${at}に幕が開きます`, hall ? '公民館の客席から見られます' : '公民館の幕が開くのは1日2回だけ');
      radio.querySelector('[data-td-radio-kind]')!.textContent = '町の音楽会';
      radio.querySelector<HTMLElement>('[data-td-hall]')!.hidden = false;
      radio.querySelector<HTMLElement>('[data-td-town]')!.hidden = true;
      return;
      (radio as HTMLAnchorElement).href = `${import.meta.env.BASE_URL}radio/ongakukai/`;
    }
    const canvas = radio.querySelector<HTMLCanvasElement>('[data-td-town]')!;
    const ctx = canvas.getContext('2d');
    if (ctx) drawTown(ctx, canvas.width, canvas.height, Date.now() / 1000, { ...now, lines: [] }, false, true);
  });

  const diary = card('diary');
  if (diary) {
    try {
      const book = parseBook(localStorage.getItem(NIKKI_KEY));
      const state = waiting(book, platformDay(Date.now()));
      diary.classList.toggle('is-waiting', state === 'new' || state === 'open');
      if (state === 'new') put(diary, `${book.length + 1}日目のページが来ています`, 'あしたの人から');
      else if (state === 'open') put(diary, 'あしたの人が答えを待っています', `${book.length}日目のページ`);
      else if (state === 'later') put(diary, `${book.length + 1}日目は今夜11時57分`, '前のページを読みかえせます');
      else if (state !== 'none') put(diary, '14日ぶん、読みかえせます', 'おしまいまで書きました');
    } catch {
      /* the plain card stays */
    }
  }

  const paper = card('paper');
  if (paper)
    void loadDecisions(signal).then(({ decisions }) => {
      if (signal.aborted) return;
      const n = Math.max(1, newest(Date.now(), decisions));
      const picks = decisions.map((d) => d.pick);
      const { ask, lead } = ISSUES[n - 1];
      let mine = {} as ReturnType<typeof parseMine>;
      try {
        mine = parseMine(localStorage.getItem(SHINBUN_KEY));
      } catch {
        /* fine */
      }
      const d = dayOf(n);
      signal.addEventListener('abort', hangIssue(paper.querySelector<HTMLElement>('[data-td-pic]')!, n, picks));
      put(paper, lead(picks).head, ask && Date.now() < closesAt(n) ? (mine[n] ? '投票ずみ。続きはあしたの0時' : `投票できます：${ask.q}`) : `第${n}号・${d.month}月${d.date}日`);
    });

  const bus = card('bus');
  if (bus) {
    const at = busAt(Date.now());
    put(bus, at.t < STAND ? `いま「${STOPS[at.stop].name}」にとまっています` : `いま「${STOPS[nextStop(at.stop)].name}」へ走っています`, 'だれが見ても同じ所を走っています');
  }

  const bell = card('bell');
  if (bell)
    void fetch('/api/kane', { signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]) })
      .then(async (res) => (res.ok ? parseState(await res.json()) : undefined))
      .then((state) => {
        if (!state) return;
        const days = daysToEve(jstDayKey(new Date()));
        put(bell, state.strokes.length ? `みんなで${state.strokes.length}回。108回まであと${STROKES - state.strokes.length}回` : 'まだだれもついていません', days === 0 ? '今夜は大みそか' : days > 0 && days <= 31 ? `大みそかまであと${days}日` : '1回つくと、煩悩が1つ出てきます');
      })
      .catch(() => undefined);
}
