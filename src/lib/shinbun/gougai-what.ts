/** What may stand on the front of a 号外 (gougai.ts). By itself, because every game page asks for it and needs none of the articles. */
export const MAX_WHAT = 20;

/** One line without what could end the quotation or lead somewhere; undefined: it cannot be printed. */
export function cleanWhat(raw: string): string | undefined {
  const s = raw
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, '')
    .replace(/「/g, '『')
    .replace(/」/g, '』')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[。.]+$/, '');
  if (!s || [...s].length > MAX_WHAT || /https?:|www\.|:\/\/|\.(?:com|net|jp|org)\b/i.test(s)) return undefined;
  return s;
}

/** The record of a game as a headline: with the name of the game when both have room, else the first thing the record says. */
export function whatOfRecord(title: string, label: string): string | undefined {
  const said = label.split(/[・（]/)[0].replace(/^さいこう\s*/, '').trim();
  if (!said) return undefined;
  return cleanWhat(`${title}で${said}`) ?? cleanWhat(said);
}
/** The part behind `#` that brings such a line to the reporter, who then asks the rest. */
export const askHash = (what: string): string => `#${new URLSearchParams({ q: what })}`;
export const fromAsk = (hash: string): string | undefined => cleanWhat(new URLSearchParams(hash.replace(/^#/, '')).get('q') ?? '');
