/**
 * 寝ている人の体に起きたことが、夢の中のわけになる。
 * 夢 = におい（何が出るか。5つ）× 重さ（1 大きくなる / -1 とぶ）× 温度（-1 雪 / 1 夏）× 水（海や風呂）
 */
export const SMELLS = ['musubi', 'surume', 'kutsu', 'mikan', 'senko'];
export const TOOLS = {
  musubi: { name: 'おにぎり', on: '鼻の前におにぎり' },
  surume: { name: 'するめ', on: '鼻の前にするめ' },
  kutsu: { name: 'くつ下', on: '鼻の前にくつ下' },
  mikan: { name: 'みかん', on: '鼻の前にみかん' },
  senko: { name: '蚊取り線香', on: '鼻の前に蚊取り線香' },
  neko: { name: 'ねこ', on: '腹の上にねこ' },
  mado: { name: 'まど', on: 'まどが開いた' },
  yutanpo: { name: 'ゆたんぽ', on: '足もとにゆたんぽ' },
  mizu: { name: '洗面器', on: '手を洗面器の水に' },
};
/** 夢の名前と、寝言。もとのにおいは、夢のどこかにかならず残る */
export const DREAMS = {
  // おにぎり
  fuji: ['富士山', '富士山だ……。ふもとにのりが巻いてある……'],
  pyramid: ['ピラミッド', 'ピラミッドの石が……ぜんぶ、米だ……'],
  hyouzan: ['氷山', '氷山が来る……。塩がきいてる……'],
  minami: ['南の島', '島だ……。砂じゃない、ごはんだ……'],
  yotto: ['ヨット', 'いい風だ……。帆がもちもちする……'],
  glider: ['ハンググライダー', '飛んでる……。つかまってるの、おにぎりだ……'],
  yamagoya: ['山小屋', '泊めてください……。あ、のりがドアなんですね……'],
  suika: ['すいか', 'すいかだ……。たねが梅ぼしだ……'],
  // するめ
  taka: ['鷹', '鷹だ……。足が十本ある……'],
  oyogu: ['泳ぐイカ', '水を吸ったら……もとにもどれた……'],
  daiou: ['大王イカ', '大きい……。船より大きい……。一生かめる……'],
  kaijuu: ['怪獣', '怪獣だ……。町がするめくさい……'],
  ski: ['スキー', '板が十本……。どれが右足だ……'],
  hula: ['フラダンス', '腕が多いと……上手に見えるなあ……'],
  kasa: ['空とぶ傘', '傘だ……。風で飛ばされて……くさい雨だ……'],
  // くつ下
  nasu: ['なすび', 'なすがなった……。かかとにつぎが当たってる……'],
  zou: ['ゾウ', 'ゾウさん……。鼻にゴムのあとが付いてますよ……'],
  mammoth: ['マンモス', 'マンモスだ……。毛が毛糸だ……'],
  kujira: ['くじら', 'くじらだ……。しおを吹いた……。洗ざいのにおい……'],
  sentaku: ['せんたく日和', '片方しか干してない……。もう片方はどこだ……'],
  present: ['プレゼント', 'サンタさん……。それ、さっきまで、はいてたやつ……'],
  koinobori: ['こいのぼり', 'こいのぼり……。目が毛玉だ……'],
  // みかん
  hinode: ['初日の出', '日がのぼる……。へたものぼる……'],
  taiyou: ['まなつの太陽', 'まぶしい……。むけば、中は十ふさ……'],
  oodama: ['大玉ころがし', '赤組、がんばれ……。つぶすと、汁が出るぞ……'],
  yuzuyu: ['ゆず湯', 'いい湯だ……。よく見たら、みかんだ……'],
  yukidaruma: ['雪だるま', '雪だるまが……ビタミンの顔をしている……'],
  kagami: ['鏡もち', '立派なもちだ……。わたしは上のみかんのほう……'],
  hiyoko: ['ひよこ', 'かえった……。みかんからかえった……'],
  mangetsu: ['満月とうさぎ', 'うさぎが、もちをついてる……。月はすっぱい……'],
  kikyuu: ['気球', '上がる、上がる……。皮がうすくてよかった……'],
  // 蚊取り線香（うず巻き）
  meiro: ['雪の大めいろ', 'めいろだ……。出口に火がついてる……'],
  daija: ['大蛇', '大蛇だ……。しっぽが灰になってる……'],
  uzushio: ['うず潮', '目が回る……。蚊も回ってる……'],
  enban: ['空とぶ円盤', '円盤だ……。宇宙人がせきこんでる……'],
  ginga: ['銀河', '銀河だ……。星がぜんぶ煙たい……'],
  katatsumuri: ['かたつむり', 'かたつむりさん……。おしりから煙が出てますよ……'],
  hitsuji: ['ひつじ', 'ひつじが1匹……。角が煙たくて数えられない……'],
  natsuyasumi: ['夏休み', '夏休みだ……。宿題がひとつも終わってない……'],
};
/** そのままの夢（数えない） */
export const PLAIN = {
  none: ['まだ、何も', '……'],
  musubi: ['ただのおにぎり', 'おにぎり……'],
  bigmusubi: ['大きいおにぎり', '家より大きい……。具まで歩いて3日……'],
  surume: ['ただのするめ', 'するめ……'],
  kutsu: ['ただのくつ下', 'くさい……'],
  mikan: ['ただのみかん', 'みかん……'],
  senko: ['ただの蚊取り線香', '蚊がいるの……？　正月なのに……'],
  bigsenko: ['大きい蚊取り線香', '大きい……。燃えつきるまで100年……'],
};
const pick = (n, cold, mid, hot) => (n < 0 ? cold : n > 0 ? hot : mid);
/** 体のようすから、いま見ている夢 */
export function dreamOf({ smell, weight, temp, wet }) {
  const big = weight > 0;
  const fly = weight < 0;
  if (smell === 'musubi') {
    if (fly) return 'glider';
    if (big) return wet ? pick(temp, 'hyouzan', 'minami', 'minami') : pick(temp, 'fuji', 'bigmusubi', 'pyramid');
    return wet ? 'yotto' : pick(temp, 'yamagoya', 'musubi', 'suika');
  }
  if (smell === 'surume') {
    if (fly) return wet ? 'kasa' : 'taka';
    if (big) return wet ? 'daiou' : 'kaijuu';
    return wet ? 'oyogu' : pick(temp, 'ski', 'surume', 'hula');
  }
  if (smell === 'kutsu') {
    if (fly) return 'koinobori';
    if (big) return wet ? 'kujira' : pick(temp, 'mammoth', 'zou', 'zou');
    return wet ? 'sentaku' : pick(temp, 'present', 'kutsu', 'nasu');
  }
  if (smell === 'mikan') {
    if (fly) return temp < 0 ? 'mangetsu' : 'kikyuu';
    if (big) return wet ? 'hinode' : pick(temp, 'kagami', 'oodama', 'taiyou');
    return wet ? 'yuzuyu' : pick(temp, 'yukidaruma', 'mikan', 'hiyoko');
  }
  if (smell === 'senko') {
    if (fly) return temp < 0 ? 'ginga' : 'enban';
    if (big) return wet ? 'uzushio' : pick(temp, 'meiro', 'bigsenko', 'daija');
    return wet ? 'katatsumuri' : pick(temp, 'hitsuji', 'senko', 'natsuyasumi');
  }
  return 'none';
}
/**
 * 夜。wants を順に見せる。limit 回さわると起きる。
 * turn: その回数ごとに寝がえりをうって、腹の上のねこが落ちる / late: 夢が1回おくれる / no: さわると、すぐ起きる物
 */
