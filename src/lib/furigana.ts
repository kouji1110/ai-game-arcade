/**
 * A story in the letters of a school, whose furigana are written by the child who carries them home (「ふりがなは、ぼくがつけました」):
 * `## <issue>　<day>` a letter, `刷:` what is printed, `題:` a heading in it, `消: <print>　／　<pencil>` a line the child has crossed out,
 * `票:` the two answers on the slip (the ringed one in （ ）), `返:` what the mother wrote back. `{漢字|かな}` is a word with its kana.
 * The kana and what is left of the print between them always make a sentence of their own: that sentence is what she is told.
 */
export interface Bit { text: string; kana?: string }
export interface Line { kind: 'print' | 'title' | 'crossed'; bits: Bit[]; note?: string }
export interface Choice { bits: Bit[]; ringed: boolean }
export interface Letter { no: string; day: string; lines: Line[]; choices: Choice[]; reply: Bit[] }

export function bitsOf(text: string): Bit[] {
  return [...text.matchAll(/\{([^|{}]+)\|([^|{}]+)\}|([^{}|]+)|([{}|])/g)].map((m) => {
    if (m[4]) throw new Error(`loose ${m[4]} in ${text}`);
    return m[1] ? { text: m[1], kana: m[2]! } : { text: m[3]! };
  });
}
/** What is printed, and what somebody hears who reads only kana. */
export const printOf = (bits: readonly Bit[]) => bits.map((b) => b.text).join('');
export const kanaOf = (bits: readonly Bit[]) => bits.map((b) => b.kana ?? b.text).join('');

export function parseFurigana(body: string): Letter[] {
  return body.trim().split(/^## /m).slice(1).map((part) => {
    const [head, ...rest] = part.split('\n').map((l) => l.trim()).filter(Boolean);
    const [no, day] = head!.split('　');
    if (!no || !day) throw new Error(`letter without a day: ${head}`);
    const letter: Letter = { no, day, lines: [], choices: [], reply: [] };
    for (const line of rest) {
      const [, key, words] = /^(刷|題|消|票|返): (.+)$/.exec(line) ?? [];
      if (!key || !words) throw new Error(`what is this line: ${line}`);
      if (key === '返') letter.reply = bitsOf(words);
      else if (key === '票') letter.choices = words.split('　').map((w) => ({ bits: bitsOf(w.replace(/^（|）$/g, '')), ringed: w.startsWith('（') }));
      else if (key === '消') {
        const [print, note] = words.split('　／　');
        if (!note) throw new Error(`crossed out without a word: ${line}`);
        letter.lines.push({ kind: 'crossed', bits: bitsOf(print!), note });
      } else letter.lines.push({ kind: key === '題' ? 'title' : 'print', bits: bitsOf(words) });
    }
    if (!letter.reply.length) throw new Error(`${no} without an answer`);
    return letter;
  });
}

/** The letters each hand writes, for scripts/furigana-fonts.mjs. */
export function handLetters(letters: readonly Letter[], hand: 'kodomo' | 'haha'): string {
  const kana = (bits: readonly Bit[]) => bits.map((b) => b.kana ?? '').join('');
  const all = letters.map((l) => hand === 'haha'
    ? `${printOf(l.reply)}${kana(l.reply)}かわぐち川口アナ`
    : `${l.lines.map((x) => kana(x.bits) + (x.note ?? '')).join('')}${l.choices.map((c) => kana(c.bits)).join('')}川口レン`).join('');
  return [...new Set(all)].toSorted().join('');
}

/** The words without the marks, as they are printed: for the search and for counting. */
export const furiganaText = (body: string) => body.replace(/^(刷|題|消|票|返): /gm, '').replace(/\{([^|{}]+)\|[^|{}]+\}/g, '$1').replace(/^## /gm, '');
