/**
 * その貼り紙、何メートル先から読める？: how large the words of a notice can stand on a sheet of A4, how far away that reads,
 * and what every polite word costs in metres. Lengths on paper are in mm. Pure; the page measures and draws.
 */

/** A letter reads with ease from 1 m away for every 4 mm of its height (ordinary eyes, a plain bold face, daylight). */
export const MM_PER_M = 4;
export const metres = (mm: number, eye = 1): number => (mm / MM_PER_M) * eye;

export interface Eye { id: string; name: string; eye: number }
export const EYES: readonly Eye[] = [
  { id: 'futsu', name: 'ふつうの目', eye: 1 },
  { id: 'kasumu', name: '見えにくい目', eye: 0.5 },
  { id: 'megane', name: '眼鏡を忘れた目', eye: 0.2 },
];
/** How far the picture of a letter is smeared on the paper, for an eye `d` metres away (half a minute of arc). */
export const smear = (d: number, eye = 1): number => (d * 0.15) / eye;

export interface Line { text: string; small: boolean }
export interface Row { text: string; size: number; y: number; line: number }
/** `tate`: written downwards. `y` of a row is then how far it stands from the right edge, and `head` where its columns begin. */
export interface Sheet { cols: number; rows: number; wide: boolean; tate: boolean; head: number; w: number; h: number; lines: Row[]; big: number; least: number }

export const MARGIN = 10;
const A4 = [210, 297] as const;
const LEAD = 1.24;
const SMALL = 0.45;
/** The tortoise takes this share of the height. */
const KAME = 0.24;

/** Width of a text in heights of its letters: figures and Latin letters are about half as wide. */
export const widthOf = (text: string): number => [...text].reduce((n, c) => n + (/[ -~｡-ﾟ]/.test(c) ? 0.58 : 1), 0);

/** What stands in one square of upright writing: a letter, or a number of one or two figures side by side (12月). */
export const cellsOf = (text: string): string[] => text.match(/(?<!\d)\d{2}(?!\d)|[\s\S]/gu) ?? [];
type Long = (text: string) => number;
export const longOf: Long = (text) => cellsOf(text).reduce((n, c) => n + (/^\s$/.test(c) ? 0.5 : 1), 0);

/** Turns a line between its phrases, or `undefined` when a phrase is wider than the paper. */
export function turned(parts: readonly string[], room: number, long: Long = widthOf): string[] | undefined {
  const out: string[] = [];
  for (const part of parts) {
    const p = part.trimEnd();
    if (long(p) > room) return undefined;
    const last = out.at(-1);
    if (last !== undefined && long(last + p) <= room) out[out.length - 1] = last + part;
    else out.push(part);
  }
  return out.map((t) => t.trim());
}

