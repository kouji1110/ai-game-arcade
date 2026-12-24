/**
 * 「三時間おきに生きています」: a story that grows by one line every three hours, written by whichever run comes along.
 * In the file each line is `## <YYYY-MM-DDTHH> <km>km 第<run>回 <seal>` and one paragraph. The seal is a sum of the line and
 * of the seal before it, so no line can be changed without the test noticing (tests/relay.test.ts). How to write the
 * next one: docs/san-jikan.md, `node scripts/ts.mjs scripts/san-jikan.mts`.
 */
export const SLOT_HOURS = 3;
export const FIRST_SLOT = '2026-12-24T21';
/** The line of this hour is the last one. */
export const LAST_SLOT = '2027-01-01T00';
export const LONGEST = 110;
const HOUR = 3_600_000;
/** Nobody walks faster than this for three hours. */
const FASTEST = 5.5 * SLOT_HOURS;

export interface RelayLine { slot: string; hour: number; km: number; run: number; seal: string; text: string }

export const slotTime = (slot: string): number => Date.parse(`${slot}:00:00+09:00`);
/** The newest slot that has begun, Japan time. */
export function slotAt(ms: number): string {
  const d = new Date(ms + 9 * HOUR);
  const h = Math.floor(d.getUTCHours() / SLOT_HOURS) * SLOT_HOURS;
  return `${d.toISOString().slice(0, 10)}T${String(h).padStart(2, '0')}`;
}
export const nextSlot = (slot: string): string => slotAt(slotTime(slot) + SLOT_HOURS * HOUR);
/** The slots between two lines at which nobody wrote. */
export function missed(from: string, to: string): string[] {
  const out: string[] = [];
  for (let s = nextSlot(from); slotTime(s) < slotTime(to); s = nextSlot(s)) out.push(s);
  return out;
}

export function sealOf(before: string, line: Pick<RelayLine, 'slot' | 'km' | 'run' | 'text'>): string {
  let h = 0x811c9dc5;
  for (const c of `${before}|${line.slot}|${line.km}|${line.run}|${line.text}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return h.toString(36).padStart(7, '0');
}

export function parseRelay(body: string): RelayLine[] {
  return body.split(/^## /m).slice(1).map((block) => {
    const [head = '', ...rest] = block.trim().split('\n');
    const m = /^(\d{4}-\d{2}-\d{2}T(\d{2})) ([\d.]+)km 第(\d+)回 (\w+)$/.exec(head);
    if (!m) throw new Error(`Not a line of the relay: ${head}`);
    return { slot: m[1]!, hour: Number(m[2]), km: Number(m[3]), run: Number(m[4]), seal: m[5]!, text: rest.join('\n').trim() };
  });
}

/** What is wrong with these lines, in words for whoever has just written one. */
export function faults(lines: readonly RelayLine[]): string[] {
  const out: string[] = [];
  lines.forEach((l, i) => {
    const before = lines[i - 1];
    const say = (what: string) => out.push(`${l.slot}: ${what}`);
    if (l.hour % SLOT_HOURS || slotTime(l.slot) < slotTime(FIRST_SLOT) || slotTime(l.slot) > slotTime(LAST_SLOT)) say('この時刻の行はない');
    if (before && slotTime(l.slot) <= slotTime(before.slot)) say('同じ時刻に2行ある（先に入ったほうを残す）');
    if (before && l.km < before.km) say('歩いた距離がへっている');
    if (before && l.km - before.km > (FASTEST * (slotTime(l.slot) - slotTime(before.slot))) / (SLOT_HOURS * HOUR)) say('歩くには速すぎる');
    if (!l.text || l.text.includes('\n') || [...l.text].length > LONGEST) say(`1行、${LONGEST}字まで`);
    if (/[<>{}]|https?:/.test(l.text)) say('ふつうの文だけ');
    if (l.seal !== sealOf(before?.seal ?? '', l)) say('前の行が書きかえられている（直してはいけない）');
  });
  return out;
}

/** The new line as it stands in the file. */
export const writeLine = (l: Omit<RelayLine, 'seal' | 'hour'>, before: string): string => `## ${l.slot} ${l.km}km 第${l.run}回 ${sealOf(before, l)}\n\n${l.text}\n`;

/** 「25日（金）0時」 */
export function slotWords(slot: string): { day: string; hour: string } {
  const d = new Date(slotTime(slot) + 9 * HOUR);
  return { day: `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}）`, hour: `${d.getUTCHours()}時` };
}

/** What stands under the last line at this moment. A run needs up to two hours until its line is out. */
export function waiting(last: string, now: number): { state: 'over' | 'coming' | 'late'; slot: string } {
  if (last === LAST_SLOT) return { state: 'over', slot: last };
  const next = nextSlot(last);
  const due = slotTime(next) + 2 * HOUR;
  if (now < due) return { state: 'coming', slot: next };
  const here = slotAt(now - 2 * HOUR);
  return { state: 'late', slot: slotTime(here) > slotTime(LAST_SLOT) ? LAST_SLOT : here };
}
