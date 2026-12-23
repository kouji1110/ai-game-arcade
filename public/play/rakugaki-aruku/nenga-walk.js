/*
 * 歩いてとどく年賀状: いま、どこを歩いているか。画面のことは書かない。
 * 速さは、その子を平らな道で1分歩かせて、はかる。道のりは、その速さで、出発から元日まで歩ける長さ。
 */
import { FPS, courseOf, createSim } from './sim.js';

const MINUTE = 60000;
const DAY = 1440 * MINUTE;
const JST = 9 * 60 * MINUTE;
const STALL = 4 * FPS; // 4秒で40cmも進まなければ、ころんで動けなくなっている

/**
 * ずっと歩きつづける。ころんで動けなくなったら、立ちなおして、そこからまた歩く。
 * at は出発から進んだ長さ（100 で 1m）、falls は立ちなおした回数。
 */
export function createWalker(rig, genes) {
  const road = courseOf('hiroba');
  const w = { sim: createSim(rig, genes, road), at: 0, base: 0, falls: 0, step };
  let mark = 0;
  function step() {
    w.sim.step();
    const d = w.sim.distance();
    if (Number.isFinite(d) && Math.abs(d) < 1e6) w.at = w.base + d;
    if (w.sim.frame % STALL) return;
    if (w.at - mark < 40) {
      w.base = w.at;
      w.falls++;
      w.sim = createSim(rig, genes, road);
    }
    mark = w.at;
  }
  return w;
}
/** 1分に進む長さ（m）。ほとんど進めない子も、少しは進む。 */
export function paceOf(rig, genes) {
  const w = createWalker(rig, genes);
  for (let i = 0; i < 60 * FPS; i++) w.step();
  return Math.max(0.5, Math.round(w.at / 10) / 10);
}
/** 年賀状になる、つぎの元日の0時（日本時間）。正月の7日までは、もうすぎているので null。 */
export function newYear(now) {
  const d = new Date(now + JST);
  if (d.getUTCMonth() === 0 && d.getUTCDate() <= 7) return null;
  return Date.UTC(d.getUTCFullYear() + 1, 0, 1) - JST;
}
/** あしたの朝7時（日本時間）。 */
export const tomorrow = (now) => Math.floor((now + JST) / DAY) * DAY + DAY - JST + 7 * 60 * MINUTE;
/** 着く日で、何になるかが決まる。1月15日までは年賀状、12月24日と25日はクリスマスカード、ほかは手紙。 */
export const KINDS = { nenga: '年賀状', xmas: 'クリスマスカード', letter: '手紙' };
export function kindOf(due) {
  const d = new Date(due + JST);
  const [m, day] = [d.getUTCMonth(), d.getUTCDate()];
  if (m === 0 && day <= 15) return 'nenga';
  return m === 11 && (day === 24 || day === 25) ? 'xmas' : 'letter';
}

/** いまの場所。m はこの旅で歩いた長さ、all は着くまでの長さ、left は残りのミリ秒。 */
export function whereIs({ depart, due }, pace, now) {
  const gone = Math.max(0, Math.min(due, now) - depart);
  return { m: (gone / MINUTE) * pace, all: ((due - depart) / MINUTE) * pace, left: Math.max(0, due - now), arrived: now >= due };
}

export const lengthText = (m) => (m < 1000 ? `${Math.round(m)}m` : m < 1e5 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m / 1000).toLocaleString('en-US')}km`);
export function leftText(ms) {
  const min = Math.ceil(ms / MINUTE);
  const [d, h, m] = [Math.floor(min / 1440), Math.floor((min % 1440) / 60), min % 60];
  if (d) return h ? `${d}日と${h}時間` : `${d}日`;
  return h ? `${h}時間${m ? `${m}分` : ''}` : `${m}分`;
}
/** 東京駅から線路ぞいに歩いたら、どのあたりか（東海道・山陽新幹線の営業キロ）。 */
const STATIONS = [[6.8, '品川'], [28.8, '横浜'], [83.9, '小田原'], [104.6, '熱海'], [180.2, '静岡'], [257.1, '浜松'], [366, '名古屋'], [513.6, '京都'], [552.6, '新大阪'], [589.5, '新神戸'], [732.9, '岡山'], [894.2, '広島'], [1174.9, '博多'], [1463.8, '鹿児島中央']];
export function townText(m) {
  const km = m / 1000;
  const past = STATIONS.filter(([at]) => at <= km);
  if (past.length === STATIONS.length) return '東京駅から歩いたなら、もう鹿児島の先の海です';
  if (!past.length) return km < 1 ? '' : '東京駅から歩いたなら、まだ品川の手前';
  const [at, name] = past[past.length - 1];
  const next = STATIONS[past.length];
  return km - at < (next[0] - at) * 0.35 ? `東京駅から歩いたなら、${name}をすぎたあたり` : `東京駅から歩いたなら、もうすぐ${next[1]}`;
}
