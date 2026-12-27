/**
 * The `controls` text of a game, written one line per input method:
 *
 *   指・マウス：おはじきを引いてはなす
 *   キーボード：←→ 向き／Space はじく
 *
 * becomes rows with a label and short items, so the detail page can show a
 * small table instead of one long sentence. Lines without a label (or older
 * one-line texts) are kept as plain rows.
 */
export interface ControlRow {
  label?: string;
  items: string[];
}

const LABELED = /^([^：:]{1,10})[：:]\s*(.+)$/;

export function controlRows(text: string): ControlRow[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = LABELED.exec(line);
      const body = m ? m[2] : line;
      const items = body
        .split('／')
        .map((s) => s.trim())
        .filter(Boolean);
      return m ? { label: m[1].trim(), items } : { items };
    });
}

export interface Piece {
  text: string;
  key?: true;
}

// The arrow of 「× → ねこ → 空」 is not a key.
// 「M 音」「Esc もどる」「矢印ですべる」「←→ で島を見わたす」「1〜8 足をえらぶ」: what is written on a key, wherever it stands.
const KEY = /[←↑↓]|(?<![×こ] )→|矢印(?:キー)?|スペース(?:キー)?|WASD|Space|Enter|Esc|Tab|Shift|Delete|Home|End|(?<![A-Za-z0-9])[A-Z](?![A-Za-z0-9])|(?<![0-9〜])[0-9]〜[0-9](?![0-9])|(?<=^|・|、)[0-9](?=・|、| )/g;

/** A line about the keyboard, cut so that each key can be drawn as one. */
export function keyPieces(item: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  const say = (text: string) => {
    const t = text.trim();
    if (t) out.push({ text: t });
  };
  for (const m of item.matchAll(KEY)) {
    const between = item.slice(at, m.index);
    // 「Space・Enter」 and 「← →」: two keys side by side need no mark between them.
    if (!(out.at(-1)?.key && /^[・ 　]*$/.test(between))) say(between.replace(/(?<=.)[、・]\s*$/, ''));
    out.push({ text: m[0].replace(/^(矢印|スペース)キー$/, '$1'), key: true });
    at = m.index + m[0].length;
  }
  say(item.slice(at));
  return out;
}
