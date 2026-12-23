/*
 * はじめての夜。札を読ませずに、歩きながら教える。画面のことは何も知らない。
 *   1けんめ: だまっていると輪が広がり、火に届く。そこで打つ
 *   2けんめ: となりで赤ちゃんが寝ている。輪に入ったら、長押しでちぢめて打つ
 * すんだら、そのまま12月25日の夜になる。ここまでは、点にも提灯にも数えない。
 */
import { DT, FAR, GROW, LAMPS, SLOTS, WALK, hears, onRoute, open, ringOf, step } from './logic.js';

const FIRE = 6; // 1けんめ。歩きだして2秒半で、輪が届く
const LIFE = 17;
const OVER = 7; // 輪に、これだけはっきり入ったら、立ち止まって待つ
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const alight = () => ({ left: LIFE, life: LIFE, mimi: false, heard: false });

/**
 * 2けんめの火と、町の赤ちゃん2人の家。赤ちゃんは火の少しあとで輪に入り、ちぢめれば火だけになる。
 * at: いま歩いている所、reach: いまの輪
 */
export function pair(at, reach) {
  const path = [];
  for (let t = 0.1; t < 7; t += 0.1) path.push({ t, r: Math.min(FAR, reach + GROW * t), ...onRoute(at + WALK * t) });
  const enters = (s, over = 0) => path.find((p) => dist(p, s) + over <= p.r);
  /** @type {any} */
  let best = null;
  SLOTS.forEach((f, i) => {
    const tf = enters(f)?.t;
    if (!tf || tf < 1.4) return;
    SLOTS.forEach((b, k) => {
      const stop = enters(b, OVER); // ここで立ち止まる
      if (k === i || !stop || stop.t < tf) return;
      const room = dist(stop, b) - dist(stop, f);
      const score = Math.min(45, room) - 10 * Math.abs(stop.t - tf - 0.7) - 6 * tf;
      if (!best || score > best.score) best = { fire: i, baby: k, room, tf, stop, score };
    });
  });
  // もう1人は、いちばん遠い所
  const far = SLOTS.map((s, i) => ({ i, d: i === best.fire || dist(s, SLOTS[best.baby]) < 91 ? -1 : dist(s, best.stop) }));
  best.other = far.sort((a, b) => b.d - a.d)[0].i;
  return best;
}

export function firstNight(w) {
  const night = w.night;
  let stage = 1;
  let rest = 0; // 火が消えてからの秒
  let missed = 9; // 早まって打ってからの秒
  let cry = 0; // 赤ちゃんが泣いてからの秒
  let cried = null;
  let halt = false;
  let babies = [];
  let fire = w.houses[FIRE];
  let ring, fireIn, baby, babyIn, clear;
  const look = () => {
    ring = ringOf(w);
    fireIn = Boolean(fire.fire) && hears(ring, fire);
    baby = w.houses.filter((h) => h.kind === 'aka' && h.awake <= 0).sort((a, b) => dist(a, ring) - dist(b, ring))[0];
    babyIn = Boolean(baby) && hears(ring, baby);
    clear = !baby || dist(baby, ring) - dist(fire, ring) > 20; // ちぢめれば、火だけになる
    const over = babyIn ? baby : fire;
    halt = fireIn && (stage === 1 || babyIn || !baby) && clear && ring.r - dist(over, ring) > OVER;
  };
  for (const h of w.houses) h.kind = 'ie';
  w.fires.length = 0;
  fire.fire = alight();
  look();

  return {
    done: false,
    get stage() { return stage; },
    get halt() { return halt; },
    clapped() { missed = fireIn ? 9 : 0; },
    cried(h) { cried = h; cry = 0; },
    step() {
      const { at, reach } = w;
      step(w);
      if (halt && !w.hold) Object.assign(w, { at, reach, pos: onRoute(at) }); // 届いたら、立ち止まって待つ
      if (w.hold && clear) w.reach = Math.max(w.reach, Math.min(reach, dist(fire, w.pos) + 5)); // ちぢめすぎない
      w.t = 0;
      w.lamps = Math.max(LAMPS - 1, w.lamps);
      missed += DT;
      cry += DT;
      if (fire.fire) fire.fire.left = Math.max(fire.fire.left, LIFE * 0.55); // ぼやにならない
      else if ((rest += DT) > (stage === 1 ? 1.2 : cried ? 3.2 : 1.3)) {
        if (stage === 2) return void (this.done = true);
        const p = pair(w.at, w.reach);
        babies = [p.baby, p.other];
        for (const i of babies) w.houses[i].kind = 'aka';
        fire = w.houses[p.fire];
        fire.fire = alight();
        fire.awake = 0;
        stage = 2;
        rest = 0;
      }
      look();
    },
    /** いま言うこと。{ text, house（その家のそば）か、なければ夜回りのそば, hand: 'tap' | 'hold' } */
    line(say) {
      if (cried && cry < 3.6) return { text: say.cry, house: cried };
      if (!fire.fire) return null;
      if (fireIn && babyIn && clear) return w.hold ? { text: say.shrink } : { text: say.hold, hand: 'hold' };
      if (w.hold && fireIn && baby) return { text: say.release };
      if (fireIn && (stage === 1 || !baby)) return { text: say.clap, hand: 'tap' };
      if (w.sounds.length) return null;
      if (missed < 2.6) return { text: say.far, house: fire };
      return stage === 1 ? { text: say.fire, house: fire } : baby ? { text: say.baby, house: baby } : null;
    },
    /** ここから、25日の夜。歩いている所と輪は、そのまま続く */
    night(seed) {
      const n = open(night, seed);
      n.houses.forEach((h, i) => (h.kind = babies.includes(i) ? 'aka' : 'ie'));
      n.homes = n.houses.filter((h) => h.kind === 'ie').map((h) => h.i);
      return Object.assign(n, { at: w.at, pos: w.pos, reach: w.reach, quiet: w.quiet, hold: w.hold, held: w.held });
    },
  };
}