/** A date stays on one line. */
export const keepDates = (parts: readonly string[]): string[] =>
  parts.reduce<string[]>((out, p) => ((/\d月$/.test(out.at(-1) ?? '') && /^\d/.test(p)) || (/\d日$/.test(out.at(-1) ?? '') && /^[(（]/.test(p)) ? [...out.slice(0, -1), out.at(-1)! + p] : [...out, p]), []);

type Split = (text: string) => string[];
/** The largest letters with which everything stands on a sheet of w × h. */
function fill(lines: readonly Line[], w: number, h: number, split: Split, long: Long): { rows: Row[]; big: number } | undefined {
  const mixed = lines.some((l) => !l.small);
  const parts = lines.map((l) => split(l.text));
  for (let size = Math.floor(h); size >= 3; size -= 0.5) {
    const rows: Row[] = [];
    let y = 0;
    const fits = lines.every((l, i) => {
      const s = l.small && mixed ? size * SMALL : size;
      const own = turned(parts[i]!, w / s, long) ?? (size < 14 ? letters(l.text, w / s, long) : undefined);
      if (!own) return false;
      if (i) y += s * 0.2;
      for (const text of own) {
        rows.push({ text, size: s, y, line: i });
        y += s * LEAD;
      }
      return y - s * (LEAD - 1) <= h;
    });
    if (!fits) continue;
    const spare = (h - (y - rows.at(-1)!.size * (LEAD - 1))) / 2;
    return { rows: rows.map((r) => ({ ...r, y: r.y + spare })), big: size };
  }
  return undefined;
}
/** A word without an end (an address, a row of aaaa) is cut anywhere. */
function letters(text: string, room: number, long: Long): string[] {
  const out = [''];
  for (const c of text) long(out.at(-1)! + c) > room ? out.push(c) : (out[out.length - 1] += c);
  return out;
}

/** 1, 2 or 4 sheets of A4, upright or on their side: whichever lets the smallest letters be largest. */
export function lay(lines: readonly Line[], sheets: 1 | 2 | 4, kame: boolean, split: Split, tate = false): Sheet | undefined {
  const said = lines.map((l) => ({ ...l, text: l.text.trim() })).filter((l) => l.text);
  if (!said.length) return undefined;
  const grids: [number, number][] = sheets === 1 ? [[1, 1]] : sheets === 2 ? [[1, 2], [2, 1]] : [[2, 2]];
  let best: Sheet | undefined;
  for (const wide of [false, true])
    for (const [cols, rows] of grids) {
      // Two upright sheets above each other, or two flat ones side by side, would only be a long strip.
      if (sheets === 2 && wide !== (rows === 2)) continue;
      const [pw, ph] = wide ? [A4[1], A4[0]] : A4;
      const [w, h] = [cols * (pw - 2 * MARGIN), rows * (ph - 2 * MARGIN)];
      const tall = h * (kame ? 1 - KAME : 1);
      const got = tate ? fill(said, tall, w, split, longOf) : fill(said, w, tall, split, widthOf);
      if (got && (!best || got.big > best.big)) best = { cols, rows, wide, tate, head: tate ? Math.max(0, (tall - Math.max(...got.rows.map((r) => longOf(r.text) * r.size))) / 2) : 0, w, h, lines: got.rows, big: got.big, least: Math.min(...got.rows.map((r) => r.size)) };
    }
  return best;
}

/* ---------- what can go ---------- */
/** `ask`: only the writer knows whether it can go (the first day of a holiday, once the shop is shut). Never cut with the rest. */
interface Rule { find: RegExp; to: string; ask?: true }
const DATE = '(?:\\d+月)?\\d+日(?:\\([月火水木金土日]\\)|（[月火水木金土日]）)?';
/** Words a notice loses without losing what it says, the longest first. */
const RULES: readonly Rule[] = [
  { find: /^.*(?:よろしくお願い|宜しくお願い|ご了承|ご理解|お待ち(?:して|申し)|ありがとうございま|申し訳|お詫び).*$/, to: '' },
  { find: /^(?:お客様各位|各位|お知らせ|.{1,4}へのお願い)$/, to: '' },
  { find: /(?:誠に|まことに)?勝手ながら、?/, to: '' },
  { find: /(?:お手数|ご面倒|恐れ入り|恐縮)(?:を?おかけしま|で|ま)すが、?/, to: '' },
  { find: /(?:大変)?ご好評につき、?/, to: '' },
  { find: /いつも(?:きれいに)?(?:ご利用|お使い)いただき、?/, to: '' },
  { find: /(?:休業|お休み|休み)(?:と)?(?:させて|とさせて)いただきます。?/, to: '休み' },
  { find: /させていただきます。?/, to: 'します' },
  { find: /していただけますよう、?お願い(?:いた|申し上げ)します。?/, to: 'してください' },
  { find: /(?:お願いいたします|お願い申し上げます)。?/, to: 'お願いします' },
  { find: /ご遠慮ください(?:ませ)?。?/, to: 'やめてください' },
  { find: /しております。?/, to: 'しています' },
  { find: /のお知らせ$/, to: '' },
  { find: /休業(?:いた)?します。?$/, to: '休み' },
  { find: new RegExp(`${DATE}(?:から|より|〜|～)(?=${DATE}まで)`), to: '', ask: true },
  { find: /が故障して(?:います|おります)。?$/, to: '故障中' },
  { find: /をとめるのは(?:ご遠慮ください(?:ませ)?|やめてください)。?$/, to: 'をとめないで' },
  { find: /てしまいますので、?/, to: 'ます。' },
  { find: /本日分は|心より/, to: '' },
  { find: /なお、?|また、|必ず|大変|どうぞ/, to: '' },
  { find: /(?<=[てで])ください。?$/, to: '' },
];
export interface Cut { line: number; from: string; to: string; next: Line[]; ask: boolean; gain: number }

function possible(lines: readonly Line[]): (Omit<Cut, 'gain'> & { at: number })[] {
  return lines.flatMap((l, i) => RULES.flatMap(({ find, to, ask }) => {
    const hit = find.exec(l.text);
    if (!hit || !hit[0] || hit[0] === to) return [];
    const text = l.text.replace(find, to).trim();
    const next = text ? lines.map((q, k) => (k === i ? { ...q, text } : q)) : lines.filter((_, k) => k !== i);
    if (!next.some((q) => q.text.trim())) return [];
    return [{ line: i, at: hit.index, from: hit[0].replace(/[、。]$/, ''), to, next, ask: ask === true }];
  }));
}
type Far = (lines: readonly Line[]) => number;
/** The cuts that bring something (in metres, for the letters that are not small), the best first, never two for the same words. */
export function cuts(lines: readonly Line[], far: Far): Cut[] {
  const now = far(lines);
  const all = possible(lines).map((c) => ({ ...c, gain: far(c.next) - now })).filter((c) => c.gain >= 0.1).toSorted((a, b) => b.gain - a.gain);
  return all.filter((c, i) => !all.slice(0, i).some((q) => q.line === c.line && q.at < c.at + c.from.length && c.at < q.at + q.from.length));
}
/** Everything that can go, gone. */
export function shortest(lines: readonly Line[]): Line[] {
  let now = [...lines];
  for (let i = 0; i < 40; i++) {
    const next = possible(now).find((c) => !c.ask)?.next;
    if (!next) break;
    now = next;
  }
  return now;
}

export interface Sample { id: string; name: string; lines: string[] }
export const SAMPLES: readonly Sample[] = [
  { id: 'yasumi', name: '年末年始の休み', lines: ['年末年始休業のお知らせ', '誠に勝手ながら12月29日から1月4日まで休業させていただきます', 'ご不便をおかけしますが何とぞよろしくお願いいたします'] },
  { id: 'chaimu', name: 'チャイムの故障', lines: ['チャイムが故障しております', 'お手数ですがドアをノックしていただけますようお願いいたします'] },
  { id: 'jitensha', name: '自転車', lines: ['いつもご利用いただきありがとうございます', '入口の前に自転車をとめるのはご遠慮くださいませ'] },
  { id: 'urikire', name: '売り切れ', lines: ['大変ご好評につき本日分は売り切れました', 'またのお越しを心よりお待ち申し上げております'] },
  { id: 'mon', name: '犬がいる門', lines: ['犬が外に出てしまいますので門は必ずしめてください', 'ご協力のほどよろしくお願いいたします'] },
];
export const linesOf = (s: Sample): Line[] => s.lines.map((text) => ({ text, small: false }));

/** What somebody at `d` metres reads, in their own words. */
export function readAt(sheet: Sheet, d: number, eye: number): string {
  const can = sheet.lines.filter((r) => metres(r.size, eye) >= d);
  if (can.length === sheet.lines.length) return 'ぜんぶ読めた。';
  if (can.length) return `「${can.map((r) => r.text).join('')}」。あとは小さくて読めない。`;
  const near = metres(sheet.big, eye) / d;
  return near > 0.6 ? 'もうちょっとで読めそう。' : near > 0.3 ? 'なにか書いてある。' : '白い紙がはってある。';
}
/** The road on the picture is this long, in metres. */
export const ROAD: Record<1 | 2 | 4, number> = { 1: 25, 2: 35, 4: 50 };
/** How a distance is said: halves below ten metres. */
export const say = (m: number): string => (m < 10 ? String(Math.floor(m * 2) / 2) : String(Math.floor(m)));
