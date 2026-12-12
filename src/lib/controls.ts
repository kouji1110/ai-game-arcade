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
