import type { ApiRoute } from '../api.ts';
import { openKeysFromFile, predictionsRoute } from './predictions.ts';

const staticRoot = process.env.STATIC_ROOT ?? './dist';

/** Every feature's endpoints, mounted under /api. */
export const routes: readonly ApiRoute[] = [predictionsRoute(openKeysFromFile(staticRoot))];
