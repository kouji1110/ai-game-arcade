/**
 * 0時ちょうどに、サビ (/tools/reiji/): when to press play (or pour the water, or leave the house) so that the moment one waits
 * for comes exactly when the clock turns. Only sums and words here; the page is src/scripts/reiji.ts.
 */
export type Kind = 'uta' | 'eiga' | 'soba' | 'aruku' | 'gohan';
export interface KindInfo {
  id: Kind;
  /** On the button that adds it. */
  add: string;
  /** What to do at the time that is worked out: 「23:58:48に、再生を押す」. */
  act: string;
  /** The same, after the time in large letters: 「23:58:48 に再生を押したとき」. */
  did: string;
  /** What comes when the clock turns. */
  mark: string;
  /** Asked above the fields. */
  ask: string;
  /** Seconds in the example. */
  usual: number;
  /** Started too late, it can still be opened in the middle. */
  skips: boolean;
}
export const KINDS: readonly KindInfo[] = [
  { id: 'uta', add: '曲', act: '再生を押す', did: 'に再生を押したとき', mark: 'サビ', ask: 'サビは、曲が始まって何分何秒？', usual: 72, skips: true },
  { id: 'eiga', add: '映画', act: '再生を押す', did: 'に再生を押したとき', mark: 'あの場面', ask: 'その場面は、始まって何時間何分？', usual: 6150, skips: true },
  { id: 'soba', add: 'カップそば', act: 'お湯を入れる', did: 'にお湯を入れたとき', mark: '完食', ask: 'お湯を入れてから食べ終わるまで何分？', usual: 480, skips: false },
  { id: 'aruku', add: '歩いて行く', act: '家を出る', did: 'に家を出たとき', mark: '到着', ask: '着くまで、歩いて何分？', usual: 720, skips: false },
  { id: 'gohan', add: 'ごはん', act: '炊飯を押す', did: 'に炊飯を押したとき', mark: '炊きたて', ask: 'ボタンを押してから炊けるまで何分？', usual: 3000, skips: false },
];
export const kindOf = (id: Kind): KindInfo => KINDS.find((k) => k.id === id)!;

export interface Row {
  kind: Kind;
  /** The visitor's own words; may be empty. */
  name: string;
  /** Seconds from the act to the moment. */
  lead: number;
}
export const MAX_ROWS = 4;
export const MAX_LEAD = 6 * 3600 - 1;
export const MAX_NAME = 20;
export const cleanLead = (sec: number): number => Math.min(MAX_LEAD, Math.max(1, Math.round(Number.isFinite(sec) ? sec : 1)));
export const cleanName = (name: string): string => [...name.replace(/\s+/g, ' ').trim()].slice(0, MAX_NAME).join('');

