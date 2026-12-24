/**
 * 「町の音」, the third channel: no voice and no tune. A microphone stands somewhere in the town for ten minutes at a
 * time, and one hears what is there. Every sound is written down here as numbers and made on the device (sound.ts).
 */
import { mulberry } from './rng';
import type { Sky } from './clock';

/** A breath of noise (`hiss`) or a note (`tone`), sliding from one pitch to another. */
export interface Noise {
  at: number;
  len: number;
  kind: 'hiss' | 'tone';
  from: number;
  to: number;
  gain: number;
  /** Seconds until it is loudest; a knock has none. */
  rise: number;
  /** -1 left, 1 right. */
  side: number;
  /** 0 beside the microphone, 1 across the town. */
  far: number;
  /** How narrow the noise is. */
  q?: number;
}
export type SpotId = 'hashi' | 'eki' | 'koya' | 'pan' | 'pool' | 'hata' | 'hatake';
export interface Spot {
  id: SpotId;
  name: string;
  /** Where in the picture it stands (draw.ts). */
  x: number;
  y: number;
  /** From this hour to that one there is something to hear. */
  open: readonly [number, number];
  /** Some places are quieter by nature: brought up to where one can hear them. */
  loud: number;
  /** Shown one at a time, two minutes each. No voice says them. */
  words: readonly string[];
}

export const SPOTS: readonly Spot[] = [
  { id: 'hashi', name: '橋の下', x: 840, y: 700, open: [0, 24], loud: 1.3, words: [
    '川の音です。橋の緑の半分も青の半分も、下の水は同じ音です。',
    'ときどき、上をだれかが渡ります。',
    'マイクは石の上です。去年、1回だけ流されました。',
    '石の下で、なにかがときどき、ぽこ、といいます。',
    'このあたりは、夜のほうがよく聞こえます。' ] },
  { id: 'eki', name: '終点の駅', x: 1180, y: 610, open: [0, 24], loud: 5, words: [
    'カチ、カチというのが、3分進んだ時計です。',
    '列車は、見えるまえに聞こえます。',
    '待合室のストーブの前が、いちばん人気です。',
    '時計の音は、3分進んでいても、速くはありません。',
    'マイクは、忘れものとまちがえられないように、名札をつけてあります。' ] },
  { id: 'koya', name: '観測小屋の中', x: 1390, y: 640, open: [0, 24], loud: 3.4, words: [
    'ストーブに、やかんがのっています。',
    'ぱち、というのは、まきの音です。',
    '観測は、いま休みです。やかんだけ、見ています。',
    '風の強さは、屋根の風車がかぞえています。',
    'お湯は、わいてもすぐには使いません。' ] },
  { id: 'pan', name: 'パン屋の裏口', x: 960, y: 620, open: [3, 8], loud: 3.2, words: [
    'どん、というのは、生地を台にうつ音です。',
    '粉をふるっています。くしゃみは、がまんしています。',
    'まだだれも起きていない時間に、ここだけ忙しいです。',
    'マイクが白くなるので、毎朝はたいています。',
    'においは、放送できません。' ] },
  { id: 'pool', name: 'プールのふち', x: 540, y: 640, open: [7, 21], loud: 6, words: [
    '釣りの人がいるので、しずかにしています。',
    '水の音は、うきが動いた音です。',
    'きょうは、まだ釣れていません。',
    'となりで、だれかがおにぎりの包みをあけました。',
    'ふちに、ひじをつかないでください。マイクがゆれます。' ] },
  { id: 'hata', name: '役場の旗のところ', x: 330, y: 520, open: [7, 17], loud: 3, words: [
    'ばたばたというのが、あがっているシャツです。',
    'カン、というのは、ひもの金具がさおに当たる音です。',
    '風のない日は、しずかすぎて、係が見にきます。',
    '下の長ぐつの列は、音がしません。',
    '5時になると、係の人がおろしにきます。' ] },
  { id: 'hatake', name: 'かかしの畑', x: 1520, y: 620, open: [5, 19], loud: 4.4, words: [
    'かかしは、しゃべりません。風の音です。',
    'スズメがいます。かかしを、こわがっていません。',
    '帽子の麦わらが、すれる音がします。',
    '遠くに、列車が聞こえることがあります。',
    'かかしのとなりに立つと、マイクもかかしに見えます。' ] },
];

