import { STAGES } from './stages.js';
import { LONG, NORI, RICE, THINGS, between, blame, compass, judge, model, pointAt, roll, settle, spots, uprightOf } from './logic.js';
import { NIGHT, bar, bed, colorOf, knife, log, mat, print, show } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'norimaki';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const WALL = '#f2b632';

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
/** won[id] = 何本めでできたか。free = 好きな顔の、置きかけ */
const save = (() => {
  const d = read(`${SLUG}:chumon`);
  const won = {};
  for (const s of STAGES) if (Number.isFinite(d?.won?.[s.id]) && d.won[s.id] > 0) won[s.id] = Math.floor(d.won[s.id]);
  const free = Array.isArray(d?.free) ? d.free.filter((q) => THINGS[q?.id] && Number.isFinite(q.a) && Number.isFinite(q.b)).slice(0, 9) : [];
  return { won, free };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isFree = (i) => i === 0 || !!save.won[STAGES[i].id] || !!save.won[STAGES[i - 1].id];
const nextUp = () => Math.max(0, STAGES.findIndex((s) => !save.won[s.id]));
function keep() {
  write(`${SLUG}:chumon`, save);
  const n = Object.keys(save.won).length;
  if (n) write(`arcade:record:${SLUG}`, { label: `${n}人の顔を巻いた`, updatedAt: Date.now() });
}

/* ---- いまの注文 ---- */
const FREE = { id: 'free', who: '好きな顔', say: '具をえらんで置く。両はしを動かすと、ななめになる。', way: [], free: true };
let no = 0; // -1 = 好きな顔
let g = null;
let G = null;
let dpr = 1;
let now = 0;
let look = { x: 0, y: 0 }; // 指やマウスのいる所。目はそこを見る
let seen = -9;
let teach = false;

/** 具が顔のどこになるか。注文によって、かんぴょうは「つの」にもなる */
const partOf = (id) => g.stage.parts?.[id] ?? THINGS[id].part;
const two = () => g.stage.free || g.stage.way[0].length > 2;
const list = (e) => g.bars.map((q) => ({ id: q.id, s: q[e] }));

function begin(i) {
  no = i;
  const stage = i < 0 ? FREE : STAGES[i];
  g = { stage, bars: [], rolls: 0, phase: 'put', since: now, pick: -1, hold: null, last: null, marks: [], hint: false, res: null };
  if (stage.free) g.bars = save.free.map((q) => ({ ...q }));
  else {
    // はじめは、start の順に同じ間をあけてならべる。動かせない具は、答えの所に置いてある
    const gap = LONG / (stage.way.length + 1);
    g.bars = stage.way.map(([id], k) => ({ id, a: gap * (stage.start.indexOf(k) + 1), b: gap * (stage.start.indexOf(k) + 1), fixed: !!stage.fixed?.includes(k) }));
    g.bars.forEach((q, k) => q.fixed && (q.a = q.b = stage.way[k][1]));
    if (stage.fixed) g.bars.forEach((q) => !q.fixed && (q.a = q.b = 5));
    else tidy(-1);
  }
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('foot').hidden = false;
  $('where').textContent = stage.free ? '好きな顔' : `${i + 1}　${stage.who}`;
  $('say').textContent = stage.free ? stage.say : `「${stage.say}」`;
  $('live').textContent = `${stage.who}の注文。${stage.say}`;
  $('shelf').hidden = !stage.free;
  teach = i === 0 && !save.won.chichi;
  buttons();
  layout();
  hand();
  cv.focus({ preventScroll: true });
}
function tidy(moved) {
  for (const e of ['a', 'b']) settle(list(e), moved).forEach((q, i) => !g.bars[i].fixed && (g.bars[i][e] = q.s));
}
function buttons() {
  $('shelf').hidden = !g.stage.free || g.phase !== 'put';
  $('cut').disabled = g.phase !== 'put' || !g.bars.length;
  $('hint').hidden = g.stage.free || g.hint || g.rolls < 3;
  if (g.stage.free) $('shelf').querySelectorAll('button').forEach((b) => (b.disabled = g.phase !== 'put' || (b.dataset.id ? g.bars.length >= 9 : g.pick < 0)));
}
/** はじめの1本だけ: まず切ってみる → 口を動かす → もう一度切る */
function hand() {
  FirstHand.hide();
  if (!teach || g.phase !== 'put') return;
  if (g.rolls === 0) return FirstHand.show({ at: () => (g?.phase === 'put' ? $('cut') : null), text: 'まず巻いて切ってみる' });
  if (g.rolls > 1 || g.moved) return;
  const q = g.bars[2];
  const x = G.x + G.w * 0.72;
  FirstHand.show({ at: () => (g?.phase === 'put' && !g.moved ? [{ x, y: G.y0 - q.a * G.k }, { x, y: G.y0 - 17 * G.k }] : null), text: '口を下に来るほうへ', side: 'down' });
}

/* ---- 手 ---- */
const barAt = (x, y) => {
  let best = -1;
  let far = 30;
  const t = clamp((x - G.x) / G.w, 0, 1);
  g.bars.forEach((q, i) => {
    if (q.fixed) return;
    const d = Math.abs(G.y0 - (q.a + (q.b - q.a) * t) * G.k - y) - (THINGS[q.id].w * G.k) / 2;
    if (d < far) {
      far = d;
      best = i;
    }
  });
  return best;
};
function shift(i, ends, d) {
  const q = g.bars[i];
  const a = THINGS[q.id].w / 2;
  for (const e of ends) q[e] = clamp(q[e] + d, a, LONG - a);
}
cv.addEventListener('pointerdown', (e) => {
  gaze(e);
  if (!g || g.phase !== 'put' || g.hold || !$('sheet').hidden) return;
  const x = e.clientX;
  if (x < G.x - 24 || x > G.x + G.w + 24) return;
  const i = barAt(x, e.clientY);
  if (i < 0) {
    g.pick = -1;
    return buttons();
  }
  sfx.wake();
  sfx.pick();
  const t = (x - G.x) / G.w;
  g.pick = i;
  g.end = two() && t > 0.7 ? 'b' : 'a';
  g.hold = { id: e.pointerId, i, y: e.clientY, ends: !two() || (t > 0.3 && t < 0.7) ? ['a', 'b'] : t <= 0.3 ? ['a'] : ['b'] };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* つかめなくても動く */
  }
  buttons();
});
cv.addEventListener('pointermove', (e) => {
  gaze(e);
  if (!g?.hold || e.pointerId !== g.hold.id) return;
  shift(g.hold.i, g.hold.ends, (g.hold.y - e.clientY) / G.k);
  g.hold.y = e.clientY;
  if (!g.moved) {
    g.moved = true;
    FirstHand.hide();
  }
});
const lift = (e) => {
  if (!g?.hold || e.pointerId !== g.hold.id) return;
  const { i } = g.hold;
  g.hold = null;
  tidy(i);
  sfx.drop();
  if (g.stage.free) stash();
};
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointermove', gaze);
function gaze(e) {
  look = { x: e.clientX, y: e.clientY };
  seen = now;
}
function stash() {
  save.free = g.bars.map(({ id, a, b }) => ({ id, a: +a.toFixed(2), b: +b.toFixed(2) }));
  keep();
}
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !g || g.phase !== 'put' || !$('sheet').hidden) return;
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  if (e.target instanceof HTMLButtonElement) return;
  const can = g.bars.map((_, i) => i).filter((i) => !g.bars[i].fixed).sort((a, b) => g.bars[a].a - g.bars[b].a);
  const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  const up = { ArrowUp: 1, ArrowDown: -1 }[e.key];
  if (side && can.length) {
    g.pick = can[(can.indexOf(g.pick) + side + can.length + (can.includes(g.pick) || side > 0 ? 0 : 1)) % can.length];
    $('live').textContent = `${THINGS[g.bars[g.pick].id].name}、手前から${g.bars[g.pick].a.toFixed(1)}センチ`;
    buttons();
  } else if (up) {
    if (g.pick < 0) g.pick = can[0] ?? -1;
    if (g.pick < 0) return;
    shift(g.pick, two() && e.shiftKey ? ['b'] : ['a', 'b'], up * 0.25);
    g.moved = true;
    FirstHand.hide();
    $('live').textContent = `手前から${g.bars[g.pick].a.toFixed(1)}センチ`;
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && g.stage.free) drop();
  else if (e.key === 'Enter' || e.key === ' ') cut();
});

