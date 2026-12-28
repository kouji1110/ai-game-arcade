/**
 * A story on the screen of a telephone (「母（ちがう人）」): `## <name>　<year年month月day日>　<h:mm>　<what>` a call,
 * where <what> is how long it took (`3分`, `こちらから 8分`), `不在着信`, or `通話中` for the one nobody has ended;
 * `名前: <name>` how its owner writes the caller into the address book from then on. Everything else is prose.
 */
export interface Change { stays: string; goes: string; comes: string }
export interface Call { name: string; day: string; time: string; what: string; missed: boolean; open: boolean; sky: Sky; paras: string[]; change?: Change }
/** The colour behind a call is that of the sky outside at its hour. */
export type Sky = 'day' | 'dusk' | 'night' | 'deep';

export const skyAt = (time: string): Sky => {
  const h = Number.parseInt(time, 10);
  return h < 5 || h >= 23 ? 'deep' : h < 17 ? 'day' : h < 20 ? 'dusk' : 'night';
};

/** What stays of a name, what is rubbed out and what is typed instead. */
export function changeOf(from: string, to: string): Change {
  const [a, b] = [[...from], [...to]];
  let n = 0;
  while (n < a.length && a[n] === b[n]) n += 1;
  // A bracket is written anew as a whole.
  while (n > 0 && a.slice(0, n).lastIndexOf('（') > a.slice(0, n).lastIndexOf('）')) n -= 1;
  return { stays: a.slice(0, n).join(''), goes: a.slice(n).join(''), comes: b.slice(n).join('') };
}

export function parseChakushin(body: string): Call[] {
  let now: string | undefined;
  return body.trim().split(/^## /m).slice(1).map((part) => {
    const [head = '', ...rest] = part.split('\n').map((l) => l.trim()).filter(Boolean);
    const m = /^(.+?)　(\d{4}年\d+月\d+日)　(\d+:\d{2})　(.+)$/.exec(head);
    if (!m) throw new Error(`what is this call: ${head}`);
    const [, name, day, time, what] = m as unknown as [string, string, string, string, string];
    if (now !== undefined && now !== name) throw new Error(`${day}: the telephone knows this number as ${now}, not ${name}`);
    now = name;
    const to = rest.find((l) => l.startsWith('名前: '))?.slice(4);
    if (to) now = to;
    return {
      name, day, time, what, missed: what === '不在着信', open: what === '通話中', sky: skyAt(time),
      paras: rest.filter((l) => !l.startsWith('名前: ')), ...(to ? { change: changeOf(name, to) } : {}),
    };
  });
}

/** The words without the marks: for the search and for counting. */
export const chakushinText = (body: string): string => body.replace(/^## /gm, '').replace(/^名前: /gm, '');
