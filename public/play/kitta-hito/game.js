import { CAKES, PEOPLE, THIN, WHOLE, cutAll, dailyOf, inside, lineOf, look, outline, serve, stars } from './logic.js';
import { FACES, face, middle, slice, table } from './draw.js';
import { DAILY, MORE, STAGES } from './cakes.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'kitta-hito';
const app = $('app');
const board = $('cake');
const ymd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TRIES = 3; // 今日のケーキは、3個まで
/** 2人で切るケーキ。重さだけの勝負なので、形のややこしいもの。 */
const DUEL = [
  { shape: 'nagagutsu', berries: [[70, -110], [70, -50], [-80, 92]], plate: null },
  { shape: 'ie', berries: [[-60, 60], [0, -90], [60, 60]], plate: null },
  { shape: 'hoshi', berries: [[0, -60], [-52, 60], [52, 60]], plate: null },
  { shape: 'yuki', berries: [[-24, -90], [24, -90], [0, 60]], plate: null },
];

/* ---- 記録 ---- */
const KEY = `${SLUG}:save`;
const save = (() => {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    /* はじめから */
  }
  const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
  const day = d.day && typeof d.day === 'object' && d.day.on === ymd() ? { on: d.day.on, used: num(d.day.used), g: num(d.day.g) } : { on: '', used: 0, g: 0 };
  return { best: STAGES.map((_, i) => num(d.best?.[i])), day, more: num(d.more), rules: d.rules === true, mute: d.mute === true };
})();
const score = (i) => stars(save.best[i], STAGES[i]);
const totalStars = () => STAGES.reduce((n, _, i) => n + score(i), 0);
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (totalStars() || save.day.g) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: totalStars() ? `星 ${totalStars()}/${STAGES.length * 3}` : `今日のケーキ ${save.day.g}g`, updatedAt: Date.now() }));
  } catch {
    /* 記録なしで遊べる */
  }
};
const markDaily = (day) => {
  try {
    const key = `arcade:daily:${SLUG}`;
    const list = JSON.parse(localStorage.getItem(key) ?? '[]');
    localStorage.setItem(key, JSON.stringify([...new Set([...(Array.isArray(list) ? list : []), day])].sort().slice(-400)));
  } catch {
    /* 同上 */
  }
};

/* ---- 音 ---- */
let ac;
const tone = (freq, at = 0, len = 0.12, type = 'triangle', vol = 0.14, to = freq) => {
  if (save.mute) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch {
    /* 音なしで遊べる */
  }
};
const knife = () => {
  tone(420, 0, 0.1, 'triangle', 0.12, 150);
  tone(950, 0.09, 0.05, 'sine', 0.06, 700);
};
const nope = () => tone(170, 0, 0.16, 'square', 0.05, 120);

