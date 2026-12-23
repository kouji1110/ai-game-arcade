/*
 * ステージ。着きかたは決めない: 歩いても、ころがっても、頭で走っても、着けばクリア。
 * land は地面の角（x, y。y は下向き、100 で 1m）。同じ x が2つ続くと、まっすぐな壁。
 * この計算も sim.js と同じく、足し算・かけ算・わり算だけにする。
 */
const FAR = 4000;
const DEEP = 420;
/** 地面の角のならびから、x → 高さ。壁のところは、右側の高さ。 */
const ground = (land) => (x) => {
  let i = 1;
  while (i < land.length - 1 && x >= land[i][0]) i++;
  const [ax, ay] = land[i - 1];
  const [bx, by] = land[i];
  return ay === by || bx === ax ? ay : ay + ((by - ay) * (x - ax)) / (bx - ax);
};
const pit = (from, to, y = 0) => [[from, y], [from, y + DEEP], [to, y + DEEP], [to, y]];
const flat = (...middle) => [[-FAR, 0], ...middle, [FAR, middle.length ? middle[middle.length - 1][1] : 0]];

/** few と fast は、2つめ・3つめの星（線の本数、秒数）。hint は、できなかったときに言うこと。 */
const LIST = [
  { id: 'mizo', name: 'みぞ', task: '2つのみぞを、こえる', land: flat(...pit(260, 330), ...pit(560, 660)), goal: 800, few: 3, fast: 4, hint: '足が長いと、またげます。みぞより長い線を、1本。' },
  { id: 'tunnel', name: '低いトンネル', task: '高さ80cmの穴を、くぐる', land: flat(), roof: [{ x0: 260, x1: 620, y: -80 }], goal: 720, few: 1, fast: 7, hint: '背の低い絵なら、立ったまま通れます。' },
  { id: 'suzu', name: '高い鈴', task: '3m上の鈴に、さわる', land: flat(), bell: { x: 230, y: -300, r: 20 }, few: 3, fast: 2.5, hint: 'とんでも、のびてもいい。鈴のほうへ長い線を。' },
  { id: 'dan', name: '大きな段', task: '45cmの段を、3つのぼる', land: flat([260, 0], [260, -45], [440, -45], [440, -90], [620, -90], [620, -135]), goal: 760, few: 3, fast: 5, hint: '段より上に、ひっかける線を1本。' },
  { id: 'kaze', name: '向かい風', task: '風にさからって、6m', land: flat(), wind: 260, goal: 600, few: 3, fast: 4, hint: '風は、高い所ほど強くなります。低い絵が有利です。' },
  { id: 'ita', name: '落ちる板', task: 'のると落ちる板を、わたる', land: flat(...pit(240, 780)), planks: { x0: 240, x1: 780, n: 9, y: 0 }, goal: 880, few: 3, fast: 4, hint: '重い絵ほど、板は早く落ちます。小さく、かるく。' },
  { id: 'kawa', name: '川', task: '深い川の、向こう岸へ', land: flat([220, 0], [320, 160], [680, 160], [980, 0]), water: { x0: 220, x1: 980, y: 22 }, goal: 1040, few: 3, fast: 10, hint: 'まるは浮き、線は沈みます。線は、水をかく手にもなります。' },
  { id: 'zenbu', name: 'ぜんぶの道', task: 'みぞ、段、トンネル、落ちる板', land: flat(...pit(230, 290), [460, 0], [460, -30], ...pit(1010, 1250, -30)), roof: [{ x0: 620, x1: 860, y: -140 }], planks: { x0: 1010, x1: 1250, n: 4, y: -30 }, goal: 1380, few: 4, fast: 11, hint: '1ぴきで全部をこなします。前のステージでうまくいった子から始めてみてください。' },
];
export const STAGES = LIST.map((s) => ({ mu: 1, ...s, stage: true, y: ground(s.land) }));
export const TIME = 14;

/** ステージのしかけ。sim.js が、体を動かすたびに呼ぶ。 */
export function createWorld(stage, mass) {
  const { planks } = stage;
  const held = planks ? new Float64Array(planks.n).fill(-1) : null; // のられてからの秒。-1 はまだ
  // 重い子がのると、早く落ちる
  const hold = Math.max(0.12, Math.min(0.9, 4 / mass));
  const plankAt = (x) => (planks && x >= planks.x0 && x < planks.x1 ? Math.floor(((x - planks.x0) * planks.n) / (planks.x1 - planks.x0)) : -1);
  return {
    held,
    hold,
    y(x) {
      const p = plankAt(x);
      return p >= 0 && held[p] < hold ? planks.y : stage.y(x);
    },
    top(x) {
      if (stage.roof) for (const r of stage.roof) if (x >= r.x0 && x < r.x1) return r.y;
      return -Infinity;
    },
    touch(x) {
      const p = plankAt(x);
      if (p >= 0 && held[p] < 0) held[p] = 0;
    },
    tick(h) {
      if (held) for (let i = 0; i < held.length; i++) if (held[i] >= 0) held[i] += h;
    },
  };
}
