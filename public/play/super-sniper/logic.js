/* スーパーにスナイパー: 言葉のしくみ。絵は e-*.js、画面は game.js */

/** 小さい字も1字。開いている字はそのまま、ほかは空き（null） */
export const shape = (word, open) => [...word].map((c) => (open.includes(c) ? c : null));
export const mask = (word, open) => shape(word, open).map((c) => c ?? '○').join('');
export const hidden = (word, open) => [...word].filter((c) => !open.includes(c));

/** 絵ごとに決まったならび。答えの字がとなりどうしにならないよう、まぜる */
export function tray(scene) {
  const all = [...scene.words, scene.last].flatMap((w) => hidden(w.word, scene.open));
  let s = scene.id.length * 7919 + all.length;
  for (let i = all.length - 1; i > 0; i -= 1) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((s / 2147483648) * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

/**
 * 書いた言葉を見る。同じ形のカードなら、どれに書いてもよい。
 * ok = 絵の中にいた（id）／ again = もう見つけた（字は消えないので、また書ける）／ early = さいごの1語を先に言った／ said = いないけれど、ひとこと返す／ no
 */
export function judge(scene, found, text) {
  const hit = scene.words.find((w) => w.word === text && !found.includes(w.id));
  if (hit) return { kind: 'ok', id: hit.id };
  if (scene.words.some((w) => w.word === text)) return { kind: 'again', say: `「${text}」は、もう見つけました。` };
  if (text === scene.last.word) return found.length === scene.words.length ? { kind: 'ok', id: scene.last.id } : { kind: 'early', say: scene.last.early };
  if (Object.hasOwn(scene.said, text)) return { kind: 'said', say: scene.said[text] };
  return { kind: 'no', say: `「${text}」は、この絵にいません。` };
}
