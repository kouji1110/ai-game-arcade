import { CUPS, askOf, fromHash, judge, lineToSend, plateOf, sayNumber, scoreOf, toHash, type Score, type Verdict } from '../lib/chousen';
import { markOf, parseMarks } from '../lib/day-marks';
import { jstDayKey } from '../lib/artworks';
import { DAYS_KEY } from '../lib/storage-keys';

const WORD = { win: '勝ち', lose: '負け', even: '引き分け' } as const;

/** The page's side of 挑戦状: what the address dares one to, what the last round came to, and what goes back. */
export function tomoBoard(slug: string) {
  const root = document.querySelector<HTMLElement>('[data-tomo]');
  const mini = document.querySelector<HTMLElement>('[data-tomo-mini]');
  const cup = CUPS[slug];
  const dare = cup && root ? fromHash(location.hash, slug) : null;
  let mine: Score | null = null;
  const put = (name: string, text: string) => {
    const el = root?.querySelector<HTMLElement>(`[data-tomo-${name}]`);
    if (el) el.textContent = text;
    return el;
  };

  const paint = (): Verdict | null => {
    if (!dare || !root || !cup) return null;
    const verdict = mine && judge(mine, dare, slug);
    put('theirs', plateOf(dare.value, cup.unit));
    put('mine', verdict ? plateOf(mine!.value, cup.unit) : '')?.classList.toggle('is-blank', !verdict);
    root.dataset.is = verdict?.is ?? '';
    put('say', verdict ? verdict.say : askOf(dare, slug));
    const day = dare.date && dare.date !== (mine?.date ?? jstDayKey(new Date())) ? `友だちが解いたのは、${Number(dare.date.slice(5, 7))}月${Number(dare.date.slice(8))}日の問題です。` : '';
    const before = dare.answers === undefined ? '' : `前のあなたは${sayNumber(dare.answers, cup.unit)}。`;
    const other = mine && !verdict ? `いまのは別の回です。くらべるのは「${cup.stages?.[dare.stage ?? -1]}」。` : '';
    put('more', other || (verdict ? '' : before + (cup.where ? `ゲームの「${cup.where}」で、くらべられます。` : '')) + day);
    const reply = root.querySelector<HTMLButtonElement>('[data-tomo-reply]');
    if (reply) reply.hidden = !verdict;
    if (mini) {
      mini.hidden = false;
      mini.textContent = `友だち ${plateOf(dare.value, cup.unit)}\nあなた ${verdict ? `${plateOf(mine!.value, cup.unit)} ${WORD[verdict.is]}` : '？'}`;
      mini.closest('.play-bar')?.classList.add('has-tomo');
    }
    root.hidden = false;
    return verdict;
  };

  if (dare?.date) {
    // The day's puzzle already done before the letter came: the board turns at once.
    try {
      const mark = markOf(parseMarks(localStorage.getItem(DAYS_KEY)), slug, jstDayKey(new Date()));
      if (mark) mine = { value: mark.value, hints: mark.hints, date: mark.date };
    } catch {
      /* no storage: the plate stays blank */
    }
  }
  paint();

  return {
    dare,
    /** The daily puzzle is the thing to be done here, so the page may press its button. */
    today: !!dare?.date && !mine,
    /** Nothing has to be chosen in the game first. */
    begins: !!dare && !cup?.where,
    /** A round is over: null when it has no number, or none that can be laid beside the friend's. */
    round(data: unknown): Verdict | null {
      const got = scoreOf(data, slug);
      // A round that has no number leaves the last one on the board, but is not sent under it.
      if (!got) {
        mine = null;
        return paint();
      }
      mine = got;
      return paint();
    },
    /** What the message says under the result, and what its link carries. */
    letter: () => (mine ? { line: lineToSend(mine, slug, dare), hash: toHash(mine, dare && judge(mine, dare, slug) ? dare.value : undefined) } : null),
    reply: root?.querySelector<HTMLButtonElement>('[data-tomo-reply]') ?? null,
    root,
  };
}
