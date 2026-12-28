/**
 * Lines that turn between phrases, for browsers without `word-break: auto-phrase` (Safari, Firefox).
 * Every rule with `auto-phrase` also sets `--ph: 1` (tests/phrase-break.test.ts). Where that holds, the text gets
 * `<wbr>` between its phrases and `keep-all`, so a heading does not turn inside 「見つか｜る」.
 * What a script writes later is taken care of too. `<wbr>` adds no letters: textContent stays as it was.
 */
const KANA = /^[ぁ-ゖー]+$/;
const KANJI = /^[一-龥々ヶ]+$/;
const NOUN = /^[一-龥々ヶァ-ヴー]+$/;
const DIGIT = /[0-9０-９%％]$/;
/** Never at the head of a line. */
const CLOSES = /^[、。，．！？!?」』）〉》】・…〜ー～:：,.)\]]+$/;
const OPENS = /[「『（〈《【([]$/;
/** Never at the head of a line either. */
const SMALL = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ々]/;
/** Words in kana that only go on with what stands before them. */
const TAIL = new Set(
  ('は が を に で と も の へ や か ね よ わ ぞ な ば て た だ ん う し せ さ れ る い く け き み り っ ず ぬ ' +
    'です ます でし まし でした ました ません ない なく なけれ なら たら ても でも から まで より しか だけ など ほど ずつ ながら ので のに って という ' +
    'して した する すれ され させ せる れる られる られ いる いた いて います ある あり あっ あり なる なり なっ くる きた いく いき いっ ' +
    'たい たく ください くださ さい もう まい そう よう ごと たち さん ちゃん くん かも こと もの ところ ため まま あと とき ころ ぶり み め さ げ').split(' '),
);
/** Particles that end a phrase, so that a word in kana may begin after them. */
const PARTICLE = new Set('は が を に で と も の へ や から まで より しか だけ など ので のに って という'.split(' '));

/** The words of a text (Intl.Segmenter) put together to the pieces that stay on one line. */
export function joinPhrases(words: readonly string[]): string[] {
  const out: string[] = [];
  let last = '';
  for (const word of words) {
    const before = out.at(-1);
    const joins =
      before !== undefined &&
      !/\s$/.test(before) &&
      (CLOSES.test(word) ||
        /^\s+$/.test(word) ||
        OPENS.test(before) ||
        // One letter of kana at the head is the beginning of a word (「も｜どりました」), not a particle.
        (out.length === 1 && /^[ぁ-ゖ]$/.test(before) && KANA.test(word)) ||
        /^[おご約第]$/.test(last) ||
        (DIGIT.test(last) && !OPENS.test(word)) ||
        // A word in kana: an ending, or the rest of a verb whose head is in kanji.
        (KANA.test(word) && !CLOSES.test(last) && (TAIL.has(word) || !PARTICLE.has(last))) ||
        // Two nouns in a row are one name, up to a length.
        (NOUN.test(word) && NOUN.test(last) && (before.length + word.length <= 7 || (KANJI.test(word) && word.length === 1))));
    if (joins) out[out.length - 1] = before + word;
    else out.push(word);
    last = word;
  }
  return out;
}

let segmenter: Intl.Segmenter | undefined;
export function phrasesOf(text: string): string[] {
  segmenter ??= new Intl.Segmenter('ja', { granularity: 'word' });
  return joinPhrases([...segmenter.segment(text)].map((s) => s.segment));
}

/**
 * A phrase longer than the line (`room` letters) would be cut by the browser wherever the line is full, and leave one
 * letter alone on the next. Cut it at a word nearest the middle instead; words that cannot be cut stay whole.
 */
export function fitPhrase(part: string, room: number): string[] {
  if (part.length <= room || room < 3) return [part];
  segmenter ??= new Intl.Segmenter('ja', { granularity: 'word' });
  let at = 0;
  let best = 0;
  for (const { segment } of segmenter.segment(part)) {
    const fits = at >= 2 && part.length - at >= 2 && !CLOSES.test(segment) && !OPENS.test(part.slice(0, at)) && !SMALL.test(segment);
    if (fits && (!best || Math.abs(at - part.length / 2) < Math.abs(best - part.length / 2))) best = at;
    at += segment.length;
  }
  return best ? [...fitPhrase(part.slice(0, best), room), ...fitPhrase(part.slice(best), room)] : [part];
}

/** How many letters stand in one line of the column this text is in; 99 while it is not shown. */
function roomOf(box: Element, css: CSSStyleDeclaration): number {
  if (css.writingMode !== 'horizontal-tb') return 99;
  let e: Element | null = box;
  while (e && /^(inline|contents)$/.test(getComputedStyle(e).display)) e = e.parentElement;
  if (!e?.clientWidth) return 99;
  const k = getComputedStyle(e);
  // A box as wide as its words says nothing of the column: ask the one around it.
  const wide = k.display.startsWith('inline') && e.parentElement?.clientWidth ? e.parentElement.clientWidth : e.clientWidth;
  return Math.floor((wide - parseFloat(k.paddingLeft) - parseFloat(k.paddingRight)) / (parseFloat(css.fontSize) + (parseFloat(css.letterSpacing) || 0)));
}

const JAPANESE = /[ぁ-ゖァ-ヴ一-龥]/;
/** Splits what is on the page now and what comes later, until `signal`. */
export function breakPhrases(root: HTMLElement, signal: AbortSignal): void {
  const done = new WeakMap<Text, string>();
  const split = (node: Text) => {
    const box = node.parentElement;
    if (!box || node.data.length < 5 || done.get(node) === node.data || !JAPANESE.test(node.data)) return;
    if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|CANVAS)$/.test(box.tagName) || box.closest('svg')) return;
    const css = getComputedStyle(box);
    // A `<wbr>` turns the line even where nothing may (nowrap).
    if (css.getPropertyValue('--ph').trim() !== '1' || css.whiteSpace.includes('nowrap') || css.getPropertyValue('text-wrap-mode') === 'nowrap') return;
    const room = roomOf(box, css);
    const parts = phrasesOf(node.data).flatMap((part) => fitPhrase(part, room));
    done.set(node, node.data);
    box.style.wordBreak = 'keep-all';
    box.style.overflowWrap = 'anywhere';
    if (parts.length < 2) return;
    const pieces = document.createDocumentFragment();
    for (const [i, part] of parts.entries()) {
      if (i) pieces.append(document.createElement('wbr'));
      const text = document.createTextNode(part);
      done.set(text, part);
      pieces.append(text);
    }
    // In a flex or grid box every element is a cell of its own, so there the pieces share one.
    if (/flex|grid/.test(css.display)) {
      const line = document.createElement('span');
      line.append(pieces);
      node.replaceWith(line);
    } else node.replaceWith(pieces);
  };
  const walk = (from: Node) => {
    if (from instanceof Text) return split(from);
    const all: Text[] = [];
    const walker = document.createTreeWalker(from, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) all.push(walker.currentNode as Text);
    for (const node of all) split(node);
  };
  walk(root);
  const watch = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') split(r.target as Text);
      else for (const node of r.addedNodes) if (node.isConnected) walk(node);
    }
  });
  watch.observe(root, { childList: true, characterData: true, subtree: true });
  signal.addEventListener('abort', () => watch.disconnect());
}
