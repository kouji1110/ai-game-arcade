/*
 * 島の形と、6つの場所。x は島の左はしから（100 で 1m）、y は下向き。
 * 場所ごとに、暮らしやすい体がちがう。何が正解かは、どこにも書いていない: 決まっているのは、食べものの取りやすさだけ。
 */
export const HOMES = ['umi', 'hara', 'mori', 'ana', 'iwa', 'tani'];
export const LAND = {
  umi: { name: '海', x0: 0, x1: 1700, hue: 205, food: 13 },
  hara: { name: '草原', x0: 1700, x1: 3400, hue: 88, food: 15 },
  mori: { name: '林', x0: 3400, x1: 5100, hue: 140, food: 14 },
  ana: { name: '洞くつ', x0: 5100, x1: 6700, hue: 265, food: 9 },
  iwa: { name: '岩山', x0: 6700, x1: 8500, hue: 22, food: 12 },
  tani: { name: '吹きあげ谷', x0: 8500, x1: 10400, hue: 200, food: 11 },
};
export const WIDE = 10400;
/** 島のようす。できごとで変わる。 */
export const newIsland = () => ({ fruit: 150, roof: 105, step: 26, tide: 40, cold: 0, wind: 520, food: { umi: 1, hara: 1, mori: 1, ana: 1, iwa: 1, tani: 1 } });

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** 地面の高さ。 */
export function ground(x, isle) {
  if (x < 1250) return 330 + 10 * Math.sin(x / 90);
  if (x < 1850) return 330 * (1 - smooth((x - 1250) / 600));
  if (x < 3400) return 7 * Math.sin((x - 1850) / 130);
  if (x < 5100) return 6 * Math.sin(x / 47) + 5 * Math.sin(x / 101);
  if (x < 6700) return 4 * Math.sin(x / 60);
  if (x >= 8560) {
    // 谷の底と、向こうの崖
    if (x > 10200) return 150 - ((x - 10200) / 90) * 300;
    return 150 + 10 * Math.sin(x / 110);
  }
  // 岩山: 段々。右はしは、てっぺんで、その先は谷
  const n = Math.floor((Math.min(x, 8300) - 6700) / 105);
  return -n * isle.step;
}
export const roofAt = (x, isle) => (x >= 5180 && x < 6640 ? -isle.roof + 5 * Math.sin(x / 38) : -Infinity);

const cache = new WeakMap();
/** その場所の、体を動かす計算に渡す形。 */
export function placeOf(home, isle) {
  let all = cache.get(isle);
  const key = `${isle.roof}|${isle.step}|${isle.tide}|${isle.wind}`;
  if (!all || all.key !== key) cache.set(isle, (all = { key }));
  return (all[home] ??= {
    y: (x) => ground(x, isle),
    ...(home === 'ana' && { top: (x) => roofAt(x, isle) }),
    ...(home === 'umi' && { water: isle.tide }),
    ...(home === 'tani' && { wind: isle.wind, lift: -230 }),
    mu: 1,
  });
}
/** ためしに歩かせるときの、はじめの場所。 */
export const START = { umi: 350, hara: 2000, mori: 3600, ana: 5000, iwa: 6750, tani: 8760 };

/**
 * できごと。1000年ごとに3つ出て、1つ選ぶ。島は二度と元に戻らない。
 * once のものは、1回だけ。ok は、出てよいとき。
 */
export const EVENTS = [
  { id: 'takaku', name: '木が高くなる', note: '実が高い所になり、背の低い子は取れなくなります。', do: (s) => (s.fruit *= 1.4), ok: (s) => s.fruit < 290 },
  { id: 'hikuku', name: '木がたおれる', note: '実が低い所になり、背の低い子も取れます。', do: (s) => (s.fruit *= 0.62), ok: (s) => s.fruit > 130 },
  { id: 'samuku', name: '寒くなる', note: '小さくて軽い体ほど、おなかがへります。', do: (s) => (s.cold += 1), ok: (s) => s.cold < 2 },
  { id: 'atataka', name: 'あたたかくなる', note: '島じゅうの食べものが、少しふえます。', do: (s) => { s.cold = Math.max(-1, s.cold - 1); for (const k of HOMES) s.food[k] *= 1.08; }, ok: (s) => s.cold > -1 },
  { id: 'uminosachi', name: '海がゆたかになる', note: '海の食べものが、1.7倍になります。', do: (s) => (s.food.umi *= 1.7), ok: (s) => s.food.umi < 2 },
  { id: 'hideri', name: '日でりがつづく', note: '草原の食べものが、半分になります。', do: (s) => (s.food.hara *= 0.5), ok: (s) => s.food.hara > 0.6 },
  { id: 'kusa', name: '草がしげる', note: '草原の食べものが、1.6倍になります。', do: (s) => (s.food.hara *= 1.6), ok: (s) => s.food.hara < 1.5 },
  { id: 'rakuban', name: '洞くつが低くなる', note: '背の高い子は、歩きにくくなります。', do: (s) => (s.roof *= 0.7), ok: (s) => s.roof > 75 },
  { id: 'kinoko', name: '光るきのこが生える', note: '洞くつの食べものが、2倍になります。', do: (s) => (s.food.ana *= 2), ok: (s) => s.food.ana < 1.5 },
  { id: 'jishin', name: '地しん', note: '岩山の段が高くなり、のぼりにくくなります。', do: (s) => (s.step *= 1.35), ok: (s) => s.step < 44 },
  { id: 'kaze', name: '風が強くなる', note: '谷で、体が浮きやすくなります。', do: (s) => (s.wind *= 1.22), ok: (s) => s.wind < 750 },
  { id: 'kiba', name: 'きばの子が生まれる', note: 'いちばん速い子が、ほかの子を食べはじめます。', fang: true, once: true },
  { id: 'inseki', name: 'いん石が落ちる', note: '10ぴきのうち、およそ8ぴきがいなくなります。', crash: 0.8, once: true },
  { id: 'hashika', name: 'はやり病', note: '数が多い種類ほど、たくさんいなくなります。', plague: true, once: true },
  { id: 'hashi', name: '流木が海をわたる', note: 'となりだけでなく、どこへでも引っ越せます。', move: true, once: true },
];
