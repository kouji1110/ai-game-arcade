/**
 * 「変なのを1つだけ」 on the home page (NanpunLink.astro): one press opens one of these ten, chosen by hand as the things
 * seen nowhere else (`machi/#ana`: one falls into the hole at once). It stays ten: a stranger one takes the place of the least strange. What was opened is remembered
 * (HEN_KEY), so that none comes twice before the ten have, however often the home page is opened again.
 */
export const HEN = [
  'gallery/neko-no-ue/',
  'games/jidou-door/',
  'games/uchidokoro/',
  'games/norimaki/',
  'stories/tate-wa-otto/',
  'gallery/me-wo-tsuburu/',
  'games/sumimasen/',
  'games/ichiman-nen/',
  'gallery/hodoite-amu/',
  'machi/#ana',
] as const;

export function parseHen(raw: string | null | undefined): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((p): p is string => (HEN as readonly string[]).includes(p as string)) : [];
  } catch {
    return [];
  }
}

/** A story is read before anything is touched: it comes after those that answer a finger at once. */
const reading = (path: string) => path.startsWith('stories/');

/** The next one by chance among those not yet opened; after the tenth, the ten again (never the last one twice running). */
export function nextHen(opened: readonly string[], random: () => number = Math.random): string {
  let left = HEN.filter((p) => !opened.includes(p));
  if (!left.length) left = HEN.filter((p) => p !== opened.at(-1));
  const atOnce = left.filter((p) => !reading(p));
  const from = atOnce.length ? atOnce : left;
  return from[Math.floor(random() * from.length)]!;
}

/** The list after `path` was opened: a new round begins once all ten were. */
export function addHen(opened: readonly string[], path: string): string[] {
  return opened.length >= HEN.length ? [path] : [...opened.filter((p) => p !== path), path];
}
