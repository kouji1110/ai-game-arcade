import { createRun, done, gapOf, ordinary, step } from './sim.js';
import { FIRST, TURNS } from './days.js';

const base = { need: 6, behind: 24, start: 700, goal: 1650, gap: 16, v: 12 };

/**
 * need: how many seconds sooner than on an ordinary evening the last car has to arrive. Who brakes late saves 2 to 4,
 * who keeps the needle in the yellow 8 to 14, who also looks at the cars further ahead 14 to 30.
 * dips: when the head of the queue slows down, for how long, and to what speed (m/s).
 */
export const STAGES = [
  {
    id: 'toilet', name: '夕方の峠', sky: 'evening', seed: 2, dips: [[9, 5, 4]],
    who: '5歳の子が、トイレをがまんしている', tag: 'トイレ', place: '峠の茶屋',
    ok: 'まにあった。茶屋のトイレまで、走って8歩。', ng: '着がえは、トランクのいちばん奥だった。',
  },
  {
    id: 'ice', name: '宵の口', sky: 'dusk', seed: 2, dips: [[7, 5, 4], [34, 5, 3]],
    who: 'おみやげのアイスが8個、ひざの上', tag: 'アイス', place: 'おばあちゃんの家',
    ok: 'とける前に着いた。おばあちゃんは、いちご。', ng: 'とけた。8人で、ストローで飲んだ。',
  },
  {
    id: 'soba', name: '大みそかの夜', sky: 'night', seed: 2, dips: [[6, 5, 4], [26, 5, 3], [46, 5, 3]],
    who: '年こしそばを30人前、運んでいる', tag: 'そば', place: '公民館',
    ok: '年が明ける前に、30人がすすった。', ng: '着いたら年が明けていた。そばは、うどんの太さになっていた。',
  },
  {
    id: 'ferry', name: '雪の夜道', sky: 'snow', seed: 2, need: 7, dips: [[8, 5, 4], [26, 5, 3], [42, 5, 3], [60, 5, 2]],
    who: '島へ帰る人が、今日さいごの船に乗る', tag: '船', place: '港',
    ok: '乗れた。船の人が、ロープをもう一度持って待っていた。', ng: '船の明かりが、防波堤の先を曲がるところだった。',
  },
  {
    id: 'sunrise', name: '元日の朝', sky: 'dawn', seed: 2, need: 8, dips: [[7, 5, 4], [21, 5, 3], [36, 4, 3], [50, 5, 3], [64, 5, 2]],
    who: '初日の出を、まだ見たことがない人', tag: '日の出', place: '展望台',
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

/** The day's road: the same for everyone on that date (YYYY-MM-DD). turn: another road for the same passenger. */
export function dailyStage(ymd, turn = 0) {
  const n = Math.round(Date.parse(`${ymd}T00:00:00Z`) / 86400e3);
  const m = n + turn * 1000;
  const pick = (k, of) => (((m * 7919 + k * 104729) % 9973) * 31 + m + k) % of;
  const count = 2 + pick(1, 3);
  const every = [27, 20, 15.5][count - 2];
  const dips = Array.from({ length: count }, (_, i) => [5 + i * every + pick(i + 2, 4), 4 + pick(i + 9, 2), 3 + pick(i + 5, 2)]);
  return { ...base, id: 'daily', name: '今日の道', sky: SKIES[pick(20, 5)], seed: 1 + pick(21, 900), dips, ...DAILY[((n % 7) + 7) % 7] };
}

/** Somebody who only looks at the scale and brings the needle to the middle, half a second late. */
function needle(run, said) {
  const off = gapOf(run) + 5 * (run.cars[run.me - 1].v - run.cars[run.me].v) - 50;
  const was = said.at(-1) ?? false;
  said.push(was ? off > -4 : off > 4);
  return said[Math.max(0, said.length - 16)];
}
/** Whether keeping the needle in the yellow is enough on a stage. */
function fair(stage) {
  const run = createRun(stage);
  const said = [];
  while (!done(run) && run.t < 400) step(run, run.cars[run.me].at ? null : needle(run, said));
  return run.cars.at(-1).at <= plan(stage).limit;
}
/** The first road of a day on which the needle in the yellow is enough: one day in four it was not (2026-12-24). */
export function turnFor(ymd) {
  for (let turn = 0; turn < 12; turn++) if (fair(dailyStage(ymd, turn))) return turn;
  return 0;
}
/** The day's road to drive. The choice is written down in days.js: nothing is tried on the visitor's device. */
export function dailyRoad(ymd) {
  const i = Math.round((Date.parse(`${ymd}T00:00:00Z`) - Date.parse(`${FIRST}T00:00:00Z`)) / 86400e3);
  return dailyStage(ymd, parseInt(TURNS[i] ?? '0', 36));
}

/** The ordinary evening for a stage, and by when the last car has to be there. */
export function plan(stage) {
  const run = ordinary(stage, record(createRun(stage)));
  const last = run.cars.at(-1).at;
  return { run, last, me: run.cars[run.me].at, limit: Math.floor(last - stage.need) };
}

/** Keeps how many stand behind, twice a second: how long the jam behind an ordinary driver is by now. */
export function record(run) {
  run.stillLog = [];
  return run;
}