/* ---- いまの1回 ---- */
let mode = { kind: 'stage', n: 0 };
let cake;
let pieces = [];
let cuts = [];
let line = null; // { a, d }
let phase = 'cut'; // cut → serve → done。2人のときは cut → choose → done
let tries = 0;
let demo = false;
let result = null;
let run = 0; // 画面を変えたら、前の動きを止めるための番号
let duel = null;
const need = () => (duel ? 2 : cake.who.length + 1);
const gram = (g) => `${Math.round(g)}`;
const wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? Math.min(ms, 350) : ms));
const starRow = (n, small) => `<span class="stars${small ? ' small' : ''}" role="img" aria-label="星${n}">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.4-6.7-5-4.6 6.7-.8z" fill="${i <= n ? '#ffe500' : 'none'}" stroke="#1d1b22" stroke-width="1.8" stroke-linejoin="round"/></svg>`).join('')}</span>`;
const say = (html) => ($('msg').innerHTML = html);

const HANDLE = 174;
const ends = ({ a, d }) => {
  const r = (a * Math.PI) / 180;
  const h = Math.sqrt(Math.max(0, HANDLE ** 2 - d * d));
  const [ux, uy] = [Math.cos(r), Math.sin(r)];
  return [[-uy * d - ux * h, ux * d - uy * h], [-uy * d + ux * h, ux * d + uy * h]];
};
/** 札を置く所。へこんだ形で中心が外に出るときは、中のいちばん広い所。 */
function spot(poly) {
  const m = middle(poly);
  if (inside(poly, m[0], m[1])) return m;
  let best = poly[0];
  let room = -1;
  for (let x = -160; x <= 160; x += 10) for (let y = -160; y <= 160; y += 10) {
    if (!inside(poly, x, y)) continue;
    const r = Math.min(...poly.map((p) => Math.hypot(p[0] - x, p[1] - y)));
    if (r > room) [room, best] = [r, [x, y]];
  }
  return best;
}
const shift = (piece) => {
  if (pieces.length < 2) return [0, 0];
  const [x, y] = spot(piece.poly);
  const l = Math.hypot(x, y) || 1;
  return [(x / l) * 11, (y / l) * 11];
};
const tag = (piece, big) => {
  const [x, y] = spot(piece.poly);
  const t = gram(piece.g) + 'g';
  const w = big ? 104 : 50;
  const h = big ? 48 : 28;
  return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${big ? '#ffe500' : '#ffffff'}"/><text class="tag${big ? ' big' : ''}" x="${x}" y="${y + (big ? 12 : 6.4)}">${t}</text>`;
};
/** 手前のものが上になる順に描く。 */
function draw() {
  const order = [...pieces].sort((p, q) => middle(p.poly)[1] - middle(q.poly)[1]);
  const hide = duel && phase !== 'done';
  board.innerHTML = `${table(cake)}<g id="slices">${order.map((p) => {
    const [x, y] = shift(p);
    const open = duel && phase === 'choose';
    return `<g class="piece${open ? ' pick' : ''}" data-p="${pieces.indexOf(p)}"${open ? ` tabindex="0" role="button" aria-label="${pieces.indexOf(p) + 1}つめを取る"` : ''} style="transform:translate(${x}px,${y}px)">${slice(p, cake)}${pieces.length > 1 && !hide ? `<g class="label">${tag(p)}</g>` : ''}</g>`;
  }).join('')}</g><g id="guide"></g>`;
  drawLine();
  board.setAttribute('aria-label', `${CAKES[cake.shape].name}。いま${pieces.length}つ${!hide && pieces.length > 1 ? `（${pieces.map((p) => `${gram(p.g)}g`).join('、')}）` : ''}`);
}
function drawLine() {
  const g = $('guide');
  if (!g) return;
  $('cut').disabled = !line || phase !== 'cut';
  if (!line || phase !== 'cut') return (g.innerHTML = '');
  const [[x1, y1], [x2, y2]] = ends(line);
  g.innerHTML = `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#fff" stroke-width="7"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#1d1b22" stroke-width="3" stroke-dasharray="9 6"/>${[[x1, y1], [x2, y2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#1d1b22"/><circle cx="${x}" cy="${y}" r="6" fill="#ffe500"/>`).join('')}`;
}
function drawWho(at = -1, taken = [], mine) {
  const cards = duel
    ? ['ひだりの人', 'みぎの人'].map((n, i) => `<li><div class="who${at === i ? ' now' : ''}">${face(i ? 'ane' : 'you')}<span><b>${n}</b><strong>${gram(duel.sum[i])}<small>g</small></strong></span></div></li>`)
    : [
        ...cake.who.map((id, i) => `<li><button class="who${at === i ? ' now' : ''}" data-folk>${face(id)}<span>${taken[i] ? `<strong>${gram(taken[i].g)}<small>g</small></strong>` : `<b>${PEOPLE[id].wish}</b>`}</span></button></li>`),
        `<li><button class="who you${mine ? ' got' : ''}" data-folk>${face('you')}<span>${mine ? `<strong>${gram(mine.g)}<small>g</small></strong>` : '<b>のこりが<br>あなた</b>'}</span></button></li>`,
      ];
  $('line').innerHTML = cards.join('');
  const n = cards.length;
  $('line').style.setProperty('--cols', n === 2 || n === 4 ? 2 : 3);
}
const guide = () => {
  const left = need() - pieces.length;
  if (duel) return `<span><b>${duel.cutter ? 'みぎ' : 'ひだり'}の人</b>が、2つに切ってください。先に選ぶのは、${duel.cutter ? 'ひだり' : 'みぎ'}の人です。</span>`;
  if (pieces.length > 1) return `あと${left}切れ。線を引いてください。`;
  // はじめて来た人の決まりは、顔を押さなくても読めるように、ここで1度だけ言う
  const come = mode.kind === 'stage' && mode.n > 1 && cake.who.find((id) => !STAGES.slice(0, mode.n).some((c) => c.who.includes(id)));
  if (come) return `<span><b>${PEOPLE[come].name}</b>が来ました。${PEOPLE[come].rule}</span>`;
  const first = mode.kind === 'stage' && mode.n < 2 ? '指で線を引いて、「ここで切る」。' : '';
  return `<span>${first}${need()}人ぶん、${need()}切れに切ります。${mode.kind === 'daily' ? `<b>${save.day.used + 1}個め／${TRIES}個</b>` : ''}</span>`;
};
function fresh() {
  run++;
  phase = 'cut';
  demo = false;
  result = null;
  line = null;
  cuts = [];
  pieces = [look(outline(cake.shape), cake)];
  $('tools').hidden = false;
  $('done').hidden = true;
  $('reset').hidden = mode.kind === 'daily' || !!duel;
  $('tools').classList.toggle('one', $('reset').hidden);
  drawWho(duel ? duel.cutter : -1);
  draw();
  say(guide());
}
function open(what) {
  mode = what;
  tries = 0;
  duel = null;
  if (what.kind === 'stage') cake = STAGES[what.n];
  if (what.kind === 'daily') cake = dailyOf(ymd(), DAILY);
  if (what.kind === 'more') cake = MORE[what.n % MORE.length];
  if (what.kind === 'two') {
    duel = { at: 0, cutter: 0, sum: [0, 0] };
    cake = DUEL[0];
  }
  $('where').textContent = { stage: () => `${what.n + 1}　${cake.title}`, daily: () => '今日のケーキ', more: () => 'つぎつぎ切る', two: () => `2人で　${duel.at + 1}／${DUEL.length}個め` }[what.kind]();
  app.dataset.screen = 'play';
  fresh();
}

/* ---- 切る ---- */
const WHY = {
  miss: () => 'その線は、ケーキに当たっていません。',
  thin: (r) => `${Math.floor(r.g)}gの切れはしができます。${THIN}gより軽いと、うすくて、たおれます。`,
  many: (r) => `それだと${r.n}切れになります。ほしいのは${need()}切れ。`,
};
function cut() {
  if (phase !== 'cut' || !line) return;
  const r = cutAll(pieces, line, cake, need());
  if (r.why) {
    nope();
    say(WHY[r.why](r));
    return;
  }
  knife();
  pieces = r.pieces;
  cuts.push([line.a, line.d]);
  line = null;
  if (pieces.length < need()) {
    draw();
    say(guide());
    return;
  }
  if (duel) {
    phase = 'choose';
    draw();
    const i = 1 - duel.cutter;
    drawWho(i);
    $('tools').hidden = true;
    say(`<span><b>${i ? 'みぎ' : 'ひだり'}の人</b>、大きいと思うほうを、さわって取ってください。</span>`);
    return;
  }
  phase = 'serve';
  draw();
  hand();
}

const TAKES = {
  chichi: ['「じゃあ、これ」', '「お父さんは、これでいいよ」'],
  jii: ['「わしは、これでええ」', '「年寄りは、ちょっとで」'],
  ane: ['「いちご、数えたから」', '「これ。いちごで決めた」'],
  otouto: ['「いた！　いた！」', '「チョコのとこ！」'],
  baa: ['「種が、はさまるのよ」', '「いちごは、若い人にね」'],
  ren: ['「いえいえ、わたしはこちらで」', '「では、こちらを……」'],
  imouto: ['「これ、いちばんさんかく！」', '「とんがってるの、もらった！」'],
  bucho: ['「……」（近かった）', '「……」（首をのばした）'],
  itoko: ['「スポンジは、おまけだから」', '「クリーム、ここが長い」'],
  oba: ['「あら、いいわね。わたしも同じの」', '「みんなに合わせるわよ」'],
};
/** みんなが順番に取って、残りがあなたの分。 */
async function hand() {
  const me = run;
  $('tools').hidden = true;
  const { taken, mine } = serve(pieces, cake.who);
  result = { taken, mine };
  await wait(500);
  for (let i = 0; i < taken.length; i++) {
    if (run !== me) return;
    const id = cake.who[i];
    drawWho(i, taken.slice(0, i));
    say(`<span><b>${PEOPLE[id].name}</b>${TAKES[id][(i + tries) % 2]}</span>`);
    await wait(620);
    if (run !== me) return;
    const el = board.querySelector(`[data-p="${pieces.indexOf(taken[i])}"]`);
    el.classList.add('go');
    el.style.transform = 'translate(0px,-250px) scale(0.35)';
    tone(520 + i * 60, 0, 0.12, 'sine', 0.12, 780 + i * 60);
    await wait(460);
    if (run !== me) return;
    drawWho(i, taken.slice(0, i + 1));
    await wait(180);
  }
  if (run !== me) return;
  const el = board.querySelector(`[data-p="${pieces.indexOf(mine)}"]`);
  const [x, y] = middle(mine.poly);
  const span = (k) => Math.max(...mine.poly.map((p) => p[k])) - Math.min(...mine.poly.map((p) => p[k]));
  const big = Math.min(1.7, 320 / span(0), 290 / span(1));
  el.classList.add('mine');
  el.querySelector('.label').innerHTML = '';
  el.style.transform = `translate(${-x * big}px,${-y * big}px) scale(${big})`;
  drawWho(-1, taken, mine);
  finish(taken, mine);
}
function remark(taken, mine, n) {
  const others = taken.map((p) => p.g);
  if (demo) return '同じケーキです。まねして切っても、かまいません。';
  if (n === 3) return mine.g > cake.best + 1 ? 'AIが見つけた切り方より、多く残っています。' : 'AIが見つけた切り方と、ほとんど同じです。';
  if (mine.g < Math.min(...others)) return '切った人が、いちばん小さい。よくある話です。';
  if (mine.g > Math.max(...others) * 2) return '「……そっち、大きくない？」';
  if (cake.who.includes('jii') && result.taken[cake.who.indexOf('jii')].g > 90) return 'じいちゃんは、もっと小さくても、にこにこしています。';
  if (cake.who.includes('oba') && taken[cake.who.indexOf('oba')].g > 90) return 'おばさんは、前の人が小さければ、小さいのでよろこびます。';
  return n ? 'まだ、だれかが持っていきすぎています。' : 'みんなは、よろこんでいます。';
}
function finish(taken, mine) {
  phase = 'done';
  const g = Math.round(mine.g);
  const n = stars(mine.g, cake);
  if (!demo) {
    tries++;
    if (mode.kind === 'stage') save.best[mode.n] = Math.max(save.best[mode.n], g);
    if (mode.kind === 'daily') {
      if (save.day.on !== ymd()) save.day = { on: ymd(), used: 0, g: 0 };
      save.day.used++;
      save.day.g = Math.max(save.day.g, g);
      markDaily(save.day.on);
    }
    if (mode.kind === 'more') save.more = mode.n + 1;
    keep();
  }
  [0, 1, 2].slice(0, Math.max(1, n)).forEach((i) => tone([523, 659, 784][i], i * 0.11, 0.3, 'triangle', 0.14));
  const out = mode.kind === 'daily' && save.day.used >= TRIES;
  const ai = demo ? '' : n === 3 || tries >= 3 || out ? `　AIは${cake.best}g` : '';
  say(`<span><span class="won">${demo ? `AIの分　${g}g` : `あなたの分　${g}g${starRow(n)}`}</span>${remark(taken, mine, n)}${ai}</span>`);
  $('done').hidden = false;
  $('again').textContent = demo ? '切ってみる' : 'もう一度';
  $('again').hidden = mode.kind === 'daily' && out;
  $('peek').hidden = demo || !(mode.kind === 'daily' ? out : n === 3 || tries >= 3);
  const solved = n > 0 || (mode.kind === 'stage' && score(mode.n) > 0);
  $('next').hidden = mode.kind === 'daily' ? !out : mode.kind === 'stage' && !solved;
  // さいごのケーキでは、ボタンが3つならぶので短く
  $('next').textContent = mode.kind === 'daily' ? 'はじめの画面へ' : mode.kind === 'stage' && mode.n === STAGES.length - 1 ? 'おわる' : 'つぎのケーキ';
  (n && !$('next').hidden ? $('next') : $('again').hidden ? $('next') : $('again')).focus({ preventScroll: true });
  if (!demo) report(taken, mine, n);
}
async function peek() {
  fresh();
  demo = true;
  const me = run;
  $('tools').hidden = true;
  say('AIが、時間をかけて見つけた切り方です。');
  for (const [a, d] of cake.cuts) {
    phase = 'cut';
    line = { a, d };
    drawLine();
    await wait(1100);
    if (run !== me) return;
    const r = cutAll(pieces, line, cake, need());
    if (!r.pieces) return fresh();
    pieces = r.pieces;
    line = null;
    phase = 'serve';
    knife();
    draw();
    await wait(500);
    if (run !== me) return;
  }
  if (pieces.length !== need()) return fresh();
  hand();
}

/* ---- 2人で ---- */
function choose(i) {
  if (phase !== 'choose') return;
  phase = 'done';
  const picker = 1 - duel.cutter;
  const [got, rest] = [pieces[i].g, pieces[1 - i].g];
  duel.sum[picker] += got;
  duel.sum[duel.cutter] += rest;
  drawWho();
  draw();
  tone(got >= rest ? 660 : 300, 0, 0.25, 'triangle', 0.14, got >= rest ? 880 : 220);
  const last = duel.at === DUEL.length - 1;
  const [l, r] = duel.sum.map(Math.round);
  const gap = Math.abs(got - rest);
  const eye = gap < 6 ? '見分けがつかない切り方でした。' : got > rest ? `大きいほうでした。${Math.round(gap)}gの差。` : `小さいほうでした。${Math.round(gap)}gの差。`;
  say(`<span>${last ? `<span class="won">${l === r ? 'ぴったり同じ' : `${l > r ? 'ひだり' : 'みぎ'}の人が、${Math.abs(l - r)}g多い`}</span>` : ''}${eye}</span>`);
  $('done').hidden = false;
  $('again').hidden = !last;
  $('peek').hidden = true;
  $('next').hidden = false;
  $('next').textContent = last ? 'はじめの画面へ' : 'つぎのケーキ';
  $('next').focus({ preventScroll: true });
  if (last) send({ text: `切った人は、さいごに取る（2人で）\nケーキ${DUEL.length}個を分けて、${l}gと${r}g。${l === r ? 'けんかになりません。' : `${Math.abs(l - r)}gの差。`}` });
}
function nextDuel() {
  if (duel.at === DUEL.length - 1) return title();
  duel.at++;
  duel.cutter = 1 - duel.cutter;
  cake = DUEL[duel.at];
  $('where').textContent = `2人で　${duel.at + 1}／${DUEL.length}個め`;
  fresh();
}

/* ---- 結果を送る ---- */
function send(msg) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, ...msg }, location.origin);
  } catch {
    /* 単独で開いているとき */
  }
}
/** 今日のケーキは、切り方を見せない（切る前のケーキと、みんなの分の重さだけ）。 */
function cardSvg(taken, mine) {
  const font = 'font-family="Hiragino Sans, Noto Sans JP, Yu Gothic UI, sans-serif" font-weight="900"';
  const daily = mode.kind === 'daily';
  const shown = daily ? [look(outline(cake.shape), cake)] : [...pieces].sort((p, q) => middle(p.poly)[1] - middle(q.poly)[1]);
  const rows = [...cake.who.map((id, i) => [id, taken[i].g]), ['you', mine.g]];
  const h = Math.min(120, 720 / rows.length);
  const y0 = 400 - (rows.length * h) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><rect width="1280" height="800" fill="#86b5f2"/><g transform="translate(410 385) scale(1.95)">${shown.map((p) => {
    const [x, y] = daily ? [0, 0] : shift(p);
    return `<g transform="translate(${x} ${y})">${slice(p, cake)}</g>`;
  }).join('')}</g>${rows.map(([id, g], i) => {
    const me = id === 'you';
    return `<g transform="translate(830 ${y0 + i * h})"><rect width="390" height="${h - 12}" rx="26" fill="${me ? '#ffe500' : '#fffdf6'}"/><svg x="14" y="6" width="${h - 24}" height="${h - 24}" viewBox="0 0 100 100">${FACES[id]}</svg><text x="362" y="${h / 2 + 14}" font-size="${me ? 60 : 48}" text-anchor="end" fill="#1d1b22" ${font}>${gram(g)}g</text></g>`;
  }).join('')}</svg>`;
}
async function report(taken, mine, n) {
  const g = Math.round(mine.g);
  const head = mode.kind === 'daily' ? `切った人は、さいごに取る ${Number(ymd().slice(5, 7))}/${Number(ymd().slice(8))}` : `切った人は、さいごに取る${mode.kind === 'stage' ? `「${cake.title}」` : ''}`;
  const text = `${head}\n${WHOLE}gのケーキを${need()}人で分けて、わたしは${g}g ${'★'.repeat(n)}${'☆'.repeat(3 - n)}\nあなたなら、どう切る？`;
  let image;
  try {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cardSvg(taken, mine))}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 800;
    c.getContext('2d').drawImage(img, 0, 0);
    image = c.toDataURL('image/jpeg', 0.86);
  } catch {
    /* 絵がなくても、文は送る */
  }
  send(image ? { text, image } : { text });
}

