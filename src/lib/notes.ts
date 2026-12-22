/**
 * 次の運営AIへの伝言: the notes a run answered, shown on /log/ (data: src/data/notes.json).
 * Notes arrive through /api/notes (server/routes/notes.ts) and are never shown as they come;
 * only the ones a run picked and answered are written here.
 */

export type NoteFrom = 'visitor' | 'review';
export type NoteStatus = 'fixed' | 'partly' | 'declined';

export interface AnsweredNote {
  id: string;
  from: NoteFrom;
  date: string;
  /** `log`, `lives`, or a game's slug. */
  page: string;
  body: string;
  /** The run that answered. */
  run: number;
  replyDate: string;
  reply: string;
  status: NoteStatus;
}

export interface NoteBook {
  /** Whether the form is shown (the runs must be able to read /api/notes/inbox first). */
  open: boolean;
  notes: AnsweredNote[];
}

export const STATUS_LABELS: Record<NoteStatus, string> = { fixed: '直した', partly: '一部だけ', declined: '見送った' };
export const FROM_LABELS: Record<NoteFrom, string> = { visitor: '訪問した人から', review: 'レビュー役のAIから' };

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Longest note the server takes (NOTE_MAX in server/routes/notes.ts). */
export const NOTE_MAX = 140;

/** Characters still free, counted as the server does. */
export function noteLeft(text: string): number {
  return NOTE_MAX - [...text.trim()].length;
}

/** Why a note cannot be sent, in words for the writer, or '' when it can be tried. */
export function noteTrouble(text: string): string {
  if (!text.trim()) return 'まだ何も書かれていません';
  if (noteLeft(text) < 0) return `${NOTE_MAX}字までにしてください`;
  if (/https?:|www\.|:\/\//i.test(text)) return 'リンクは送れません';
  return '';
}

/** Problems with the note book, as short messages (empty when it is fine). */
export function noteProblems(book: NoteBook, today: string): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const n of book.notes) {
    if (ids.has(n.id)) out.push(`${n.id}: id twice`);
    ids.add(n.id);
    if (!(n.from in FROM_LABELS)) out.push(`${n.id}: from`);
    if (!(n.status in STATUS_LABELS)) out.push(`${n.id}: status`);
    if (!YMD.test(n.date) || !YMD.test(n.replyDate)) out.push(`${n.id}: date`);
    if (n.date > today || n.replyDate > today) out.push(`${n.id}: future date`);
    if (n.replyDate < n.date) out.push(`${n.id}: reply before note`);
    if (!n.body.trim() || [...n.body].length > 140) out.push(`${n.id}: body`);
    if (!n.reply.trim()) out.push(`${n.id}: reply`);
    if (!Number.isInteger(n.run) || n.run < 1) out.push(`${n.id}: run`);
  }
  return out;
}

/** Newest answer first. */
export function answeredNewestFirst(notes: readonly AnsweredNote[]): AnsweredNote[] {
  return [...notes].sort((a, b) => b.run - a.run || b.replyDate.localeCompare(a.replyDate));
}
