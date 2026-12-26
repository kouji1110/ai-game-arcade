/*
 * 押し入れにしまう「つかう日の順」の画面。盤面と確かめは hi.js。
 * 全部しまうとふすまが開いて、日の順に荷物を持ち上げる。上に何かがあると、頭に落ちてくる。
 * game.js の変数（P・board・placed・L など）をそのまま使う。
 */
'use strict';
const HI = window.OshiireHi;

let hiLevel = 1;
let hiBest = 0;
let hiN = 0; // このまま遊んでいて、何問できたか
let hiShow = null; // 出している最中: { at, steps, told, sounded }

function startHi() {
  mode = 'hi';
  hiN = 0;
  hiNext();
}
function hiNext() {
  // このままのとき、手で作った1つめを何度も出さない
  const level = pace === 'keep' ? Math.max(2, hiLevel) : hiLevel;
  setPuzzle(HI.generate(level, 100 + Math.floor(Math.random() * 899900)));
}
function hiRestart() {
  return HI.generate(P.level, P.seed);
}

/** しまえた。ふすまをあけて、日の順に出していく。 */
function hiOpen() {
  running = false;
  screen = 'open';
  message = null;
  confirmAsk = null;
  hiShow = { at: performance.now(), steps: HI.openDays(board, P.info), sounded: {}, told: false };
}
const HI_WAIT = 0.6; // しまってから、出し始めるまで
const HI_EACH = 1.3; // 1つ出すのにかかる秒
const HI_FALL = 1.2;
function hiDone() {
  const n = hiShow.steps.length;
  return HI_WAIT + (n - 1) * HI_EACH + (hiShow.steps[n - 1].on.length ? HI_FALL : HI_EACH);
}
const hiFailed = () => hiShow.steps[hiShow.steps.length - 1].on.length > 0;

/** 直す: まだ出せる形にできる所まで、もどす。 */
function hiBack() {
  if (screen !== 'open') return;
  screen = 'play';
  running = true;
  hiShow = null;
  do undo();
  while (placed.length && HI.solve(board, tray.map((id) => ({ id, shape: shapes[id] })), P.info, 40000) === null);
  say('出せる形になる所まで、もどしました', 2.4);
}

function hiHint() {
  hints++;
  const rank = new Map(P.order.map((id, i) => [id, i]));
  const rest = tray.slice().sort((a, b) => rank.get(a) - rank.get(b)).map((id) => ({ id, shape: shapes[id] }));
  const plan = HI.solve(board, rest, P.info);
  if (!plan || !plan.length) {
    say(plan === null ? 'このままでは、日の順に出せません。\n「もどす」で戻してみてください' : 'ごめんなさい、いまはヒントを出せません', 4, true);
    return;
  }
  const m = plan[0];
  sel = m.id;
  shapes[m.id] = m.shape;
  cursorX = m.x;
  hint = { pid: m.id, x: m.x, y: m.y, shape: m.shape };
  say('つぎは、これをここに');
}

function hiFinish() {
  hiBest = Math.max(hiBest, P.level);
  save('hibest', hiBest);
  if (pace === 'keep') hiN++;
  else {
    hiLevel = P.level + 1;
    save('hilevel', hiLevel);
  }
  publishRecord();
  lastResult = '押し入れにしまう「つかう日の順」Lv.' + P.level + 'を ' + fmtTime(elapsed) + 'でしまえた。\n出すときも、何も落ちてこなかった。';
  postResult(lastResult);
}

