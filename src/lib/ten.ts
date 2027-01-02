/**
 * まずこの10本: the games that hang large in front on /games/, in this order; all the others are one press away (weekly review of
 * 2027-01-01: whoever comes finds 97 of the same size and none that is chosen). By hand: what strangers named by themselves as good,
 * kinds and lengths mixed. It stays ten: one comes in only when one goes out. None of the daily ones, they have a wall of their own.
 */
export const TEN = ['uchidokoro', 'kaiyaku', 'oriru-eki', 'oyayubi', 'hiza-neko', 'makura-nage', 'juubyou-damatte', 'otta-dake', 'muzai-no-houga', 'tamago-mago'] as const;

/**
 * Behind the ten, newest first would bury what is good under what is new. These come first there: both of two strangers, or the one
 * who tried it, gave it 8 or more without being told anything (docs/works/games.md, 「試した人の点」). Those at 5 or below come last.
 */
export const GOOD = ['super-sniper', 'kabe-don', 'kami-no-kaze', 'pinto-ga-au-to', 'mou-nai-mise', 'hatsuyume', 'moto-wa'] as const;
export const LAST = ['zenbu-ka', 'shikisha-kame'] as const;
/** The games behind the ten, in the order in which they hang. */
export function behind<T extends { id: string }>(games: readonly T[]): T[] {
  const rank = (id: string) => {
    const good = (GOOD as readonly string[]).indexOf(id);
    if (good >= 0) return good;
    return (LAST as readonly string[]).includes(id) ? GOOD.length + 1 : GOOD.length;
  };
  return [...games].sort((a, b) => rank(a.id) - rank(b.id));
}
