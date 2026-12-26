/**
 * 「向かい合って書ける紙」: two people, one device lying flat between them. Whatever either of them writes stands on both
 * halves, upright for whoever sits there. The half of the other person is the same sheet turned by 180 degrees.
 * A point of the sheet is kept as parts of its width and height, seen by the person whose half it is.
 */
export type Side = 'near' | 'far';
export interface Point {
  x: number;
  y: number;
}
export interface Stroke {
  who: Side;
  points: Point[];
}

/** From a place in a half's own box on the screen (0–1 from its left and top) to a place on the sheet. */
export function onSheet(side: Side, x: number, y: number): Point {
  return side === 'near' ? { x, y } : { x: 1 - x, y: 1 - y };
}

/** Takes away the last thing this person wrote and leaves what the other wrote after it. */
export function undo(strokes: readonly Stroke[], who: Side): Stroke[] {
  const at = strokes.findLastIndex((s) => s.who === who);
  return at < 0 ? [...strokes] : strokes.toSpliced(at, 1);
}
