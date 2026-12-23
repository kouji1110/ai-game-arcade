/**
 * 動物の名前が、そのまま仕事になる。
 *  「が」の入った動物: 名前がそのまま文（たがめ は「た」が「め」に、うみがめ は「うみ」が「め」に）。オーナーの案（2026-12-23）。
 *  ふつうの動物: 「が」をはぶいた名前。1字目を見つけると、名前ののこりに変える（かに は「か」を「に」に、うさぎ は「う」を「さぎ」に）。
 *  とくべつな動物: SPECIAL。map（字ごと）、each（字とその番号から）、all（ことば全体）のどれか。tag は、名前の下に出す読みかた
 *  （こどもが、見ただけで分かるように、漢字を使わない。することが2つなら、2行に分ける）。
 */
const SMALL = 'ぁぃぅぇぉっゃゅょゎ';
const LARGE = 'あいうえおつやゆよわ';
const SPECIAL = {
  たぬき: { tag: 'たを ぬく', how: '「た」をぬく', map: { た: '' } },
  にわとり: { tag: 'に・わ とる', how: '「に」と「わ」をとる', map: { に: '', わ: '' } },
  ありくい: { tag: 'あ・り くう', how: '「あ」と「り」をくう', map: { あ: '', り: '' } },
  しまうま: { tag: 'し→ま\nう→ま', how: '「し」が「ま」、「う」も「ま」になる', map: { し: 'ま', う: 'ま' } },
  きつつき: { tag: 'き⇄つ', how: '「き」は「つ」、「つ」は「き」', map: { き: 'つ', つ: 'き' } },
  かえる: { tag: 'さかさま', how: 'ことばが、ひっくりかえる', all: (s) => [...s].reverse().map((c, i) => [c, s.length - 1 - i]) },
  ぞう: { tag: 'さいごが\n2つに', how: 'さいごの字が、1つふえる', all: (s) => [...[...s].map((c, i) => [c, i]), [[...s].pop(), s.length - 1]] },
  まむし: { tag: 'まを むし', how: '「ま」をむしする', map: { ま: '' } },
  おおかみ: { tag: 'っ→つ', how: '「っ」「ゃ」など、小さい字が大きくなる', each: (c) => LARGE[SMALL.indexOf(c)] ?? c },
  てん: { tag: '゛をつける', how: 'はじめの字に、点（゛）をつける', each: (c, i) => (!i && /[か-とは-ほ]/.test(c) ? dots(c, '\u3099') : c) },
  てんとうむし: { tag: 'てんをむし', how: '点（゛や゜）などを、むしする', each: (c) => c.normalize('NFD')[0] },
};
/** 字に点をつける。つけられない字は、そのまま。 */
const dots = (c, mark) => {
  const d = (c + mark).normalize('NFC');
  return d.length === 1 ? d : c;
};
/**
 * 来た順の顔ぶれ（はじめの36ぴき、つぎの6ぴき、「が」の6ぴき）。問題の候補には、答えに出る動物と、それより前に来た動物だけを使う。
 * 新しい動物は、いつも新しい組にして末尾に足す。そうすれば、出した問題の候補は変わらない。
 */
export const GROUPS = [
  ['たぬき', 'にわとり', 'ありくい', 'かえる', 'しまうま', 'きつつき', 'ぞう', 'かに', 'わに', 'うに', 'おに', 'うし', 'うま', 'くま', 'とら', 'さる', 'さい', 'しか', 'たこ', 'いか', 'かめ', 'さめ', 'りす', 'ねこ', 'いぬ', 'わし', 'はと', 'たか', 'つる', 'とかげ', 'いたち', 'きりん', 'こあら', 'らっこ', 'らくだ', 'うさぎ'],
  ['まむし', 'みみず', 'あひる', 'おおかみ', 'てん', 'てんとうむし'],
  ['たがめ', 'まがも', 'くわがた', 'さわがに', 'うみがめ', 'こがら'],
];
/** 図鑑のならび。 */
export const ANIMALS = GROUPS.flat();
export const MAX_LEN = 9;

/** 「うみ・が・め」を ['うみ', 'め'] に。「が」のない名前は、1字目で切る。とくべつな動物は null。 */
export function cut(name) {
  if (SPECIAL[name]) return null;
  const at = name.indexOf('が');
  return at > 0 ? [name.slice(0, at), name.slice(at + 1)] : [name[0], name.slice(1)];
}
export function how(name) {
  const [from, to] = cut(name) ?? [];
  return SPECIAL[name]?.how ?? `「${from}」が「${to}」になる`;
}
/** 名前の下に、いつも出す読みかた。しか は「し→か」、たぬき は「たを ぬく」。 */
export const tag = (name) => SPECIAL[name]?.tag ?? cut(name).join('→');
/** 通ったあとに言うこと。名前と同じ形の文にする。 */
export const why = (name) => (SPECIAL[name] ? `${SPECIAL[name].how}。` : `「${cut(name)[0]}」が「${cut(name)[1]}」に。`);
/** その動物がさがす字。ことば全体を見る動物は []。 */
export const seeks = (name) => (SPECIAL[name] ? Object.keys(SPECIAL[name].map ?? {}) : [cut(name)[0]]);

/** 1ぴき通ったあとの字。[字, 前の字の番号, 変わったか]。通っても何も起きないときは null。 */
export function pass(name, word) {
  const letters = [...word];
  const sp = SPECIAL[name];
  let out;
  if (sp?.all) out = sp.all(word).map(([c, from], i) => [c, from, i !== from]);
  else if (sp?.each) out = letters.flatMap((c, i) => [...sp.each(c, i)].map((d) => [d, i, d !== c]));
  else if (sp) out = letters.flatMap((c, i) => (c in sp.map ? [...sp.map[c]].map((d) => [d, i, true]) : [[c, i, false]]));
  else {
    const [from, to] = cut(name);
    out = [];
    for (let i = 0; i < letters.length; i++) {
      if (word.startsWith(from, i)) {
        out.push(...[...to].map((d, k) => [d, i + Math.min(k, from.length - 1), true]));
        i += from.length - 1;
      } else out.push([letters[i], i, false]);
    }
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
export function build([word, goal, answer, note], size, only) {
  const path = answer.split(' ');
  const rand = rng(`${word}${goal}`);
  const chain = [word];
  for (const a of path) chain.push(after(a, chain[chain.length - 1]));
  const busy = (a) => chain.slice(0, -1).filter((w) => after(a, w)).length;
  // only: はじめの章は、「が」の動物だけで出す
  const pool = only ?? GROUPS.slice(0, 1 + Math.max(...path.map((a) => GROUPS.findIndex((g) => g.includes(a))))).flat();
  const rest = shuffle(pool.filter((a) => !path.includes(a)), rand).sort((a, b) => Math.min(2, busy(b)) - Math.min(2, busy(a)));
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
