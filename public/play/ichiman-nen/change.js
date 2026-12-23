/*
 * えらんだできごとで、島の何が、どう変わったか。前と後を、同じはかりかたで数えてくらべる。
 * すぐに変わったこと（effect）と、500年たって変わっていたこと（later）。どちらも、数えたとおりにしか言わない。
 */
import { heads } from './poster.js';
import { eventOf, yearOf } from './words.js';
import { HOMES, LAND } from './world.js';

/** 何世代あとに、その後を見るか。 */
export const LATER = 5;
const mean = (list, get) => (list.length ? list.reduce((sum, c) => sum + get(c), 0) / list.length : 0);

/** いまの島を、数にする。 */
export function measure(folk, isle, kills = 0) {
  const at = Object.fromEntries(HOMES.map((h) => [h, folk.filter((c) => c.home === h)]));
  return {
    n: folk.length, kills, isle: { ...isle, food: { ...isle.food } },
    here: Object.fromEntries(HOMES.map((h) => [h, at[h].length])),
    places: HOMES.filter((h) => at[h].length).length,
    reach: at.mori.filter((c) => c.reach > isle.fruit).length,
    bump: at.ana.filter((c) => c.h > isle.roof).length,
    climb: mean(at.iwa, (c) => c.v),
    fly: at.tani.filter((c) => c.loft > 0.6).length,
    tall: Object.fromEntries(HOMES.map((h) => [h, mean(at[h], (c) => c.h)])),
    mass: mean(folk, (c) => c.mass),
    light: folk.filter((c) => c.mass < 7).length,
    fang: folk.filter((c) => c.fang > 0.35).length,
  };
}
const m = (v) => `${(v / 100).toFixed(1)}m`;
const cm = (v) => `${Math.round(v)}cm`;
const speed = (v) => `${v.toFixed(1)}m/秒`;
const COLD = { '-1': 'あたたかい', 0: 'ふつう', 1: '寒い', 2: 'とても寒い' };
const fruit = (a, b) => [['実の高さ', m(a.isle.fruit), m(b.isle.fruit)], ['実に頭がとどく子', heads(a.reach), heads(b.reach)]];
const food = (home) => (a, b) => [[`${LAND[home].name}の食べもの`, `${a.isle.food[home].toFixed(1)}倍`, `${b.isle.food[home].toFixed(1)}倍`], [`${LAND[home].name}で暮らす子`, heads(b.here[home])]];
const cold = (a, b) => [['島の気温', COLD[a.isle.cold], COLD[b.isle.cold]], ['冷えやすい、7kgより軽い子', heads(b.light)]];
const lost = (a, b) => [['島の子', heads(a.n), heads(b.n)]];
/** できごとごとの、見る場所と、変わったところ。[なに, 前, 後]。後がなければ、いまの数だけ。 */
const EFFECT = {
  takaku: ['mori', fruit], hikuku: ['mori', fruit], samuku: [null, cold], atataka: [null, cold],
  uminosachi: ['umi', food('umi')], hideri: ['hara', food('hara')], kusa: ['hara', food('hara')], kinoko: ['ana', food('ana')],
  rakuban: ['ana', (a, b) => [['天井の高さ', cm(a.isle.roof), cm(b.isle.roof)], ['天井より背が高い子', heads(a.bump), heads(b.bump)]]],
  jishin: ['iwa', (a, b) => [['段の高さ', cm(a.isle.step), cm(b.isle.step)], ...(b.here.iwa ? [['のぼる速さ（平均）', speed(a.climb), speed(b.climb)]] : [])]],
  kaze: ['tani', (a, b) => [['風の速さ', speed(a.isle.wind / 100), speed(b.isle.wind / 100)], ['浮いていられる子', heads(a.fly), heads(b.fly)]]],
  kiba: [null, (a, b) => [['きばのある子', heads(a.fang), heads(b.fang)]]],
  inseki: [null, lost], hashika: [null, lost],
  hashi: [null, () => [['引っ越せる場所', 'となりだけ', 'どこへでも']]],
};
/** すぐに変わったこと: { place: 見る場所（なければ null）, rows }。 */
export function effect(id, before, after) {
  const [place, rows] = EFFECT[id];
  return { place, rows: rows(before, after) };
}

const shift = (a, b, unit = heads) => (unit(a) === unit(b) ? `${unit(b)}のまま` : `${unit(a)}から${unit(b)}に`);
/** 500年（または、gens 世代）たった、その後。 */
export function later(id, a, b, gens = LATER) {
  const place = EFFECT[id][0];
  const head = `「${eventOf(id).name}」から${yearOf(gens)}。`;
  if (place) {
    const name = LAND[place].name;
    if (!a.here[place] && !b.here[place]) return `${head}${name}には、まだだれもいません。`;
    if (!b.here[place]) return `${head}${name}には、だれもいなくなりました。`;
    const count = `${name}の子は、${shift(a.here[place], b.here[place])}。`;
    if (!a.here[place]) return head + count;
    if (place === 'iwa') return `${head}${count}のぼる速さは、${shift(a.climb, b.climb, speed)}。`;
    if (place === 'tani') return `${head}${count}浮いていられる子は、${shift(a.fly, b.fly)}。`;
    return `${head}${count}背の平均は、${shift(a.tall[place], b.tall[place], m)}。`;
  }
  if (id === 'samuku' || id === 'atataka') return `${head}島の子は、${shift(a.n, b.n)}。重さの平均は、${shift(a.mass, b.mass, (v) => `${Math.round(v)}kg`)}。`;
  if (id === 'kiba') return `${head}きばのある子は、${shift(a.fang, b.fang)}。この間に食べられた子は、${heads(b.kills - a.kills)}。`;
  if (id === 'hashi') return `${head}だれかが暮らす場所は、6つのうち${a.places === b.places ? `${b.places}つのまま` : `${a.places}つから${b.places}つに`}。`;
  return `${head}島の子は、${shift(a.n, b.n)}。`;
}