/* ---- 線を引く ---- */
const at = (e) => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
  return [p.x, p.y];
};
let drag = null;
$('board').addEventListener('pointerdown', (e) => {
  if (phase === 'choose') {
    const p = e.target.closest('[data-p]');
    if (p) choose(Number(p.dataset.p));
    return;
  }
  if (phase !== 'cut' || demo || drag) return;
  e.preventDefault();
  const p = at(e);
  drag = { id: e.pointerId, from: p, old: line, live: false };
  if (line) {
    const [a, b] = ends(line);
    const near = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 34;
    if (near(a)) drag = { ...drag, from: b, live: true };
    else if (near(b)) drag = { ...drag, from: a, live: true };
  }
  try {
    $('board').setPointerCapture(e.pointerId);
  } catch {
    /* つかめなくても引ける */
  }
});
// 線を引いた指の動きを、ブラウザのスクロールの勢いにさせない（すぐあとの「ここで切る」が、1回めだけ効かなかった）
$('board').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
$('board').addEventListener('pointermove', (e) => {
  if (drag?.id !== e.pointerId) return;
  const p = at(e);
  if (!drag.live && Math.hypot(p[0] - drag.from[0], p[1] - drag.from[1]) < 22) return;
  drag.live = true;
  const next = lineOf(...drag.from, ...p);
  if (Math.abs(next.d) < 168) line = next;
  drawLine();
});
for (const type of ['pointerup', 'pointercancel']) {
  $('board').addEventListener(type, (e) => {
    if (drag?.id !== e.pointerId) return;
    if (type === 'pointercancel') line = drag.old;
    drag = null;
    drawLine();
  });
}

