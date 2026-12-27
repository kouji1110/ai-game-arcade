export interface RubyPart {
  text: string;
  /** Reading to show above `text`; absent for parts that are already kana. */
  rt?: string;
}

/** Katakana as hiragana, so 「メモ」 in a title meets 「めも」 in its reading. */
const hira = (t: string) => t.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** Marks stand by themselves too: the reading has a space there, or nothing (「この足、だれの？」 put 「だれの」 over だれの). */
const KANA_RUN = /[\u3041-\u309f\u30a0-\u30ffー]+|[、。？！ 　]+/g;
const MARKS = /^[、。？！ 　]+$/;

/**
 * Split a title into ruby parts, using every kana run in the title as an anchor in the reading:
 * 予測変換しか使えない + よそくへんかんしかつかえない -> [予測変換(よそくへんかん), しか, 使(つか), えない].
 * Returns null when the anchors do not line up.
 */
function anchoredParts(title: string, kana: string): RubyPart[] | null {
  const runs: { text: string; kana: boolean }[] = [];
  let last = 0;
  for (const m of title.matchAll(KANA_RUN)) {
    if (m.index > last) runs.push({ text: title.slice(last, m.index), kana: false });
    runs.push({ text: m[0], kana: true });
    last = m.index + m[0].length;
  }
  if (last < title.length) runs.push({ text: title.slice(last), kana: false });
  if (!runs.some((r) => r.kana) || !runs.some((r) => !r.kana)) return null;
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('^' + runs.map((r, i) => (MARKS.test(r.text) ? '' : r.kana ? esc(hira(r.text)) : '(.+?)')).join('') + '$');
  // Between two pieces of kanji a mark would not tell where one reading ends.
  if (runs.some((r, i) => MARKS.test(r.text) && runs[i - 1]?.kana === false && runs[i + 1]?.kana === false)) return null;
  const m = re.exec(hira(kana).replace(/[\s　]/g, ''));
  if (!m) return null;
  let g = 1;
  return runs.map((r) => (r.kana ? { text: r.text } : { text: r.text, rt: m[g++] }));
}

/**
 * Split a title into ruby parts by trimming the kana that the title and its
 * reading share at both ends: 凧あげ + たこあげ -> [凧(たこ), あげ].
 * Falls back to one ruby over the whole title when nothing lines up.
 */
export function rubyParts(title: string, kana: string): RubyPart[] {
  // Kana needs no reading, katakana included (「ダイヤ」).
  const bare = (t: string) => hira(t).replace(/[、。？！\s　]/g, '');
  if (bare(title) === bare(kana)) return [{ text: title }];
  const anchored = anchoredParts(title, kana);
  if (anchored) return anchored;
  let head = 0;
  while (head < title.length && head < kana.length && title[head] === kana[head]) head++;
  let tail = 0;
  while (
    tail < title.length - head &&
    tail < kana.length - head &&
    title[title.length - 1 - tail] === kana[kana.length - 1 - tail]
  )
    tail++;
  const core = title.slice(head, title.length - tail);
  const reading = kana.slice(head, kana.length - tail);
  if (!core || !reading) return [{ text: title }];
  const parts: RubyPart[] = [];
  if (head) parts.push({ text: title.slice(0, head) });
  parts.push({ text: core, rt: reading });
  if (tail) parts.push({ text: title.slice(title.length - tail) });
  return parts;
}
