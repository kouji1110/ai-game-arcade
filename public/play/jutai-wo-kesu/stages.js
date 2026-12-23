import { createRun, ordinary } from './sim.js';

/** How much sooner than on an ordinary evening the last car has to arrive, in seconds. */
const NEED = 10;

const base = { behind: 24, start: 700, goal: 1650, gap: 16, v: 12 };

/** dips: when the head of the queue slows down, for how long, and to what speed (m/s). */
export const STAGES = [
  {
    id: 'toilet', name: '夕方の峠', sky: 'evening', seed: 2, dips: [[9, 5, 4]],
    who: '5歳の子が、トイレをがまんしている', tag: 'トイレ', place: '峠の茶屋',
    ok: 'まにあった。茶屋のトイレまで、走って8歩。', ng: 'まにあわなかった。着がえは、トランクのいちばん奥。',
  },
  {
    id: 'ice', name: '宵の口', sky: 'dusk', seed: 2, dips: [[7, 5, 4], [34, 5, 3]],
    who: 'おみやげのアイスを8個、ひざにのせている', tag: 'アイス', place: 'おばあちゃんの家',
    ok: 'とける前に着いた。おばあちゃんは、いちご。', ng: 'とけた。8人で、ストローで飲んだ。',
  },
  {
    id: 'soba', name: '大みそかの夜', sky: 'night', seed: 2, dips: [[6, 5, 4], [26, 5, 3], [46, 5, 3]],
    who: '年こしそばを30人前、運んでいる', tag: 'そば', place: '公民館',
    ok: '年が明ける前に、30人がすすった。', ng: '着いたら年が明けていた。そばは、うどんの太さになっていた。',
  },
  {
    id: 'ferry', name: '雪の夜道', sky: 'snow', seed: 2, dips: [[5, 4, 6], [20, 4, 4], [38, 5, 3], [56, 5, 3]],
    who: '島へ帰る人が、今日さいごの船に乗る', tag: '船', place: '港',
    ok: '乗れた。船の人が、ロープをもう一度持って待っていた。', ng: '船の明かりが、防波堤の先を曲がるところだった。',
  },
  {
    id: 'sunrise', name: '元日の朝', sky: 'dawn', seed: 1, dips: [[5, 4, 5], [17, 4, 4], [29, 4, 3], [42, 4, 3], [55, 5, 2]],
    who: '初日の出を、まだ見たことがない人が乗っている', tag: '日の出', place: '展望台',
    ok: '車をおりて、手ぶくろをはめ終わったところで、日が出た。', ng: '着いたら、もうふつうに明るかった。',
  },
].map((s) => ({ ...base, ...s }));

const DAILY = [
  { who: '電池の切れかけた電気自動車。のこり3%', tag: '3%', place: '充電所', ok: 'のこり1%で着いた。', ng: 'さいごの坂は、みんなで押した。' },
  { who: '水そうの金魚が、よっている', tag: '金魚', place: '新しい家', ok: '金魚は、水草のかげで落ちついた。', ng: '金魚が、ずっと横を向いている。' },
  { who: 'ケーキを、かたむけないように持っている', tag: 'ケーキ', place: '誕生日の家', ok: 'ろうそくに、まにあった。', ng: '主役は、もう寝ていた。' },
  { who: '帰りの切符を持った人。終電まで、あとすこし', tag: '終電', place: '駅', ok: '終電の、さいごの1人になれた。', ng: '駅のシャッターが、半分おりていた。' },
  { who: 'お風呂の火を、消したか思い出せない', tag: '火', place: '自分の家', ok: '消えていた。でも、早く分かってよかった。', ng: '消えていた。心配した時間のほうが長かった。' },
  { who: '試合のユニフォームを、全員ぶん積んでいる', tag: '試合', place: 'グラウンド', ok: '全員、番号のとおりに着られた。', ng: '1回の表は、体操服で守った。' },
  { who: 'ねこが、いちども鳴かずに、がまんしている', tag: 'ねこ', place: '動物病院', ok: '着いてから、ひと声だけ鳴いた。', ng: 'ねこは、ずっと鳴いている。' },
];
const SKIES = ['evening', 'dusk', 'night', 'snow', 'dawn'];

/** The day's road: the same for everyone on that date (YYYY-MM-DD). */
export function dailyStage(ymd) {
  const n = Math.round(Date.parse(`${ymd}T00:00:00Z`) / 86400e3);
  const pick = (k, m) => (((n * 7919 + k * 104729) % 9973) * 31 + n + k) % m;
  const count = 2 + pick(1, 3);
  const every = [27, 20, 15.5][count - 2];
  const dips = Array.from({ length: count }, (_, i) => [5 + i * every + pick(i + 2, 4), 4 + pick(i + 9, 2), 3 + pick(i + 5, 2)]);
  return { ...base, id: 'daily', name: '今日の道', sky: SKIES[pick(20, 5)], seed: 1 + pick(21, 900), dips, ...DAILY[((n % 7) + 7) % 7] };
}

/** The ordinary evening for a stage, and by when the last car has to be there. */
export function plan(stage) {
  const run = ordinary(stage, record(createRun(stage)));
  const last = run.cars.at(-1).at;
  return { run, last, me: run.cars[run.me].at, limit: Math.floor(last - NEED) };
}

/** Keeps where every car was and how many had stopped, twice a second, for the drawing on the result screen. */
export function record(run) {
  run.log = [];
  run.stopLog = [];
  return run;
}
