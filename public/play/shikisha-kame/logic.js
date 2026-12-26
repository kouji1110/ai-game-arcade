/*
 * 合唱団の決まり。画面も音も、ここにはない。1回振るごとに beat() を1回よぶ。
 *   ・振ったときが拍。大きさ（0〜3）が声の大きさ。横の場所（0〜5 の列）が、だれに向けて振ったか。
 *   ・あくびをした人は5拍でねる。その列へ、小さくなく（1から）振ると起きる。ねた人が5拍つづくと、となりにうつる。
 *   ・コートを着た人は5拍で立ち、つぎの6拍で外へ出る。その列へ振れば、もどる。出たら、もどらない。
 *   ・用のない列へ急に向くと、その列の3人が「わたし？」と、3拍だまる。だから、ただ順番に指していくのは損。
 *   ・ろうそくの会では、大きく（2から）振った列と、そのとなりの火が消える。6拍しずかなら、つく。
 *   ・息は1行に1回。ゆっくりすぎると、行のとちゅうで切れる。最後の音は、残った息でのばす。
 *   ・急に速く・急におそくすると、ついて来られない人が出る。
 *   ・手をとめる拍（waits）では、WAIT 秒より早くつぎを振ると、大勢がつまずく。とめた長さは、速さの変わりように数えない。
 *   ・足がしびれた人（numb）は、歌える。でも、その列へ振ると（しびれて3回めの拍から）その列の3人がたおれて、FALL 拍だまる。
 *     8拍でなおる。その列から逃げるときだけは、用のない列へ向いても「わたし？」にならない。
 *   ・だんだん速くする曲（pace）では、2拍つづけておそいと先に行ってしまう人が、2拍つづけて速すぎるとおいて行かれる人が出る。
 */
import { SONGS, beatsOf, notesOf } from './songs.js';

export const PEOPLE = 18;
export const COLS = 6;
export const colOf = (who) => who % COLS;
export const WAKE = 1;
export const BLOW = 2;
export const NOD = 5;
export const WAIT = 1.4;
export const SLOW = 1.16;
export const FAST = 0.82;
const LEAVE = 6;
const SPREAD = 5;
const DARK = 6;
const NUMB = 8;
const FALL = 20;
/** 息のつづく秒数と、速さの変わりようについて来られる大きさ。人ごとに決まっている。 */
export const breathOf = (who) => 8.6 + ((who * 7) % 18) * 0.24;
const toleranceOf = (who) => 1.45 + ((who * 5) % 18) * 0.05;

/* 1回の振り = 2文字。間（あいだ）128とおり、大きさ4、列6。 */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LOW = 0.2;
const RATE = 1.032;
export const gapCode = (sec) => Math.max(0, Math.min(127, Math.round(Math.log(Math.max(sec, LOW) / LOW) / Math.log(RATE))));
export const gapOf = (code) => LOW * RATE ** code;
const codeOf = ({ gap, size, col }) => { const n = (gap << 5) | (size << 3) | col; return ABC[n >> 6] + ABC[n & 63]; };
const readCode = (two) => {
  const [a, b] = [...two].map((c) => ABC.indexOf(c));
  const n = (a << 6) | b;
  return a < 0 || b < 0 || (n & 7) >= COLS ? null : { gap: n >> 5, size: (n >> 3) & 3, col: n & 7 };
};

/** 全部の振り（はじめの1回は息をすう合図）を、リンクに入る文字に。 */
export const pack = (songNo, free, strokes) => `f1${ABC[songNo + (free ? 8 : 0)]}${strokes.map(codeOf).join('')}`;
export function unpack(text) {
  const m = /^#?f1([A-Za-z])([\w-]+)$/.exec(text ?? '');
  if (!m) return null;
  const n = ABC.indexOf(m[1]);
  const song = SONGS[n % 8];
  const strokes = m[2].match(/../g)?.map(readCode) ?? [];
  if (!song || n > 15 || strokes.includes(null) || m[2].length % 2 || strokes.length !== strokesOf(song)) return null;
  return { songNo: n % 8, free: n >= 8, strokes };
}
/** 息をすう1回 + 拍の数（最後の音は、長くても1回）+ 切る1回 */
export const lastBeat = (song) => notesOf(song).at(-1).at;
export const strokesOf = (song) => 1 + lastBeat(song) + 1 + 1;

