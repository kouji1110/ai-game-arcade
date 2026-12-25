/**
 * 「声に出すと何秒？」の聞く人たち。話しはじめてからの秒数だけで、だれが何をしているかが決まる（画面は src/scripts/koe-scene.ts）。
 * いつ何が起きるかは、このサイトのAIが決めた場面で、調べた数字ではない。ページの「しくみ」にもそう書く。
 */
export type Place = 'enkai' | 'shokuba' | 'mise';
export type Pose = 'look' | 'smile' | 'aside' | 'down' | 'watch' | 'yawn' | 'sleep' | 'low' | 'two' | 'sip' | 'empty' | 'gone' | 'cold' | 'bread' | 'phone' | 'mug';

export interface Happening {
  t: number;
  text: string;
  who: readonly string[];
  pose: Pose;
}

/** 前の列 f1–f3、まん中 m1–m4、うしろ b1–b5。広い画面の両はしに足す人は x…（`fillerPose`）。 */
export const CAST = { f: ['f1', 'f2', 'f3'], m: ['m1', 'm2', 'm3', 'm4'], b: ['b1', 'b2', 'b3', 'b4', 'b5'] } as const;

export const PLACES: Record<Place, { name: string; start: string; end: string; events: readonly Happening[] }> = {
  enkai: {
    name: '宴会場',
    start: 'みんな、グラスを持って待っている',
    end: '乾杯！',
    events: [
      { t: 10, text: '男の子が、ジュースを見ている', who: ['f2'], pose: 'down' },
      { t: 24, text: '男の子が、先に飲みほした', who: ['f2'], pose: 'empty' },
      { t: 50, text: 'ひげの人が、泡を見はじめた', who: ['f1'], pose: 'down' },
      { t: 75, text: '2人が、グラスを下げた', who: ['m2', 'b4'], pose: 'low' },
      { t: 100, text: 'ひげの人が、反対の手でひじをささえた', who: ['f1'], pose: 'two' },
      { t: 140, text: 'うしろで、あくび', who: ['b2'], pose: 'yawn' },
      { t: 180, text: '1人、時計を見た', who: ['m3'], pose: 'watch' },
      { t: 220, text: '着物の人が、ひと口飲んだ', who: ['f3'], pose: 'sip' },
      { t: 300, text: 'もう、だれもグラスを上げていない', who: ['f1', 'f3', 'm1', 'm3', 'm4', 'b1', 'b3', 'b5'], pose: 'low' },
      { t: 420, text: 'うしろの人が、寝た', who: ['b2', 'b5'], pose: 'sleep' },
    ],
  },
  shokuba: {
    name: '職場',
    start: 'みんな、仕事の手を止めた',
    end: '拍手',
    events: [
      { t: 15, text: 'いちばん前の人が、笑った', who: ['f3'], pose: 'smile' },
      { t: 40, text: '1人、時計を見た', who: ['m2'], pose: 'watch' },
      { t: 65, text: '電話が鳴って、1人出ていった', who: ['m4'], pose: 'gone' },
      { t: 90, text: '前の人が、コーヒーを飲んだ', who: ['f1'], pose: 'mug' },
      { t: 130, text: '2人が、目で話している', who: ['b1', 'b2', 'm1'], pose: 'aside' },
      { t: 170, text: 'うしろで、あくび', who: ['b4'], pose: 'yawn' },
      { t: 220, text: '前の人が、スマホを見はじめた', who: ['f2'], pose: 'phone' },
      { t: 300, text: '2人、仕事にもどった', who: ['b3', 'b5'], pose: 'gone' },
      { t: 420, text: '立ったまま、寝ている人がいる', who: ['b4', 'm3'], pose: 'sleep' },
    ],
  },
  mise: {
    name: '店の前',
    start: '開店を待って、みんなならんでいる',
    end: '開店！',
    events: [
      { t: 12, text: '子どもが、パンのほうを見た', who: ['f2'], pose: 'bread' },
      { t: 35, text: '手に息をふきかけている人がいる', who: ['m1'], pose: 'cold' },
      { t: 60, text: '前の2人も、パンを見ている', who: ['f1', 'f3'], pose: 'bread' },
      { t: 95, text: '1人、時計を見た', who: ['m3'], pose: 'watch' },
      { t: 140, text: 'みんな、手が冷たい', who: ['m2', 'm4', 'b1', 'b3'], pose: 'cold' },
      { t: 190, text: '2人、列をぬけた', who: ['b2', 'm3'], pose: 'gone' },
      { t: 300, text: '前の3人だけ、のこった', who: ['m1', 'm2', 'm4', 'b1', 'b3', 'b4', 'b5'], pose: 'gone' },
      { t: 420, text: '子どもが、立ったまま寝た', who: ['f2'], pose: 'sleep' },
    ],
  },
};

/** 話しはじめて t 秒の、それぞれのようす。 */
export function posesAt(place: Place, t: number): Map<string, Pose> {
  const poses = new Map<string, Pose>();
  for (const e of PLACES[place].events) if (e.t <= t) for (const who of e.who) poses.set(who, e.pose);
  return poses;
}

/** 名前のない人（広い画面の両はし）。`n` は何人めか。店の前では、みんなと同じころに帰る。 */
export function fillerPose(place: Place, n: number, t: number): Pose {
  if (place === 'mise') return t >= 200 + (n % 5) * 20 ? 'gone' : t >= 100 + (n % 4) * 20 ? 'cold' : 'look';
  const slip = 80 + ((n * 53) % 210);
  if (t < slip) return 'look';
  if (place === 'enkai') return 'low';
  return (['aside', 'watch', 'yawn'] as const)[n % 3]!;
}

/** t 秒までに起きた、いちばん新しいこと。 */
export function latest(place: Place, t: number): string {
  return PLACES[place].events.findLast((e) => e.t <= t)?.text ?? PLACES[place].start;
}

/** ビールの泡は、残っている量に合わせて減る（指数関数）。3分20秒で、はじめの約4割になる、としている。 */
export const FOAM_SECONDS = 200;
export const foamLeft = (t: number): number => Math.exp(-Math.max(0, t) / FOAM_SECONDS);

/** 読み終わったときのようすを、1行で。 */
export function atTheEnd(place: Place, total: number): string {
  const what = latest(place, total);
  return place === 'enkai' ? `読み終わるころ、ビールの泡は、のこり${Math.round(foamLeft(total) * 100)}%。${what}` : `読み終わるころ、${what}`;
}
