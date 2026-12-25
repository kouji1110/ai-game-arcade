import { shiftYmd } from './daily';

/**
 * きのうの自分とくらべる: what somebody got in the daily puzzle of a game, one mark a day, kept in their browser only.
 * A game sends it with its result: `day: { date: '2026-12-26', value: 14, unit: '点' }`, or
 * `{ date, value: 160, unit: '秒', hints: 1 }`. Points are better when higher, seconds when lower.
 * The first result of a day stays: playing the same puzzle again is easier.
 */
export interface DayMark {
  date: string;
  game: string;
  value: number;
  unit: '点' | '秒';
  hints: number;
}

const MAX_MARKS = 90;
const YMD = /^\d{4}-\d{2}-\d{2}$/;

function toMark(x: unknown, slug?: string): DayMark | null {
  if (!x || typeof x !== 'object') return null;
  const { date, value, unit, hints, game } = x as Record<string, unknown>;
  const name = slug ?? game;
  if (typeof name !== 'string' || !name) return null;
  if (typeof date !== 'string' || !YMD.test(date) || typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (unit !== '点' && unit !== '秒') return null;
  return { date, game: name, value: Math.round(value), unit, hints: typeof hints === 'number' && hints > 0 ? Math.round(hints) : 0 };
}

/** The mark in a game's `arcade:result` message, if it was the end of a daily puzzle. */
export const parseDayMark = (data: unknown, slug: string): DayMark | null => toMark((data as { day?: unknown } | null)?.day, slug);

export function parseMarks(raw: string | null | undefined): DayMark[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.map((x) => toMark(x)).filter((m): m is DayMark => !!m) : [];
  } catch {
    return [];
  }
}

export function addMark(list: readonly DayMark[], mark: DayMark): DayMark[] {
  if (markOf(list, mark.game, mark.date)) return [...list];
  return [...list, mark].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_MARKS);
}

export const markOf = (list: readonly DayMark[], game: string, date: string): DayMark | undefined => list.find((m) => m.game === game && m.date === date);

/** The last one before a day. */
export const markBefore = (list: readonly DayMark[], game: string, date: string): DayMark | undefined => list.filter((m) => m.game === game && m.date < date).at(-1);

const seconds = (n: number): string => (n >= 60 ? `${Math.floor(n / 60)}分${n % 60 ? `${n % 60}秒` : ''}` : `${n}秒`);

/** 「14点」「2分40秒・ヒント1回」 */
export function markText(m: DayMark): string {
  return (m.unit === '秒' ? seconds(m.value) : `${m.value < 0 ? '−' : ''}${Math.abs(m.value)}点`) + (m.hints ? `・ヒント${m.hints}回` : '');
}

export interface WeekCell {
  /** The day of the week, 「土」. */
  day: string;
  /** 「14」, 「2:40」, or empty on a day without a mark. */
  text: string;
  best: boolean;
  today: boolean;
}
/** The seven days up to this one, for somebody who has at least two of them; the best is marked, no other is judged. */
export function weekCells(list: readonly DayMark[], game: string, today: string): WeekCell[] {
  const days = Array.from({ length: 7 }, (_, i) => shiftYmd(today, i - 6));
  const marks = days.map((d) => markOf(list, game, d));
  const there = marks.filter((m): m is DayMark => !!m);
  if (there.length < 2) return [];
  const worth = (m: DayMark) => (m.unit === '秒' ? -m.value - m.hints * 1e6 : m.value);
  const top = Math.max(...there.map(worth));
  return days.map((d, i) => {
    const m = marks[i];
    return {
      day: '日月火水木金土'[new Date(`${d}T00:00:00Z`).getUTCDay()]!,
      text: !m ? '' : m.unit === '秒' ? `${Math.floor(m.value / 60)}:${String(m.value % 60).padStart(2, '0')}` : `${m.value < 0 ? '−' : ''}${Math.abs(m.value)}`,
      best: !!m && worth(m) === top,
      today: i === 6,
    };
  });
}

/** きのう / 12月26日, seen from a day. */
export const dayName = (date: string, today: string): string => (date === shiftYmd(today, -1) ? 'きのう' : `${Number(date.slice(5, 7))}月${Number(date.slice(8))}日`);

/**
 * One line that lays the two beside each other. Better is said, and by how much; worse is only shown, never remarked on.
 * Faster with more hints is not faster.
 */
export function compareLine(now: DayMark, before: DayMark): string {
  const then = dayName(before.date, now.date);
  const shown = `${then}は ${markText(before)}`;
  if (now.unit !== before.unit) return shown;
  const gain = now.unit === '秒' ? before.value - now.value : now.value - before.value;
  if (gain > 0 && now.hints <= before.hints) return `${then}より${now.unit === '秒' ? `${seconds(gain)}はやい` : `${gain}点高い`}`;
  if (gain === 0 && now.hints === before.hints) return `${then}とぴったり同じ`;
  return shown;
}
