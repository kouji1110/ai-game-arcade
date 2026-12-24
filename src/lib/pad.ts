/**
 * A story on the trial sheets of a stationer's (「試し書き」): one `## <date>` a sheet, one paragraph a line,
 * `<pen><how much the hand shakes, 0–6>: <what is written>`; `~` is a scribble. Nobody but the pens speaks.
 */
export const PENS = {
  黒: { hand: 'klee', name: '黒いペン' },
  太黒: { hand: 'klee', name: '太い黒いペン' },
  緑: { hand: 'maru', name: '緑のペン' },
  青: { hand: 'hoso', name: '青い細いペン' },
  太: { hand: 'futo', name: '紫の太いペン' },
  赤: { hand: 'hoso', name: '赤いペン' },
  桃: { hand: 'futo', name: '桃色のペン' },
  橙: { hand: 'hoso', name: '橙のペン' },
  筆: { hand: 'fude', name: '筆ペン' },
} as const;
export type Pen = keyof typeof PENS;
export interface Trial {
  pen: Pen;
  shake: number;
  text: string;
}
export interface Sheet {
  date: string;
  lines: Trial[];
}

export function parsePad(body: string): Sheet[] {
  const sheets: Sheet[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^##\s+(.+)$/.exec(block);
    if (head) {
      sheets.push({ date: head[1]!, lines: [] });
      continue;
    }
    const line = /^([^\d:]+)([0-6]?): (.+)$/.exec(block);
    if (!line || !sheets.length || !(line[1]! in PENS)) throw new Error(`Not on the sheet: ${block.slice(0, 20)}`);
    sheets.at(-1)!.lines.push({ pen: line[1] as Pen, shake: Number(line[2] || 0), text: line[3]! });
  }
  return sheets;
}
/** Every letter a hand writes, for its font (scripts/pad-fonts.mjs). */
export const lettersOf = (sheets: Sheet[], hand: string): string => [...new Set(sheets.flatMap((s) => s.lines).filter((l) => PENS[l.pen].hand === hand).flatMap((l) => [...l.text]))].sort().join('');
