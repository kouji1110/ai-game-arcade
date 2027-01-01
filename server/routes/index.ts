import type { ApiRoute } from '../api.ts';
import { ateteRoute } from './atete.ts';
import { countsRoute } from './counts.ts';
import { gameSlugsFromFile, hereRoute } from './here.ts';
import { kaneRoute } from './kane.ts';
import { kumaRoute } from './kuma.ts';
import { notesRoute } from './notes.ts';
import { openKeysFromFile, predictionsRoute } from './predictions.ts';
import { shinbunRoute } from './shinbun.ts';
import { dailySlugsFromFile, solvesRoute } from './solves.ts';
import { timeRoute } from './time.ts';

const staticRoot = process.env.STATIC_ROOT ?? './dist';

/** Notes may be left on /log/ and on any game's page. */
function notePages(games: () => ReadonlySet<string>): () => ReadonlySet<string> {
  let cached: ReadonlySet<string> | undefined;
  return () => (cached ??= new Set(['log', ...games()]));
}

/** Every feature's endpoints, mounted under /api. */
export const routes: readonly ApiRoute[] = [
  predictionsRoute(openKeysFromFile(staticRoot)),
  solvesRoute(dailySlugsFromFile(staticRoot)),
  hereRoute(gameSlugsFromFile(staticRoot)),
  ateteRoute(),
  countsRoute(),
  kaneRoute(),
  shinbunRoute(),
  kumaRoute(),
  timeRoute(),
  notesRoute(notePages(gameSlugsFromFile(staticRoot))),
];