export const NIGHTS = [
  { who: 'chichi', wants: ['fuji'], tools: ['musubi', 'neko', 'mado'], limit: 6,
    ask: '正月くらい富士山の夢が見たいなあ。',
    morning: ['富士山、見たぞ！　大きかった。', '……ふもとにのりが巻いてあった。', '登ったら、中はしゃけだった。'] },
  { who: 'imouto', wants: ['taka'], tools: ['musubi', 'surume', 'neko'], limit: 6,
    ask: 'とりの ゆめが いい。いちばん つよい とり！',
    morning: ['たか、いたよ！', 'あしがいっぱい あった！', 'あと、おつまみの においがした。'] },
  { who: 'haha', wants: ['nasu'], tools: ['kutsu', 'mikan', 'mado', 'yutanpo'], limit: 4,
    ask: '『一富士、二鷹、三なすび』の、なすびでいいわ。地味なので。',
    morning: ['なす、なってた。りっぱなのが。', 'もいで、においをかいだら……', 'ねえ、だれか夜中に何かした？'] },
  { who: 'jii', wants: ['hinode'], tools: ['mikan', 'neko', 'mizu', 'mado'], limit: 6, turn: 3,
    ask: '初日の出がええのう。寝ながら見られるやつ。',
    rule: '3回さわるたびに寝がえりをうって、ねこが落ちます',
    morning: ['ええ初日の出じゃった。海から、こう、ぬうっと。', 'へたが付いとった。', 'なんでか、手がふやけとる。'] },
  { who: 'haha', wants: ['minami', 'hyouzan', 'fuji'], tools: ['musubi', 'neko', 'mizu', 'mado', 'yutanpo'], limit: 6,
    ask: 'どこか旅行に行きたいわ。南の島と、氷山と、帰りに富士山。',
    morning: ['3か所も行ったのよ。ひと晩で。', '南の島も、氷山も、富士山も、ぜんぶ三角だった。', 'おみやげも、ぜんぶ三角。'] },
  { who: 'neko', wants: ['hiyoko', 'hula', 'taka'], tools: ['mikan', 'surume', 'neko', 'yutanpo', 'mizu'], limit: 6, no: 'mizu',
    ask: '（ひよこ、おどるイカ、鷹。ねこの寝言から分かったのは、この順番だけです）',
    rule: '水にさわると、すぐ起きます。上にのるのはカメです',
    morning: ['（ねこは何も言いません）', '（ひげにするめのにおいを付けたまま）', '（カメをじっと見ています）'] },
  { who: 'kame', wants: ['mangetsu'], tools: ['mikan', 'musubi', 'neko', 'mado', 'yutanpo'], limit: 6, late: true,
    ask: 'むかし、うさぎに勝ちました。元気かどうか、見たいんです。',
    rule: '夢が1回おくれます。見えるのは、1つ前の分',
    morning: ['うさぎ、いました。月でもちをついていました。', '手をふったら、ふりかえしてくれました。', '……わたしがふったのは、きのうです。'] },
  { who: 'chichi', wants: ['fuji', 'taka', 'nasu'], tools: ['musubi', 'surume', 'kutsu', 'neko', 'mado', 'yutanpo'], limit: 9,
    ask: '今夜が本番だ。一富士、二鷹、三なすび。ぜんぶ、この順で頼む。',
    morning: ['見た。富士山と、鷹と、なすび。ぜんぶ見た。', '今年はいい年になるぞ。', '……ところで、おれのくつ下の片方、知らないか。'] },
];
export const ALL = Object.keys(TOOLS);
/** 好きなだけさわれる夜 */
export const FREE = { who: 'chichi', wants: [], tools: ALL, limit: Infinity, free: true };

