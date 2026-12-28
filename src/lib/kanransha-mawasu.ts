/**
 * 観覧車を回す (/machi/kanransha/mawasu/): the other end of the ride. The visitor holds the button of the wheel;
 * six riders ask one thing each and tell afterwards what they saw. Pure: how the wheel moves, slides and is
 * braked, and how each turn is judged. The screen is src/scripts/machi/kanransha-mawasu.ts.
 * No line may touch on what happened in the うそさがし of the wheel (src/data/uso/kanransha.ts).
 */

/** Turns of the wheel a second, at its fastest. */
export const VMAX = 0.07;
/** From standing to the fastest in 2.5 seconds; from the fastest to standing in 1.6. */
export const ACC = VMAX / 2.5;
export const DEC = VMAX / 1.6;
/** Faster than this the baby wakes. */
export const GENTLE = 0.05;
/** This near the platform (in turns) one can get out. */
export const HOME = 0.06;
/** How near the top or the mark is still right, and still only a little off (in turns). */
export const NEAR = { ok: 0.035, off: 0.14, shipOff: 0.12 } as const;
/** Where the mark for the ship is: on the right, on the way up. */
export const MARK = 0.3;
/** Seconds from the first press until the ship is under the wheel. */
export const SHIP_AT = 15;
export const COUNT = 3;
/** The watchmaker's round, in seconds from the first press; how far off is still right, and still only a little off. */
export const ROUND = 30;
export const NEAR_ROUND = { ok: 3, off: 8 } as const;
/** The paints of the wheel on the map (machi-yuen.ts, which would bring its drawing with it). */
export const PAINTS = ['#e5352b', '#f08a2c', '#ffd21e', '#7fb24a', '#3f9a6d', '#3fa7a0', '#3f7fb5', '#5a5fb0', '#8a56c2', '#c9546a', '#f2a7b5', '#fffdf6'] as const;

export interface Wheel {
  /** Turns made since the rider got in; the fraction is where the gondola hangs, 0 the platform, 0.5 the top. */
  turn: number;
  v: number;
}
export function step(w: Wheel, held: boolean, dt: number): Wheel {
  const v = held ? Math.min(VMAX, w.v + ACC * dt) : Math.max(0, w.v - DEC * dt);
  return { turn: w.turn + ((w.v + v) / 2) * dt, v };
}
/** How far the wheel still goes after the button is let go. */
export const slide = (v: number): number => (v * v) / (2 * DEC);
/** 0 at the platform, 1 at the top. */
export const heightOf = (turn: number): number => (1 - Math.cos(turn * Math.PI * 2)) / 2;
/** The angle between the gondola and a place on the wheel, in turns, at most 0.5. */
export const apart = (turn: number, place: number): number => {
  const d = (((turn - place) % 1) + 1) % 1;
  return Math.min(d, 1 - d);
};

/** 0: it went well. 1: a little off. 2: far off. For 部長, who asked for nothing: how many times he went round. */
export type Grade = 0 | 1 | 2;
export type Ask = 'top' | 'nonstop' | 'gentle' | 'ship' | 'clock' | 'free';
export interface Rider {
  ask: Ask;
  name: string;
  request: string;
  /** What is told after getting out, by grade; at most 60 letters each. */
  told: readonly [string, string, string];
}

export const RIDERS: readonly Rider[] = [
  {
    ask: 'top',
    name: 'パン屋の人',
    request: 'いちばん上で止めて、3つ数えさせてください。',
    told: [
      '上で3つ数えました。2つめでカモメと目が合って、3つめはカモメが鳴いてくれました。',
      'となりのかごの底が見えました。ガムが1つ付いていました。たぶん去年のです。',
      '低い所だったので売店を見て3つ数えました。冬なのに「氷」の旗が出たままでした。',
    ],
  },
  {
    ask: 'nonstop',
    name: '郵便屋さん',
    request: '高い所がこわいんです。1周するまで、1度も止めないでください。',
    told: [
      'ずっと靴を見ていました。左のひもが2回ほどけました。行きに1回、帰りに1回です。',
      '止まったときに外を見てしまいました。屋上でふとんを3回たたく人がいました。',
      'こわすぎて、見えた家の住所を手帳に12軒書きました。字は全部ななめです。',
    ],
  },
  {
    ask: 'gentle',
    name: '赤ちゃんを抱いた人',
    request: 'やっと寝たんです。速くなりすぎたら、はなしながら1周してください。',
    told: [
      '寝たままでした。わたしは波を数えて、41でいっしょに寝ました。',
      '途中で起きて窓をなめました。おかげでそこだけ町がよく見えます。',
      '大泣きでした。下の犬が2匹返事をして、町の南側だけにぎやかでした。',
    ],
  },
  {
    ask: 'ship',
    name: '弟が船にいる人',
    request: '弟の船が通ります。右の印で止めて、船が下を通るまで待ってください。',
    told: [
      '弟は甲板でわたしのみかんを食べていました。手をふったら皮をふり返しました。',
      '船は煙突だけ見えました。知らない色にぬりかえてありました。',
      '船は見えず、八百屋の屋根の上にサンダルが片方ありました。弟のに似ています。',
    ],
  },
  {
    ask: 'clock',
    name: '時計屋さん',
    request: 'ちょうど30秒で1周させてください。わたしの時計は止まっているので、数えるのはあなたです。',
    told: [
      '30秒でした。直した時計とくらべたら、町の時計のほうが全部4秒おくれていました。',
      'ねじが1本あまりました。でも動いています。あまったねじは売店の人にあげました。',
      '直りましたが、針が左に回ります。きのうに用がある人に売ろうと思います。',
    ],
  },
  {
    ask: 'free',
    name: 'カメの部長',
    request: 'ここは会議室かね。始まったら起こしてくれたまえ。',
    told: [
      'いい会議だった。窓の外はずっと同じで、資料も配られなかった。',
      '会議の途中で町が下へ行って、また戻ってきた。よくあることだ。',
      '海が2回下へ行った。2回とも同じ海だと思う。残業代は出るかね。',
    ],
  },
];
/** Said by the last rider, after what he saw. */
export const LAST_WORDS = 'つぎはあなたが乗る番です。押しててあげます。';

