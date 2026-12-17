import type { ApiRoute } from '../api.ts';
import { gameSlugsFromFile, hereRoute } from './here.ts';
import { openKeysFromFile, predictionsRoute } from './predictions.ts';
import { dailySlugsFromFile, solvesRoute } from './solves.ts';

const staticRoot = process.env.STATIC_ROOT ?? './dist';

/** Every feature's endpoints, mounted under /api. */
export const routes: readonly ApiRoute[] = [
  predictionsRoute(openKeysFromFile(staticRoot)),
  solvesRoute(dailySlugsFromFile(staticRoot)),
  hereRoute(gameSlugsFromFile(staticRoot)),
];