export const begin = (night) => settle({ night, smell: null, on: {}, light: 0, moves: 0, step: 0, seen: [], dream: 'none', body: 'none', turned: false, awake: false, done: false });
export const feel = (s) => ({
  smell: s.smell,
  weight: s.on.neko ? 1 : s.light > 0 ? -1 : 0,
  temp: (s.on.yutanpo ? 1 : 0) - (s.on.mado ? 1 : 0),
  wet: !!s.on.mizu,
});
function settle(s) {
  const body = dreamOf(feel(s));
  const dream = s.night.late ? s.body : body;
  const hit = !s.awake && s.night.wants[s.step] === dream;
  const step = s.step + (hit ? 1 : 0);
  const done = step > 0 && step === s.night.wants.length;
  const awake = !done && (s.awake || s.moves >= s.night.limit);
  return { ...s, body, dream, step, hit, done, awake, seen: s.seen.includes(dream) ? s.seen : [...s.seen, dream] };
}
/** 1回さわる。においは持ちかえ、ほかは置く・はずす。同じにおいをもう1度は、数えない */
export function touch(s, tool) {
  if (s.awake || s.done || !s.night.tools.includes(tool) || s.smell === tool) return s;
  const n = { ...s, on: { ...s.on }, moves: s.moves + 1, light: Math.max(0, s.light - 1), turned: false, shock: false };
  if (s.night.no === tool) return { ...n, awake: true, shock: true, hit: false };
  if (SMELLS.includes(tool)) n.smell = tool;
  else if (tool === 'negaeri') {
    // 「わたしが寝る」の9夜めだけ: 寝がえりで、ねこも洗面器も、いっぺんにどく
    n.turned = true;
    if (n.on.neko) n.light = 2;
    n.on.neko = n.on.mizu = false;
  } else {
    n.on[tool] = !s.on[tool];
    // ねこがどくと、体が軽くなる。その回と、つぎの1回だけ
    if (tool === 'neko') n.light = n.on.neko ? 0 : 2;
  }
  if (s.night.turn && n.moves % s.night.turn === 0) {
    n.turned = true;
    if (n.on.neko) {
      n.on.neko = false;
      n.light = 2;
    }
  }
  return settle(n);
}
/** いちばん少ない手（テストとヒント用） */
export function solve(s, max = 12) {
  let line = [[s, []]];
  const been = new Set();
  for (let d = 0; d <= max; d += 1) {
    const next = [];
    for (const [a, way] of line) {
      if (a.done) return way;
      if (a.awake) continue;
      for (const t of a.night.tools) {
        const b = touch(a, t);
        if (b === a) continue;
        const key = JSON.stringify([b.smell, b.on.neko, b.on.mado, b.on.yutanpo, b.on.mizu, b.light, b.step, b.moves, b.body, b.awake]);
        if (been.has(key)) continue;
        been.add(key);
        next.push([b, [...way, t]]);
      }
    }
    line = next;
  }
  return null;
}
