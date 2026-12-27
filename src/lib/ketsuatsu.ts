/**
 * A story in a blood-pressure notebook two people share (「とくになし」): `## <month>`, `医:` what the clinic writes,
 * `<day> <weekday>: <upper>/<lower> <his words>　／　<upper>/<lower> <her words>`, `〜<day>: <his>　／　<her>` some days in one line.
 * Between their words two lines run down the page. Both start from the middle: the higher the number, the farther out.
 */
export interface Side { upper?: number; lower?: number; words: string; /** Distance from the middle, 0–1; the days without numbers lie between their neighbours. */ at: number; next?: number }
export interface Day { label: string; week?: string; he: Side; she: Side }
export type Entry = { clinic: string } | Day;
export interface Month { name: string; entries: Entry[] }

const LOW = 117;
const HIGH = 177;
/** How far from the middle a number stands. */
export const farOut = (upper: number): number => Math.min(1, Math.max(0, (upper - LOW) / (HIGH - LOW)));
export const isDay = (e: Entry): e is Day => 'he' in e;

function side(text: string, numbers: boolean): Side {
  if (!numbers) return { words: text, at: -1 };
  const m = /^(\d{2,3})\/(\d{2,3}) (.+)$/.exec(text);
  if (!m) throw new Error(`no numbers: ${text}`);
  const upper = Number(m[1]);
  return { upper, lower: Number(m[2]), words: m[3]!, at: farOut(upper) };
}

export function parseKetsuatsu(body: string): Month[] {
  return body.trim().split(/^## /m).slice(1).map((part) => {
    const [name, ...rest] = part.split('\n').map((l) => l.trim()).filter(Boolean);
    const entries = rest.map((line): Entry => {
      if (line.startsWith('医: ')) return { clinic: line.slice(3) };
      const m = /^(?:〜(\d+)|(\d+) ([月火水木金土日])): (.+?)　／　(.+)$/.exec(line);
      if (!m) throw new Error(`what is this line: ${line}`);
      const some = m[1] !== undefined;
      return { label: some ? `〜${m[1]}` : m[2]!, ...(m[3] ? { week: m[3] } : {}), he: side(m[4]!, !some), she: side(m[5]!, !some) };
    });
    // The lines run from day to day; the clinic's paper ends them.
    entries.forEach((e, i) => {
      if (!isDay(e)) return;
      const [before, after] = [entries[i - 1], entries[i + 1]];
      for (const who of ['he', 'she'] as const) {
        if (e[who].at < 0) {
          if (!before || !after || !isDay(before) || !isDay(after)) throw new Error(`${name} ${e.label}: days without numbers need a day before and after`);
          e[who].at = (before[who].at + after[who].at) / 2;
        }
        if (before && isDay(before)) before[who].next = e[who].at;
      }
    });
    return { name: name!, entries };
  });
}

/** The letters each hand writes, for scripts/ketsuatsu-fonts.mjs. */
export function handLetters(months: readonly Month[], who: 'he' | 'she'): string {
  return [...new Set(months.flatMap((m) => m.entries.filter(isDay).map((d) => `${d[who].words}${d[who].upper ?? ''}${d[who].lower ?? ''}`)).join('') + '大谷昭ふみ7471')].filter((c) => c.trim()).toSorted().join('');
}

/** The words without the marks: for the search and for counting. */
export const ketsuatsuText = (body: string): string => body.replace(/^## /gm, '').replace(/^医: /gm, '').replace(/^(?:〜\d+|\d+ [月火水木金土日]): /gm, '').replace(/　／　/g, '\n').replace(/^\d{2,3}\/\d{2,3} /gm, '');
