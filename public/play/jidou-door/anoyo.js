'use strict';
/* 5か所目の勤務先「あの世・東口」。ここだけ、閉めたままにして「ゴン」とぶつけるのが、親切になる。
 * 線がつながっている人（e.line）は、まだ早い。ぶつかると目がさめて、線に引かれて帰る。
 * ベンチの人は、中でずっと、だんなさんを待っている。だんなさんは3回来る。3回目に、線がない。 */

const BENCH = { x: 128, y: 300 };
const LINE = '#0f9d63';
const HEALTHY = ['#5b7fb0', '#a2643a', '#4c6b47', '#8a4f6d', '#2f2f36'];
const WIFE = { coat: '#c2557d', hair: '#1d1a18' };
const OTTO = { coat: '#33678f', scarf: true };
const FINALE = 14; // さいごの何秒かは、新しい人を出さない
let anoyo = null; // この日のこと
let talk = null; // ベンチの人と、だんなさんのことば

function resetAnoyo() {
  talk = null;
  anoyo = { ...BENCH, sent: 0, ottoSent: 0, ottoIn: 0, met: -1, said: 0 };
}
const isHere = () => place.id === 'anoyo';
/* 線がつながったまま、入ろうとしている人 */
const isEarly = (e) => !!e.line && e.willCross && !e.crossed;
/* だんなさんが入ってきてから、2人が話し終わるまでは、その日を終わらせない */
const isMeeting = () => isHere() && anoyo && anoyo.met >= 0 && anoyo.met < 6.4;
const hasMet = () => isHere() && !!anoyo && anoyo.met >= 0;

function anoyoWord() {
  const w = place.words;
  if (ended === 'cold') return w.cold;
  if (ended === 'bumps') return w.bumps;
  if (pigeonsIn >= 3) return w.many;
  if (anoyo.ottoIn) return w.early;
  if (waste > 14) return w.waste;
  return w.thanks;
}
/* その一言を、だれが言うか */
const speaker = () => (isHere() && [place.words.thanks, place.words.early].includes(managerWord()) ? 'ベンチの人' : place.boss);

/* ---- 来る人 ---- */
function spawnAnoyo(kind, r) {
  const start = { x: r.dir > 0 ? VX - 40 : VX + VW + 40, y: r.ly };
  const comer = (k, opts) => person(k, { x: r.sx, y: r.ly, willCross: true, from: start, path: r.wayIn, bag: Math.random() < 0.5, ...opts });
  if (kind === 'done') {
    const old = Math.random() < 0.45;
    return comer('done', { speed: old ? 60 : rnd(78, 96), ...(old ? { hair: '#d8d4cc' } : {}) });
  }
  if (kind === 'early') return comer('early', { speed: rnd(76, 98), line: true });
  if (kind === 'called') return comer('called', { speed: 78 });
  if (kind === 'otto') {
    const second = anoyo.ottoSent + anoyo.ottoIn > 0;
    return comer('otto', { ...OTTO, hair: second ? '#8c8780' : '#1d1a18', speed: second ? 72 : 86, line: true, bag: false });
  }
  if (kind === 'ottolast') return comer('ottolast', { ...OTTO, hair: '#e4e1da', speed: 56, bag: false, path: [...r.wayIn.slice(0, 4), { x: 308, y: 322 }] });
  if (kind === 'obon') return person('obon', { x: 90, y: 210, speed: 128, willCross: true, inside: true, path: r.wayOut });
  if (kind === 'obonin') return comer('obonin', { speed: 46, path: [...r.wayIn.slice(0, 4), { x: 90, y: 210 }] });
  if (kind === 'boat') return person('pass', { x: r.sx, y: r.ly, speed: rnd(75, 100), hat: true, coat: '#4a5a4a', feint: Math.random() < 0.6, path: [{ x: r.ex, y: r.ly }] });
  // 早く入れてしまった人が、帰る
  if (kind.back) return person('back', { x: 370, y: 235, speed: 120, willCross: true, inside: true, line: false, coat: kind.back.coat, hair: kind.back.hair, scarf: kind.back.scarf, path: r.wayOut });
  return null;
}

/* 1コマ分。true なら、その人は、まだ動かない */
function stepAnoyo(e) {
  if (e.kind === 'called' && !e.line && !e.crossed && e.idx >= 1 && e.y < 520) {
    // 呼ばれて、線がつながる
    e.line = true;
    float(e.x + (e.from.x < DOOR_X ? -120 : 120), 610, 'おーい！', '#ffffff');
    tone(620, 0, 0.16, 'triangle', 0.1);
    tone(500, 0.18, 0.4, 'triangle', 0.1);
  }
  if (!e.willCross || e.crossed || e.inside) return false;
  // 前の人がいるあいだは、うしろで待つ（いっしょに来て、選びようがないのを防ぐ）
  const far = (o) => Math.hypot(o.x - DOOR_X, o.y - DOOR_Y);
  const mine = far(e);
  if (mine > 170) return false;
  return entities.some((o) => o !== e && o.willCross && !o.crossed && (o.inside ? far(o) < 130 && mine < 100 : far(o) < mine && Math.hypot(o.x - e.x, o.y - e.y) < 62));
}

