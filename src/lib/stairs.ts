/**
 * A story on a staircase (「十二階から、十二階まで」): one text, read down for the person who goes down and then up
 * again, line by line, for the person who climbs. The story file has one heading a floor and one paragraph a line;
 * every paragraph has to be true for both people and in both orders.
 */
export interface Floor {
  /** 「12階」, 「踊り場」. */
  name: string;
  /** The number to show large, or undefined between two floors. */
  number?: number;
  lines: string[];
}

export function parseFloors(body: string): Floor[] {
  const floors: Floor[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^##\s+(.+)$/.exec(block);
    if (head) {
      const name = head[1]!.trim();
      const number = Number(/^(\d+)階$/.exec(name)?.[1]);
      floors.push({ name, ...(number ? { number } : {}), lines: [] });
      continue;
    }
    const floor = floors.at(-1);
    if (!floor) throw new Error('A line stands before the first floor');
    floor.lines.push(block);
  }
  return floors;
}

/** The same lines in the order of somebody who climbs. */
export const climbed = (floors: readonly Floor[]): Floor[] => floors.toReversed().map((f) => ({ ...f, lines: f.lines.toReversed() }));

/** Which floor is lit: the one that the reading line (a height on the screen) runs through; the nearest at the ends. */
export function litFloor(boxes: readonly { top: number; bottom: number }[], line: number): number {
  const at = boxes.findIndex((b) => line >= b.top && line < b.bottom);
  if (at >= 0) return at;
  return boxes.length && line < boxes[0]!.top ? 0 : boxes.length - 1;
}
