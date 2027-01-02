/*
 * 文節で折る（`word-break: auto-phrase` を知らない Safari・Firefox のため）。このファイルは templates/phrase.js の写し。
 * 直すときは templates/phrase.js を直して、使っているゲームに写す（tests/game-phrase.test.ts が同じかを見る）。
 * 中身はサイトのページの src/lib/phrase-break.ts と同じ。CSS で `word-break: auto-phrase; --ph: 1;` の所の
 * 文にだけ、文節のあいだに `<wbr>` を入れて `keep-all` にする。あとから書かれた文も。textContent は変わらない。
 */
(() => {
  const KANA = /^[ぁ-ゖー]+$/;
  const KANJI = /^[一-龥々ヶ]+$/;
  const NOUN = /^[一-龥々ヶァ-ヴー]+$/;
  const DIGIT = /[0-9０-９%％]$/;
  /* 行のはじめに来てはいけないもの */
  const CLOSES = /^[、。，．！？!?」』）〉》】・…〜ー～:：,.)\]]+$/;
  const OPENS = /[「『（〈《【([]$/;
  const SMALL = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ々]/;
  /* かなだけで、前の語につづくもの */
  const TAIL = new Set(
    ('は が を に で と も の へ や か ね よ わ ぞ な ば て た だ ん う し せ さ れ る い く け き み り っ ず ぬ ' +
      'です ます でし まし でした ました ません ない なく なけれ なら たら ても でも から まで より しか だけ など ほど ずつ ながら ので のに って という ' +
      'して した する すれ され させ しま しまう しまい せる れる られる られ いる いた いて います ある あり あっ あり なる なり なっ くる きた いく いき いっ ' +
      'たい たく ください くださ さい もう まい そう よう ごと たち さん ちゃん くん かも こと もの ところ ため まま あと とき ころ ぶり み め さ げ').split(' '),
  );
  /* 文節の終わりになる助詞。このあとは、かなの語から始まってよい */
  const PARTICLE = new Set('は が を に で と も の へ や から まで より しか だけ など ので のに って という'.split(' '));

  function joinPhrases(words) {
    const out = [];
    let last = '';
    for (const word of words) {
      const before = out[out.length - 1];
      const joins =
        before !== undefined &&
        !/\s$/.test(before) &&
        (CLOSES.test(word) ||
          /^\s+$/.test(word) ||
          OPENS.test(before) ||
          /* はじめの1字のかなは、助詞ではなく語のはじまり（「も｜どりました」） */
          (out.length === 1 && /^[ぁ-ゖ]$/.test(before) && KANA.test(word)) ||
          /^[おご約第]$/.test(last) ||
          (DIGIT.test(last) && !OPENS.test(word)) ||
          (KANA.test(word) && !CLOSES.test(last) && (TAIL.has(word) || !PARTICLE.has(last))) ||
          (NOUN.test(word) && NOUN.test(last) && (before.length + word.length <= 7 || (KANJI.test(word) && word.length === 1))));
      if (joins) out[out.length - 1] = before + word;
      else out.push(word);
      last = word;
    }
    return out;
  }

  let segmenter;
  function phrasesOf(text) {
    segmenter = segmenter || new Intl.Segmenter('ja', { granularity: 'word' });
    return joinPhrases(Array.from(segmenter.segment(text), (s) => s.segment));
  }

  /* 1行（room 字）より長い文節は、そのままだと行がいっぱいの所で切れて1字だけ残る。まんなかに近い語の切れ目で分ける */
  function fitPhrase(part, room) {
    if (part.length <= room || room < 3) return [part];
    segmenter = segmenter || new Intl.Segmenter('ja', { granularity: 'word' });
    let at = 0;
    let best = 0;
    for (const { segment } of segmenter.segment(part)) {
      const fits = at >= 2 && part.length - at >= 2 && !CLOSES.test(segment) && !OPENS.test(part.slice(0, at)) && !SMALL.test(segment);
      if (fits && (!best || Math.abs(at - part.length / 2) < Math.abs(best - part.length / 2))) best = at;
      at += segment.length;
    }
    return best ? [...fitPhrase(part.slice(0, best), room), ...fitPhrase(part.slice(best), room)] : [part];
  }
  /* その文の入っている列に、1行で何字入るか。見えていないあいだは99 */
  function roomOf(box, css) {
    if (css.writingMode !== 'horizontal-tb') return 99;
    let e = box;
    while (e && /^(inline|contents)$/.test(getComputedStyle(e).display)) e = e.parentElement;
    if (!e || !e.clientWidth) return 99;
    const k = getComputedStyle(e);
    const wide = k.display.startsWith('inline') && e.parentElement && e.parentElement.clientWidth ? e.parentElement.clientWidth : e.clientWidth;
    return Math.floor((wide - parseFloat(k.paddingLeft) - parseFloat(k.paddingRight)) / (parseFloat(css.fontSize) + (parseFloat(css.letterSpacing) || 0)));
  }

  const JAPANESE = /[ぁ-ゖァ-ヴ一-龥]/;
  function breakPhrases(root) {
    const done = new WeakMap();
    const split = (node) => {
      const box = node.parentElement;
      if (!box || node.data.length < 5 || done.get(node) === node.data || !JAPANESE.test(node.data)) return;
      if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|CANVAS)$/.test(box.tagName) || box.closest('svg')) return;
      const css = getComputedStyle(box);
      /* `<wbr>` は、折ってはいけない所（nowrap）でも折ってしまう */
      if (css.getPropertyValue('--ph').trim() !== '1' || css.whiteSpace.includes('nowrap') || css.getPropertyValue('text-wrap-mode') === 'nowrap') return;
      const room = roomOf(box, css);
      const parts = phrasesOf(node.data).flatMap((part) => fitPhrase(part, room));
      done.set(node, node.data);
      box.style.wordBreak = 'keep-all';
      box.style.overflowWrap = 'anywhere';
      if (parts.length < 2) return;
      const pieces = document.createDocumentFragment();
      parts.forEach((part, i) => {
        if (i) pieces.append(document.createElement('wbr'));
        const text = document.createTextNode(part);
        done.set(text, part);
        pieces.append(text);
      });
      /* flex や grid では要素が1つずつ別のマスになるので、まとめて1つにする。
         名前を span にしないのは、ゲームの CSS の「span」の指定が当たらないように */
      if (/flex|grid/.test(css.display)) {
        const line = document.createElement('ph-line');
        line.append(pieces);
        node.replaceWith(line);
      } else node.replaceWith(pieces);
    };
    const walk = (from) => {
      if (from instanceof Text) return split(from);
      const all = [];
      const walker = document.createTreeWalker(from, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) all.push(walker.currentNode);
      for (const node of all) split(node);
    };
    walk(root);
    new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'characterData') split(r.target);
        else for (const node of r.addedNodes) if (node.isConnected) walk(node);
      }
    }).observe(root, { childList: true, characterData: true, subtree: true });
  }

  globalThis.gamePhrase = { joinPhrases, phrasesOf, fitPhrase };
  if (typeof document === 'undefined' || !('Segmenter' in Intl) || CSS.supports('word-break', 'auto-phrase')) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => breakPhrases(document.body));
  else breakPhrases(document.body);
})();
