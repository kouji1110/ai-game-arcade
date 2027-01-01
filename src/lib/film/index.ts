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
import { enebish } from './enebish';
import type { Film } from './engine';

/** Films of finished lives, by person. Only a life marked `ended: true` gets one. */
export const FILMS: Readonly<Record<string, Film>> = { [aminata.slug]: aminata, [lucia.slug]: lucia, [ravi.slug]: ravi, [minjun.slug]: minjun, [gilson.slug]: gilson, [toma.slug]: toma, [sevim.slug]: sevim, [wagih.slug]: wagih, [edna.slug]: edna, [toribio.slug]: toribio, [thu.slug]: thu, [teruyo.slug]: teruyo };
/** Films for somebody who has read the years: the way in stands after the last year of the life, and nowhere else (第678回). */
export const AFTER_FILMS: Readonly<Record<string, Film>> = { [enebish.slug]: enebish };
/** Every film there is, for the film's own page, the scripts and the tests. */
export const ALL_FILMS: Readonly<Record<string, Film>> = { ...FILMS, ...AFTER_FILMS };
