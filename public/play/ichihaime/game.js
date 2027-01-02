import { STAGES } from './stages.js';
import { FAST, OFF_ML, PITTA, blame, farthest, isOpen, keepOf, mend, model, open, pours, stateOf, tick, undo } from './logic.js';
import { WHO, YOKU } from './people.js';
import { INK, WALL, cupOf, place, pressAt, scene, trace } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'ichihaime';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- 記録 ---- */
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 記録なしで遊べる */
  }
};
const save = (() => {
  const d = read(`${SLUG}:seki`);
  const won = Array.isArray(d?.won) ? d.won : [];
  return { won: STAGES.map((_, i) => (Number.isFinite(won[i]) && won[i] > 0 ? Math.floor(won[i]) : 0)), knows: d?.knows === true, pitta: STAGES.map((_, i) => d?.pitta?.[i] === 1 ? 1 : 0) };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isFree = (i) => i === 0 || save.won[i] > 0 || save.won[i - 1] > 0;
const nextUp = () => {
  const i = save.won.findIndex((n) => !n);
  return i < 0 ? 0 : i;
};
function keep() {
  write(`${SLUG}:seki`, save);
  const n = save.won.filter(Boolean).length;
  if (n) write(`arcade:record:${SLUG}`, { label: `${n}回お茶をいれた`, updatedAt: Date.now() });
}

/* ---- いまの1席 ---- */
let no = 0;
let g = null;
let G = null;
let dpr = 1;
let now = 0;
let acc = 0;
let hold = false;
let finger = null;
let to = 0; // 急須を動かす先の席
let x = 0;
let come = [];
let lost = 0; // この席で、つづけてだめだった回数
let hint = null; // 帯の下に出すつぎかた。直した自分のか、お手本
let ended = false;
let last = [];
let unlock = 0;
let backs = []; // つぐ前の写し

function begin(i, again = false) {
  if (!again || i !== no) {
    lost = 0;
    hint = null;
  }
  no = i;
  g = open(STAGES[i]);
  hold = false;
  finger = null;
  ended = false;
  backs = [];
  $('undo').disabled = true;
  acc = 0;
  to = Math.floor((g.stage.who.length - 1) / 2);
  come = g.stage.who.map((w) => (w.from ? 0 : 1));
  last = g.stage.who.map(() => '');
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('foot').hidden = false;
  $('hint').hidden = lost < 2 || hint === g.stage.way;
  $('where').textContent = `${i + 1}杯め`;
  tell(hint ? '帯の名前の順につぐ。' : g.stage.say);
  layout();
  x = G.xs[to];
  teach();
  cv.focus({ preventScroll: true });
}
function tell(s) {
  $('say').textContent = s;
  if (s) $('live').textContent = s;
}
/** はじめの席だけ: うすいほうの母を押す → 線まできたら、はなす → 父を押す */
function teach() {
  FirstHand.hide();
  if (no || save.knows) return;
  const step = g.cups[1].ml < 3 ? 0 : g.cups[1].ml < 90 ? 1 : 2;
  const text = ['押しているあいだ出る', '赤い線ではなす', 'こんどは父に'][step];
  teach.step = step;
  if (step === 1 && hold) {
    FirstHand.hide();
    tell('赤い線まできたら、はなす。');
    return;
  }
  const i = step === 2 ? 0 : 1;
  if (step === 2) tell('さいごに出るお茶は、こい。');
  const box = $('spot');
  const p = pressAt(G, i);
  box.style.left = `${p.x - 14}px`;
  box.style.top = `${p.y - 14}px`;
  FirstHand.show({ at: () => (app.dataset.screen === 'play' && !g?.over && !hold ? box : null), text: step === 1 ? '線まで、もう少し' : text, label: () => ({ x: innerWidth / 2, y: Math.min(innerHeight - 74, G.bar.y + G.bar.h + 20) }) });
}

/* ---- 手 ---- */
const seatAt = (px) => {
  let best = 0;
  G.xs.forEach((q, i) => {
    if (Math.abs(q - px) < Math.abs(G.xs[best] - px)) best = i;
  });
  return best;
};
function press(i) {
  if (!g || g.over) return;
  sfx.wake();
  const w = g.stage.who[i];
  to = i;
  if (!isOpen(g, i)) {
    tell(w.from && g.v < w.from ? 'その席は、まだ来ていません。' : `${WHO[w.id].name}は、もう行ってしまいました。`);
    hold = false;
    return;
  }
  // ほとんど出なかった分は、1回に数えない
  if (g.v < g.all - 0.5 && (!backs.length || g.v - backs.at(-1).v > 1)) backs.push(keepOf(g));
  $('undo').disabled = false;
  hold = true;
}
cv.addEventListener('pointerdown', (e) => {
  if (!g || g.over || finger !== null) return;
  finger = e.pointerId;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* つかめなくても動く */
  }
  press(seatAt(e.clientX));
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId !== finger || !hold) return;
  const i = seatAt(e.clientX);
  if (i !== to && Math.abs(e.clientX - G.xs[to]) > G.U * 0.62) press(i);
});
const lift = (e) => {
  if (e.pointerId !== finger) return;
  finger = null;
  hold = false;
};
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => (hold = false));
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !g || g.over || !$('sheet').hidden) return;
  if (e.target instanceof HTMLButtonElement) return;
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (step || e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  if (e.key === 'z' || e.key === 'Z') return back();
  if (e.key === 'r' || e.key === 'R') return begin(no, true);
  if (step) {
    hold = false;
    to = clamp(to + step, 0, g.stage.who.length - 1);
    const w = g.stage.who[to];
    $('live').textContent = w.mine ? 'だれのか分からない湯のみ' : WHO[w.id].name;
  } else if (e.key === ' ' && !e.repeat) press(to);
});
addEventListener('keyup', (e) => {
  if (e.key === ' ') hold = false;
});