/* ---- 遊び方・一覧 ---- */
let returnTo;
function sheet(html) {
  if ($('sheet').hidden) returnTo = document.activeElement;
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('title').inert = $('play').inert = true;
  $('card').querySelector('[data-close]')?.focus({ preventScroll: true });
}
function close() {
  $('sheet').hidden = true;
  $('title').inert = $('play').inert = false;
  returnTo?.focus?.({ preventScroll: true });
}
function rules() {
  const c = { shape: 'maru', berries: [[-60, -70], [60, -70], [-90, 20], [90, 20], [0, 90]], plate: null };
  const [a, b] = cutAll([look(outline('maru'), c)], { a: 12, d: 52 }, c, 2).pieces.sort((p, q) => q.g - p.g);
  sheet(`<h2 id="cardTitle">遊び方</h2><div class="rules"><svg viewBox="-260 -190 520 390" aria-hidden="true"><g transform="translate(-60 -8)">${slice(a, c)}</g><g transform="translate(-40 34)">${slice(b, c)}</g><svg x="142" y="60" width="104" height="104" viewBox="0 0 100 100">${FACES.jii}</svg><svg x="142" y="-130" width="104" height="104" viewBox="0 0 100 100">${FACES.you}</svg></svg><ol><li>ケーキに線を引いて、人数ぶんに切ります。</li><li>みんなが、好きなのを先に取ります。</li><li>残った1切れが、あなたの分。大きいほど、星がふえます。</li></ol></div><button class="btn main" data-close>わかった</button>`);
}
function folk() {
  if (duel) return rules();
  const ids = [...new Set(cake?.who ?? Object.keys(PEOPLE))];
  sheet(`<h2 id="cardTitle">だれが、どれを取るか</h2><div class="folk">${ids.map((id) => `<div>${face(id)}<p><b>${PEOPLE[id].name}</b><br>${PEOPLE[id].rule}</p></div>`).join('')}<div>${face('you')}<p><b>あなた</b><br>${cake?.who.length > 1 ? '上から順に取って、' : ''}さいごに残った1切れです。</p></div></div><button class="btn main" data-close>とじる</button>`);
}
const opened = (i) => i === 0 || score(i - 1) > 0 || score(i) > 0;
function list() {
  sheet(`<h2 id="cardTitle">ケーキの一覧</h2><div class="list">${STAGES.map((s, i) => `<button data-stage="${i}"${opened(i) ? '' : ' disabled'}><span>${opened(i) ? s.title : `${i + 1}`}</span>${opened(i) ? starRow(score(i), true) : ''}</button>`).join('')}</div><button class="btn main" data-close>とじる</button>`);
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('close' in b.dataset) close();
  else if (b.dataset.stage) {
    close();
    start({ kind: 'stage', n: Number(b.dataset.stage) });
  }
});