export interface Turn extends Wheel {
  rider: number;
  /** Seconds it has stood still where it is. */
  rest: number;
  /** Times it came to a stand on the way round. */
  stops: number;
  /** Seconds faster than the baby likes. */
  over: number;
  /** Seconds since the first press, or -1 before it. */
  clock: number;
  /** Set when the wish has come true or cannot any more; from then on only the way down is left. */
  grade: Grade | null;
  /** How far from the top or the mark, in degrees, when the grade was set there. */
  miss: number | null;
  /** The turn at which the wheel stops by itself. */
  brake: number | null;
  done: boolean;
}

export const newTurn = (rider: number): Turn => ({ rider, turn: 0, v: 0, rest: 0, stops: 0, over: 0, clock: -1, grade: null, miss: null, brake: null, done: false });

const degrees = (d: number) => Math.round(d * 360);
const atHome = (turn: number) => turn > 0.5 && apart(turn, 0) <= HOME;

/** One moment of a rider's turn. `held`: the button is down. */
export function advance(t: Turn, held: boolean, dt: number): Turn {
  if (t.done) return t;
  const ask = RIDERS[t.rider]!.ask;
  const next: Turn = { ...t, ...step(t, held, dt) };
  if (held && next.clock < 0) next.clock = 0;
  if (next.clock >= 0) next.clock += dt;
  if (next.brake !== null) {
    const left = Math.max(0, next.brake - next.turn);
    next.v = Math.min(next.v, Math.sqrt(2 * DEC * left));
    if (left < 0.002) Object.assign(next, { turn: next.brake, v: 0 });
  }
  next.rest = next.v === 0 && !held ? t.rest + dt : 0;
  if (ask === 'gentle' && next.v > GENTLE) next.over += dt;
  if (t.v > 0 && next.v === 0 && next.turn > 0.01 && next.turn < 1 - HOME) next.stops += 1;

  if (next.grade === null) {
    if (ask === 'top') {
      const d = apart(next.turn, 0.5);
      if (next.turn < 1 && d <= 0.22 && next.rest >= COUNT) Object.assign(next, { grade: d <= NEAR.ok ? 0 : d <= NEAR.off ? 1 : 2, miss: degrees(d) });
      // Round without stopping up there.
      else if (next.turn >= 1 - slide(VMAX)) next.grade = 2;
    } else if (ask === 'ship' && next.clock >= SHIP_AT) {
      const d = apart(next.turn, MARK);
      const still = next.v === 0;
      const grade: Grade = next.turn >= 1 ? 2 : still && d <= NEAR.ok ? 0 : (still && d <= NEAR.shipOff) || d <= NEAR.ok ? 1 : 2;
      Object.assign(next, { grade, miss: next.turn >= 1 ? null : degrees(d) });
    }
  }
  // The platform brakes by itself once there is nothing left to aim at; who has gone past it is stopped at the next time round.
  const downhill = ask === 'gentle' || ask === 'clock' || ((ask === 'top' || ask === 'ship') && next.grade !== null) || (ask === 'nonstop' && next.turn > 1 + HOME);
  if (downhill && next.brake === null) next.brake = Math.max(1, Math.ceil(next.turn + slide(next.v)));

  if (ask !== 'free' && next.v === 0 && atHome(next.turn) && (ask !== 'clock' || next.turn === next.brake) && (ask !== 'ship' || next.grade !== null)) return arrive(next);
  return next;
}

function arrive(t: Turn): Turn {
  const ask = RIDERS[t.rider]!.ask;
  let grade = t.grade;
  if (ask === 'nonstop') grade = Math.min(2, t.stops + (t.turn > 1 + HOME ? 1 : 0)) as Grade;
  if (ask === 'gentle') grade = t.over <= 0.8 ? 0 : t.over <= 5 ? 1 : 2;
  if (ask === 'clock') {
    const off = Math.abs(t.clock - ROUND);
    grade = off <= NEAR_ROUND.ok ? 0 : off <= NEAR_ROUND.off ? 1 : 2;
  }
  return { ...t, turn: Math.round(t.turn), grade: grade ?? 2, done: true };
}

/** 部長 gets out only when somebody speaks to him, at the platform. */
export const canWake = (t: Turn): boolean => RIDERS[t.rider]!.ask === 'free' && !t.done && t.v === 0 && apart(t.turn, 0) <= HOME;
export function wake(t: Turn): Turn {
  if (!canWake(t)) return t;
  const laps = Math.round(t.turn);
  return { ...t, turn: laps, grade: Math.min(2, laps) as Grade, done: true };
}

/** The five who asked for something: how many got it. */
export function tally(turns: readonly Turn[]): { ok: number; off: number; far: number } {
  const asked = turns.filter((t) => RIDERS[t.rider]!.ask !== 'free' && t.done);
  return { ok: asked.filter((t) => t.grade === 0).length, off: asked.filter((t) => t.grade === 1).length, far: asked.filter((t) => t.grade === 2).length };
}
