/*
 * できあがった文字絵が、動きだす。それと、できた絵の読みかた（どこが、お手本とどうちがうか）。
 * part(i, t): i 番めの字の動き。bird(i, t): からすの動き。cues: { at 秒, k, … }
 */
const { sin, max, min, PI } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
/** 0 → 1 → 0 の、山。 */
const hill = (t, from, to) => (t <= from || t >= to ? 0 : sin(((t - from) / (to - from)) * PI));
const step = (t, from, to) => {
  const u = clamp((t - from) / (to - from));
  return u * u * (3 - 2 * u);
};
const back = (t, from, to) => {
  const u = clamp((t - from) / (to - from)) - 1;
  return 1 + 2.7 * u * u * u + 1.7 * u * u;
};

export const ALIVE = {
  // くしゃみをする
  kao: {
    sec: 4.6,
    cues: [{ at: 0.5, k: 'say', text: 'は…' }, { at: 1.05, k: 'say', text: 'はっ…' }, { at: 1.75, k: 'say', text: 'へっくしょん！', big: true }, { at: 1.75, k: 'blow', x: 150, y: 60 }],
    part(i, t) {
      const hold = step(t, 0.4, 1.6) - step(t, 1.62, 1.75);
      const boom = hill(t, 1.72, 2.6);
      const look = sin(t * 2.4) * step(t, 2.8, 3.2) * 3;
      if (i === 0 || i === 2) return { dy: hold * 14 - boom * 4 + hill(t, 3.1, 3.5) * 8, rot: (i ? 1 : -1) * (boom * 0.34 - hold * 0.16) };
      if (i === 1 || i === 3) return { sy: 1 - hold * 0.35 - boom * 0.72 - hill(t, 3.3, 3.55) * 0.78, dy: boom * 3, dx: look };
      if (i === 4) return { sy: 1 - hold * 0.14 - boom * 0.24, dy: hold * 6 + boom * 9 };
      // 口: すぼめて、下へ大きくあく
      if (i === 5) return { sx: 1 - hold * 0.42 + boom * 0.1, sy: 1 + boom * 1.1, dy: -boom * 15 };
      return { sy: 1 + boom * 0.05, dy: -boom * 8 };
    },
    bird: (i, t) => (t > 1.78 ? { flap: 1 - step(t, 3.5, 4), dx: hill(t, 1.78, 4) * (70 + i * 34), dy: hill(t, 1.78, 4) * (52 - i * 30) } : {}),
    shake: (t) => hill(t, 1.72, 2.2),
  },
  // かみながら、めえ
  hitsuji: {
    sec: 4.2,
    cues: [{ at: 1, k: 'say', text: 'めえ' }, { at: 2.3, k: 'say', text: 'あけまして、めえでとう', big: true }],
    part(i, t) {
      const nod = sin(t * 3) * 0.05;
      if (i === 0) return { rot: nod, dy: sin(t * 6) * 1.6 };
      if (i === 1) return { rot: nod * 1.6, dy: Math.abs(sin(t * 6)) * 8, sy: 1 + sin(t * 12) * 0.06 };
      return { dx: sin(t * 7) * 9, sx: 1 + sin(t * 7) * 0.15, dy: sin(t * 14) * 2 };
    },
    bird: (i, t) => ({ dy: Math.abs(sin(t * 6)) * 3, flap: hill(t, 1.7 + i * 0.05, 2) }),
    shake: () => 0,
  },
  // 泳いで、潮をふく
  kujira: {
    sec: 4.6,
    cues: [{ at: 0.9, k: 'say', text: 'ざぶん' }, { at: 1.9, k: 'say', text: 'ぷしゅーっ', big: true }, { at: 1.9, k: 'spout', x: 104, y: 206 }],
    part(i, t) {
      const swim = sin(t * 2.2) * step(t, 0.2, 0.8);
      const d = { dx: -swim * 9, dy: sin(t * 2.2 + 1) * 6 };
      if (i === 0) return { ...d, rot: sin(t * 4.4) * 0.3, sy: 1 + sin(t * 4.4) * 0.1 };
      if (i === 1) return { ...d, rot: swim * 0.035 };
      const up = back(t, 1.85, 2.3) - step(t, 3.6, 4.1);
      return { ...d, sy: 1 + up * 0.32, dy: d.dy + up * 18, sx: 1 + hill(t, 1.85, 2.5) * 0.2 };
    },
    bird: (i, t) => ({ dx: -sin(t * 2.2) * 9, dy: sin(t * 2.2 + 1) * 6, flap: hill(t, 1.9, 2.5) }),
    shake: (t) => hill(t, 1.88, 2.3) * 0.6,
  },
  // のびる
  tsukushi: {
    sec: 4,
    cues: [{ at: 0.9, k: 'sprout' }, { at: 1.05, k: 'say', text: 'にょきっ', big: true }],
    part(i, t) {
      const g = t < 0.9 ? 1 - step(t, 0.2, 0.7) * 0.42 : 0.58 + back(t, 0.9, 1.35) * 0.5;
      const sway = sin(t * 3.1) * 0.05 * step(t, 1.2, 1.8);
      const foot = [-20, 266, 147, 110][i + 1]; // その字のまんなかの高さ
      return { sy: g, sx: 2 - g, dy: foot * (g - 1), dx: -sway * foot, rot: sway };
    },
    bird: () => ({}),
    shake: (t) => hill(t, 0.9, 1.2) * 0.5,
  },
  // がおー、のつもり
  shishi: {
    sec: 4.4,
    cues: [{ at: 0.9, k: 'say', text: 'がおー！', big: true }, { at: 2.7, k: 'say', text: '…にゃ' }],
    part(i, t) {
      const roar = hill(t, 0.85, 2.2);
      const shy = step(t, 2.6, 2.9);
      if (i < 2) return { rot: (i ? -1 : 1) * (roar * 0.2 - shy * 0.32) + hill((t * 1.3) % 1.7, 0, 0.18) * 0.12, dy: roar * 8 - shy * 6 };
      if (i < 4) return { sy: 1 + roar * 0.15 - shy * 0.55, sx: 1 + roar * 0.1 };
      return { dy: -roar * 10, sy: 1 + roar * 0.5, dx: (i === 4 ? -1 : 1) * roar * 5 };
    },
    bird: () => ({}),
    shake: (t) => hill(t, 0.85, 1.8) * 0.7,
  },
};

