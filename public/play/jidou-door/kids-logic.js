/* こどもと遊ぶ「だれの かげ？」のきまり。画面のことは、ここにはない。
   あなたは自動ドア。すりガラスに、だれかの影がうつる。押しているあいだだけ、少しずつ開く。
   失敗はない。早くはなすと、お客さんがはさまるだけ（もう一度押せば通れる）。 */

/** need: 通れる開きぐあい（1で全開）、dur: 通りぬける秒数、at: からだが戸口にあるあいだ、n: 何びき */
export const GUESTS = {
  neko: { need: 0.3, dur: 2.6 },
  kaiju: { need: 0.5, dur: 3 },
  noppo: { need: 0.44, dur: 3.4 },
  negi: { need: 0.42, dur: 3.2 },
  hebi: { need: 0.2, dur: 7, at: [0.05, 0.8] },
  ahiru: { need: 0.28, dur: 2.4, n: 6 },
  zou: { need: 0.94, dur: 4.6 },
  kirin: { need: 0.46, dur: 4.6, at: [0.4, 0.64] },
  obake: { need: 0, dur: 3.6 },
  ari: { need: 0.07, dur: 4.4 },
  fuusen: { need: 0.74, dur: 3.4 },
  kaeru: { need: 0.6, dur: 3.2 },
  hitsuji: { need: 0.45, dur: 3.6 },
};
const AT = [0.3, 0.58];
export const ROUND = 7;
/** 影が、だれのものか分かりやすい順。1人めはここから */
const FIRST = ['neko', 'kaiju', 'negi'];
/** さいごに来る、大きいお客さん */
const LAST = ['zou', 'kirin', 'fuusen'];

export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 7にんのお客さん。影のないおばけと、小さすぎるありは、どちらか1人だけ、まん中あたりに来る。 */
export function lineUp(seed) {
  const r = dice(seed);
  const pick = (list) => list.splice(Math.floor(r() * list.length), 1)[0];
  const first = pick([...FIRST]);
  const last = pick([...LAST]);
  const odd = pick(['obake', 'ari']);
  const long = pick(['hebi', 'ahiru']);
  const rest = Object.keys(GUESTS).filter((id) => ![first, last, 'obake', 'ari', long].includes(id));
  const mid = [long, pick(rest), pick(rest), pick(rest)];
  const out = [];
  while (mid.length) out.push(pick(mid));
  out.splice(2, 0, odd);
  return [first, ...out, last];
}

export function open(seed = 1) {
  return { order: lineUp(seed), i: 0, door: 0, down: false, lock: false, held: 0, ph: 'gap', t: 0, parts: [], stuck: 0, pinched: {}, seen: [], over: false, events: [] };
}
const fresh = (id) => Array.from({ length: GUESTS[id].n ?? 1 }, () => 0);
const inDoor = (id, p) => {
  const [a, b] = GUESTS[id].at ?? AT;
  return p > a && p < b;
};
export const guestOf = (w) => (w.over ? null : w.order[w.i]);
/** 影がすりガラスの前まで来ているか（0〜1） */
export const near = (w) => (w.ph === 'gap' ? 0 : w.ph === 'come' ? Math.min(1, w.t / 1.5) : 1);

export function step(w, dt) {
  if (w.over) return;
  w.t += dt;
  // みんな入ったら、戸は自分でしまる。指をいちどはなすまで、つぎの人には開かない
  if (!w.down) w.lock = false;
  else if (w.ph === 'gap') w.lock = true; // だれもいないうちから押していても、開かない
  const push = w.down && !w.lock;
  w.held = push ? w.held + dt : 0;
  const id = w.order[w.i];
  const q = GUESTS[id];

  // 戸
  const was = w.door;
  if (push) {
    if (w.door === 0) w.events.push('open');
    w.door = Math.min(1, w.door + dt * 0.95);
  } else {
    w.door = Math.max(0, w.door - dt * 1.1);
    if (w.door === 0 && was > 0) w.events.push('shut');
  }
  // はさまる: 戸は、からだのところで止まる
  const body = w.ph === 'pass' && w.parts.some((p) => inDoor(id, p)) ? q.need * 0.84 : 0;
  if (w.door < body) {
    w.door = Math.min(body, was);
    if (!w.stuck) {
      w.events.push('pinch');
      w.pinched[id] = (w.pinched[id] ?? 0) + 1;
    }
    w.stuck += dt;
  } else if (w.door >= q.need) w.stuck = 0;
  else if (w.stuck) w.stuck += dt;

  if (w.ph === 'gap') {
    // 戸がしまるまで、つぎの人は来ない（影を見てほしいから）
    if (w.door === 0 && w.t > (w.i ? 0.35 : 1.6)) Object.assign(w, { ph: 'come', t: 0, parts: fresh(id), stuck: 0 });
    return;
  }
  if (w.ph === 'come') {
    if (w.t >= 1.5) Object.assign(w, { ph: 'wait', t: 0, knock: 3.6 });
    return;
  }
  const may = w.door >= q.need;
  if (w.ph === 'wait') {
    if (q.need === 0 ? w.t > 2 : may) {
      Object.assign(w, { ph: 'pass', t: 0 });
      w.events.push('enter');
    } else if (w.t > w.knock) {
      w.knock += 3.6;
      if (id !== 'obake') w.events.push('knock');
    }
    return;
  }
  // 通る
  const [a, b] = q.at ?? AT;
  w.parts = w.parts.map((p, k) => {
    if (k && w.parts[k - 1] < b + 0.02) return p;
    if (p <= b && !may) return p > a ? p : Math.min(a, p + dt / q.dur);
    const n = Math.min(1, p + dt / q.dur);
    if (p < b && n >= b) w.events.push('in');
    return n;
  });
  if (w.down && w.parts.every((p) => p > b + 0.12)) w.lock = true;
  if (w.parts.every((p) => p >= 1)) {
    w.seen.push(id);
    if (w.seen.length === w.order.length) {
      w.over = true;
      w.events.push('over');
    } else Object.assign(w, { i: w.i + 1, ph: 'gap', t: 0, stuck: 0, parts: [] });
  }
}
