/*
 * 福笑いを、あなたが持つ側。画面のことは何も知らない。
 * ひとりのとき: あなたが目かくしで、まわりの家族が声で教える。だれもまちがえない。みんな、自分から見た右と左で言う。
 * 家族とのとき（voices が空）: ほんとうに目をつぶった人が、指で動かす。声は、本物の家族。
 */
import { EDGE, PARTS, PEOPLE, WORDS, FACES, dice, toPaper } from './logic.js';

/* every: 声と声のあいだの秒。old: 何秒前の手を見て言うか。sway: ものが二重に見えて、「そこ」がゆれる */
export const VOICES = {
  otouto: { every: 0.7, old: 0, sway: 0 },
  haha: { every: 0.85, old: 0, sway: 0 },
  jii: { every: 1.1, old: 1.2, sway: 0 },
  chichi: { every: 0.8, old: 0, sway: 24 },
  baa: { every: 0.95, old: 0, sway: 0 },
};
const ALL = ['otouto', 'haha', 'baa', 'jii', 'chichi'];
/** 声をかける人。さいごは、つぎつぎに別の人が言う（1人だけ聞いていては、先へ進めない） */
export const TURNS = [
  { face: 'neko', who: ['otouto'], name: '弟', seat: 'となりから言う' },
  { face: 'daruma', who: ['haha'], name: 'お母さん', seat: 'むかいから言う' },
  { face: 'hitsuji', who: ['jii'], name: 'おじいちゃん', seat: '少しまえを見て言う' },
  { face: 'kame', who: ['chichi'], name: 'お父さん', seat: '紙が 2枚に見えている' },
  { face: 'oni', who: ['baa'], name: 'おばあちゃん', seat: '左から言う' },
  { face: 'otafuku', who: ALL, name: 'みんなで', seat: '口ぐちに言う' },
];
/** これより近ければ「そこ！」 */
export const HERE = 13;
export const FAR = 95;
export const NEAR = 34;
export const LAUGH = 4;

export function beginMe(round, seed = 1, family = false) {
  const luck = dice(seed);
  const r = family ? { face: Object.keys(FACES)[round % Object.keys(FACES).length], who: [] } : TURNS[round];
  const g = { me: true, family, round, face: r.face, t: 0, i: 0, who: PEOPLE.otouto, whoId: 'me', turns: family ? ['me'] : [...r.who], put: {}, x: 0, y: 0, dir: [0, 0], lean: 0, over: false, events: [], track: [], luck, voices: r.who, next: 0, last: '', n: 0 };
  hold(g);
  return g;
}
/** つぎの紙が、手に。どこから始まるかは、毎回ちがう */
function hold(g) {
  g.x = (g.luck() < 0.5 ? -1 : 1) * (40 + g.luck() * 80);
  g.y = g.family ? 170 : 90 + g.luck() * 80;
  g.lean = 0;
  g.track = [[g.t, g.x, g.y]];
  g.next = g.t + 0.5;
  g.n = 2;
  g.last = '';
}
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
export function drag(g, dx, dy) {
  if (g.over) return;
  g.x = clamp(g.x + dx, EDGE.x);
  g.y = clamp(g.y + dy, EDGE.y);
  g.lean += (clamp(dx, 8) * 0.03 - g.lean) * 0.2;
}
export function drop(g) {
  if (g.over) return;
  const id = PARTS[g.i];
  g.put[id] = { x: g.x, y: g.y, r: g.lean * 0.6 };
  g.events.push({ type: 'put', id, x: g.x, y: g.y });
  g.i++;
  if (g.i >= PARTS.length) g.over = true;
  else hold(g);
}
/** その人に見えている手から、いま言う言葉。向きは、その人にとっての右と左 */
export function words(g, id) {
  const { old, sway } = VOICES[id];
  const seen = g.track.findLast((q) => q[0] <= g.t - old) ?? g.track[0];
  const goal = FACES[g.face].at[PARTS[g.i]];
  const dx = goal[0] + Math.sin(g.t * 1.9) * sway - seen[1];
  const dy = goal[1] + Math.cos(g.t * 1.3) * sway * 0.6 - seen[2];
  if (Math.hypot(dx, dy) < HERE) return { word: 'soko', far: 0 };
  const flat = Math.abs(dx) > Math.abs(dy);
  const way = flat ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  const turn = PEOPLE[id].turn;
  const word = Object.keys(WORDS).find((w) => {
    const [x, y] = toPaper(WORDS[w], turn);
    return x === way[0] && y === way[1];
  });
  return { word, far: Math.max(Math.abs(dx), Math.abs(dy)) };
}
const SAY = { up: '上', down: '下', left: '左', right: '右', soko: 'そこ！' };
export const spoken = ({ word, far }) => (word === 'soko' ? SAY.soko : far > FAR ? `もっと${SAY[word]}` : far < NEAR ? `ちょい${SAY[word]}` : SAY[word]);
export function tickMe(g, dt) {
  if (g.over) return;
  g.t += dt;
  g.lean *= 1 - Math.min(1, dt * 4);
  g.track.push([g.t, g.x, g.y]);
  if (g.track.length > 240) g.track.splice(0, 60);
  if (!g.voices.length || g.t < g.next) return;
  const others = g.voices.filter((id) => id !== g.last);
  const id = others.length ? others[Math.floor(g.luck() * others.length)] : g.voices[0];
  // まゆを置くころには、できかけの顔がおかしくて、3回に2回は言葉にならない
  g.n++;
  if (g.i >= LAUGH && g.n % 3) {
    g.next = g.t + 0.62;
    g.last = id;
    g.events.push({ type: 'call', id, word: 'haha', text: g.n % 3 === 1 ? 'ぷっ' : 'あはは' });
    return;
  }
  const say = words(g, id);
  g.next = g.t + (others.length ? 0.9 : VOICES[id].every);
  g.last = id;
  g.events.push({ type: 'call', id, word: say.word, text: spoken(say) });
}