/** 荷物にはった日の紙。(ox, oy) は drawPiece と同じ左下。 */
function hiLabel(pid, shape, ox, oy, cell, alpha) {
  const info = P && P.info && P.info[pid];
  if (!info || !info.day) return;
  const cx = shape.reduce((n, c) => n + c[0], 0) / shape.length;
  const cy = shape.reduce((n, c) => n + c[1], 0) / shape.length;
  const near = (c) => Math.hypot(c[0] - cx, c[1] - cy);
  const [x, y] = shape.slice().sort((a, b) => near(a) - near(b))[0];
  const side = shape.some((c) => c[1] === y && c[0] === x + 1) ? 0.5 : shape.some((c) => c[1] === y && c[0] === x - 1) ? -0.5 : 0;
  const size = Math.max(TALL ? 23 : 18, Math.min(34, cell * 0.36));
  const px = ox + (x + 0.5 + side) * cell;
  const py = oy - (y + 0.5) * cell;
  ctx.save();
  if (alpha !== undefined) ctx.globalAlpha *= alpha;
  ctx.font = '400 ' + size + 'px ' + ROCK;
  const w = ctx.measureText(info.day).width + size * 0.5;
  ctx.fillStyle = FUTON.deep;
  ctx.beginPath();
  ctx.roundRect(px - w / 2 - 2.5, py - size * 0.7 - 2.5, w + 5, size * 1.4 + 5, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(px - w / 2, py - size * 0.7, w, size * 1.4, 6);
  ctx.fill();
  text(info.day, px, py + 1, size, FUTON.deep, 'center', ROCK);
  ctx.restore();
}

/** いま選んでいる荷物の一言。 */
function hiGuide() {
  const i = P.info[sel];
  // はじめの2つでは、決まりも言う（勘で解けた人が、決まりを知らないまま先へ行った）
  if (P.level < 3 && i.day) return i.name + 'は' + i.day + 'に出します' + (TALL ? '\n' : '。') + '上に何かのっていると、出せません';
  return i.day ? i.name + 'は' + i.day + 'に出します' : i.name + 'は、しまったまま';
}
const hiOrder = () => P.info.filter((i) => i.day).sort((a, b) => a.rank - b.rank).map((i) => i.day).join(' → ');

/**
 * 出す人。栗の形の頭に、たての線の目と、はねた毛。紺のはんてん。(x, y) は足もと。
 * face: wait（見上げる）・glad（うれしい）・ouch（ごつん）
 */
function hiPerson(x, y, k, face, squash) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (pts, color, width) => {
    ctx.strokeStyle = color || FUTON.deep;
    ctx.lineWidth = width || 4;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
  };
  // はんてん
  ctx.fillStyle = FUTON.blue;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(-26, -46);
  ctx.lineTo(26, -46);
  ctx.lineTo(36, 0);
  ctx.fill();
  line([[-12, -46], [4, -4]], FUTON.cream, 7);
  line([[12, -46], [-2, -18]], FUTON.cream, 7);
  // 手
  const up = face === 'glad' ? -66 : face === 'ouch' ? -16 : -30;
  line([[-26, -38], [-48, up]], FUTON.blue, 12);
  line([[26, -38], [48, up]], FUTON.blue, 12);
  // 頭（栗）
  ctx.translate(0, -44);
  ctx.scale(1 + squash * 0.3, 1 - squash * 0.35);
  ctx.fillStyle = '#ffd9a8';
  ctx.strokeStyle = FUTON.deep;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-40, -8);
  ctx.bezierCurveTo(-42, -42, -10, -46, 0, -66);
  ctx.bezierCurveTo(10, -46, 42, -42, 40, -8);
  ctx.quadraticCurveTo(0, 8, -40, -8);
  ctx.fill();
  ctx.stroke();
  line([[0, -66], [-7, -78]]);
  line([[0, -66], [9, -76]]);
  for (const s of [-1, 1]) {
    const e = s * 15;
    if (face === 'ouch') {
      line([[e - 6, -36], [e + 6, -26]]);
      line([[e + 6, -36], [e - 6, -26]]);
    } else if (face === 'glad') line([[e - 7, -28], [e, -35], [e + 7, -28]]);
    else line([[e, -37], [e, -27]], FUTON.deep, 5);
  }
  line([[1, -29], [-3, -19], [3, -19]], FUTON.deep, 3);
  if (face === 'ouch') {
    ctx.beginPath();
    ctx.ellipse(0, -9, 7, 6, 0, 0, 7);
    ctx.fillStyle = FUTON.deep;
    ctx.fill();
  } else line(face === 'glad' ? [[-11, -12], [0, -5], [11, -12]] : [[-6, -10], [6, -10]]);
  ctx.restore();
}

