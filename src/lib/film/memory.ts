/** What a film page remembers in the browser: whether the sound is off, whether the films are shown as painted (not printed), and where each film was left. */
export { FILM_KEY } from '../storage-keys';

export interface FilmMemory {
  muted: boolean;
  plain: boolean;
  at: Record<string, number>;
}

export function parseFilmMemory(raw: string | null): FilmMemory {
  try {
    const m = JSON.parse(raw ?? '{}') as Partial<FilmMemory> | null;
    const at = Object.entries(m?.at ?? {}).filter(([, t]) => typeof t === 'number' && Number.isFinite(t) && t > 0);
    return { muted: m?.muted === true, plain: m?.plain === true, at: Object.fromEntries(at) };
  } catch {
    return { muted: false, plain: false, at: {} };
  }
}

/** Where to go on from: a little before the stop, or the start when hardly begun or nearly over. */
export function filmPlace(t: number, length: number): number {
  return t < 8 || t > length - 8 ? 0 : Math.round((t - 2) * 10) / 10;
}