/* ガラスにぶつかって、目がさめる。来た道を、線に引かれて帰る */
function wakeUp(e) {
  e.path = [e.from, ...e.path.slice(0, e.idx)].reverse();
  e.idx = 0;
  e.wait = 0.45;
  e.willCross = false;
  e.woke = true;
  e.speed = 330;
  anoyo.sent++;
  score += 10;
  tone(150, 0, 0.16, 'square', 0.08);
  tone(880, 0.12, 0.2, 'triangle', 0.08);
  float(e.x, e.y - 34, 'ゴン', '#ffffff');
  float(e.x, e.y + 34, '目がさめた', '#ffe08a');
  if (e.kind === 'otto') {
    anoyo.ottoSent++;
    speak(anoyo.ottoSent + anoyo.ottoIn > 1 ? 'ゆっくりで、いいからねー' : 'またねー', 2.4, anoyo);
  } else if (!bubble && Math.random() < 0.5) say(pick(['おはようございます', 'お帰りは、あちらです', 'ずっと先に、また']), 1.8);
}

/* true なら、ふつうの人の数え方をしない */
function crossAnoyo(e) {
  if (e.line) {
    e.inside = true;
    pigeonsIn++;
    score -= 15;
    temp -= 1; // この世の風も、いっしょに入ってくる
    sfx.sad();
    float(DOOR_X, DOOR_Y - 40, 'まだ早い', '#ffd27a');
    if (e.kind === 'otto') {
      anoyo.ottoIn++;
      speak('えっ、もう来たの！？', 2.4, anoyo);
    } else say('まだ早いですよ！', 2);
    return true;
  }
  if (e.kind === 'back') {
    // 入れたことは、なかったことにならない。点も増えない
    e.inside = false;
    float(DOOR_X, DOOR_Y + 40, '帰っていった', '#ffd27a');
    return true;
  }
  if (e.kind === 'ottolast') anoyo.met = 0;
  return false;
}

/* 道の終わりまで来た人 */
function finishAnoyo(e) {
  if (e.kind === 'ottolast') return;
  e.dead = true;
  const later = (sec, what) => {
    if (t + sec > place.len - FINALE) return;
    schedule.push([t + sec, what]);
    schedule.sort((a, b) => a[0] - b[0]);
  };
  if (e.line && e.crossed) later(2, { back: e });
  if (e.kind === 'obon') later(rnd(5, 9), 'obonin');
}

function speak(text, time, who) {
  talk = { text, time, who };
}
function updateAnoyo(dt) {
  if (talk && (talk.time -= dt) <= 0) talk = null;
  const him = entities.find((e) => (e.kind === 'otto' || e.kind === 'ottolast') && !e.woke && !(e.kind === 'otto' && e.crossed));
  const seen = him && Math.abs(him.x - DOOR_X) < 130;
  if (seen && anoyo.said !== him) {
    anoyo.said = him;
    if (him.kind === 'ottolast') speak('……あ', 3.4, anoyo);
    else speak(anoyo.ottoSent + anoyo.ottoIn ? 'まだ来ちゃだめー！' : 'あの人だ。まだ早いよ！', 2.6, anoyo);
  }
  // 立って、ドアのところまで行く。いなくなれば、すわる
  const to = anoyo.met >= 0 ? { x: 238, y: 324 } : seen ? { x: 196, y: 352 } : BENCH;
  const dx = to.x - anoyo.x;
  const dy = to.y - anoyo.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(d, 95 * dt);
  if (d > 0.5) (anoyo.x += (dx / d) * step), (anoyo.y += (dy / d) * step);
  if (anoyo.met >= 0) {
    const was = anoyo.met;
    anoyo.met += dt;
    const at = (s) => was < s && anoyo.met >= s;
    if (at(0.9)) speak('おそかったね', 1.9, anoyo);
    if (at(2.8)) speak('話すことが、たくさんあるんだ', 2.1, him || anoyo);
    if (at(4.9)) speak('じゃあ、まず温泉ね', 1.6, anoyo);
  }
}

/* ---- 絵 ---- */
/* 命の線。来た道にそって伸び、ときどき、とんがる */
function drawLifeLine(g, e) {
  const pts = (e.woke ? e.path.slice(e.idx).reverse() : [e.from, ...e.path.slice(0, e.idx)]).concat({ x: e.x, y: e.y });
  let run = 0;
  const all = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);
  let d = '';
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let s = 0; s < len; s += 4) {
      const m = (((run + s - e.age * 60) % 84) + 84) % 84;
      const up = all - run - s < 22 ? 0 : m < 6 ? m * 2 : m < 14 ? 12 - (m - 6) * 4 : m < 20 ? -20 + (m - 14) * 3.4 : 0;
      d += `${d ? 'L' : 'M'}${(a.x + ((b.x - a.x) * s) / len + ((b.y - a.y) / len) * up).toFixed(1)} ${(a.y + ((b.y - a.y) * s) / len - ((b.x - a.x) / len) * up).toFixed(1)}`;
    }
    run += len;
  }
  if (!d) return;
  d += `L${e.x} ${e.y}`;
  stroke(g, 'rgba(255,255,255,0.9)', 9, d);
  stroke(g, LINE, 4.5, d);
}