function hiDrawOpen(now) {
  const t = (now - hiShow.at) / 1000;
  const { steps } = hiShow;
  const failed = hiFailed();
  const done = t >= hiDone();
  if (done && !failed) {
    screen = 'clear';
    clearAt = now;
    hiShow = null;
    finish();
    return;
  }
  // いま何番目を出しているか
  const i = Math.max(0, Math.min(steps.length - 1, Math.floor((t - HI_WAIT) / HI_EACH)));
  const u = Math.max(0, (t - HI_WAIT - i * HI_EACH) / (steps[i].on.length ? HI_FALL : HI_EACH));
  const step = steps[i];
  const info = P.info[step.id];
  const bad = step.on.length > 0;
  const lift = t < HI_WAIT ? 0 : Math.min(1, u / 0.4);
  const fly = t < HI_WAIT ? 0 : Math.max(0, Math.min(1, (u - 0.4) / 0.45));
  const hit = bad && fly >= 1;

  rect(0, 0, W, H, C.bg);
  text('つかう日の順　Lv.' + P.level, 24, TALL ? 24 : 33, TALL ? 25 : 22, C.ink, 'left', ROCK);

  const out = new Set(steps.slice(0, i).map((s) => s.id));
  const moving = new Set(t < HI_WAIT ? [] : [step.id, ...step.on]);
  const all = placed;
  placed = all.filter((p) => !out.has(p.pid) && !moving.has(p.pid));
  drawCloset(now, 0);
  placed = all;

  const { cell, left, top, bottom } = L;
  const px = W / 2;
  const py = L.btnY - (TALL ? 22 : 10);
  // 頭の上の荷物まで、知らせの下におさまる大きさ
  const k = Math.max(0.6, Math.min(TALL ? 1.9 : 1.15, (py - L.msgY - (TALL ? 50 : 30)) / 130));
  const head = py - 100 * k;
  // 前に出したものは、足もとに並べる
  [...out].forEach((id, n) => {
    const p = all.find((q) => q.pid === id);
    const c = Math.min(46, cell * 0.5);
    const x = n % 2 ? W - 30 - (Math.floor(n / 2) + 1) * c * 3 : 30 + Math.floor(n / 2) * c * 3;
    drawPiece(p.shape, x, py, c, PALETTE[id % PALETTE.length]);
    hiLabel(id, p.shape, x, py, c);
  });
  hiPerson(px, py, k, hit ? 'ouch' : !bad && fly >= 1 ? 'glad' : 'wait', hit ? Math.max(0, 1 - (u - 0.85) * 3) : 0);

  for (const id of moving) {
    const p = all.find((q) => q.pid === id);
    const w = G.width(p.shape) * cell;
    const x0 = left + p.x * cell;
    const y0 = bottom - p.y * cell;
    const rise = cell * 0.9 * (1 - (1 - lift) ** 2);
    let x = x0;
    let y = y0 - rise;
    let turnBy = 0;
    let size = cell;
    const falls = bad ? step.on.includes(id) : true;
    if (falls && fly > 0) {
      // 上へ抜けてから、人の手元か頭へ
      const n = step.on.indexOf(id);
      const small = Math.min(cell, 46);
      const tx = px - (G.width(p.shape) * small) / 2 + (n > 0 ? (n % 2 ? 1 : -1) * 70 : 0);
      const ty = bad ? head + 6 : py - 30 * k;
      x = x0 + (tx - x0) * fly;
      y = y0 - rise + (ty - (y0 - rise)) * fly * fly - Math.sin(Math.PI * fly) * cell;
      size = cell + (small - cell) * fly;
      turnBy = bad ? fly * (n % 2 ? -1 : 1) * 0.35 : 0;
    }
    const ph = G.height(p.shape) * size;
    ctx.save();
    ctx.translate(x + w / 2 * (size / cell), y - ph / 2);
    ctx.rotate(turnBy);
    const ox = -(G.width(p.shape) * size) / 2;
    drawPiece(p.shape, ox, ph / 2, size, PALETTE[id % PALETTE.length]);
    hiLabel(id, p.shape, ox, ph / 2, size);
    ctx.restore();
  }

  // 日の名前は、持ち上げた荷物より手前に（左上の題と同じ高さ）
  futon(W - 216, 4, 196, TALL ? 56 : 52, FUTON.red);
  text(info.day, W - 118, TALL ? 33 : 31, 36, FUTON.cream, 'center', ROCK);
  if (bad && u > 0.05 && !hiShow.sounded.lift) {
    hiShow.sounded.lift = true;
    sfx.turn();
  }
  if (!bad && fly >= 1 && !hiShow.sounded[i]) {
    hiShow.sounded[i] = true;
    sfx.land();
  }
  if (hit) {
    if (!hiShow.sounded.hit) {
      hiShow.sounded.hit = true;
      sfx.bad();
      sfx.land();
    }
    // 星と「ごつん」
    ctx.strokeStyle = C.hi;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const a of [-2.7, -2.2, -0.95, -0.45]) {
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * 66 * k, head + 30 * k + Math.sin(a) * 50 * k);
      ctx.lineTo(px + Math.cos(a) * 90 * k, head + 30 * k + Math.sin(a) * 72 * k);
      ctx.stroke();
    }
    text('ごつん', Math.min(W - 80, px + 130), py - 50 * k, TALL ? 44 : 30, C.hi, 'center', ROCK);
  }
  // 1行の知らせは、押し入れのすぐ下
  const over = P.info[step.on[0]];
  const line = hit
    ? info.name + 'を出そうとしたら、\n上の' + over.name + 'が落ちてきた'
    : t < HI_WAIT ? 'ふすまを開けて、日の順に出します' : bad ? info.name + 'の上に、何かがある' : fly >= 1 ? info.name + '、出せました' : info.day + 'は' + info.name + 'を出す';
  // 2行のときも、下じきは1枚
  const rows = line.split('\n');
  const size = TALL ? 26 : 19;
  const lh = size * 1.35;
  if (hit) rrect(30, L.msgY - (rows.length * lh) / 2 - 6, W - 60, rows.length * lh + 12, 14, C.hi);
  rows.forEach((r, n) => text(r, W / 2, L.msgY + (n - (rows.length - 1) / 2) * lh, size, hit ? C.onHi : C.ink, 'center', ROCK));
  if (hit && !hiShow.told) {
    hiShow.told = true;
    document.getElementById('live').textContent = line.replace('\n', '');
  }
  if (done) {
    const bh = TALL ? L.btnH : 60;
    button('もどして直す', 30, L.btnY, 360, bh, hiBack, { primary: true, size: TALL ? 28 : 22 });
    button('やめる', 410, L.btnY, 160, bh, quit, { size: TALL ? 26 : 20 });
  }
}

function hiKey(k) {
  if (k === 'Escape') quit();
  else if (k === 'Enter' || k === ' ' || k === 'z' || k === 'Z') {
    if (performance.now() - hiShow.at < 500) return;
    if ((performance.now() - hiShow.at) / 1000 < hiDone()) hiShow.at = performance.now() - hiDone() * 1000;
    else hiBack();
  }
}
