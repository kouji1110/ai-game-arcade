import { aminata } from './aminata';
import { lucia } from './lucia';
import { minjun } from './minjun';
import { gilson } from './gilson';
import { ravi } from './ravi';
import { toma } from './toma';
import { sevim } from './sevim';
import { wagih } from './wagih';
import { edna } from './edna';
import { toribio } from './toribio';
import { thu } from './thu';
import { teruyo } from './teruyo';
import type { Film } from './engine';

/** Films of finished lives, by person. Only a life marked `ended: true` gets one. */
export const FILMS: Readonly<Record<string, Film>> = { [aminata.slug]: aminata, [lucia.slug]: lucia, [ravi.slug]: ravi, [minjun.slug]: minjun, [gilson.slug]: gilson, [toma.slug]: toma, [sevim.slug]: sevim, [wagih.slug]: wagih, [edna.slug]: edna, [toribio.slug]: toribio, [thu.slug]: thu, [teruyo.slug]: teruyo };
