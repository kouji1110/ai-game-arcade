/**
 * A story read down a pillar (「120センチまで」): one heading a pencil line, `## <cm> <who> <when>`, highest first,
 * and what there is to say about it below. The distance between two lines on the page follows the centimetres.
 */
export interface Mark {
  cm: number;
  who: string;
  when: string;
  lines: string[];
  /** Centimetres down to the next mark; 0 for the last. */
  down: number;
}

export function parseMarks(body: string): Mark[] {
  const marks: Mark[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^##\s+([\d.]+)\s+(\S+)(?:\s+(.+))?$/.exec(block);
    if (!head) {
      if (!marks.length || block.startsWith('#')) throw new Error(`Not on the pillar: ${block.slice(0, 20)}`);
      marks.at(-1)!.lines.push(block);
      continue;
    }
    const cm = Number(head[1]);
    const above = marks.at(-1);
    if (above) {
      if (cm >= above.cm) throw new Error(`${cm} stands below ${above.cm}`);
      above.down = above.cm - cm;
    }
    marks.push({ cm, who: head[2]!, when: head[3] ?? '', lines: [], down: 0 });
  }
  return marks;
}
