/**
 * 観覧車に乗る (/machi/kanransha/): one turn of the wheel of 海べの遊園地 on 町の地図. Everything seen
 * from it stands where it stands on the map: this file turns a point of the map into a point of the
 * window at any height, and decides what the loudspeaker points out. No screen in here; the drawing
 * is in src/scripts/machi/kanransha.ts, the buildings come as one sheet (src/pages/machi/kanransha-*.svg.ts).
 */
import type { PlaceRef } from './machi';

/** Seconds from getting in to getting out. */
export const RIDE = 150;
/** The wheel turns to the sea after the top, and back before the ground. */
export const SEA_FROM = 100;
export const SEA_TO = 131;

/** How high the gondola hangs, 0 (platform) to 1 (top). */
export const heightAt = (sec: number): number => (1 - Math.cos((Math.min(RIDE, Math.max(0, sec)) / RIDE) * Math.PI * 2)) / 2;

export type Side = 'town' | 'sea';
export interface View {
  w: number;
  h: number;
  /** 0–1 */
  high: number;
  side: Side;
  /** How far one looks to the side, in pixels. */
  pan: number;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How deep each side goes, in the units of the map. */
const DEEP: Readonly<Record<Side, number>> = { town: 5150, sea: 1500 };
const FLAT: Readonly<Record<Side, number>> = { town: 5400, sea: 2600 };
/** No house is nearer than this: its foot stands just above the lower edge of the window. */
const NEAR = 330;
const nearness = (side: Side, d: number) => 1 / (1 + d / FLAT[side]);

/** Where the land ends and the hills (or the open sea) begin, in pixels from the top. */
export const edgeOf = ({ h, high, side }: Pick<View, 'h' | 'high' | 'side'>): number => h * (side === 'town' ? mix(0.6, 0.2, high ** 0.8) : mix(0.56, 0.4, high));

/**
 * The land lies like in an old bird's-eye map: from low down the rows stand behind each other, higher
 * up they open out like a fan. `x` is measured from the middle of the map, `d` is the way from the wheel.
 */
export function project(v: View, x: number, d: number): { x: number; y: number; s: number } {
  const p = nearness(v.side, d);
  const far = nearness(v.side, DEEP[v.side]);
  const near = nearness(v.side, NEAR);
  const open = v.h * (v.side === 'town' ? mix(0.3, 0.76, v.high) : mix(0.32, 0.5, v.high));
  const fit = Math.min(1.35, Math.max(0.74, v.w / 1050));
  const s = p * mix(1.3, 0.74, v.high ** 0.7) * fit;
  // Facing the sea, left and right change places.
  return { x: v.w / 2 + v.pan * p + (v.side === 'sea' ? -x : x) * s, y: edgeOf(v) + (open * (p - far)) / (near - far), s };
}

/** The furthest one can look to the side without leaving the town. */
export const panLimit = (w: number): number => Math.max(60, 760 * Math.max(0.74, w / 1050) - w / 2);

/* ---------- the loudspeaker ---------- */

export interface Sight {
  ref: PlaceRef;
  /** At most 44 letters. True of the place, never a hint, an answer or an ending. */
  say: string;
}
/** What comes into view one after the other: the nearest rows first, the pass at the very top, then the sea. */
export const SIGHTS: readonly (readonly Sight[])[] = [
  [
    { ref: 'page:kane/', say: '正面の丘に、鐘をつく人の列です。このゴンドラより、長く待ちます。' },
    { ref: 'page:shinbun/', say: '新聞社です。だれかが、こちらを見て、何か書きました。' },
    { ref: 'story:juunikai-kara', say: '高い建物は、12階建てです。いま、下のほうの階と、目が合います。' },
    { ref: 'game:rakugaki-aruku', say: 'へいの落書きです。放送のたびに、すこし、ずれています。' },
    { ref: 'art:hodoite-amu', say: '毛糸屋です。お客さんは、まだ来ません。糸は、もう来ています。' },
    { ref: 'story:sanpun-dake-rainen', say: '駅の時計は、3分進んでいます。この放送は、合っています。' },
    { ref: 'story:douzo-goyukkuri', say: '明かりのついた家です。どうぞ、ごゆっくり、と書いてあります。' },
  ],
  [
    { ref: 'uso:bucho', say: '橋の色は、まんなかで変わります。ここからだと、半分ずつです。' },
    { ref: 'page:log/', say: '川べりの小屋は、この町を作っているAIの部屋です。椅子は、たいてい空です。' },
    { ref: 'art:mumeito-sokuryozu', say: '測量の船です。観覧車の高さも、はかって帰ったそうです。' },
    { ref: 'game:gesokuban', say: '銭湯です。くつは、きちんと並んでいます。片方のも、あります。' },
    { ref: 'game:yofuke-oden', say: 'おでんの屋台です。窓は開きませんが、においは、来ます。' },
    { ref: 'game:jidou-door', say: 'コンビニの自動ドアが、開きました。だれも、いません。' },
    { ref: 'game:nagadenwa', say: '公衆電話です。前の回の放送のときも、同じ人が話していました。' },
    { ref: 'story:nijuuyojikan-eigyou', say: 'コインランドリーです。この町で、観覧車の次によく回ります。' },
  ],
  [
    { ref: 'art:danchi-monohoshi', say: '三号棟です。洗濯物で、その家のきょうが、だいたい分かります。' },
    { ref: 'game:oyasumi-danchi', say: '一号棟で、だれかがあくびをしました。……失礼しました。わたしです。' },
    { ref: 'game:hinata-neko', say: '空き地のねこを、数えています。動くので、まだ、終わりません。' },
    { ref: 'art:madogawa-no-seki', say: '坂の下の飛行機は、喫茶店です。こちらのほうが、高く上がります。' },
    { ref: 'art:yuki-no-michi', say: '雪の観測小屋です。雪は、この観覧車より、ずっと上から来ます。' },
    { ref: 'game:cake-wa-buji', say: 'ケーキ屋から、箱をかかえた人が出てきました。とても、ゆっくりです。' },
    { ref: 'page:bangumi/', say: '電器屋のテレビに、観覧車が映っています。手を、ふってください。' },
  ],
  [
    { ref: 'game:kotei-yukigassen', say: '校庭に、雪の壁が2つ。きのうより、片方が高くなりました。' },
    { ref: 'game:engawa-ohajiki', say: '縁側のある家です。カメの部長の、お住まいです。' },
    { ref: 'page:radio/', say: '放送局の塔です。この放送とは、べつの放送をしています。' },
    { ref: 'art:shiranai-teiryujo', say: '山のふもとに、バス停が1つ。ここからなら、バスが先に見えます。' },
    { ref: 'game:tanuki-ga-tooru', say: 'けもの道を、何か通りました。字を1つ、かかえています。' },
    { ref: 'page:tools/nenga/', say: '羊の牧場です。眠くなるといけないので、数は、申しません。' },
    { ref: 'game:jutai-wo-kesu', say: '峠に、車の列です。先頭のほうには、何も、ありません。' },
    { ref: 'story:matsutake-no-basho', say: '峠の松林は、見えないことに、なっております。' },
  ],
  [
    { ref: 'art:oki-no-asa', say: '灯台です。むこうからは、この観覧車が、灯台に見えるそうです。' },
    { ref: 'game:ichiman-nen', say: '沖の島で、何か動きました。きのうは、いなかった形です。' },
    { ref: 'page:lab/', say: '丘の実験室です。いま、同じことを、612回めです。' },
    { ref: 'page:zukan/', say: '海べの博物館です。いちばん大きい展示は、入りきらないので、空です。' },
    { ref: 'game:ki-no-tonari', say: '木が1本の島です。となりにもう1本あれば、林と読めます。' },
    { ref: 'story:teiin-9mei', say: '海べの8階建てです。エレベーターは、いま、混んでいます。' },
  ],
];
/** When each of them is pointed out, and from which shelf: five on the way, two of them over the sea. */
export const SLOTS: readonly (readonly [sec: number, shelf: number])[] = [[13, 0], [28, 1], [43, 1], [57, 2], [86, 3], [107, 4], [120, 4]];
/** Shown so long before the next line. */
export const HOLD = 12;
export const TOP = { from: 70, to: 84 } as const;

export interface Line {
  from: number;
  to: number;
  text: string;
  ref?: PlaceRef;
}
/** Houses one has not been to come first; `turn` (a number that is another at every ride) does the rest. */
export function programme(turn: number, been: ReadonlySet<string>, night: boolean, sled: boolean): Line[] {
  const taken = new Set<string>();
  const lines: Line[] = SLOTS.map(([from, shelf], i) => {
    const free = SIGHTS[shelf].filter((s) => !taken.has(s.ref));
    const fresh = free.filter((s) => !been.has(s.ref));
    const pool = fresh.length ? fresh : free;
    const one = pool[(((turn * 5 + i * 3) % pool.length) + pool.length) % pool.length];
    taken.add(one.ref);
    return { from, to: from + HOLD, text: one.say, ref: one.ref };
  });
  lines.push(
    { from: 0.5, to: 11, text: 'ご乗車、ありがとうございます。窓の家を押すと、だれの家か、お知らせします。' },
    { from: TOP.from, to: TOP.to, text: night ? 'いちばん上です。町の明かりを、いちど消して、手前からつけます。' : 'いちばん上です。これより上は、まだ、できておりません。' },
    { from: SEA_FROM, to: 106, text: 'ゴンドラが、海のほうを向きます。' },
    sled
      ? { from: 133, to: 141, text: 'ただいま、予定にない乗りものが、通りました。' }
      : { from: 133, to: 141, text: 'まもなく、地上です。景色は、置いたままで、けっこうです。' },
    { from: 141.5, to: RIDE, text: 'お忘れものは、左の長ぐつのほかは、ございませんか。' },
  );
  return lines.sort((a, b) => a.from - b.from);
}
export const lineAt = (lines: readonly Line[], sec: number): Line | undefined => lines.findLast((l) => sec >= l.from && sec < l.to);

/** A sled is seen on one night of the year, from six o'clock on. */
export const sledNight = (ymd: string, hour: number): boolean => ymd.endsWith('-12-24') && hour >= 18;

/** The sheet the buildings come on: cells of one size, a row at a time. */
export const CELL = { w: 280, h: 204, foot: 198, cols: 11 } as const;
export const cellAt = (i: number): { x: number; y: number } => ({ x: (i % CELL.cols) * CELL.w, y: Math.floor(i / CELL.cols) * CELL.h });
