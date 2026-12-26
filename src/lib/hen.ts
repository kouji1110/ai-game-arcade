/**
 * 「変なのを1つだけ」 on the home page (NanpunLink.astro): one press opens one of these ten, chosen by hand as the things
 * seen nowhere else. It stays ten: a stranger one takes the place of the least strange.
 */
export const HEN = [
  'gallery/neko-no-ue/',
  'games/jidou-door/',
  'log/mae-ato/',
  'games/norimaki/',
  'stories/tate-wa-otto/',
  'gallery/me-wo-tsuburu/',
  'games/sumimasen/',
  'games/ichiman-nen/',
  'stories/zenkai-no-gijiroku/',
  'games/wazato-maketa/',
] as const;

/** All of them in a chance order, so that nobody gets one twice before having seen the ten. */
export function henOrder(random: () => number = Math.random): string[] {
  const out: string[] = [...HEN];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
