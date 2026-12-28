/* 画面のないところ: となりの人が、いつページをめくり、いつ気づくか */
import { live, under } from './books.js';

/** 持ちなおすところと、気づくところ（0..1） */
export const SHIFT = 0.6;
export const BACK = 0.18;
/** 火曜の人: 目をはなしてから親指をどけるまでと、見られてかくすまでの秒 */
export const EASE = 1.4;
export const COVER = 1.8;
export const GLANCE = 0.5;

export const start = (day, slow = false) => ({ day, slow, at: 0, t: 0, sus: 0, shift: false, show: false, hide: 0, caught: 0, secs: 0, met: null, over: false, seen: day.pages.map(() => new Set()), said: null, off: 0, on: 0, still: 0 });
export const step = (s) => s.day.order[s.at];
export const pageOf = (s) => s.day.pages[step(s).p];
export const long = (s) => (step(s).t ?? s.day.page) * (s.slow ? 1.7 : 1);
export const dozing = (s) => step(s).doze !== undefined && s.t > step(s).doze * (s.slow ? 1.7 : 1);
/** 木曜の「あと五つ」。まだなら null */
export const countdown = (s) => (step(s).count ? (long(s) - s.t < 6 ? Math.max(0, Math.ceil(long(s) - s.t - 1)) : null) : null);
/** 金曜の子は、目が合うと、そのページのあいだ親指をどけてくれる */
const GONE = [99, 99];
export const thumbOf = (s) => (s.show ? GONE : s.shift ? pageOf(s).b : pageOf(s).a);
/** いま紙にある字。木曜は、読んでいる人しだいで変わる */
export function words(s, before = 0, col = 0) {
  const p = pageOf(s);
  return live(p.alt && s.met ? p.alt : p.cols, { secs: before + s.secs, col, left: countdown(s) });
}
/**
 * dt 秒すすめる。looking=横目で見ている。返すのは、起きたこと: 'shift' 'back' 'caught' 'turn' 'station' 'nod' 'meet'
 */
export function tick(s, dt, looking) {
  const out = [];
  if (s.over) return out;
  const nap = dozing(s);
  s.off = looking ? 0 : s.off + dt;
  s.on = looking ? s.on + dt : 0;
  s.t += dt;
  s.still += dt;
  if (!nap && dozing(s)) out.push('nod');
  if (s.hide > 0) s.hide = Math.max(0, s.hide - dt);
  else if (looking) {
    s.secs += dt;
    if (!dozing(s) && !s.show) s.sus = Math.min(1, s.sus + dt / s.day.rise);
  }
  if (!looking || s.hide > 0) s.sus = Math.max(0, s.sus - dt / s.day.fall);
  if (s.day.shy) {
    if (!s.shift && s.off >= EASE) {
      s.shift = true;
      out.push('ease');
    } else if (s.shift && s.on >= COVER) {
      s.shift = false;
      out.push('cover');
    }
  } else if (!s.shift && (s.sus >= SHIFT || dozing(s))) {
    s.shift = true;
    out.push('shift');
  } else if (s.shift && s.sus <= BACK && !dozing(s)) {
    s.shift = false;
    out.push('back');
  }
  if (s.sus >= 1 && s.day.kind) {
    s.caught += 1;
    s.sus = 0;
    s.shift = false;
    s.show = true;
    out.push('show');
  } else if (s.sus >= 1) {
    s.caught += 1;
    s.sus = 0.6;
    s.hide = 1.7;
    // 見つかると、そのページはそこでおわり
    if (!step(s).count && step(s).doze === undefined) s.t = Math.max(s.t, long(s) - 1.7);
    out.push('caught');
  }
  const st = step(s);
  if (s.t >= long(s)) {
    if (st.count) {
      s.met = looking;
      out.push('meet');
    }
    if (s.at === s.day.order.length - 1) {
      s.over = true;
      out.push('station');
    } else {
      s.at += 1;
      s.t = 0;
      s.shift = false;
      s.show = false;
      s.sus = Math.min(s.sus, 0.35);
      s.hide = 0;
      s.on = 0;
      out.push('turn');
    }
  }
  if (out.length) s.still = 0;
  return out;
}

/** 見えた字を覚える: 親指の外は、ひと目（GLANCE 秒）でぜんぶ。親指が動いたら、そこからまたひと目 */
export function look(s) {
  if (s.on < GLANCE || s.still < 0.4) return;
  const th = thumbOf(s);
  const seen = s.seen[step(s).p];
  words(s).forEach((line, c) => [...line].forEach((_, r) => !under(th, c, r) && seen.add(c * 100 + r)));
}
/** 前の親指の下も、あとの親指の下も見えたか */
export const gotUnder = (s) => {
  const p = pageOf(s);
  const seen = s.seen[step(s).p];
  return p.cols.every((line, c) => [...line].every((_, r) => (p.a[0] === p.b[0] && under(p.a, c, r)) || seen.has(c * 100 + r)));
};
/** 「つぎのページへ」: 待たずにめくってもらう */
export function hurry(s) {
  if (!step(s).count) s.t = Math.max(s.t, long(s) - 0.3);
}
/** 親指の下の言葉を、いくつ見たか */
export function peeked(day, seen) {
  let got = 0;
  let all = 0;
  day.pages.forEach((p, i) => {
    if (p.a[0] === p.b[0] && p.a[1] === p.b[1]) return;
    all += 1;
    let n = 0;
    let k = 0;
    p.cols.forEach((line, c) => [...line].forEach((_, r) => (under(p.a, c, r) || under(p.b, c, r)) && ((n += 1), (k += seen[i].has(c * 100 + r) ? 1 : 0))));
    if (k >= n * 0.9) got += 1;
  });
  return { got, all };
}