export function begin(song, free = false) {
  const notes = notesOf(song);
  const starts = song.lines.map((_, n) => notes.find((x) => x.line === n).at);
  return {
    song, free, k: -2, last: lastBeat(song), total: beatsOf(song), starts, prev: null, col: null, air: 0, time: 0, done: false,
    who: Array.from({ length: PEOPLE }, (_, i) => ({ i, col: colOf(i), is: 'sing', n: 0, lost: 0, me: 0 })),
    rows: [], gaps: [], woke: 0, back: 0, out: 0, asked: 0, hold: 0, held: PEOPLE, slow: 0, fast: 0, slept: 0, rushed: 0, fell: 0,
  };
}
export const sings = (p) => !p.lost && !p.me && (p.is === 'sing' || p.is === 'doze' || p.is === 'coat' || p.is === 'numb');
/** 息がどれだけ残っているか（1〜0）。sec は、いまの拍になってからの秒。 */
export const airOf = (s, who, sec) => 1 - (s.air + sec) / breathOf(who);
/** 1回振る。返すのは、このとき起きたこと。 */
export function beat(s, stroke) {
  const sec = gapOf(stroke.gap);
  const news = [];
  if (s.done) return news;
  if (s.k >= 0) {
    // いま終わった拍で、だれがどれだけ歌えたか
    const row = s.who.map((p) => (sings(p) ? Math.max(0, Math.min(1, (breathOf(p.i) - s.air) / sec)) : 0));
    s.air += sec;
    s.time += sec;
    s.gaps.push(sec);
    if (s.k === s.last) {
      s.hold = sec;
      s.held = s.who.filter((p) => sings(p) && breathOf(p.i) >= s.air).length;
      s.rows.push(s.who.map((p) => (sings(p) ? 1 : 0)));
      s.done = true;
      return [{ kind: 'end' }];
    }
    s.rows.push(row);
  }
  const waited = !s.free && s.k >= 0 && s.song.waits?.includes(s.k);
  s.k += 1;
  if (s.starts.includes(s.k)) s.air = 0;
  // 最後の音を、あと何秒のばせるか
  if (s.k === s.last) s.limit = s.who.map((p) => Math.max(0, breathOf(p.i) - s.air));
  const { size, col } = stroke;
  const turned = s.col !== null && s.col !== col;
  const flee = s.who.some((p) => p.col === s.col && p.is === 'numb');
  s.col = col;
  const calm = !s.free;
  // 速さの変わりよう
  if (waited) {
    for (const p of s.who) if (p.lost) p.lost -= 1;
    if (sec < WAIT) {
      s.rushed += 1;
      for (const p of s.who) if (p.i % 3) { p.lost = 6; news.push({ kind: 'rush', who: p.i }); }
    }
  } else if (s.k > 1 && calm) {
    const ratio = Math.max(sec / s.prev, s.prev / sec);
    for (const p of s.who) {
      if (p.lost) p.lost -= 1;
      if (ratio > toleranceOf(p.i) || sec < 0.24) {
        if (!p.lost) news.push({ kind: 'lost', who: p.i });
        p.lost = 3;
      }
    }
  }
  if (!waited) s.prev = s.k >= 0 ? sec : null;
  if (!calm) return news;
  if (s.song.pace && s.k > 1) {
    const want = paceOf(s.song, s.starts, s.k);
    s.slow = sec > want * SLOW ? s.slow + 1 : 0;
    s.fast = sec < want * FAST ? s.fast + 1 : 0;
    const next = (n) => s.who.filter((p) => p.is === 'sing' && !p.lost).sort((a, b) => ((a.i * 7 + s.k) % PEOPLE) - ((b.i * 7 + s.k) % PEOPLE)).slice(0, n);
    if (s.slow > 1) {
      s.slow = 0;
      s.slept += 1;
      for (const p of next(6)) { p.lost = 3; news.push({ kind: 'slow', who: p.i }); }
    }
    if (s.fast > 1) {
      s.fast = 0;
      for (const p of next(6)) { p.lost = 3; news.push({ kind: 'fast', who: p.i }); }
    }
  }
  // 振った先の人たち
  const there = s.who.filter((q) => q.col === col);
  for (const p of s.who) if (p.me) p.me -= 1;
  if (turned && !flee && s.k > 0 && !there.some((p) => !sings(p) || p.is !== 'sing')) {
    s.asked += 1;
    for (const p of there) { p.me = 3; news.push({ kind: 'me', who: p.i }); }
  }
  if (there.some((p) => p.is === 'numb' && p.n > 1)) {
    for (const p of there) if (p.is !== 'gone') { p.is = 'fell'; p.n = 0; s.fell += 1; news.push({ kind: 'fell', who: p.i }); }
  }
  for (const p of there) {
    if ((p.is === 'doze' || p.is === 'asleep') && size >= WAKE) { p.is = 'sing'; p.n = 0; s.woke += 1; news.push({ kind: 'woke', who: p.i }); }
    if ((p.is === 'coat' || p.is === 'away') ) { p.is = 'sing'; p.n = 0; s.back += 1; news.push({ kind: 'back', who: p.i }); }
  }
  if (s.song.candle && size >= BLOW) {
    for (const p of s.who.filter((q) => Math.abs(q.col - col) <= 1 && q.is !== 'gone')) {
      if (p.is !== 'dark') { s.out += 1; news.push({ kind: 'blow', who: p.i }); }
      p.is = 'dark';
      p.n = 0;
    }
  }
  // 時間がたつと起きること
  const more = [];
  for (const p of s.who) {
    p.n += 1;
    if (p.is === 'doze' && p.n > NOD) { p.is = 'asleep'; p.n = 0; news.push({ kind: 'asleep', who: p.i }); }
    else if (p.is === 'coat' && p.n > NOD) { p.is = 'away'; p.n = 0; news.push({ kind: 'away', who: p.i }); }
    else if (p.is === 'away' && p.n > LEAVE) { p.is = 'gone'; p.n = 0; news.push({ kind: 'gone', who: p.i }); more.push([p, 'coat']); }
    else if (p.is === 'asleep' && p.n % SPREAD === 0) more.push([p, 'doze']);
    else if ((p.is === 'numb' && p.n > NUMB) || (p.is === 'fell' && p.n > FALL)) { news.push({ kind: p.is === 'fell' ? 'up' : 'eased', who: p.i }); p.is = 'sing'; p.n = 0; }
    else if (p.is === 'dark' && p.n > DARK) { p.is = 'sing'; p.n = 0; news.push({ kind: 'light', who: p.i }); }
  }
  for (const [from, kind] of more) {
    const next = s.who.filter((q) => q.is === 'sing').sort((a, b) => apart(a, from) - apart(b, from) || a.i - b.i)[0];
    if (next) start(s, next, kind, news);
  }
  for (const e of s.song.events) if (e.beat === s.k && s.who[e.who].is === 'sing') start(s, s.who[e.who], e.kind, news);
  return news;
}
/** だんだん速くする曲の、いまの行の速さ */
export const paceOf = (song, starts, k) => song.pace[Math.max(0, starts.findLastIndex((at) => at <= k))];
const apart = (a, b) => Math.abs(a.col - b.col) * 1.1 + Math.abs(a.i - a.col - b.i + b.col) / COLS;
function start(s, p, kind, news) {
  if (s.k > s.last - 4) return;
  p.is = kind;
  p.n = 0;
  news.push({ kind, who: p.i });
}
/** 100点満点で、歌声がどれだけそろったか。最後の音は数えない（のばした秒は、べつの記録）。 */
export function score(s) {
  const rows = s.rows.slice(0, s.last);
  return rows.length ? Math.round((100 * rows.flat().reduce((a, b) => a + b, 0)) / (rows.length * PEOPLE)) : 0;
}
export const passed = (s) => s.free || score(s) >= s.song.pass;
/** うまくいかなかったときの、いちばんのわけ。 */
export function why(s) {
  const n = (...is) => s.who.filter((p) => is.includes(p.is)).length;
  if (s.rushed > 1) return `手をとめる所が${s.rushed}回早すぎました。輪が閉じるまで待ちます。`;
  if (s.slept > 3) return 'みんなが走りたい速さにおくれました。1行ごとに少しずつ速く。';
  if (s.fell > 2 && s.fell >= n('asleep')) return `足のしびれた人のほうへ振って、${s.fell}人たおれました。その人がなおるまでは、よそで振ります。`;
  if (s.out > 11 && s.out > n('asleep') * 3) return `ろうそくが${s.out}本消えました。もっと小さく。`;
  if (n('gone', 'away') > 1) return `${n('gone', 'away')}人が帰ってしまいました。コートを着たら、すぐそっちへ。`;
  if (n('asleep') > 1) return `${n('asleep')}人がねたままです。あくびをしたら、その人の下で振ると起きます。`;
  if (s.time / Math.max(1, s.gaps.length) > 1.05) return '息がつづかない人がいました。もう少し速く。';
  if (s.asked > 7) return `用のない人を${s.asked}回呼びました。困っている人がいないときは、その場で。`;
  return '速さが急に変わって、ついて来られない人がいました。';
}
export function playAll(songNo, free, strokes) {
  const s = begin(SONGS[songNo], free);
  for (const k of strokes) beat(s, k);
  return s;
}