/** Ten minutes in one place. */
export const STAY = 5;
/** The microphone of slot `n`: round the open places in turn; the next is never the one before, also when the hour changes them. */
export function spotAt(n: number): Spot {
  const stay = Math.floor(n / STAY);
  const pick = (at: number, skip = 0): Spot => {
    const hour = Math.floor((at * STAY) / 30) % 24;
    const open = SPOTS.filter((s) => hour >= s.open[0] && hour < s.open[1]);
    return open[(at + skip) % open.length];
  };
  const here = pick(stay);
  return (stay * STAY) % 30 === 0 && here === pick(stay - 1) ? pick(stay, 2) : here;
}
export const wordsAt = (n: number): string => spotAt(n).words[((n % STAY) + STAY) % STAY];

const SLOT_LEN = 120;

/** Everything that is heard in slot `n` at its place, in order. */
export function noisesOf(n: number, sky: Sky): Noise[] {
  const spot = spotAt(n);
  const hour = Math.floor(n / 30) % 24;
  const r = mulberry(n * 31 + 7);
  const out: Noise[] = [];
  const add = (x: Partial<Noise> & Pick<Noise, 'at' | 'len' | 'from' | 'gain'>) => {
    if (x.at >= 0 && x.at < SLOT_LEN) out.push({ kind: 'hiss', to: x.from, rise: 0.005, side: 0, far: 0.2, ...x, gain: x.gain * spot.loud });
  };
  /** A sound that never stops: pieces that overlap, each a little different. */
  const bed = (from: number, gain: number, wander: number, q = 0.7, far = 0.1) => {
    for (let at = 0; at < SLOT_LEN; at += 4) {
      const k = 1 + (r() - 0.5) * wander;
      add({ at, len: 7.6, rise: 3.6, from: from * k, to: from * (1 + (r() - 0.5) * wander), gain: gain * (0.8 + r() * 0.4), side: (r() - 0.5) * 0.9, far, q });
    }
  };
  /** Something now and then, `apart` seconds on the average. */
  const now = (apart: number, make: (at: number) => void) => {
    for (let at = r() * apart; at < SLOT_LEN; at += apart * (0.4 + r() * 1.2)) make(at);
  };
  const train = (at: number, far: number) => {
    add({ at, len: 24, rise: 11, from: 180, to: 320, gain: 0.5 * (1 - far * 0.6), side: -0.6, far, q: 0.6 });
    for (let i = 0; i < 24; i++) {
      const loud = Math.sin(((i + 1) / 25) * Math.PI);
      for (const d of [0, 0.17]) add({ at: at + 2 + i * 0.86 + d, len: 0.1, from: 240, to: 130, gain: 0.55 * loud * (1 - far * 0.7), side: -0.6 + (i / 24) * 1.2, far, q: 1.4 });
    }
  };

  // The weather is heard everywhere outside
  const inside = spot.id === 'koya';
  if (sky === 'rain') {
    bed(inside ? 700 : 3200, inside ? 0.1 : 0.12, 0.3, 0.5);
    if (!inside) now(0.35, (at) => add({ at, len: 0.05, kind: 'tone', from: 900 + r() * 1500, to: 700, gain: 0.012 + r() * 0.02, side: r() * 2 - 1, far: 0.1 }));
  } else if (sky === 'wind' || spot.id === 'hata' || spot.id === 'hatake') bed(420, sky === 'wind' ? 0.3 : 0.12, 1.1, 1.3, inside ? 0.8 : 0.2);
  else bed(260, 0.05, 0.5, 0.6, 0.4);

  if (spot.id === 'hashi') {
    bed(620, 0.2, 0.35, 0.6);
    bed(1900, 0.07, 0.4, 0.8);
    now(0.42, (at) => {
      const f = 330 + r() * 620;
      add({ at, len: 0.06 + r() * 0.09, kind: 'tone', from: f, to: f * (1.3 + r() * 0.7), rise: 0.012, gain: 0.015 + r() * 0.045, side: r() * 1.6 - 0.8, far: 0.25 });
    });
    now(47, (at) => {
      const way = r() < 0.5 ? 1 : -1;
      for (let i = 0; i < 13; i++) add({ at: at + i * 0.56, len: 0.16, from: 150, to: 80, gain: 0.8 * Math.sin(((i + 1) / 14) * Math.PI), side: way * (i / 6 - 1) * 0.8, far: 0.35, q: 1.6 });
    });
  }
  if (spot.id === 'eki') {
    for (let at = 0; at < SLOT_LEN; at++) add({ at, len: 0.035, from: at % 2 ? 2100 : 2700, to: 1500, gain: 0.3, side: 0.15, far: 0.45, q: 3 });
    now(5, (at) => add({ at, len: 0.03, from: 2400, to: 900, gain: 0.05 + r() * 0.14, side: -0.5, far: 0.3, q: 2 }));
    if (hour >= 5 && n % 2 === 0) train(20 + r() * 50, 0.55);
  }
  if (spot.id === 'koya') {
    bed(5200, 0.018, 0.2, 1.2, 0.15);
    bed(130, 0.16, 0.3, 0.8, 0.1);
    now(1.7, (at) => add({ at, len: 0.02 + r() * 0.03, from: 1700 + r() * 1900, to: 700, gain: 0.05 + r() * 0.26, side: -0.4 + r() * 0.3, far: 0.25, q: 1.5 }));
    // The lid of the kettle
    now(9, (at) => {
      for (let i = 0; i < 4 + r() * 6; i++) add({ at: at + i * (0.09 + r() * 0.03), len: 0.05, kind: 'tone', from: 1980, to: 1940, gain: 0.02 + r() * 0.02, side: 0.35, far: 0.2 });
    });
  }
  if (spot.id === 'pan') {
    for (let at = 1; at < SLOT_LEN; at += 13) {
      for (let i = 0; i < 5; i++) add({ at: at + i * 1.05 + r() * 0.08, len: 0.2, from: 190, to: 70, gain: 0.85 + r() * 0.3, side: -0.2, far: 0.2, q: 1.2 });
      for (let i = 0; i < 10; i++) add({ at: at + 6.4 + i * 0.42, len: 0.24, rise: 0.09, from: 4200, to: 5600, gain: 0.05, side: i % 2 ? 0.35 : 0.15, far: 0.15, q: 0.8 });
    }
    bed(100, 0.16, 0.2, 0.9);
  }
  if (spot.id === 'pool') {
    now(7, (at) => {
      for (let i = 0; i < 2 + r() * 2; i++) add({ at: at + i * 0.22, len: 0.1, kind: 'tone', from: 520 + r() * 240, to: 1150, rise: 0.01, gain: 0.05 * (1 - i * 0.2), side: 0.2, far: 0.4 });
    });
    now(3, (at) => add({ at, len: 0.9, rise: 0.35, from: 900, to: 600, gain: 0.05, side: r() - 0.5, far: 0.3, q: 0.9 }));
    if (n % STAY === 3) for (let i = 0; i < 16; i++) add({ at: 6 + i * (0.12 + r() * 0.1), len: 0.05 + r() * 0.06, from: 3500 + r() * 2600, to: 3000, gain: 0.05, side: 0.6, far: 0.1, q: 0.8 });
  }
  if (spot.id === 'hata') {
    now(sky === 'wind' ? 0.3 : 0.75, (at) => add({ at, len: 0.12 + r() * 0.1, rise: 0.02, from: 700 + r() * 500, to: 260, gain: 0.1 + r() * 0.22, side: 0.2, far: 0.12, q: 0.7 }));
    now(sky === 'wind' ? 2.4 : 5, (at) => add({ at, len: 1.1, kind: 'tone', from: 1320, to: 1316, gain: 0.03 + r() * 0.03, side: -0.25, far: 0.4 }));
  }
  if (spot.id === 'hatake') {
    now(1.1, (at) => add({ at, len: 0.3, rise: 0.12, from: 5200, to: 3600, gain: 0.02 + r() * 0.04, side: r() - 0.5, far: 0.05, q: 0.7 }));
    if (sky !== 'rain' && hour >= 6 && hour < 17) now(3.4, (at) => {
      const side = r() * 1.6 - 0.8;
      const f = 3300 + r() * 900;
      for (let i = 0; i < 2 + r() * 3; i++) add({ at: at + i * 0.17, len: 0.08, kind: 'tone', from: f, to: f * 1.32, rise: 0.02, gain: 0.016, side, far: 0.35 });
    });
    if (n % 4 === 0) train(40, 0.95);
  }
  return out.sort((a, b) => a.at - b.at);
}
