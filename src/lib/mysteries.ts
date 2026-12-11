interface MysteryLike {
  id: string;
  data: { title: string; publishedAt: Date; draft: boolean };
}

interface HandoutLike {
  /** "<mystery slug>/<part>" */
  id: string;
  data: { kind: 'character' | 'gm'; order: number; name: string };
}

/** Non-draft mysteries, newest first; ties broken by title. Returns a new array. */
export function publishedMysteries<T extends MysteryLike>(entries: readonly T[]): T[] {
  return entries
    .filter((m) => !m.data.draft)
    .toSorted(
      (a, b) =>
        b.data.publishedAt.getTime() - a.data.publishedAt.getTime() ||
        a.data.title.localeCompare(b.data.title, 'ja'),
    );
}

/** Splits a handout id "<slug>/<part>" into its parts. */
export function splitHandoutId(id: string): { mystery: string; part: string } {
  const i = id.indexOf('/');
  if (i <= 0 || i === id.length - 1 || id.indexOf('/', i + 1) !== -1) {
    throw new Error(`Handout id must be "<mystery>/<part>": ${id}`);
  }
  return { mystery: id.slice(0, i), part: id.slice(i + 1) };
}

/** Handouts of one mystery: characters by `order` (then name), the GM guide last. */
export function handoutsOf<T extends HandoutLike>(slug: string, entries: readonly T[]): T[] {
  return entries
    .filter((h) => splitHandoutId(h.id).mystery === slug)
    .toSorted(
      (a, b) =>
        Number(a.data.kind === 'gm') - Number(b.data.kind === 'gm') ||
        a.data.order - b.data.order ||
        a.data.name.localeCompare(b.data.name, 'ja'),
    );
}

/** Short format label for lists, e.g. 「4人＋進行役・約2時間」 or 「3人・進行役なし・約1時間」. */
export function mysteryFormat(data: { players: number; playTime: string; gameMaster: boolean }): string {
  return `${data.players}人${data.gameMaster ? '＋進行役' : '・進行役なし'}・${data.playTime}`;
}
