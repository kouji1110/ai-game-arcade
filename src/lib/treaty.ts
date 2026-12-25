/**
 * A story in the treaty of two people who both want to pay (「ここは私が払う条約」): `## <when>　<what>` one sheet a revision,
 * `理由: ` what had happened, `第N条: ` an article, `×第N条: ` one that is struck out, `立会: ` a note by the owner of the café.
 */
export interface Sheet {
  when: string;
  name: string;
  why: string;
  articles: { no: number; text: string; gone: boolean }[];
  note: string;
}

export function parseTreaty(body: string): Sheet[] {
  const sheets: Sheet[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^## (\S+?)　(.+)$/.exec(block);
    if (head) {
      sheets.push({ when: head[1]!, name: head[2]!, why: '', articles: [], note: '' });
      continue;
    }
    const sheet = sheets.at(-1);
    const line = /^(理由|立会|(×?)第(\d+)条): (.+)$/s.exec(block);
    if (!line || !sheet) throw new Error(`Not in the treaty: ${block.slice(0, 20)}`);
    if (line[1] === '理由') sheet.why = line[4]!;
    else if (line[1] === '立会') sheet.note = line[4]!;
    else sheet.articles.push({ no: Number(line[3]), text: line[4]!, gone: line[2] === '×' });
  }
  return sheets;
}

/** The words alone, for counting and for the search page. */
export const treatyText = (body: string): string => body.replace(/^## /gm, '').replace(/^(理由|立会|×?第\d+条): /gm, '');
