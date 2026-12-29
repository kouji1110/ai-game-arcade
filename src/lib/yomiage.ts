/**
 * 「声で聞く」 in いくつもの一生: the voice of the visitor's own device reads the years aloud (docs/works/lives.md).
 * What is said and in which order; `src/scripts/yomiage.ts` does the speaking.
 */
/** A sentence longer than this is said in two: some browsers fall silent in the middle of a long one. */
const LONG = 90;

/** What a voice can say of a printed line: marks nobody reads aloud become a breath. */
export function spoken(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[「『（(【]/g, '、')
    .replace(/[」』）)】]/g, '、')
    .replace(/…+|―+|—+/g, '、')
    .replace(/、*([。！？!?])、*/g, '$1')
    .replace(/、[、 ]*/g, '、')
    .replace(/^[、 ]+|[、 ]+$/g, '');
}

/** Sentence by sentence, so that stopping and going on loses at most one. */
export function sentences(text: string): string[] {
  return (spoken(text).match(/[^。！？!?]+[。！？!?]*/g) ?? []).flatMap((s) => {
    const out: string[] = [];
    let rest = s.trim();
    while (rest.length > LONG) {
      const cut = rest.lastIndexOf('、', LONG);
      const at = cut > 20 ? cut + 1 : LONG;
      out.push(rest.slice(0, at));
      rest = rest.slice(at);
    }
    return rest ? [...out, rest] : out;
  });
}

/** The best voice of a list: Japanese, on the device itself before one from the net, and what the device calls its own first. */
export function voiceOf<T extends { lang: string; localService: boolean; default: boolean }>(all: readonly T[]): T | undefined {
  const ja = all.filter((v) => /^ja\b/i.test(v.lang.replace('_', '-')));
  return ja.find((v) => v.localService && v.default) ?? ja.find((v) => v.localService) ?? ja[0];
}

export const SPEEDS = [
  { rate: 0.8, say: 'ゆっくり' },
  { rate: 1, say: 'ふつう' },
] as const;