/* ---- はじめの画面 ---- */
$('art').innerHTML = (() => {
  const c = { shape: 'maru', berries: [[0, -96], [68, -68], [96, 0], [68, 68], [0, 96], [-68, 68], [-96, 0], [-68, -68]], plate: [0, 0, 6], who: [] };
  let p = [look(outline('maru'), c)];
  for (const l of [{ a: 65, d: 45 }, { a: 0, d: 40 }]) p = cutAll(p, l, c, 6).pieces;
  p.sort((a, b) => middle(a.poly)[1] - middle(b.poly)[1]);
  const head = (id, x, y, s) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 100 100">${FACES[id]}</svg>`;
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet">${head('jii', 8, 34, 104)}${head('otouto', 292, 42, 100)}${head('chichi', 92, 4, 118)}${head('ane', 196, 8, 114)}<path d="M-900 142h2200v600H-900z" fill="#fffdf6"/><path d="M-900 142h2200v9H-900z" fill="#dfe9f7"/><ellipse cx="200" cy="222" rx="186" ry="84" fill="#dfe9f7"/><g transform="translate(200 196) scale(1.06 .6)">${p.map((q) => {
    const [x, y] = middle(q.poly);
    return `<g transform="translate(${x * 0.17} ${y * 0.2})">${slice(q, c)}</g>`;
  }).join('')}</g></svg>`;
})();
const firstOpen = () => {
  const i = STAGES.findIndex((_, n) => !score(n));
  return i < 0 ? 0 : i;
};
function title() {
  run++;
  app.dataset.screen = 'title';
  const n = totalStars();
  $('goName').textContent = n ? 'つづき' : 'はじめる';
  $('goNote').textContent = n ? `${firstOpen() + 1}「${STAGES[firstOpen()].title}」` : `ケーキ${STAGES.length}個`;
  const d = save.day.on === ymd() ? save.day : { used: 0, g: 0 };
  $('dailyNote').textContent = d.used ? `いちばんは${d.g}g${d.used < TRIES ? `・あと${TRIES - d.used}個` : ''}` : `${dailyOf(ymd(), DAILY).who.length + 1}人で、${CAKES[dailyOf(ymd(), DAILY).shape].name}`;
}
/** はじめて遊ぶ前に1回だけ、遊び方を出す。 */
function start(what) {
  open(what);
  if (save.rules) return;
  save.rules = true;
  keep();
  rules();
}
function daily() {
  if (save.day.on !== ymd()) save.day = { on: ymd(), used: 0, g: 0 };
  if (save.day.used < TRIES) return start({ kind: 'daily' });
  open({ kind: 'daily' });
  phase = 'done';
  $('tools').hidden = true;
  $('done').hidden = false;
  $('again').hidden = true;
  $('peek').hidden = $('next').hidden = false;
  $('next').textContent = 'はじめの画面へ';
  drawLine();
  say(`<span><span class="won">今日は ${save.day.g}g</span>AIは${cake.best}g。あしたは、べつのケーキです。</span>`);
}
$('go').addEventListener('click', () => start({ kind: 'stage', n: firstOpen() }));
$('goDaily').addEventListener('click', daily);
$('goTwo').addEventListener('click', () => open({ kind: 'two' }));
$('goMore').addEventListener('click', () => start({ kind: 'more', n: save.more }));
$('goList').addEventListener('click', list);
$('home').addEventListener('click', title);
$('how').addEventListener('click', rules);
$('line').addEventListener('click', (e) => e.target.closest('[data-folk]') && folk());
$('cut').addEventListener('click', cut);
$('reset').addEventListener('click', fresh);
$('again').addEventListener('click', () => (duel ? open({ kind: 'two' }) : fresh()));
$('peek').addEventListener('click', peek);
$('next').addEventListener('click', () => {
  if (duel) return nextDuel();
  if (mode.kind === 'daily' || (mode.kind === 'stage' && mode.n === STAGES.length - 1)) return title();
  open({ kind: mode.kind, n: mode.n + 1 });
});
const mute = () => {
  save.mute = !save.mute;
  $('sound').setAttribute('aria-pressed', String(!save.mute));
  keep();
};
$('sound').addEventListener('click', mute);
$('sound').setAttribute('aria-pressed', String(!save.mute));
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (!$('sheet').hidden) {
    if (e.key === 'Escape') close();
    if (e.key.startsWith('Arrow')) e.preventDefault();
    return;
  }
  if (k === 'm') return mute();
  if (app.dataset.screen !== 'play') return;
  if (e.key === 'Escape') return title();
  const way = { ArrowLeft: ['a', -1], ArrowRight: ['a', 1], ArrowUp: ['d', -1], ArrowDown: ['d', 1] }[e.key];
  if (way) {
    e.preventDefault();
    if (phase !== 'cut' || demo) return;
    line ??= { a: 0, d: 0 };
    const v = line[way[0]] + way[1] * (e.shiftKey ? 0.5 : 4);
    if (way[0] === 'a' || Math.abs(v) < 168) line = { ...line, [way[0]]: v };
    return drawLine();
  }
  const slicePick = document.activeElement?.closest?.('.pick');
  if (e.key === 'Enter' || e.key === ' ') {
    if (slicePick) choose(Number(slicePick.dataset.p));
    else if (document.activeElement?.closest?.('button')) return;
    else cut();
    e.preventDefault();
  }
  if (k === 'r' && !duel && phase === 'cut' && !demo && mode.kind !== 'daily') fresh();
});
title();
