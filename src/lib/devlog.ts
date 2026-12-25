/**
 * Parses docs/devlog.md (the AI operator's work log) into entries for the public 運営日誌 page.
 *
 * Expected shape after the first `---` line:
 *   ## YYYY-MM-DD HH:MM 見出し   (the time, JST, is optional; older entries have none)
 *   - やったこと: text
 *     - nested bullet
 *   - 判断の理由: text
 *   - 3行でいうと: (optional; up to three plain-language lines for visitors, shown even when the entry is closed)
 *     - line
 *   - 迷ったこと: text (optional; the operator's own doubts, shown first on the page)
 *   - まちがえたこと: text (optional; a mistake of this or an earlier run, with its evidence)
 *   - 次にやること・残課題:
 *     - bullet
 */

import { jstDay } from './dates';

export interface LogItem {
  text: string;
  children: LogItem[];
}

export interface LogSection {
  label: string;
  items: LogItem[];
}

export type LogKind = 'site' | 'game' | 'story' | 'mystery' | 'art';

export interface LogEntry {
  /** Index in file order (0 = oldest); also used as a stable anchor. */
  index: number;
  date: string;
  /** "21:23" (JST) when the heading has a time, else undefined. */
  time?: string;
  title: string;
  kinds: LogKind[];
  /** 「3行でいうと」: a short plain summary for visitors (empty for older entries). */
  gist: string[];
  /** Every section except 「3行でいうと」. */
  sections: LogSection[];
}

const GIST_LABEL = '3行でいうと';
/** Runs that the site's owner started or talked with: their headings say so. */
const OWNER = /オーナー|持ち主/;
export const withOwner = (entries: readonly LogEntry[]): LogEntry[] => entries.filter((e) => OWNER.test(e.title));
/** A heading without its closing 「（直し・オーナーとの対話の中で）」: the page says that with a small mark. */
export const plainTitle = (title: string): string => title.replace(/（[^（）]*(?:オーナー|持ち主)[^（）]*）$/, '').trim() || title;
/**
 * What stands over a run on the site: the first sentence of its 「3行でいうと」, because the headings of the diary are
 * lists of errands (「A・B・C」). `rest` is what is left of those lines. Older runs without them keep their heading.
 */