/* ---- できごと ---- */
function news() {
  while (g.news.length) {
    const q = g.news.shift();
    if (q.kind === 'come') {
      sfx.chime();
      tell(g.stage.who[q.i].id === 'oji' ? 'ピンポーン。おじさんが来た。' : `${WHO[g.stage.who[q.i].id].name}が来た。`);
    } else if (q.kind === 'close') {
      sfx.bye();
      if (stateOf(g, q.i) === 'ok') tell(`${WHO[g.stage.who[q.i].id].name}は、飲んで行きました。`);
      else tell(`${WHO[g.stage.who[q.i].id].name}は、行ってしまいました。`);
    } else if (q.kind === 'stem') {
      sfx.stem();
      const w = g.stage.who[q.i];
      tell(q.i === g.stage.stem.to ? '茶柱が、兄の湯のみに立った！' : w ? `茶柱が、${WHO[w.id].name}の湯のみに……。` : '茶柱が、こぼれた……。');
    } else if (q.kind === 'over') {
      sfx.over();
      tell('あふれた！');
    } else if (q.kind === 'empty') hold = false;
  }
  g.stage.who.forEach((w, i) => {
    const s = stateOf(g, i);
    if (s === last[i] || w.mine) return;
    if (s === 'more' && last[i] !== 'more' && !g.cups[i].over) {
      sfx.no();
      tell(`${WHO[w.id].name}の線をこえた。`);
    } else if (s === 'ok' && !hold) sfx.good();
    if (s !== 'ok' || !hold) last[i] = s;
  });
  if (!no && !save.knows && !g.over) {
    const step = g.cups[1].ml < 3 ? 0 : g.cups[1].ml < 89 ? 1 : 2;
    if (step !== teach.step || hold !== teach.was) {
      teach.was = hold;
      teach();
    }
  }
}
const LESS = { less: 'が足りない', more: 'が多すぎる', thin: 'がうすすぎる', dark: 'がこすぎる' };
function why() {
  const b = blame(g);
  if (!b) return ['', ''];
  if (b.why === 'spilt') return ['だいぶこぼれた', '急須は、口がだれかの湯のみの上に来てから。'];
  if (b.why === 'stem') return ['茶柱が、兄に立たなかった', '帯の「茶柱」の所が出るとき、急須を兄の上に。'];
  const name = WHO[g.stage.who[b.i].id].name;
  if (b.why === 'unlike') return ['ふたごの濃さがちがう', '1人が出はじめとあと、もう1人がそのあいだ、のように分けると同じになる。'];
  const tips = {
    less: g.stage.who[b.i].until ? `${name}が行く前に、線までつぐ。` : '赤い線が、ほしい量。',
    more: '赤い線が、ほしい量。短く押すと、少しだけ出る。',
    thin: g.stage.turned ? '下の帯の、色のこい所をもっと足す。' : '出はじめはうすく、あとになるほどこい。もっとあとの分を足す。',
    dark: g.stage.turned ? '下の帯の、色のうすい所をもっと足す。' : '出はじめはうすく、あとになるほどこい。もっと早いうちの分を入れる。',
  };
  // うすい人とこい人がいるなら、2人のあいだの話にする
  const [thin, dark] = ['thin', 'dark'].map((s) => g.stage.who.findIndex((_, i) => stateOf(g, i) === s));
  if (['thin', 'dark'].includes(b.why) && thin >= 0 && dark >= 0) return [`${name}のお茶${LESS[b.why]}`, `${WHO[g.stage.who[thin].id].name}にもっとこい所を。\n${WHO[g.stage.who[dark].id].name}にもっとうすい所を。`];
  // さいごの人が多すぎるのは、たいてい、先の人たちの少しずつの足りなさ
  const short = g.stage.who.reduce((n, w, i) => n + (w.mine || i === b.i ? 0 : Math.max(0, g.want[i].ml - g.cups[i].ml)), 0);
  if (b.why === 'more' && g.v >= g.all && short > OFF_ML) return [`${name}のお茶${LESS.more}`, 'ほかの人のが少しずつ足りない。その分が、ここに残った。'];
  return [`${name}のお茶${LESS[b.why]}`, tips[b.why]];
}
function finish() {
  ended = true;
  $('end').classList.toggle('bad', !g.ok);
  $('say').textContent = '';
  FirstHand.hide();
  sfx.pour(0, 0);
  const ok = g.ok;
  const n = pours(g);
  const own = g.stage.who.findIndex((w) => w.mine);
  const mine = own >= 0 && g.cups[own].ml > 25;
  $('foot').hidden = true;
  const lines = $('endLines');
  lines.replaceChildren();
  if (ok) {
    lost = 0;
    save.knows = true;
    save.won[no] = save.won[no] ? Math.min(save.won[no], n) : n;
    const far = farthest(g);
    const pitta = far.by <= PITTA;
    if (pitta) save.pitta[no] = 1;
    keep();
    $('endTitle').textContent = mine || no === STAGES.length - 1 ? 'ごちそうさま' : pitta ? '全員、ぴったり' : 'ちょうどいい';
    const who = g.stage.who[far.i].id;
    // ぴったりでなければ、話の前に、いちばん離れていた人がひとこと
    const talk = own >= 0 && !mine ? g.stage.bare : pitta || g.stage.after.length > 3 ? g.stage.after : [[who, YOKU[who][far.why]], ...g.stage.after];
    talk.forEach(([id, s], k) => {
      const p = document.createElement('p');
      const b = document.createElement('b');
      b.textContent = WHO[id].name;
      b.style.background = WHO[id].col;
      const q = document.createElement('span');
      q.textContent = s;
      p.append(b, q);
      if (!calm) p.style.animationDelay = `${0.25 + k * 0.7}s`;
      lines.append(p);
    });
    const m = model(g.stage);
    $('endNote').textContent = own >= 0 && !mine ? '急須に、まだ1杯分残っていました。' : `${pitta && $('endTitle').textContent === 'ごちそうさま' ? '全員、ぴったり。\n' : ''}${n}回に分けてついだ${n > m ? `。${m}回でもできる` : ''}`;
    $('on').textContent = no + 1 < STAGES.length ? '次の1杯' : own >= 0 && !mine ? 'もう一度いれる' : 'はじめから飲む';
    $('again').textContent = own >= 0 && !mine ? '席をえらぶ' : 'もう一度';
    sfx.win();
  } else {
    lost += 1;
    const [a, b] = why();
    // 1回めは、だれに何が足りないかまで。直す所を1つ見せるのは、2回めから
    const fix = lost >= 2 ? mend(g) : null;
    if (hint !== g.stage.way) hint = fix?.way ?? null;
    $('endTitle').textContent = a;
    lines.append(drawn(fix));
    const p = document.createElement('p');
    const nameOf = (i) => WHO[g.stage.who[i].id].name;
    p.textContent = !fix ? b : `${nameOf(fix.a.i)}のここ${fix.b ? `と、${nameOf(fix.b.i)}のここをとりかえる` : `を${nameOf(fix.to)}にまわす`}。${fix.ok ? '\nこれで全員ちょうどいい。' : ''}`;
    lines.append(p);
    $('endNote').textContent = '';
    $('on').textContent = 'いれなおす';
    $('again').textContent = lost >= 2 ? '順番を見る' : '1つもどす';
    sfx.no();
  }
  $('on').disabled = $('again').disabled = true;
  unlock = now + 0.45;
  $('end').hidden = false;
  layout();
  $('live').textContent = `${$('endTitle').textContent}。${lines.textContent}`;
  report(ok, n);
}
/** 濃さのちがう人たち。いなければ、だめだったわけの人 */
function wrong() {
  const b = blame(g);
  const off = g.stage.who.map((_, i) => i).filter((i) => ['thin', 'dark'].includes(stateOf(g, i)));
  return ['thin', 'dark'].includes(b?.why) ? off : b && b.i >= 0 ? [b.i] : [];
}
/** だれに、どこのお茶が入ったかの帯 */
function drawn(fix) {
  const el = document.createElement('canvas');
  const w = Math.min((innerHeight < 500 ? innerWidth / 2 : innerWidth) - 40, 560);
  const h = fix ? 66 : 45;
  el.className = 'trace';
  el.width = Math.round(w * dpr);
  el.height = Math.round(h * dpr);
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  el.setAttribute('aria-hidden', 'true');
  const q = el.getContext('2d');
  q.scale(dpr, dpr);
  trace(q, w, h, g, { who: wrong(), fix });
  return el;
}
function report(ok, n) {
  try {
    const cups = g.stage.who.filter((w) => !w.mine);
    const face = { ok: 'ちょうどいい', thin: 'うすい', dark: 'こい', more: '多い', less: '少ない', unlike: 'ちがう', '': '空っぽ' };
    const said = cups.map((w) => `${WHO[w.id].name}「${face[stateOf(g, g.stage.who.indexOf(w))]}」`).join('');
    const text = `1杯めはうすい（${no + 1}杯め）\n${said}${ok ? `\n${n}回に分けてついだ` : ''}`;
    let image;
    try {
      const p = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
      const q = p.getContext('2d');
      const L = place(1280, 800, g.stage.who.length, 60, -70);
      scene(q, L, g, { x: 0, t: 1, mood: moodOf, nobar: true, nopot: true, still: true, come: come.map(() => 1) });
      image = p.toDataURL('image/jpeg', 0.86);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
$('on').onclick = () => {
  if (!g.ok) begin(no, true);
  else if (no + 1 < STAGES.length) begin(no + 1);
  else if ($('again').textContent === '席をえらぶ') begin(no, true);
  else begin(0);
};
$('again').onclick = () => {
  if ($('again').textContent === '席をえらぶ') return seats();
  if ($('again').textContent === '1つもどす') return back();
  if (!g.ok) hint = g.stage.way;
  begin(no, true);
};
/** さいごの1回を、つがなかったことに */
function back() {
  const k = backs.pop();
  if (!g || !k) return;
  hold = false;
  undo(g, k);
  if (ended) {
    ended = false;
    lost = Math.max(0, lost - 1);
    $('end').hidden = true;
    $('foot').hidden = false;
    layout();
    x = G.xs[to];
  }
  last = g.stage.who.map((w, i) => stateOf(g, i));
  $('undo').disabled = !backs.length;
  tell(g.stage.say);
  teach();
  cv.focus({ preventScroll: true });
}
$('undo').onclick = back;
$('redo').onclick = () => {
  if (g && !g.over && g.v > 20) lost += 1;
  begin(no, true);
};
$('hint').onclick = () => {
  hint = g.stage.way;
  $('hint').hidden = true;
  begin(no, true);
};

/* ---- 絵 ---- */
function layout() {
  dpr = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  const end = $('end').hidden ? 0 : $('end').offsetHeight;
  // 結果が出ているあいだは、帯をしまって、その分だけ上へ
  // 横向きのスマホでは、結果は右の半分に出る（style.css）。絵は左の半分へ
  const beside = end && innerHeight < 500;
  G = place(beside ? innerWidth / 2 : innerWidth, innerHeight, g.stage.who.length, end ? 54 : 112, beside ? -50 : end ? end - 74 : 62);
}
addEventListener('resize', () => {
  if (app.dataset.screen !== 'play' || !g) return;
  layout();
  x = G.xs[to];
  if (!g.over) teach();
});
function moodOf(i) {
  const s = stateOf(g, i);
  if (s === '' || s === 'unlike') return g.over ? 'thin' : 'wait';
  if (g.stage.who[i].cup === 'yunomi' && !g.over && s !== 'more') return 'wait';
  if (s !== 'less') return s;
  return g.over ? 'thin' : 'wait';
}
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play' || !g || !G || document.hidden) return;
  if (!g.over && $('sheet').hidden) {
    acc += dt;
    while (acc >= 1 / 60 && !g.over) {
      acc -= 1 / 60;
      const goal = G.xs[to];
      const v = G.U * 0.13;
      x += clamp(goal - x, -v, v);
      const near = G.xs.findIndex((q) => Math.abs(q - x) < G.U * 0.3);
      tick(g, 1 / 60, hold, near, Math.abs(goal - x) > 2);
      news();
    }
  }
  g.stage.who.forEach((w, i) => {
    const on = isOpen(g, i) || g.over;
    come[i] = clamp(come[i] + (on ? dt : -dt) * (calm ? 99 : 2.6), 0, 1);
  });
  const near = g.at ?? -1;
  sfx.pour(g.over ? 0 : g.flow / FAST, near >= 0 ? g.cups[near].ml / g.cups[near].cap : 0);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene(c, G, g, { x, t: calm ? 0 : now, hold, hint, mood: moodOf, come, nobar: g.over, nopot: g.over, still: calm });
  if (!g.over) {
    // キーボードの人に、いまの席
    if (document.activeElement === cv && !matchMedia('(hover: none)').matches) {
      const q = cupOf(G, g, to);
      c.fillStyle = INK;
      c.beginPath();
      c.moveTo(q.x, G.base + 4);
      c.lineTo(q.x - 7, G.base + 13);
      c.lineTo(q.x + 7, G.base + 13);
      c.fill();
    }
  } else if (!ended) finish();
  if (ended && unlock && now > unlock) {
    unlock = 0;
    $('on').disabled = $('again').disabled = false;
  }
}

/* ---- 重ねて出す紙 ---- */
function card(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function seats() {
  card(`<h2 id="cardTitle">席をえらぶ</h2><div class="seats">${STAGES.map((s, i) => `<button class="seat${save.won[i] ? ' done' : ''}" data-i="${i}"${isFree(i) ? '' : ' disabled'}><b>${i + 1}</b>${save.pitta[i] ? '<i>ぴったり</i>' : ''}<span>${s.when.replace(' ', '<br>')}</span></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i))));
}
$('goList').onclick = seats;
$('goHelp').onclick = () =>
  card('<h2 id="cardTitle">遊び方</h2><ul><li>湯のみを押しているあいだ、お茶が出ます。はなすと止まります。</li><li>出はじめはうすく、さいごはこい。湯のみの中では、まざって平均の濃さになります。</li><li>赤い線がほしい量、下の赤いわくがほしい濃さ。白い丸が、いまの濃さです。</li><li>同じ人に、何回に分けてついでもかまいません。</li><li class="keys">キーボード：左右の矢印で席、スペースでつぐ、Z で1つもどす、R でやりなおし。</li></ul><button class="btn" data-close>とじる</button>');
$('go').onclick = () => {
  sfx.wake();
  begin(nextUp());
};
function title() {
  app.dataset.screen = 'title';
  g = null;
  sfx.pour(0, 0);
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const i = nextUp();
  $('goNote').textContent = i ? `${i + 1}杯めから` : '';
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  lamp();
}
function lamp() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
lamp();
title();
document.body.style.background = WALL;
document.fonts?.load("500 40px 'Kiwi'", '杯').catch(() => {});
requestAnimationFrame(frame);