/* ---- 好きな顔 ---- */
$('shelf').innerHTML = Object.entries(THINGS).map(([id, T]) => `<button data-id="${id}" style="--c:${colorOf(id)}"><i></i>${T.part}</button>`).join('') + '<button data-out>はずす</button>';
$('shelf').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || g?.phase !== 'put') return;
  sfx.wake();
  if (b.dataset.id) {
    // いちばん広くあいている所へ
    const at = [0, ...g.bars.map((q) => q.a).sort((x, y) => x - y), LONG];
    let k = 1;
    for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] > at[k] - at[k - 1]) k = i;
    const s = (at[k] + at[k - 1]) / 2;
    g.bars.push({ id: b.dataset.id, a: s, b: s });
    g.pick = g.bars.length - 1;
    tidy(g.pick);
    sfx.drop();
    stash();
  } else drop();
  buttons();
};
function drop() {
  if (g.pick < 0) return;
  g.bars.splice(g.pick, 1);
  g.pick = -1;
  sfx.pick();
  stash();
  buttons();
}

/**
 * 8切れ。どの1切れも目が横にならぶ向きに置き、1切れめと8切れめの向き（お手本に合わせたもの）からのずれは、少しずつ分ける。
 * A, B = { R, a } 両はしの1切れ、la, lb = その具の場所
 */
