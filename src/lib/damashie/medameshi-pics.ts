/**
 * The pictures only 「目だめし」 has (hontou.ts). Sheet of 1000 × 750; see draw.ts. `real` above 0: what one seems to see is really there.
 * `k` proves it either way.
 */
import { mochi } from './mochi.ts';
import { baumu } from './baumu.ts';
import { kasa } from './kasa.ts';
import { sumi } from './sumi.ts';
import { tsuki } from './tsuki.ts';
import type { Draw } from './draw.ts';

export const MORE: Record<string, Draw> = { mochi, sumi, baumu, kasa, tsuki };