const two = (n: number) => String(n).padStart(2, '0');
/** 23:58:48 where the visitor is. */
export function clockSec(ms: number): string {
  const d = new Date(ms);
  return `${d.getHours()}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}
/** 0時 / 20時30分 */
export function hourWords(ms: number): string {
  const d = new Date(ms);
  return `${d.getHours()}時${d.getMinutes() ? `${d.getMinutes()}分` : ''}${d.getSeconds() ? `${d.getSeconds()}秒` : ''}`;
}
/** 1:12 or 1:42:30, as a player shows it. */
export function counter(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
/** あと3日 / あと2時間5分 / あと4分10秒 / 9 */
export function leftWords(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 86_400) return `あと${Math.floor(s / 86_400)}日と${Math.floor((s % 86_400) / 3600)}時間`;
  if (s >= 3600) return `あと${Math.floor(s / 3600)}時間${Math.floor((s % 3600) / 60)}分`;
  if (s >= 60) return `あと${Math.floor(s / 60)}分${s % 60}秒`;
  return `あと${s}秒`;
}

/** The next turn of the year, or of the day, after `now`, where the visitor is. */
export function nextYear(now: number): number {
  return new Date(new Date(now).getFullYear() + 1, 0, 1).getTime();
}
export function nextMidnight(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}
/** Time to get the phone out before the first press of a practice. */
export const READY = 12;
/** A practice comes to its moment on a whole second, so that the times that are said are the true ones. */
export const practice = (now: number, row: Row): number => (Math.ceil(now / 1000) + READY + row.lead) * 1000;
export const pressAt = (target: number, row: Row): number => target - row.lead * 1000;

export type Phase = 'wait' | 'soon' | 'on' | 'done';
/** From `SOON` seconds before it on, the whole page is about the next press. */
export const SOON = 60;
export function phaseOf(target: number, row: Row, now: number): Phase {
  if (now >= target) return 'done';
  const at = pressAt(target, row);
  return now >= at ? 'on' : at - now <= SOON * 1000 ? 'soon' : 'wait';
}
/** How far along its way to the moment a row is: 0 before the press, 1 at the moment. */
export const wayOf = (target: number, row: Row, now: number): number => Math.min(1, Math.max(0, 1 - (target - now) / (row.lead * 1000)));
/** Where in the song one has to be now, when the press was missed. */
export const placeNow = (target: number, row: Row, now: number): number => row.lead - (target - now) / 1000;

/** The row whose press comes next; when all are on their way, none. */
export function nextRow(target: number, rows: readonly Row[], now: number): Row | undefined {
  return rows.filter((r) => pressAt(target, r) > now).toSorted((a, b) => b.lead - a.lead)[0];
}
/** Longest first: that is the order in which things have to be done. */
export const inOrder = (rows: readonly Row[]): Row[] => rows.toSorted((a, b) => b.lead - a.lead);
export const markOf = (row: Row): string => (row.name ? `${row.name}${row.kind === 'aruku' ? 'に' : 'の'}${kindOf(row.kind).mark}` : kindOf(row.kind).mark);

/* ---------- the clock ---------- */
export interface Sample {
  /** This device's clock when it was asked, and when the answer came. */
  sent: number;
  got: number;
  /** The server's clock. */
  there: number;
}
/** By how many ms this device is behind: the quickest answer tells it best, since at most half its way is guessed. */
export function offsetOf(samples: readonly Sample[]): number | undefined {
  const best = samples.filter((s) => s.got >= s.sent && Number.isFinite(s.there)).toSorted((a, b) => a.got - a.sent - (b.got - b.sent))[0];
  return best && Math.round(best.there - (best.sent + best.got) / 2);
}
export function offsetWords(offset: number | undefined): string {
  if (offset === undefined) return 'この端末の時計で数えています。';
  const s = Math.abs(offset) / 1000;
  if (s < 0.3) return 'この端末の時計は、サイトの時計と合っています。';
  return `この端末の時計は${s < 60 ? `${s.toFixed(1)}秒` : `${Math.round(s / 60)}分`}${offset > 0 ? 'おくれて' : '進んで'}いました。ここでは直して数えています。`;
}

/* ---------- the link ---------- */
/** Everything stands behind the #, which a browser never sends to a server. */
export function toHash(target: number, rows: readonly Row[]): string {
  const p = new URLSearchParams({ t: String(Math.round(target / 1000)) });
  rows.forEach((r) => p.append('r', `${r.kind}.${r.lead}.${r.name}`));
  return `#${p}`;
}
export function fromHash(hash: string): { target: number; rows: Row[] } | undefined {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const target = Number(p.get('t')) * 1000;
  const rows = cleanRows(p.getAll('r').map((text) => {
    const [kind, lead, ...name] = text.split('.');
    return { kind, lead: Number(lead), name: name.join('.') };
  }));
  // Until the year 2100: a longer number is no time.
  return target > 0 && target < 4.1e12 && rows.length ? { target, rows } : undefined;
}
/** Whatever was kept or sent, only rows this page could have made. */
export function cleanRows(list: unknown): Row[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((r: Partial<Record<keyof Row, unknown>> | null) =>
    r && KINDS.some((k) => k.id === r.kind) && Number.isFinite(r.lead) && (r.lead as number) >= 1
      ? [{ kind: r.kind as Kind, lead: cleanLead(r.lead as number), name: cleanName(typeof r.name === 'string' ? r.name : '') }]
      : [],
  ).slice(0, MAX_ROWS);
}
/** What is sent along with the link. */
export function sendText(target: number, rows: readonly Row[]): string {
  const lines = inOrder(rows).map((r) => `${clockSec(pressAt(target, r))} ${r.name ? `${r.name}：` : ''}${kindOf(r.kind).act}`);
  return `${hourWords(target)}ちょうどに、みんなで合わせよう。\n${lines.join('\n')}\n${hourWords(target)} ${inOrder(rows).map(markOf).join('・')}！`;
}

/* ---------- the picture of a row ---------- */
/** How loud it is, 0–1, at `u` (0 the press, 1 the moment, a little more after it). The same row always looks the same. */
export function loud(kind: Kind, seed: number, u: number): number {
  const x = Math.floor(u * 90);
  const r = Math.abs(Math.sin((x + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
  if (kind === 'uta') {
    if (u >= 1) return 0.78 + 0.22 * r;
    const beat = 0.55 + 0.45 * Math.abs(Math.sin(u * 40));
    return Math.max(0.05, (u < 0.12 ? 0.12 : u < 0.55 ? 0.3 : u < 0.9 ? 0.46 : 0.46 - (u - 0.9) * 3.4) * beat * (0.6 + 0.4 * r));
  }
  return u >= 1 ? 1 : 0.35;
}