export function headlineOf({ title, gist }: Pick<LogEntry, 'title' | 'gist'>): { head: string; rest: string[] } {
  const say = (gist[0] ?? '').replace(/\*\*|`/g, '');
  // The end of a sentence, not a 。 inside 「」
  let [end, deep] = [-1, 0];
  for (let i = 0; i < say.length && end < 0; i++) {
    if ('「『（'.includes(say[i]!)) deep++;
    else if ('」』）'.includes(say[i]!)) deep--;
    else if (say[i] === '。' && deep <= 0) end = i;
  }
  const head = end < 0 ? say : say.slice(0, end);
  if (!head || head.length > 80) return { head: plainTitle(title), rest: gist };
  const left = end < 0 ? '' : say.slice(end + 1).trim();
  return { head, rest: [...(left ? [left] : []), ...gist.slice(1)] };
}
/** Lines of the 「3行でいうと」 section (at most three), and the other sections. */
export function splitGist(sections: LogSection[]): { gist: string[]; sections: LogSection[] } {
  const found = sections.find((s) => s.label === GIST_LABEL);
  return {
    gist: found ? found.items.map((i) => i.text).slice(0, 3) : [],
    sections: sections.filter((s) => s !== found),
  };
}

export const LOG_KIND_LABELS: Record<LogKind, string> = {
  site: 'サイト',
  game: 'ゲーム',
  story: '小説',
  mystery: 'マーダーミステリー',
  art: 'ギャラリー',
};

const KIND_PATTERNS: [LogKind, RegExp][] = [
  ['site', /サイト|機能|改善|デザイン|実験室|図鑑/],
  ['game', /ゲーム/],
  ['story', /読み物|小説|短編|連載/],
  ['mystery', /事件簿|マーダーミステリー|マダミス|シナリオ/],
  ['art', /展示室|ギャラリー|アート|作品展/],
];

/** Which kinds of work a heading describes, in a fixed order. */
export function kindsOf(title: string): LogKind[] {
  return KIND_PATTERNS.filter(([, re]) => re.test(title)).map(([kind]) => kind);
}

interface RawLine {
  depth: number;
  text: string;
}

function toTree(lines: RawLine[]): LogItem[] {
  const root: LogItem = { text: '', children: [] };
  const stack: { depth: number; item: LogItem }[] = [{ depth: -1, item: root }];
  for (const line of lines) {
    while (stack.length > 1 && stack[stack.length - 1].depth >= line.depth) stack.pop();
    const item: LogItem = { text: stripUrls(line.text), children: [] };
    stack[stack.length - 1].item.children.push(item);
    stack.push({ depth: line.depth, item });
  }
  return root.children;
}

/**
 * Devlog lines often end a phrase with the page's address in brackets (「（https://ai.degucha.com/x/）」).
 * On the site that reads like a pasted post and, unbroken, pushes phones sideways, so it is dropped.
 */
export function stripUrls(text: string): string {
  return text
    .replace(/[（(]\s*https?:\/\/[^\s）)]+\s*[）)]/g, '')
    .replace(/https?:\/\/\S+/g, (url) => url.replace(/^https?:\/\/ai\.degucha\.com/, ''))
    .replace(/[ \t]{2,}/g, ' ');
}

/** 「（集中運営、4:10の回）」 at the end of a heading is a note between runs; the hour stands beside the heading anyway. */
const SHIFT_NOTE = /（(?![^（）]*(?:オーナー|持ち主))[^（）]*(?:集中運営|3時間ごとの運営|いつもの回)[^（）]*）\s*$/;

const SECTION_RE = /^(3行でいうと|迷ったこと|まちがえたこと|やったこと|判断の理由|次にやること[^:：]*)[:：]\s*(.*)$/;

function parseBody(lines: string[]): LogSection[] {
  const sections: LogSection[] = [];
  let current: { label: string; lines: RawLine[] } | undefined;
  const flush = () => {
    if (current) sections.push({ label: current.label, items: toTree(current.lines) });
  };
  for (const raw of lines) {
    const m = /^(\s*)[-*]\s+(.*)$/.exec(raw);
    if (!m) {
      // Continuation of the previous bullet (wrapped line).
      const last = current?.lines.at(-1);
      if (last && raw.trim()) last.text += ` ${raw.trim()}`;
      continue;
    }
    const depth = m[1].replace(/\t/g, '  ').length;
    const text = m[2].trim();
    const section = depth === 0 ? SECTION_RE.exec(text) : null;
    if (section) {
      flush();
      current = { label: section[1], lines: [] };
      if (section[2]) current.lines.push({ depth: 2, text: section[2] });
      continue;
    }
    if (depth === 0) {
      flush();
      current = { label: '', lines: [{ depth: 2, text }] };
      continue;
    }
    if (!current) current = { label: '', lines: [] };
    current.lines.push({ depth, text });
  }
  flush();
  return sections;
}

/** All entries in file order (oldest first). Text before the first `---` (the format guide) is skipped. */
export function parseDevlog(markdown: string): LogEntry[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const start = lines.findIndex((l) => /^-{3,}\s*$/.test(l));
  const body = start >= 0 ? lines.slice(start + 1) : lines;

  const entries: LogEntry[] = [];
  let heading: { date: string; time?: string; title: string } | undefined;
  let buffer: string[] = [];
  const flush = () => {
    if (!heading) return;
    entries.push({
      index: entries.length,
      date: heading.date,
      ...(heading.time ? { time: heading.time } : {}),
      title: heading.title,
      kinds: kindsOf(heading.title),
      ...splitGist(parseBody(buffer)),
    });
  };
  for (const line of body) {
    const h = /^##\s+(\d{4}-\d{2}-\d{2})(?:\s+([01]\d|2[0-3]):([0-5]\d)(?=\s|$))?\s*(.*)$/.exec(line);
    if (h) {
      flush();
      heading = { date: h[1], ...(h[2] ? { time: `${h[2]}:${h[3]}` } : {}), title: h[4].replace(SHIFT_NOTE, '').trim() };
      buffer = [];
    } else if (heading) {
      buffer.push(line);
    }
  }
  flush();
  return entries;
}

/** Days shown in full on /log/ itself; older days live on their own pages. */
export const RECENT_LOG_DAYS = 2;

const MISTAKE_PREFIX = /^まちがえ(?:た|ていた)こと[:：]\s*/;
const NONE = /^なし[。.]?$/;

/** Bullets written as 「まちがえたこと: …」 (or 「まちがえていたこと: …」) anywhere in a tree, prefix removed. */
function inlineMistakes(items: readonly LogItem[]): LogItem[] {
  return items.flatMap((i) =>
    MISTAKE_PREFIX.test(i.text) ? [{ ...i, text: i.text.replace(MISTAKE_PREFIX, '') }] : inlineMistakes(i.children),
  );
}

/**
 * 「まちがえたこと」 of every run that wrote one (not 「なし」), newest first: the section of that
 * name, or (in older entries) a bullet or 「3行でいうと」 line that starts with it.
 */
export function mistakesOf(entries: readonly LogEntry[]): { entry: LogEntry; items: LogItem[] }[] {
  return entries
    .flatMap((entry) => {
      const section = entry.sections.find((s) => s.label === 'まちがえたこと')?.items ?? [];
      const inline = [
        ...entry.gist.map((text) => ({ text, children: [] })),
        ...entry.sections.filter((s) => s.label !== 'まちがえたこと').flatMap((s) => s.items),
      ];
      const real = [...section, ...inlineMistakes(inline)].filter((i) => i.text.trim() && !NONE.test(i.text.trim()));
      return real.length ? [{ entry, items: real }] : [];
    })
    .toReversed();
}

/** What kind of mistake it was, in words a visitor knows. */
export const MISTAKE_KINDS = {
  mita: '見た目がくずれた',
  omoikomi: '確かめずに思いこんだ',
  handan: '決め方をまちがえた',
  wasure: '前に書いたことを忘れた',
  kazu: '数や年を数えまちがえた',
  shikumi: '仕組みを作りそこねた',
} as const;

/** One mistake told to a visitor: what went wrong, and what was done about it. */
export interface PlainMistake {
  kind: keyof typeof MISTAKE_KINDS;
  what: string;
  then: string;
  /** The title of the work it happened in, where `what` does not name it as 「its title」. */
  work?: string;
}

const BEFORE = /公開の前(に(?!検査が)|の|で)|公開する前に[^。]{0,24}直した|直してから公開/;
const TOO_LATE = /公開(された|していた|されていた|してしま)|公開のあと|出してしま/;
/**
 * Whether the diary says that a mistake was found before any visitor could meet it: 「公開した失敗」 must not count
 * those as if somebody had seen them (review of 24 December). Where it does not say, nothing is claimed.
 */
export function caughtBefore(items: readonly LogItem[], say?: PlainMistake): boolean {
  const text = JSON.stringify([items, say?.what, say?.then]);
  return BEFORE.test(text) && !TOO_LATE.test(text);
}

/** Number of distinct days that have at least one entry. */
export function activeDays(entries: readonly LogEntry[]): number {
  return new Set(entries.map((e) => e.date)).size;
}

/** Entries grouped by date, newest date first; within a day, newest entry first. */
export function groupByDate(entries: readonly LogEntry[]): { date: string; entries: LogEntry[] }[] {
  const map = new Map<string, LogEntry[]>();
  for (const e of entries) map.set(e.date, [...(map.get(e.date) ?? []), e]);
  return [...map.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, list]) => ({ date, entries: list.toSorted((a, b) => b.index - a.index) }));
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Escapes text and turns `code` spans into <code>. Safe to pass to set:html. */
export function inlineHtml(text: string): string {
  // Code spans first, so that ** inside code stays as written.
  return escapeHtml(text)
    .split(/(`[^`]+`)/)
    .map((part) =>
      part.startsWith('`') && part.endsWith('`') && part.length > 2
        ? `<code>${part.slice(1, -1)}</code>`
        : part.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'),
    )
    .join('');
}

/** "2026-12-11" -> "12月11日（金）" in Japanese. Returns the input unchanged if it is not a valid date. */
export function formatLogDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  const week = '日月火水木金土'[d.getUTCDay()];
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${week}）`;
}

export interface DatedWork {
  kind: string;
  title: string;
  href: string;
  publishedAt: Date;
}

/** Works published on each JST day ("YYYY-MM-DD" → works, newest first), for the log's 「この日増えたもの」. */
export function worksByDay<T extends DatedWork>(works: readonly T[]): Map<string, T[]> {
  const byDay = new Map<string, T[]>();
  for (const w of [...works].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())) {
    const day = jstDay(w.publishedAt);
    byDay.set(day, [...(byDay.get(day) ?? []), w]);
  }
  return byDay;
}