function eight(A, B, la, lb) {
  const level = (R) => uprightOf(spots(R));
  const near = (d) => d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
  const da = near(A.a - level(A.R));
  const db = near(B.a - level(B.R));
  return Array.from({ length: 8 }, (_, k) => {
    if (k === 0 || k === 7) return k ? B : A;
    const R = roll(between(la, lb, k));
    return { R, a: level(R) + da + ((db - da) * k) / 7 };
  });
}

/* ---- 巻いて切る ---- */
$('cut').onclick = () => cut();
function cut() {
  if (g?.phase !== 'put' || !g.bars.length) return;
  tidy(-1);
  FirstHand.hide();
  g.hold = null;
  g.pick = -1;
  g.rolls += 1;
  const a = list('a');
  const b = list('b');
  const many = two();
  const first = g.stage.free ? { R: roll(a) } : judge(g.stage, a);
  const last = !many ? null : g.stage.free ? { R: roll(b) } : judge(g.stage, b, 'b');
  if (g.stage.free) {
    first.a = uprightOf(spots(first.R));
    last.a = uprightOf(spots(last.R));
  }
  const cuts = many ? eight(first, last, a, b) : [first];
  const bad = g.stage.free ? null : !first.ok ? { ...first, end: 0 } : last && !last.ok ? { ...last, end: 7 } : null;
  g.res = { cuts, ok: !bad, bad, why: bad ? blame(bad.off) : null, like: Math.min(first.like ?? 100, last?.like ?? 100) };
  g.phase = 'roll';
  g.since = now;
  g.prints = null;
  buttons();
  sfx.roll(calm ? 0.2 : 1.1);
  $('live').textContent = '巻いて切っています。';
}
const SPAN = { roll: 1.25, cut: 0.62, turn: 0.55 };
function step() {
  const t = now - g.since;
  const quick = calm ? 0.2 : 1;
  if (g.phase === 'roll' && t > SPAN.roll * quick) {
    g.phase = 'cut';
    g.since = now;
    g.done = false;
  } else if (g.phase === 'cut') {
    if (!g.done && t > 0.2 * quick) {
      g.done = true;
      sfx.cut();
    }
    if (t > SPAN.cut * quick) {
      g.phase = 'turn';
      g.since = now;
      sfx.look();
    }
  } else if (g.phase === 'turn' && t > SPAN.turn * quick) {
    g.phase = 'end';
    g.since = now;
    finish();
  }
}
const SIDE = { 左: '左にずれた', 右: '右にずれた', 上: '上すぎる', 下: '下すぎる' };
function finish() {
  const { ok, why, like, bad } = g.res;
  const lines = $('endLines');
  lines.replaceChildren();
  const say = (s, small) => {
    const p = document.createElement('p');
    p.textContent = s;
    if (small) p.className = 'small-note';
    lines.append(p);
  };
  $('foot').hidden = true;
  g.last = g.res;
  g.lastPrint = null;
  if (g.stage.free) {
    $('endTitle').textContent = g.bars.some((q) => q.id === 'me') ? 'こっちを見ている' : '切れました';
    say('8切れを右へ順にめくっています。', true);
    $('on').textContent = '置きなおす';
    $('again').textContent = 'やめる';
    sfx.win();
  } else if (ok) {
    const was = save.won[g.stage.id];
    save.won[g.stage.id] = was ? Math.min(was, g.rolls) : g.rolls;
    keep();
    $('endTitle').textContent = `${g.rolls}本めでそっくり`;
    g.stage.after.forEach((s) => say(`「${s}」`));
    $('on').textContent = no + 1 < STAGES.length ? '次の注文' : '好きな顔を巻く';
    $('again').textContent = 'もう一度';
    sfx.win();
  } else {
    $('endTitle').textContent = `${why.name.replace(THINGS[why.id].part, partOf(why.id))}が${SIDE[why.side]}`;
    say(`${two() ? `${bad.end ? '8' : '1'}切れめ。` : ''}${like}%そっくり`, true);
    $('on').textContent = 'もう1本巻く';
    $('again').textContent = '注文をえらぶ';
    sfx.no();
  }
  $('end').hidden = false;
  layout();
  $('live').textContent = `${$('endTitle').textContent}。${lines.textContent}`;
  report(ok);
}
/** 結果から、台へもどる。具はさっきのまま、さっきの巻きの「上・右・下・左」がのりの横に付く */
function back() {
  g.phase = 'put';
  g.since = now;
  g.moved = false;
  const { cuts } = g.last;
  g.marks = [compass(cuts[0].R, cuts[0].a), cuts.length > 1 ? compass(cuts[7].R, cuts[7].a) : null];
  $('end').hidden = true;
  $('foot').hidden = false;
  buttons();
  layout();
  hand();
  cv.focus({ preventScroll: true });
}
$('on').onclick = () => {
  if (g.stage.free || !g.res.ok) back();
  else if (no + 1 < STAGES.length) begin(no + 1);
  else begin(-1);
};
$('again').onclick = () => {
  if (g.stage.free) title();
  else if (g.res.ok) begin(no);
  else orders();
};
$('hint').onclick = () => {
  g.hint = true;
  buttons();
  $('live').textContent = `赤い線が答え。${g.stage.way.map(([id, a]) => `${THINGS[id].name}は${a}センチ`).join('、')}`;
};
function report(ok) {
  try {
    const { cuts, like } = g.res;
    const text = g.stage.free ? 'のり巻きがこっちを見ている\n好きな顔を巻いた' : `のり巻きがこっちを見ている\n${g.stage.who}「${g.stage.say}」\n${ok ? `${g.rolls}本めでそっくり` : `${like}%そっくり`}`;
    let image;
    try {
      const p = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
      const q = p.getContext('2d');
      q.fillStyle = WALL;
      q.fillRect(0, 0, 1280, 800);
      const at = cuts.length > 1 ? [0, 2, 3, 4, 5, 7].map((k, i) => [k, 235 + (i % 3) * 405, 215 + Math.floor(i / 3) * 370, 60]) : [[0, 640, 400, 125]];
      for (const [k, x, y, z] of at) show(q, print(cuts[k].R, z, cuts[k].a, 1), x, y);
      image = p.toDataURL('image/jpeg', 0.86);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}

/* ---- 絵 ---- */
function layout() {
  if (!g) return;
  dpr = Math.min(2.5, devicePixelRatio || 1);
  const W = innerWidth;
  const H = innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const wide = W / H > 1.1;
  const free = g.stage.free;
  const sayH = $('say').offsetHeight || 24;
  const head = 50 + sayH + 6;
  const footH = H < 500 ? 56 : 74;
  let shelf = 0;
  if (free) {
    $('shelf').style.right = wide ? '50%' : '0';
    shelf = $('shelf').offsetHeight + 8;
    $('shelf').style.bottom = `${footH}px`;
  }
  const half = wide ? W / 2 : W;
  // お手本とさっきの1切れ。せまい画面では台の上に横ならび、広い画面では右の半分
  const samp = wide || free ? 0 : clamp(H * 0.2, 96, 180);
  const top = head + samp + 8;
  const k = (H - footH - shelf - top - 8) / (LONG + 1.6);
  // 両はしを動かせる注文では、右にも「上・右・下・左」が付くので、同じだけ空ける
  const both = two();
  const w = Math.min(half - (both ? 88 : 74), wide ? 620 : 520, k * 34);
  const x = (half - w) / 2 + (both ? 0 : 14);
  const y0 = H - footH - shelf - 6 - k * 0.3;
  G = { W, H, wide, half, k, w, x, y0, head, samp, mat: { x: x - 14, y: y0 - (LONG + 1.4) * k, w: w + 28, h: (LONG + 1.8) * k } };
  g.prints = g.lastPrint = g.sample = null;
}
addEventListener('resize', () => {
  if (app.dataset.screen !== 'play' || !g) return;
  layout();
  hand();
});
/** 目の向き。指やマウスがしばらく動いていなければ、まっすぐこっち */
function toward(x, y) {
  if (now - seen > 2.5) return { lx: 0, ly: 0 };
  const dx = look.x - x;
  const dy = look.y - y;
  const d = Math.hypot(dx, dy) || 1;
  const m = Math.min(1, d / 120);
  return { lx: (dx / d) * m, ly: (dy / d) * m };
}
const blink = (n) => ((now + n * 0.7) % 3.7 < 0.13 && !calm ? 1 : 0);
/** 8切れの動く見本。行って、帰る */
const flip = (n) => (n < 2 ? 0 : Math.round(3.5 - 3.5 * Math.cos((now * Math.PI) / 1.7)));
const text = (s, x, y, size, col = NIGHT, align = 'center') => {
  c.font = `400 ${size}px 'Nori', 'Hiragino Sans', 'Noto Sans JP', sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = col;
  c.fillText(s, x, y);
};
function samples(x, y, r, cutsOf, key) {
  const cuts = cutsOf();
  if (!g[key]) g[key] = cuts.map((q) => print(q.R, r / 2.95, q.a, dpr));
  // さっきの1切れには、いまつまんでいる具が「そこなら、ここに出ていた」という所に丸を付ける
  // そのあいだは、お手本も同じ切れで止まる（動いていると見くらべられない）
  const held = g.last && g.phase === 'put' && g.moved ? g.bars[g.pick] : null;
  const q = key === 'lastPrint' ? held : null;
  const end = held && g.end === 'b' && cuts.length > 1 ? 7 : 0;
  const k = held ? end : flip(cuts.length);
  show(c, g[key][k], x, y, { ...toward(x, y), shut: blink(key.length) });
  if (q) {
    const T = THINGS[q.id];
    const z = r / 2.95;
    const p = pointAt(cuts[k].R, end ? q.b : q.a, NORI + RICE * 0.45 + T.h / 2);
    const u = Math.atan2(p.y, p.x) + cuts[k].a;
    const R = Math.max(9, Math.min(T.w, 1.7) * 0.5 * z + 3);
    c.beginPath();
    c.arc(x + p.r * Math.cos(u) * z, y - p.r * Math.sin(u) * z, R, 0, 7);
    c.lineWidth = 7;
    c.strokeStyle = '#fffdf3';
    c.stroke();
    c.lineWidth = 3.5;
    c.strokeStyle = '#d3301f';
    c.stroke();
    text(`${partOf(q.id)}はここ`, G.wide ? x - r * 1.1 : x, y + (G.wide ? 28 : r + 5), G.wide ? 17 : 14, '#d3301f', G.wide ? 'right' : 'center');
    return -1;
  }
  return cuts.length > 1 ? k : -1;
}
const modelCuts = () => {
  const s = g.stage;
  const A = model(s);
  if (s.way[0].length < 3) return [A];
  if (g.modelCuts) return g.modelCuts;
  const B = model(s, 'b');
  return (g.modelCuts = eight(A, B, A.list, B.list));
};
const dots = (x, y, k) => {
  for (let i = 0; i < 8; i++) {
    c.beginPath();
    c.arc(x + (i - 3.5) * 9, y, i === k ? 3.6 : 2, 0, 7);
    c.fillStyle = i === k ? '#d3301f' : NIGHT;
    c.fill();
  }
};
function board() {
  mat(c, G);
  const t = now - g.since;
  const T = SPAN.roll * (calm ? 0.2 : 1);
  if (g.phase === 'put' || g.phase === 'roll') {
    const gone = g.phase === 'roll' ? (t / T) ** 1.35 * (LONG + 1) : 0;
    bed(c, G, gone);
    c.save();
    c.beginPath();
    c.rect(0, 0, G.half, G.y0 - gone * G.k + (gone ? 0 : 40));
    c.clip();
    // さっきの巻きの、上・右・下・左
    if (g.phase === 'put') g.marks.forEach((m, e) => m?.forEach((q) => {
      const y = G.y0 - q.s * G.k;
      const x = e ? G.x + G.w : G.x;
      const s = e ? 1 : -1;
      c.fillStyle = q.way === '下' ? '#d3301f' : NIGHT;
      c.fillRect(e ? x - 4 : x - 5, y - 1.5, 9, 3);
      text(q.way, x + s * 20, y, 16, q.way === '下' ? '#d3301f' : NIGHT);
    }));

    const order = g.bars.map((_, i) => i).sort((a, b) => (a === g.pick) - (b === g.pick));
    for (const i of order) {
      const q = g.bars[i];
      const T = THINGS[q.id];
      bar(c, G, q.id, q.a, q.b, { on: g.hold?.i === i || (g.pick === i && (g.stage.free || document.activeElement === cv) && g.phase === 'put'), ends: two() && !q.fixed && g.phase === 'put', word: G.w < 230 ? partOf(q.id) : `${T.name}（${partOf(q.id)}）` });
      if (q.fixed && g.phase === 'put' && g.hold === null) {
        c.beginPath();
        c.arc(G.x + G.w - 18, G.y0 - q.a * G.k, 4, 0, 7);
        c.fillStyle = NIGHT;
        c.fill();
      }
    }
    // 答えの線。具の上に、部分の名前を付けて
    if (g.hint && g.phase === 'put') g.stage.way.forEach(([id, a, b]) => {
      const y = G.y0 - a * G.k;
      c.beginPath();
      c.moveTo(G.x, y);
      c.lineTo(G.x + G.w, G.y0 - (b ?? a) * G.k);
      c.lineWidth = 4;
      c.setLineDash([9, 6]);
      c.strokeStyle = '#d3301f';
      c.stroke();
      c.setLineDash([]);
      const part = partOf(id);
      const w = part.length * 14 + 12;
      c.fillStyle = '#d3301f';
      c.beginPath();
      c.roundRect(G.x + 6, y - 10, w, 20, 6);
      c.fill();
      text(part, G.x + 6 + w / 2, y + 1, 13, '#fffdf3');
    });
    c.restore();
    if (gone) {
      const r = Math.sqrt(gone * 0.62 / Math.PI) * G.k * 1.15 + 5;
      log(c, G.x - 8, G.y0 - gone * G.k - r * 0.2, G.w + 16, r);
    }
  }
}
/** 断面が大きく出る所 */
function stagePlace() {
  const end = $('end').hidden ? (G.wide ? 170 : 210) : $('end').offsetHeight;
  const top = G.wide ? 56 : 50;
  const room = G.H - end - top;
  const r = Math.max(56, Math.min(room / 2 - 8, (G.wide ? G.half : G.W) / 2 - 16, 290));
  // だめだったときは、お手本と同じ大きさで上下にならべる（左上の小さいお手本では、どこがちがうか見くらべられなかった）。低い画面では、お手本は左上に小さく
  const pair = Math.min(room / 4 - 16, (G.wide ? G.half : G.W) / 2 - 24, 190);
  if (g.phase === 'end' && !g.res.ok && !g.stage.free && pair > 84) return { x: G.wide ? G.half * 1.5 : G.W / 2, y: top + room * 0.75 + 4, r: pair, model: top + room * 0.25 + 4 };
  if (!G.wide && g.phase === 'end' && !g.res.ok) return { x: G.W - r * 0.86 - 14, y: top + room / 2 + 12, r: r * 0.86 };
  return { x: G.wide ? G.half * 1.5 : G.W / 2, y: top + room / 2, r };
}
function frame(ms) {
  requestAnimationFrame(frame);
  now = ms / 1000;
  if (app.dataset.screen !== 'play' || !g || !G || document.hidden) return;
  step();
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = WALL;
  c.fillRect(0, 0, G.W, G.H);
  const t = now - g.since;
  const ended = g.phase === 'end';
  $('say').style.visibility = ended && !G.wide ? 'hidden' : 'visible';
  const big = g.phase === 'cut' || g.phase === 'turn' || ended;
  if (!big || G.wide) board();
  if (G.wide) {
    // 右の半分: お手本を大きく。切ったあとは、切ったものを大きく、お手本は左上に小さく
    if (!big && !g.stage.free) {
      const r = Math.min(G.half / 2 - 30, G.H * 0.3, 250);
      const y = g.last ? G.H * 0.36 : G.H * 0.47;
      const k = samples(G.half * 1.5, y, r, modelCuts, 'sample');
      text('お手本', G.half * 1.5, y - r - 18, 22);
      if (k >= 0) dots(G.half * 1.5, y + r + 14, k);
      if (g.last) {
        const q = Math.min(r * 0.52, 120);
        const n = samples(G.half * 1.5, G.H - q - 26, q, () => g.last.cuts, 'lastPrint');
        text('さっきの1本', G.half * 1.5 - q - 60, G.H - q - 26, 16);
        if (n >= 0) dots(G.half * 1.5, G.H - 14, n);
      }
    }
  } else if (!big && !g.stage.free) {
    const r = G.samp / 2;
    const y = G.head + r;
    const x = g.last ? Math.max(G.W * 0.29, 40 + r * 0.95) : G.W / 2;
    const k = samples(x, y, r, modelCuts, 'sample');
    text('お手本', Math.max(54, x - r * 0.9), y - r * 0.76, 14, NIGHT, 'right');
    if (k >= 0) dots(x, y + r + 2, k);
    if (g.last) {
      const n = samples(G.W * 0.75, y, r, () => g.last.cuts, 'lastPrint');
      text('さっき', G.W * 0.75 - r * 0.8, y - r * 0.76, 14, NIGHT, 'right');
      if (n >= 0) dots(G.W * 0.75, y + r + 2, n);
    }
  }
  if (big) {
    const p = stagePlace();
    const { cuts, bad, ok } = g.res;
    if (g.phase === 'cut') {
      const q = t / (SPAN.cut * (calm ? 0.2 : 1));
      const w = Math.min(p.r * 2.3, (G.wide ? G.half : G.W) - 40);
      const part = q > 0.4 ? 10 : 0;
      log(c, p.x - w / 2 - part, p.y, w / 2 - 1, p.r * 0.42);
      log(c, p.x + part, p.y, w / 2, p.r * 0.42);
      knife(c, p.x, p.y + p.r * (q < 0.4 ? -1.5 + q * 5 : 0.5 - (q - 0.4) * 3), Math.min(1.1, p.r / 170));
    } else {
      if (!g.prints || g.printR !== Math.round(p.r)) {
        g.printR = Math.round(p.r);
        g.prints = cuts.map((q, k) => print(q.R, p.r / 2.95, q.a, dpr, bad && bad.end === k ? { mark: g.res.why.i } : {}));
      }
      const u = g.phase === 'turn' ? ease(t / (SPAN.turn * (calm ? 0.2 : 1))) : 1;
      const k = ended ? (bad ? bad.end : flip(cuts.length)) : 0;
      const hop = ended && ok && !calm && cuts.length < 2 ? Math.abs(Math.sin(t * 5)) * Math.exp(-t * 1.6) * 16 : 0;
      c.fillStyle = 'rgba(80,50,0,.16)';
      c.beginPath();
      c.ellipse(p.x + 4, p.y + 9, p.r * 0.93, p.r * 0.93, 0, 0, 7);
      c.fill();
      show(c, g.prints[k], p.x, p.y - hop, { ...(ended ? toward(p.x, p.y) : { lx: 0, ly: 0 }), shut: g.phase === 'turn' && u < 0.92 ? 1 : ended ? blink(1) : 0, flat: 0.12 + 0.88 * u, spin: (1 - u) * -2.2 });
      if (ended && cuts.length > 1) dots(p.x, p.y + p.r + 2, k);
      if (ended && !g.stage.free && !ok) {
        // となりに小さくお手本
        const r = p.model ? p.r : Math.min(p.r * 0.42, G.wide ? 74 : 52);
        const x = p.model ? p.x : (G.wide ? G.half : 0) + r + 10;
        const y = p.model ?? 56 + r + 14;
        const m = modelCuts();
        if (!g.small || g.smallR !== r) {
          g.smallR = r;
          g.small = m.map((q) => print(q.R, r / 2.95, q.a, dpr));
        }
        show(c, g.small[bad.end], x, y, { lx: 0, ly: 0, shut: blink(3) });
        if (p.model) {
          text('お手本', x - r * 0.78, y - r * 0.8, 16, NIGHT, 'right');
          text('あなたの', x - r * 0.78, p.y - r * 0.8, 16, NIGHT, 'right');
        } else text('お手本', x, y - r - 6, 14);
      }
    }
  }
}

/* ---- 重ねて出す紙 ---- */
function card(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function orders() {
  card(`<h2 id="cardTitle">注文をえらぶ</h2><div class="seats">${STAGES.map((s, i) => `<button class="seat${save.won[s.id] ? ' done' : ''}" data-i="${i}"${isFree(i) ? '' : ' disabled'}><b>${i + 1}</b><span>${isFree(i) ? s.who : '？'}${save.won[s.id] ? `<br>${save.won[s.id]}本め` : ''}</span></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i))));
}
$('goList').onclick = orders;
$('goHelp').onclick = () =>
  card('<h2 id="cardTitle">遊び方</h2><ul><li>具を上下に動かして、「巻いて切る」。断面がお手本の顔とそっくりになれば、できあがり。</li><li>手前（下）の具ほど、断面のまん中に来ます。</li><li>1本切ると、台の横に「上・右・下・左」と出ます。そこに置いた具が、断面のどちらがわに出たかです。</li><li>厚い具をのせると、その先の具は少しずつずれます。</li><li>8切れの注文では、具のはしをつまんでななめに置くと、切るたびに顔が変わります。</li><li class="keys">キーボード：左右で具をえらび、上下で動かす（Shift といっしょなら右はしだけ）。Enter で切る。</li></ul><button class="btn" data-close>とじる</button>');
$('go').onclick = () => {
  sfx.wake();
  begin(nextUp());
};
$('goFree').onclick = () => {
  sfx.wake();
  begin(-1);
};
function title() {
  app.dataset.screen = 'title';
  g = null;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const i = nextUp();
  $('goNote').textContent = i ? `${STAGES[i].who}の注文` : '';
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
document.fonts?.load("400 40px 'Nori'", '巻').catch(() => {});
requestAnimationFrame(frame);