function drawBench(g) {
  const { x, y } = BENCH;
  box(g, x - 52, y - 16, 104, 30, 7, '#a9794f');
  box(g, x - 52, y - 24, 104, 9, 4, '#7f5636');
  if (!anoyo) return;
  const seated = Math.hypot(anoyo.x - x, anoyo.y - y) < 3;
  // 待っているあいだに編むマフラーは、だんだん長くなる
  const long = 14 + 150 * Math.min(1, t / place.len);
  const x0 = x + 26;
  const row = Math.min(long, 62);
  if (anoyo.met < 0) {
    box(g, x0, y + 4, 13, row, 4, '#f2c230');
    if (long > row) box(g, x0 - (long - row), y + 4 + row - 13, long - row + 13, 13, 4, '#f2c230');
    g.fillStyle = 'rgba(120,80,0,0.28)';
    for (let k = 8; k < row; k += 10) g.fillRect(x0, y + 4 + k, 13, 3);
  }
  const him = entities.find((e) => e.kind === 'ottolast');
  if (anoyo.met > 1.2 && him) stroke(g, '#f2c230', 11, `M${anoyo.x} ${anoyo.y + 8}Q${(anoyo.x + him.x) / 2} ${anoyo.y + 34} ${him.x} ${him.y + 8}`);
  const face = anoyo.met >= 0 && him ? him : { x: DOOR_X, y: DOOR_Y };
  drawEntity({ ...WIFE, x: anoyo.x, y: anoyo.y, heading: seated ? Math.PI / 2 : Math.atan2(face.y - anoyo.y, face.x - anoyo.x), lookAt: seated && t % 7 > 2 ? null : face, size: 0.98, walk: seated ? 0 : t * 9, scarf: anoyo.met > 1.2, kind: 'staff' });
}
function drawTalk(g) {
  if (!talk) return;
  g.font = '800 24px ' + SANS;
  const w = g.measureText(talk.text).width + 32;
  const x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, talk.who.x));
  const y = talk.who.y - 74;
  box(g, x - w / 2, y - 26, w, 44, 22, '#fff');
  shape(g, '#fff', `M${talk.who.x - 9} ${y + 14}h18l-9 16Z`);
  write(g, talk.text, x, y + 5, 24, '#8a2f55');
}

/* 正面から見た人たち */
function frontEarly(g, x, feet, h, o = {}) {
  const u = h / 100;
  const dir = o.flip ? 1 : -1;
  let d = `M${x} ${feet - 52 * u}`;
  for (let i = 0; i < (o.waves || 24); i++) d += `h${dir * 24 * u}l${dir * 5 * u} ${-15 * u}l${dir * 8 * u} ${32 * u}l${dir * 6 * u} ${-17 * u}`;
  stroke(g, 'rgba(255,255,255,0.9)', 9 * u, d);
  stroke(g, LINE, 4.5 * u, d);
  frontPerson(g, x, feet, h, { coat: '#8fb4e0', hair: '#4a3a2c', face: 'sleep', ...o });
}
function frontObon(g, x, feet, h, o = {}) {
  stand(g, x, feet, h, 100, o.flip, () => {
    disc(g, 0, 0, 34, 4, 'rgba(0,0,0,0.25)');
    stroke(g, '#c79a5b', 4, 'M-22 -20L-27 -1M-13 -18L-12 -1M14 -18L13 -1M23 -20L28 -1');
    frontPerson(g, 0, -16, 78, { coat: '#6b5aa0', hair: '#d8d4cc', face: 'happy' });
    stroke(g, '#4b9a45', 25, 'M-30 -24Q0 -16 32 -32');
    stroke(g, '#7cc06a', 4, 'M-28 -29Q0 -22 30 -37M-26 -19Q0 -12 30 -27');
    disc(g, 41, -36, 4, 4, '#f2c230');
  });
}
/* さいごの写真。2人と、長いマフラー */
function photoMeeting(g, floor) {
  for (let i = 0; i < Math.min(5, anoyo.sent); i++) frontEarly(g, [470, 820, 400, 890, 640][i], floor - 16 + (i % 2) * 8, 118, { flip: i % 2 === 1, coat: HEALTHY[i], face: 'wait', waves: 2 });
  frontPerson(g, 540, floor + 90, 400, { ...WIFE, face: 'happy' });
  frontPerson(g, 742, floor + 90, 425, { coat: OTTO.coat, hair: '#e4e1da', face: 'happy' });
  stroke(g, '#f2c230', 34, `M494 ${floor - 172}Q540 ${floor - 146} 588 ${floor - 170}Q640 ${floor - 60} 694 ${floor - 186}Q742 ${floor - 158} 790 ${floor - 186}`);
  stroke(g, '#f2c230', 34, `M770 ${floor - 170}L778 ${floor - 40}M512 ${floor - 160}L506 ${floor - 40}`);
  stroke(g, '#c99a17', 5, `M762 ${floor - 58}H794M490 ${floor - 58}H522`);
}