/* ---- できた絵の、読みかた ---- */
/** [つなぐ形, 名前の前に付く形]。ちがいの種類は logic.js の oddities。 */
const BROW = { wide: ['まゆがながく', 'まゆのながい'], thin: ['まゆがみじかく', 'まゆのみじかい'], tall: ['まゆがつりあがり', 'まゆのつりあがった'], flat: ['まゆがねていて', 'ねむたいまゆの'], up: ['まゆがさかだち', 'まゆのさかだった'], down: ['まゆがさがり', 'まゆのさがった'], left: ['まゆがよそへ行き', 'まゆの落ちつかない'], right: ['まゆがよそへ行き', 'まゆの落ちつかない'] };
const EYE = { wide: ['目が大きく', '目の大きい'], thin: ['目が小さく', '目の小さい'], tall: ['目をむいていて', '目をむいた'], flat: ['目がほそく', '目のほそい'], up: ['目がすわっていて', '目のすわった'], down: ['たれ目で', 'たれ目の'], left: ['よそ見をしていて', 'よそ見をする'], right: ['よそ見をしていて', 'よそ見をする'] };
const WORDS = {
  kao: {
    noun: '人',
    same: 'お手本のような、まじめな人',
    parts: [BROW, EYE, BROW, EYE,
      { wide: ['鼻が大きく', '鼻の大きい'], thin: ['鼻がほそく', '鼻のほそい'], tall: ['鼻が高く', '鼻の高い'], flat: ['鼻がひくく', '鼻のひくい'], up: ['鼻が上をむき', '鼻が上をむいた'], down: ['鼻がたれ', '鼻のたれた'], left: ['鼻がまがり', '鼻のまがった'], right: ['鼻がまがり', '鼻のまがった'] },
      { wide: ['口が大きく', '口の大きい'], thin: ['口が小さく', '口の小さい'], tall: ['口をとがらせて', '口をとがらせた'], flat: ['口がすましていて', 'すました口の'], up: ['口がにやりとして', 'にやりとする'], down: ['口がへの字にまがり', '口のまがった'], left: ['口がまがり', '口のまがった'], right: ['口がまがり', '口のまがった'] },
      { wide: ['顔がまるく', '顔のまるい'], thin: ['顔がほそく', '顔のほそい'], tall: ['顔がながく', '顔のながい'], flat: ['顔がひらたく', '顔のひらたい'], up: ['首をかしげて', '首をかしげた'], down: ['うつむいて', 'うつむいた'], left: ['そっぽをむいて', 'そっぽをむいた'], right: ['そっぽをむいて', 'そっぽをむいた'] }],
  },
  hitsuji: {
    noun: 'ひつじ',
    same: 'お手本のような、りっぱなひつじ',
    parts: [
      { wide: ['顔がまるく', '顔のまるい'], thin: ['顔がほそく', '顔のほそい'], tall: ['顔がながく', '顔のながい'], flat: ['顔がひらたく', '顔のひらたい'], up: ['右の耳が立ち', '右の耳が立った'], down: ['右の耳がたれ', '右の耳がたれた'], left: ['風に流されて', '風に流された'], right: ['風に流されて', '風に流された'] },
      { wide: ['毛がもこもこで', '毛がもこもこの'], thin: ['毛がすくなく', '毛のすくない'], tall: ['ねぐせがたかく', 'ねぐせのついた'], flat: ['毛がぺたんこで', '毛がぺたんこの'], up: ['毛がさかだち', '毛のさかだった'], down: ['前がみがたれ', '前がみのたれた'], left: ['毛がなびき', '毛のなびく'], right: ['毛がなびき', '毛のなびく'] },
      { wide: ['口が大きく', '口の大きい'], thin: ['口が小さく', '口の小さい'], tall: ['鼻がながく', '鼻のながい'], flat: ['すましていて', 'すました'], up: ['にっこりして', 'にっこりした'], down: ['むっつりして', 'むっつりした'], left: ['口がまがり', '口のまがった'], right: ['口がまがり', '口のまがった'] }],
  },
  kujira: {
    noun: 'くじら',
    same: 'お手本のような、りっぱなくじら',
    parts: [
      { wide: ['しっぽが大きく', 'しっぽの大きい'], thin: ['しっぽが小さく', 'しっぽの小さい'], tall: ['しっぽがひらき', 'しっぽのひらいた'], flat: ['しっぽがとじて', 'しっぽをとじた'], up: ['しっぽをふりあげ', 'しっぽをふりあげた'], down: ['しっぽがさがり', 'しっぽのさがった'], left: ['しっぽがまがり', 'しっぽのまがった'], right: ['しっぽがまがり', 'しっぽのまがった'] },
      { wide: ['体がながく', '体のながい'], thin: ['体がほそく', 'ほっそりした'], tall: ['おなかがまるまるして', 'まるまるした'], flat: ['おなかがへっていて', 'おなかのへった'], up: ['しっぽがはねあがり', 'はねあがる'], down: ['もぐりかけていて', 'もぐりかけの'], left: ['風に流されて', '風に流された'], right: ['風に流されて', '風に流された'] },
      { wide: ['潮がひろがり', '潮がひろがる'], thin: ['潮がほそく', '潮のほそい'], tall: ['潮がたかく', '潮をたかくふく'], flat: ['潮がひかえめで', '潮のひかえめな'], up: ['潮がはねて', '潮のはねる'], down: ['潮がこぼれ', '潮のこぼれる'], left: ['潮が風にとび', '潮が風にとぶ'], right: ['潮が風にとび', '潮が風にとぶ'] }],
  },
  tsukushi: {
    noun: 'つくし',
    same: 'お手本のような、まっすぐなつくし',
    parts: [
      { wide: ['頭が大きく', '頭の大きい'], thin: ['頭が小さく', '頭の小さい'], tall: ['頭がながく', '頭のながい'], flat: ['ぼうしがぺたんこで', 'ぼうしがぺたんこの'], up: ['頭がひらき', '頭のひらいた'], down: ['おじぎをして', 'おじぎをする'], left: ['頭がふらつき', '頭のふらつく'], right: ['頭がふらつき', '頭のふらつく'] },
      { wide: ['はかまが大きく', 'はかまの大きい'], thin: ['はかまが小さく', 'はかまの小さい'], tall: ['はかまがながく', 'はかまのながい'], flat: ['はかまがみじかく', 'はかまのみじかい'], up: ['はかまがめくれ', 'はかまのめくれた'], down: ['はかまがずり落ち', 'はかまのずり落ちた'], left: ['はかまがななめで', 'はかまのななめな'], right: ['はかまがななめで', 'はかまのななめな'] },
      { wide: ['足をなげだして', '足をなげだした'], thin: ['足がほそく', 'ひょろりとした'], tall: ['背がたかく', '背のたかい'], flat: ['背がひくく', '背のひくい'], up: ['足をはねあげ', '足をはねあげた'], down: ['足がしっかりして', '足のしっかりした'], left: ['かたむいて', 'かたむいた'], right: ['かたむいて', 'かたむいた'] }],
  },
  shishi: {
    noun: 'しし',
    same: 'お手本のような、いさましいしし',
    parts: (() => {
      const ear = { wide: ['耳が大きく', '耳の大きい'], thin: ['耳が小さく', '耳の小さい'], tall: ['耳がぴんと立ち', '耳のぴんと立った'], flat: ['耳がねていて', '耳のねた'], up: ['耳がさかだち', '耳のさかだった'], down: ['耳がたれ', '耳のたれた'], left: ['耳がよそを向き', '耳がよそを向いた'], right: ['耳がよそを向き', '耳がよそを向いた'] };
      const mouth = { wide: ['口が大きく', '口の大きい'], thin: ['口が小さく', '口の小さい'], tall: ['あごがながく', 'あごのながい'], flat: ['すましていて', 'すました'], up: ['にやりとして', 'にやりとする'], down: ['むっつりして', 'むっつりした'], left: ['口がまがり', '口のまがった'], right: ['口がまがり', '口のまがった'] };
      return [ear, ear, EYE, EYE, mouth, mouth];
    })(),
  },
};
/** odd: logic.js の oddities の答え。いちばん目立つ所を、2つまで。点が高いほど、小さなちがいは言わない。 */
export function nameOf(id, odd, score = 100) {
  const w = WORDS[id];
  const seen = odd.filter((q) => q.v > (score >= 85 ? 0.42 : 0.24));
  if (!seen.length) return score >= 85 ? w.same : `どこにでもいる${w.noun}`;
  const a = seen[0];
  const [, first] = w.parts[a.i][a.k];
  const b = seen.find((q) => q.i !== a.i && q.v > 0.5 && w.parts[q.i][q.k] !== w.parts[a.i][a.k] && w.parts[q.i] !== w.parts[a.i]);
  if (!b) return `${first}${w.noun}`;
  return `${w.parts[b.i][b.k][0]}、${first}${w.noun}`;
}
