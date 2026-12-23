/**
 * 動物の名前が、そのまま仕事になる。
 *  ふつうの動物: 名前の1字目を見つけると、名前ののこりに変える（かに は「か」を「に」に、うさぎ は「う」を「さぎ」に）。
 *  とくべつな7ひき: SPECIAL。
 */
const SPECIAL = {
  たぬき: { how: '「た」をぬく', map: { た: '' } },
  にわとり: { how: '「に」と「わ」をとる', map: { に: '', わ: '' } },
  ありくい: { how: '「あ」と「り」をくう', map: { あ: '', り: '' } },
  しまうま: { how: '「し」は「ま」、「う」も「ま」', map: { し: 'ま', う: 'ま' } },
  きつつき: { how: '「き」は「つ」、「つ」は「き」', map: { き: 'つ', つ: 'き' } },
  かえる: { how: 'ひっくりかえる', all: (s) => [...s].reverse().map((c, i) => [c, s.length - 1 - i]) },
  ぞう: { how: '字がふえる（増）', all: (s) => [...[...s].map((c, i) => [c, i]), [[...s].pop(), s.length - 1]] },
};
/** 図鑑のならび。 */
export const ANIMALS = ['たぬき', 'にわとり', 'ありくい', 'かえる', 'しまうま', 'きつつき', 'ぞう', 'かに', 'わに', 'うに', 'おに', 'うし', 'うま', 'くま', 'とら', 'さる', 'さい', 'しか', 'たこ', 'いか', 'かめ', 'さめ', 'りす', 'ねこ', 'いぬ', 'わし', 'はと', 'たか', 'つる', 'とかげ', 'いたち', 'きりん', 'こあら', 'らっこ', 'らくだ', 'うさぎ'];
export const MAX_LEN = 9;

export function how(name) {
  return SPECIAL[name]?.how ?? `「${name[0]}」を「${name.slice(1)}」にする`;
}

/** 1ぴき通ったあとの字。[字, 前の字の番号, 変わったか]。通っても何も起きないときは null。 */
export function pass(name, word) {
  const letters = [...word];
  const sp = SPECIAL[name];
  let out;
  if (sp?.all) out = sp.all(word).map(([c, from], i) => [c, from, i !== from]);
  else {
    const map = sp?.map ?? { [name[0]]: name.slice(1) };
    out = letters.flatMap((c, i) => (c in map ? [...map[c]].map((d) => [d, i, true]) : [[c, i, false]]));
  }
  const next = out.map((x) => x[0]).join('');
  if (next === word || !next || out.length > MAX_LEN) return null;
  return out;
}
export const after = (name, word) => pass(name, word)?.map((x) => x[0]).join('') ?? null;
/** 前のことばの中で、その動物が見ている字の番号。 */
export function touched(name, word) {
  const out = pass(name, word);
  if (!out) return [];
  if (SPECIAL[name]?.all) return name === 'ぞう' ? [[...word].length - 1] : [...word].map((_, i) => i);
  const kept = new Set(out.filter((x) => !x[2]).map((x) => x[1]));
  return [...word].map((_, i) => i).filter((i) => !kept.has(i));
}

/** いちばん少ない数で word を goal にする順番。なければ null。 */
export function solve(word, goal, hand, max = hand.length) {
  if (word === goal) return [];
  const seen = new Map([[word, 0]]);
  let front = [[word, []]];
  for (let d = 1; d <= max; d++) {
    const next = [];
    for (const [w, path] of front)
      for (const a of hand) {
        if (path.includes(a)) continue;
        const t = after(a, w);
        if (!t) continue;
        if (t === goal) return [...path, a];
        // 同じことばでも、のこっている動物がちがうことがあるので、使った顔ぶれごとに見る。
        const key = `${t}|${[...path, a].sort().join()}`;
        if (seen.has(key)) continue;
        seen.set(key, d);
        next.push([t, [...path, a]]);
      }
    front = next;
  }
  return null;
}

export function rng(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.codePointAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 問題をひとつ組む。答えの動物に、まぎらわしい動物を足して size ひきにする。
 * 足すのは、とちゅうのことばに手を出せる動物を先に。近道ができる動物は足さない。
 */
export function build([word, goal, answer, note], size) {
  const path = answer.split(' ');
  const rand = rng(`${word}${goal}`);
  const chain = [word];
  for (const a of path) chain.push(after(a, chain[chain.length - 1]));
  const busy = (a) => chain.slice(0, -1).filter((w) => after(a, w)).length;
  const rest = shuffle(ANIMALS.filter((a) => !path.includes(a)), rand).sort((a, b) => Math.min(2, busy(b)) - Math.min(2, busy(a)));
  const hand = [...path];
  for (const a of rest) {
    if (hand.length >= size) break;
    if ((solve(word, goal, [...hand, a], path.length)?.length ?? 0) < path.length) continue;
    hand.push(a);
  }
  return { word, goal, note, steps: path.length, answer: path, hand: shuffle(hand, rand) };
}

/** 日がわりの問題。DAILY を1日1問、順にまわす（ならびは変えず、足すときは末尾に）。 */
export const DAILY_FROM = '2026-12-23';
export function dailyIndex(ymd, count) {
  const n = Math.round((Date.parse(`${ymd}T00:00:00Z`) - Date.parse(`${DAILY_FROM}T00:00:00Z`)) / 86400e3);
  return ((n % count) + count) % count;
}

/** ひらがなだけにする（カタカナは直す）。ほかの字がまじっていたら ''。 */
export function hiragana(text) {
  const s = [...text.normalize('NFKC').replace(/\s/g, '')].map((c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 96) : c)).join('');
  return /^[ぁ-ゖー]{1,8}$/.test(s) ? s : '';
}
