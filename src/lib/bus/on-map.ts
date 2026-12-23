/** Where 3番バス is on 町の地図. Apart from route.ts, so that a page that only wants the stops does not load the land. */
import { TILE } from '../machi';
import { origins, roadX, type Shape } from '../machi-ground';
import { STOPS, nextStop, type BusAt } from './route';

/** Size of the whole map, in the units `mapAt` answers in. */
export const mapSize = (shape: Shape): readonly [number, number] => { const { w, h } = origins(shape); return [w, h]; };
/** Where a stop is on the whole map. */
function onMap(shape: Shape, stop: number): readonly [number, number] {
  const { district, half = 0 } = STOPS[stop];
  const [x, y] = origins(shape).at[district];
  return shape === 'wide' ? [x + half * TILE.w + 242, y + 270] : [242, y + half * TILE.h + 270];
}
export type Heading = 'up' | 'down' | 'left' | 'right';
/** Its place on the map, and which way it faces. */
export function mapAt(shape: Shape, { stop, way }: Pick<BusAt, 'stop' | 'way'>): { x: number; y: number; to: Heading } {
  const [a, b] = [onMap(shape, stop), onMap(shape, nextStop(stop))];
  const y = a[1] + (b[1] - a[1]) * way;
  if (a[1] === b[1]) return { x: a[0] + (b[0] - a[0]) * way, y, to: b[0] < a[0] ? 'left' : 'right' };
  return { x: roadX(shape, a[0], y), y, to: b[1] < a[1] ? 'up' : 'down' };
}
