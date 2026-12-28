import { CAKES, PEOPLE, THIN, WHOLE, cutAll, dailyOf, inside, lineOf, look, needs, outline, reason, serve, split, stars } from './logic.js';
import { FACES, dish, face, lace, middle, onPlate, path, seam, sizeOf, slice, table, top } from './draw.js';
import { DAILY, MORE, STAGES } from './cakes.js';
import { TABLE, WISHES, deal, orderOf, rounds, scores, winners } from './minna-logic.js';
import { chooseHtml, helpHtml, nameOf, openHtml, passHtml, photoSvg, photoWords } from './minna.js';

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
/** 「みんなで切る」。party は、はじめの画面にもどっても残る（家族の手がホームに当たっても、つづきから）。crew は、いま遊んでいるとき。 */
let party = null;
let crew = null;
const need = () => (crew ? crew.who.length : duel ? 2 : cake.who.length + 1);
const gram = (g) => `${Math.round(g)}`;
/** 取っていくのを、もう見た人は、ケーキを押すと早送り。 */
let hurry = false;
const wait = (ms) => new Promise((r) => setTimeout(r, hurry ? Math.min(ms, 90) : calm.matches ? Math.min(ms, 350) : ms));
const STAR = 'M12 1.800l3 6.500 7 .9-5.200 4.900 1.400 7-6.200-3.500-6.200 3.500 1.400-7L2 9.200l7-.9z';
/** 星の形のクリーム。もらえなかった分は、皿に形だけ残る。 */
const icing = (on) => (on ? [[8, '#3f9fd8'], [6, '#ffcf73'], [5, '#e8273f'], [3.5, '#ffcf73'], [1.5, '#ffffff'], [0, '#ffffff']] : [[3, '#4aa3da']]).map(([y, c]) => `<path d="${STAR}" transform="translate(0 ${y})" fill="${c}" stroke="${c}" stroke-width="1.600" stroke-linejoin="round"/>`).join('');
const starRow = (n, small) => `<span class="stars${small ? ' small' : ''}" role="img" aria-label="星${n}">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 31" aria-hidden="true">${icing(i <= n)}</svg>`).join('')}</span>`;
/** 題とおなじ、ケーキの字。自分が最後に入れた包丁の向きに、切れてずれる。 */
const cakeWord = (t, a) => {
  // 向きは包丁のまま。字が読めなくならないように、ねかせすぎない
  const lean = a === undefined ? -20 : ((((a + 90) % 180) + 180) % 180) - 90;
  const k = Math.sign(lean || -1) * Math.max(38, Math.min(52, Math.abs(lean)));
  const [l, r] = [46 - k, 46 + k].map((n) => Math.round(n * 10) / 10);
  return `<span class="word" style="--l:${l}%;--r:${r}%"><span class="up">${t}</span><span class="down" aria-hidden="true">${t}</span></span>`;
};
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
  // まだ切るあいだは、はなさない。はなして見せると、つぎの線が、見えているのとちがう所を切る
  if (pieces.length < 2 || phase === 'cut') return [0, 0];
  const [x, y] = spot(piece.poly);
  const l = Math.hypot(x, y) || 1;
  const gap = crew ? 19 : 11; // みんなで切るときは重さを書かないので、切れ目を広く
  return [(x / l) * gap, (y / l) * gap];
};
/** 重さは、つまようじの旗に書いて、1切れにさす。 */
const tag = (piece) => {
  const [x, y] = spot(piece.poly);
  // いもうとがいるときは、角の角度も書く。目で見くらべるのは、むずかしい
  const t = `${gram(piece.g)}g${cake.who?.includes('imouto') && !duel ? ` ${Math.round(piece.angle)}度` : ''}`;
  const w = t.length * 11.500 + 14 - (t.includes(' ') ? 6 : 0);
  return `<path d="M${x} ${y + 9}V${y - 34}" stroke="#0b3556" stroke-width="3" stroke-linecap="round"/><rect x="${x - w / 2}" y="${y - 36}" width="${w}" height="28" rx="3" fill="#ffffff" stroke="#0b3556" stroke-width="2.400"/><text class="tag" x="${x}" y="${y - 15}">${t}</text>`;
};
/** みんなで切ったあと: 取った人の顔を、その1切れの上に。だれがどれを取ったかを、ケーキの形のまま見くらべられる。 */
const whose = (p) => {
  const [x, y] = spot(p.poly);
  return `<svg x="${x - 24}" y="${y - 26}" width="48" height="48" viewBox="0 0 100 100">${FACES[crew.who[crew.taken.indexOf(p)]]}</svg>`;
};
/** 手前のものが上になる順に描く。 */
function draw() {
  const order = [...pieces].sort((p, q) => middle(p.poly)[1] - middle(q.poly)[1]);
  const hide = crew || (duel && phase !== 'done');
  board.innerHTML = `${lace()}<g id="dish"></g>${table(cake)}<g id="slices">${order.filter((p) => phase === 'done' || !crew?.taken.includes(p)).map((p) => {
    const [x, y] = shift(p).map((v, k) => (crew?.held === p ? v * 1.6 - k * 8 : v));
    const open = (duel || crew) && phase === 'choose';
    const held = crew?.held === p;
    return `<g class="piece${open ? ' pick' : ''}${held ? ' held' : ''}"${held ? ' aria-pressed="true"' : ''} data-p="${pieces.indexOf(p)}"${open ? ` tabindex="0" role="button" aria-label="${pieces.indexOf(p) + 1}つめを取る"` : ''} style="transform:translate(${x}px,${y}px)">${slice(p, cake)}${held ? `<path d="${path(p.poly)}" fill="none" stroke="#e8273f" stroke-width="7" stroke-linejoin="round"/>` : ''}${phase === 'cut' ? seam(p) : ''}${pieces.length > 1 && !hide ? `<g class="label">${tag(p)}</g>` : ''}${crew && phase === 'done' ? whose(p) : ''}</g>`;
  }).join('')}</g><g id="guide"></g>`;
  drawLine();
  board.setAttribute('aria-label', `${CAKES[cake.shape].name}。いま${pieces.length}つ${!hide && pieces.length > 1 ? `（${pieces.map((p) => `${gram(p.g)}g`).join('、')}）` : ''}`);
}
/** はじめての人の1個めにだけ、指が線を引いて見せる。 */
const isFirst = () => mode.kind === 'stage' && mode.n === 0 && !score(0);
const firstCut = () => (isFirst() && phase === 'cut' && pieces.length === 1 ? '<g class="swipe"><path class="cutline" d="M-150 -44L150 40" pathLength="100"/><path class="yubi" d="M-6 0V-16a5 5 0 0 1 10 0v0V2l11 2a8 8 0 0 1 7 8v7a15 15 0 0 1-15 15h-4a15 15 0 0 1-12-6l-9-12a4.200 4.200 0 0 1 6.500-5.300z" transform="translate(0 18)"/></g>' : '');
function drawLine() {
  const g = $('guide');
  if (!g) return;
  $('cut').disabled = !line || phase !== 'cut';
  if (!line || phase !== 'cut') return (g.innerHTML = firstCut());
  const [[x1, y1], [x2, y2]] = ends(line);
  // 真上から見た包丁。刃の線が、そのまま切れる線
  const h = Math.hypot(x2 - x1, y2 - y1) / 2;
  const turn = Math.abs((((line.a + 90) % 360) + 360) % 360 - 90) <= 90 ? line.a : line.a + 180;
  g.innerHTML = `<g transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${turn})"><path d="M${-h - 8} 0L${-h + 10} -5H${h}V5H${-h + 10}z" fill="#ffffff"/><path d="M${-h - 4} 0H${h}" stroke="#14507f" stroke-width="4.600" stroke-linecap="round"/><circle cx="${-h}" r="8" fill="#ffffff" stroke="#14507f" stroke-width="4.600"/><rect x="${h - 13}" y="-12" width="40" height="24" rx="11" fill="#0b3556"/><rect x="${h - 13}" y="-12" width="8" height="24" rx="3" fill="#ffcf73"/><circle cx="${h + 6}" r="2.800" fill="#fff"/><circle cx="${h + 17}" r="2.800" fill="#fff"/></g>`;
}
function drawWho(at = -1, taken = [], mine) {
  const got = [...taken, ...(mine ? [mine] : [])];
  // みんなの皿は同じ縮尺。のっている1切れの大きさを、そのまま見くらべられる
  const k = Math.min(0.42, ...got.map((p) => { const [w, h] = sizeOf(p); return Math.min(74 / w, 50 / h); }));
  const plate = (inner, cls = '') => `<span class="plate${cls}">${inner}</span>`;
  const served = (p) => `${plate(onPlate(p, cake, k), ' full')}<strong>${gram(p.g)}<small>g</small></strong>`;
  const cards = crew ? crewCards(k) : duel
    ? ['ひだりの人', 'みぎの人'].map((n, i) => `<li><div class="who${at === i ? ' now' : ''}">${face(i ? 'ane' : 'you')}${plate(`<b>${n}</b>`)}<strong>${gram(duel.sum[i])}<small>g</small></strong></div></li>`)
    : [
        ...cake.who.map((id, i) => `<li><button class="who${at === i ? ' now' : ''}" data-folk aria-label="${PEOPLE[id].name}。${taken[i] ? `${gram(taken[i].g)}g` : PEOPLE[id].wish.replace('<br>', '')}">${face(id)}${taken[i] ? served(taken[i]) : plate(`<b>${PEOPLE[id].wish}</b>`)}</button></li>`),
        `<li><button class="who you" data-folk aria-label="あなた。${mine ? `${gram(mine.g)}g` : 'のこりが、あなたの分'}">${face('you')}${mine ? served(mine) : plate('<b>のこりが<br>あなた</b>')}</button></li>`,
      ];
  $('line').innerHTML = cards.join('');
  const n = cards.length;
  $('line').style.setProperty('--cols', n === 2 || n === 4 ? 2 : 3);
}
const guide = () => {
  const left = need() - pieces.length;
  if (crew) return pieces.length > 1 ? `あと${left}切れ。` : `<span><b>${nameOf(crew.who[cutterOf()])}</b>が切ります。${need()}人ぶん、${need()}切れに。${crew.at ? '' : '線を1本引くたびに「ここで切る」。'}</span>`;
  if (duel) return `<span><b>${duel.cutter ? 'みぎ' : 'ひだり'}の人</b>が、2つに切ってください。先に選ぶのは${duel.cutter ? 'ひだり' : 'みぎ'}の人です。</span>`;
  if (pieces.length > 1) return `あと${left}切れ。線を引いてください。`;
  // はじめて来た人の決まりは、顔を押さなくても読めるように、ここで1度だけ言う
  const come = mode.kind === 'stage' && mode.n > 1 && cake.who.find((id) => !STAGES.slice(0, mode.n).some((c) => c.who.includes(id)));
  if (come) return `<span><b>${PEOPLE[come].name}</b>が来ました。${PEOPLE[come].rule}</span>`;
  if (isFirst()) return '<span>線を引いて、2切れに。大きいほうは<b>先に取られます</b>。</span>';
  const first = mode.kind === 'stage' && mode.n < 2 ? '指で線を引いて、「ここで切る」。' : mode.kind === 'stage' && need() > 2 && !save.best[mode.n] && !STAGES.slice(0, mode.n).some((c) => c.who.length > 1) ? '線を1本引くたびに「ここで切る」。' : '';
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
  delete app.dataset.done;
  $('tools').hidden = false;
  $('done').hidden = true;
  $('reset').hidden = mode.kind === 'daily' || !!duel;
  $('tools').classList.toggle('one', $('reset').hidden);
  $('cut').textContent = 'ここで切る';
  if (crew) Object.assign(crew, { taken: [], held: null, turn: 0 });
  drawWho(duel ? duel.cutter : crew ? need() - 1 : -1);
  draw();
  say(guide());
}
function open(what) {
  mode = what;
  tries = 0;
  duel = null;
  crew = what.kind === 'minna' ? party : null;
  if (crew) cake = TABLE[crew.at];
  if (what.kind === 'stage') cake = STAGES[what.n];
  if (what.kind === 'daily') cake = dailyOf(ymd(), DAILY);
  if (what.kind === 'more') cake = MORE[what.n % MORE.length];
  if (what.kind === 'two') {
    duel = { at: 0, cutter: 0, sum: [0, 0] };
    cake = DUEL[0];
  }
  $('where').textContent = { stage: () => `${what.n + 1}. ${cake.title}`, daily: () => '今日のケーキ', more: () => 'つぎつぎ切る', two: () => `2人で ${duel.at + 1}／${DUEL.length}個め`, minna: () => `みんなで ${crew.at + 1}／${rounds(need())}個め` }[what.kind]();
  app.dataset.screen = 'play';
  fresh();
}

/* ---- 切る ---- */
const WHY = {
  miss: () => 'その線はケーキに当たっていません。',
  thin: (r) => `${r.g < 5 ? '赤い所に、とても小さい' : `${Math.floor(r.g)}gの`}切れはしができます。${THIN}gより軽いと、うすくてたおれます。`,
  many: (r) => `それだと${r.n}切れになります。ほしいのは${need()}切れ。`,
};
/** うすすぎる切れはしを、赤くして見せる。 */
function sliver() {
  const thin = pieces.flatMap((p) => { const q = split(p.poly, line); return q.length > 1 ? q.filter((s) => look(s, cake).g < THIN) : []; });
  $('guide').insertAdjacentHTML('beforeend', thin.map((q) => `<path d="${path(q)}" fill="#e8273f" stroke="#e8273f" stroke-width="9" stroke-linejoin="round" opacity=".85"/>`).join(''));
}
function cut() {
  if (phase !== 'cut' || !line) return;
  const r = cutAll(pieces, line, cake, need());
  if (r.why) {
    nope();
    say(WHY[r.why](r));
    scolded = true;
    if (r.why === 'thin') sliver();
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
  if (crew) {
    phase = 'choose';
    return crewTurn();
  }
  if (duel) {
    phase = 'choose';
    draw();
    const i = 1 - duel.cutter;
    drawWho(i);
    $('tools').hidden = true;
    say(`<span><b>${i ? 'みぎ' : 'ひだり'}の人</b>、大きいと思うほうをさわって取ってください。</span>`);
    return;
  }
  phase = 'serve';
  draw();
  hand();
}

const TAKES = {
  chichi: ['「じゃあ、これ」', '「お父さんは、これでいいよ」'],
  jii: ['「わしは、これでええ」', '「年寄りはちょっとで」'],
  ane: ['「いちご、数えたから」', '「これ。いちごで決めた」'],
  otouto: ['「いた！　いた！」', '「チョコのとこ！」'],
  baa: ['「種がはさまるのよ」', '「いちごは若い人にね」'],
  ren: ['「いえいえ、わたしはこちらで」', '「では、こちらを……」'],
  imouto: ['「これ、いちばんさんかく！」', '「とんがってるの、もらった！」'],
  bucho: ['「……」（近かった）', '「……」（首をのばした）'],
  itoko: ['「スポンジはおまけだから」', '「クリーム、ここが長い」'],
  oba: ['「あら、いいわね。わたしも同じの」', '「みんなに合わせるわよ」'],
};
/** みんなが順番に取って、残りがあなたの分。 */
async function hand() {
  hurry = false;
  const me = run;
  $('tools').hidden = true;
  const { taken, mine } = serve(pieces, cake.who);
  const why = taken.map((p, i) => reason(cake.who[i], p, [...taken.slice(i), mine]));
  result = { taken, mine, why };
  await wait(500);
  for (let i = 0; i < taken.length; i++) {
    if (run !== me) return;
    const id = cake.who[i];
    drawWho(i, taken.slice(0, i));
    say(`<span><b>${PEOPLE[id].name}</b>${TAKES[id][(i + tries) % 2]}${why[i] ? `<br>${why[i]}` : ''}</span>`);
    await wait(620);
    if (run !== me) return;
    const el = board.querySelector(`[data-p="${pieces.indexOf(taken[i])}"]`);
    el.classList.add('go');
    // 切れはしは、その人の皿まで飛ぶ
    const to = $('line').children[i].querySelector('.plate').getBoundingClientRect();
    const q = new DOMPoint(to.x + to.width / 2, to.y + to.height / 2).matrixTransform(board.getScreenCTM().inverse());
    const [mx, my] = middle(taken[i].poly);
    el.style.transform = `translate(${q.x - mx * 0.3}px,${q.y - my * 0.3}px) scale(0.3)`;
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
  const big = Math.min(1.6, 262 / span(0), 214 / span(1));
  el.classList.add('mine');
  el.querySelector('.label').innerHTML = '';
  $('dish').innerHTML = dish();
  el.style.transform = `translate(${-x * big}px,${-y * big - 6}px) scale(${big})`;
  drawWho(-1, taken, mine);
  finish(taken, mine);
}
function remark(taken, mine, n) {
  const others = taken.map((p) => p.g);
  if (demo) return 'まねして切ってもかまいません。';
  if (n === 3) return mine.g > cake.best + 1 ? `AIが見つけた切り方（${cake.best}g）より多く残りました。` : `AIが見つけた切り方（${cake.best}g）とほとんど同じです。`;
  if (mine.g > Math.max(...others) * 2) return '「……そっち、大きくない？」';
  const best = others.indexOf(Math.max(...others));
  // 大きいのを取られたときは、だれが、なぜ取ったのか
  if (others[best] > mine.g + 0.5) return `いちばん大きい${gram(others[best])}gは、${PEOPLE[cake.who[best]].name}が取りました。${cake.who[best] === 'chichi' ? '' : result.why[best]}`;
  if (cake.who.includes('jii') && result.taken[cake.who.indexOf('jii')].g > 90) return 'じいちゃんは、もっと小さくてもにこにこしています。';
  if (cake.who.includes('oba') && taken[cake.who.indexOf('oba')].g > 90) return 'おばさんは、前の人が小さければ小さいので喜びます。';
  return 'みんなのより大きい。でも、まだふやせます。';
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
  const more = `あと${Math.max(1, Math.ceil(needs(n + 1, cake) - mine.g))}gで、星${n + 1}つ。`;
  const ai = demo || n === 3 ? '' : tries >= 2 || out ? `${more}AIは${cake.best}g。` : more;
  app.dataset.done = '';
  say(`<span><span class="won"><small>${demo ? 'AIの分' : 'あなたの分'}</small>${cakeWord(`${g}g`, (demo ? cake.cuts : cuts).at(-1)?.[0])}${demo ? '' : starRow(n)}</span>${ai}${remark(taken, mine, n)}</span>`);
  $('done').hidden = false;
  $('again').textContent = demo ? '切ってみる' : 'もう一度';
  $('again').hidden = mode.kind === 'daily' && out;
  $('peek').hidden = demo || !(mode.kind === 'daily' ? out : n === 3 || n === 0 || tries >= 2);
  const solved = n > 0 || (mode.kind === 'stage' && score(mode.n) > 0);
  $('next').hidden = mode.kind === 'daily' ? !out : mode.kind === 'stage' && !solved;
  // さいごのケーキでは、ボタンが3つならぶので短く
  $('next').textContent = mode.kind === 'daily' ? 'はじめの画面へ' : mode.kind === 'stage' && mode.n === STAGES.length - 1 ? 'おわる' : 'つぎのケーキ';
  (n && !$('next').hidden ? $('next') : $('again').hidden ? $('next') : $('again')).focus({ preventScroll: true });
  if (!demo) report(taken, mine, n);
}
async function peek() {
  hurry = false;
  fresh();
  demo = true;
  const me = run;
  $('tools').hidden = true;
  say('AIが時間をかけて見つけた切り方です。');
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

/* ---- みんなで切る ---- */
const cutterOf = () => orderOf(crew.at, need()).at(-1);
/** 皿のならびは、取る順。さいごが、切る人。 */
function crewCards(k) {
  return orderOf(crew.at, need()).map((i, seat, all) => {
    const p = crew.taken[i];
    const now = phase === 'cut' ? seat === all.length - 1 : phase === 'choose' && seat === crew.turn;
    const small = p ? Math.min(k, ...crew.taken.filter(Boolean).map((q) => { const [w, h] = sizeOf(q); return Math.min(74 / w, 50 / h); })) : 0;
    return `<li><button class="who${now ? ' now' : ''}" data-folk aria-label="${nameOf(crew.who[i])}">${face(crew.who[i])}<span class="plate${p ? ' full' : ''}">${p ? onPlate(p, cake, small) : `<b>${nameOf(crew.who[i])}${seat === all.length - 1 ? '<br>切る人' : ''}</b>`}</span></button></li>`;
  });
}
function crewTurn() {
  crew.held = null;
  drawWho();
  draw();
  $('reset').hidden = true;
  $('tools').classList.add('one');
  $('cut').textContent = 'これを取る';
  $('cut').disabled = true;
  const who = nameOf(crew.who[orderOf(crew.at, need())[crew.turn]]);
  say(`<span><b>${who}</b>の番です。ほしい1切れをさわってください。</span>`);
}
/** 1回めは、つまむだけ。もう1度さわるか、ボタンで取る（まわしているあいだに、ちがう1切れに指が当たる）。 */
function hold(i) {
  if (crew.held === pieces[i]) return void take();
  crew.held = pieces[i];
  tone(520, 0, 0.08, 'sine', 0.1, 620);
  const keys = document.activeElement?.closest?.('.pick'); // キーボードの人だけ、枠を持っていく
  draw();
  if (keys) board.querySelector(`[data-p="${i}"]`)?.focus({ preventScroll: true });
  $('cut').disabled = false;
}
async function fly(piece, seat, step) {
  const el = board.querySelector(`[data-p="${pieces.indexOf(piece)}"]`);
  el.classList.add('go');
  // 切れはしは、その人の皿まで飛ぶ
  const to = $('line').children[seat].querySelector('.plate').getBoundingClientRect();
  const q = new DOMPoint(to.x + to.width / 2, to.y + to.height / 2).matrixTransform(board.getScreenCTM().inverse());
  const [mx, my] = middle(piece.poly);
  el.style.transform = `translate(${q.x - mx * 0.3}px,${q.y - my * 0.3}px) scale(0.3)`;
  tone(520 + step * 60, 0, 0.12, 'sine', 0.12, 780 + step * 60);
  await wait(460);
}
async function take() {
  if (phase !== 'choose' || !crew?.held) return;
  const me = run;
  const [order, n] = [orderOf(crew.at, need()), need()];
  phase = 'serve';
  hurry = false;
  $('cut').disabled = true;
  await fly(crew.held, crew.turn, crew.turn);
  if (run !== me) return;
  crew.taken[order[crew.turn++]] = crew.held;
  if (crew.turn < n - 1) {
    phase = 'choose';
    return crewTurn();
  }
  crew.held = null;
  drawWho();
  draw();
  const mine = pieces.find((p) => !crew.taken.includes(p));
  await wait(350);
  if (run !== me) return;
  await fly(mine, n - 1, n - 1);
  if (run !== me) return;
  crew.taken[order[n - 1]] = mine;
  crew.history[crew.at] = { cake, pieces, taken: [...crew.taken] };
  phase = 'done';
  const last = crew.at === rounds(n) - 1;
  drawWho();
  draw();
  say(`<span>残ったのが、<b>${nameOf(crew.who[order[n - 1]])}</b>の分。${last ? 'ケーキは、これでおしまい。' : crew.at ? 'だれが何をほしいのか、見えてきましたか。' : '取ったものを、よく見ておいてください。'}</span>`);
  $('tools').hidden = true;
  $('done').hidden = false;
  $('again').hidden = $('peek').hidden = true;
  $('next').hidden = false;
  $('next').textContent = last ? 'カードをひらく' : `つぎに切るのは${nameOf(crew.who[orderOf(crew.at + 1, n).at(-1)])}`;
  $('next').focus({ preventScroll: true });
}
function nextCrew() {
  if (crew.at === rounds(need()) - 1) return openCards(0);
  crew.at++;
  open({ kind: 'minna' });
}
function openCards(at) {
  const points = scores(crew.history, crew.hands);
  const sums = points.map((p) => p.reduce((a, b) => a + b, 0));
  sheet(openHtml(crew, points, at, (t) => cakeWord(t)));
  crew.opened = at;
  if (at) tone(523 + at * 40, 0, 0.2, 'triangle', 0.12, 660 + at * 40);
  if (at < need()) return;
  const best = winners(sums);
  reportCrew({ ...crew }, points, best, sums);
  party = null;
}
async function reportCrew(c, points, best, sums) {
  const text = `切った人は、さいごに取る（みんなで切る）\n${c.who.length}人でケーキを${c.history.length}個。ほしいものは、ないしょ。\nいちばん望みがかなったのは${best.map((i) => `${nameOf(c.who[i])}「${WISHES[c.hands[i]].text}」`).slice(0, 2).join('と')}、${sums[best[0]]}点。\nうちの人が何をほしがるか、読めますか？`;
  let image;
  try {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(photoSvg(c, points))}`;
    await img.decode();
    const paper = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const x = paper.getContext('2d');
    x.fillStyle = '#63bdf0';
    x.fillRect(0, 0, 1280, 800);
    x.drawImage(img, 0, 0);
    photoWords(x, c, points);
    image = paper.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵がなくても、文は送る */
  }
  send(image ? { text, image } : { text });
}
/** 顔をえらぶ → 1人ずつカードを見る → 切る */
let guests = [];
function goMinna() {
  if (party) return open({ kind: 'minna' });
  sheet(chooseHtml(guests));
}
function dealCards() {
  party = { who: [...guests], hands: deal(guests.length), at: 0, taken: [], history: [], held: null, turn: 0 };
  sheet(passHtml(party.who[0], 0, false));
  $('card').dataset.at = '0';
}
/** 紙の上のボタン。使ったら true */
function partyButton(b) {
  const d = b.dataset;
  const at = Number($('card').dataset.at);
  if (d.guest) {
    guests = guests.includes(d.guest) ? guests.filter((g) => g !== d.guest) : [...guests, d.guest];
    sheet(chooseHtml(guests));
    $('card').querySelector(`[data-guest="${d.guest}"]`).focus({ preventScroll: true });
  } else if ('deal' in d) dealCards();
  else if ('look' in d) sheet(passHtml(party.who[at], party.hands[at], true, $('card').dataset.again === '1'));
  else if ('seen' in d) {
    if ($('card').dataset.again === '1') {
      $('card').dataset.again = '';
      return close();
    }
    if (at === party.who.length - 1) {
      close();
      return open({ kind: 'minna' });
    }
    $('card').dataset.at = String(at + 1);
    sheet(passHtml(party.who[at + 1], 0, false));
  } else if (d.again) {
    $('card').dataset.at = String(crew.who.indexOf(d.again));
    $('card').dataset.again = '1';
    sheet(passHtml(d.again, 0, false));
  } else if ('turn' in d) openCards(crew.opened + 1);
  else if ('more' in d) {
    guests = crew.who;
    dealCards();
  } else if ('end' in d) {
    close();
    title();
  }
}

/* ---- 2人で ---- */
function choose(i) {
  if (phase !== 'choose') return;
  if (crew) return hold(i);
  phase = 'done';
  const picker = 1 - duel.cutter;
  const [got, rest] = [pieces[i].g, pieces[1 - i].g];
  duel.sum[picker] += got;
  duel.sum[duel.cutter] += rest;
  drawWho();
  draw();
  tone(got >= rest ? 660 : 300, 0, 0.25, 'triangle', 0.14, got >= rest ? 880 : 220);
  const last = duel.at === DUEL.length - 1;
  if (last) app.dataset.done = '';
  const [l, r] = duel.sum.map(Math.round);
  const gap = Math.abs(got - rest);
  const eye = gap < 6 ? '見分けがつかない切り方でした。' : got > rest ? `大きいほうでした。${Math.round(gap)}gの差。` : `小さいほうでした。${Math.round(gap)}gの差。`;
  say(`<span>${last ? `<span class="won">${l === r ? '<small>2人とも</small>' + cakeWord(`${l}g`) : `<small>${l > r ? 'ひだり' : 'みぎ'}の人が多い</small>${cakeWord(`+${Math.abs(l - r)}g`)}`}</span>` : ''}${eye}</span>`);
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
  $('where').textContent = `2人で ${duel.at + 1}／${DUEL.length}個め`;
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
  const daily = mode.kind === 'daily';
  const shown = daily ? [look(outline(cake.shape), cake)] : [...pieces].sort((p, q) => middle(p.poly)[1] - middle(q.poly)[1]);
  const rows = [...cake.who.map((id, i) => [id, taken[i]]), ['you', mine]];
  const seats = rows.map(([id], i) => {
    const [x, y] = seatAt(i, rows.length);
    return `<g transform="translate(${x} ${y})"><ellipse cx="118" cy="66" rx="74" ry="42" fill="#3f9fd8"/><ellipse cx="118" cy="58" rx="74" ry="42" fill="${id === 'you' ? '#ffe9bd' : '#ffffff'}"/><svg width="92" height="92" viewBox="0 0 100 100">${FACES[id]}</svg></g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><g transform="translate(352 392) scale(1.78)">${lace()}${shown.map((p) => {
    const [x, y] = daily ? [0, 0] : shift(p);
    return `<g transform="translate(${x} ${y})">${slice(p, cake)}</g>`;
  }).join('')}</g>${seats.join('')}</svg>`;
}
const seatAt = (i, n) => [690 + (i % 3) * 196, (n > 3 ? 40 : 96) + Math.floor(i / 3) * 128];
/** 送る絵。ポスターと同じに、紙ごと1本、まっすぐ切ってずらす。 */
function card(img, taken, mine, n) {
  const sheet = () => Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const [one, out] = [sheet(), sheet()];
  const c = one.getContext('2d');
  c.fillStyle = '#63bdf0';
  c.fillRect(0, 0, 1280, 800);
  c.drawImage(img, 0, 0);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'center';
  c.fillStyle = '#5a3220';
  c.font = '400 31px Cream, sans-serif';
  [...taken, mine].forEach((p, i, all) => {
    const [x, y] = seatAt(i, all.length);
    c.fillText(`${gram(p.g)}g`, x + 128, y + 70);
  });
  const layers = [[26, '#3f9fd8'], [20, '#ffcf73'], [14, '#e8273f'], [10, '#ffcf73'], [4, '#ffffff'], [0, '#ffffff']];
  c.textAlign = 'right';
  c.font = '400 236px Cream, sans-serif';
  const thick = (draw, k = 1) => layers.forEach(([to, color], j) => {
    c.fillStyle = c.strokeStyle = color;
    for (let y = to; y >= (layers[j + 1]?.[0] ?? 0); y -= 1.5) draw(y * k);
  });
  thick((y) => c.fillText(`${gram(mine.g)}g`, 1238, 672 + y));
  const star = new Path2D(STAR);
  c.lineWidth = 1.6;
  c.lineJoin = 'round';
  for (let i = 0; i < n; i++) thick((y) => {
    c.save();
    c.translate(708 + i * 74, 352 + y);
    c.scale(2.5, 2.5);
    c.fill(star);
    c.stroke(star);
    c.restore();
  }, 0.5);
  const o = out.getContext('2d');
  o.fillStyle = '#14507f';
  o.fillRect(0, 0, 1280, 800);
  const [l, r] = [730, 356]; // 切り口の、左はしと右はしの高さ
  const half = (pts, x, y, turn) => {
    o.save();
    o.translate(x, y);
    o.rotate(turn);
    o.beginPath();
    pts.forEach((p) => o.lineTo(...p));
    o.clip();
    o.drawImage(one, 0, 0);
    o.restore();
  };
  half([[-20, -20], [1300, -20], [1300, r - 6], [-20, l + 6]], 0, 0, 0);
  o.fillStyle = '#63bdf0';
  o.beginPath();
  [[-74, l + 37], [1325, r + 13.5], [1325, 810], [-74, 810]].forEach((p) => o.lineTo(...p));
  o.fill();
  half([[-60, l + 17], [1340, r - 12], [1340, 860], [-60, 860]], -14, 20, 0.004);
  return out.toDataURL('image/jpeg', 0.88);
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
    image = card(img, taken, mine, n);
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
let scolded = false; // だめだったわけが出ている。つぎの線を引きはじめたら消す（前の線の話が残って、まだだめに見えた）
$('board').addEventListener('pointerdown', (e) => {
  if (phase === 'choose') {
    const p = e.target.closest('[data-p]');
    if (p) choose(Number(p.dataset.p));
    return;
  }
  if (phase !== 'cut' || demo || drag) return;
  e.preventDefault();
  if (scolded) say(guide());
  scolded = false;
  const p = at(e);
  drag = { id: e.pointerId, from: p, start: p, old: line, live: false };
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
  // はしの近くから引きはじめても、長く引いたら、新しい線（はしの直しは、少し動かすだけ）
  if (Math.hypot(p[0] - drag.start[0], p[1] - drag.start[1]) > 100) drag.from = drag.start;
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
  $('card').querySelector('[data-focus], [data-close]')?.focus({ preventScroll: true });
}
function close() {
  $('sheet').hidden = true;
  $('title').inert = $('play').inert = false;
  returnTo?.focus?.({ preventScroll: true });
}
function rules() {
  if (crew) return folk();
  const c = { shape: 'maru', berries: [[-60, -70], [60, -70], [-90, 20], [90, 20], [0, 90]], plate: null };
  const [a, b] = cutAll([look(outline('maru'), c)], { a: 12, d: 52 }, c, 2).pieces.sort((p, q) => q.g - p.g);
  sheet(`<h2 id="cardTitle">${cakeWord('遊び方', 12)}</h2><div class="rules"><svg viewBox="-260 -196 520 410" aria-hidden="true"><g transform="translate(-60 0)">${lace(184, 16)}</g><g transform="translate(-60 -8)">${slice(a, c)}</g><g transform="translate(-40 34)">${slice(b, c)}</g><svg x="146" y="70" width="104" height="104" viewBox="0 0 100 100">${FACES.jii}</svg><svg x="146" y="-120" width="104" height="104" viewBox="0 0 100 100">${FACES.you}</svg></svg><ol><li>ケーキに線を引いて、人数ぶんに切ります。</li><li>みんなが先に好きなのを取ります。</li><li>残った1切れがあなたの分。大きいほど星がふえます。</li></ol></div><button class="btn main" data-close>わかった</button>`);
}
function folk() {
  if (crew) return sheet(helpHtml(crew.who));
  if (duel) return rules();
  const ids = [...new Set(cake?.who ?? Object.keys(PEOPLE))];
  sheet(`<h2 id="cardTitle">だれがどれを取るか</h2><div class="folk">${ids.map((id) => `<div>${face(id)}<p><b>${PEOPLE[id].name}</b>${PEOPLE[id].rule}</p></div>`).join('')}<div>${face('you')}<p><b>あなた</b>${cake?.who.length > 1 ? '上から順に取って、' : ''}さいごに残った1切れです。</p></div></div><button class="btn main" data-close>とじる</button>`);
}
const opened = (i) => i === 0 || score(i - 1) > 0 || score(i) > 0;
function list() {
  sheet(`<h2 id="cardTitle">ケーキの一覧</h2><div class="list">${STAGES.map((s, i) => `<button data-stage="${i}"${opened(i) ? '' : ' disabled'}>${opened(i) ? `<svg viewBox="-172 -172 344 372" aria-hidden="true"><path d="${path(outline(s.shape))}" transform="translate(0 28)" fill="#3f9fd8"/>${top(s)}</svg>${starRow(score(i), true)}<span class="name">${s.title}</span>` : `<i>${i + 1}</i>`}</button>`).join('')}</div><button class="btn main" data-close>とじる</button>`);
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (['guest', 'deal', 'look', 'seen', 'again', 'turn', 'more', 'end'].some((k) => k in b.dataset)) partyButton(b);
  else if ('close' in b.dataset) close();
  else if (b.dataset.stage) {
    close();
    start({ kind: 'stage', n: Number(b.dataset.stage) });
  }
});

/* ---- はじめの画面 ---- */
const firstOpen = () => {
  const i = STAGES.findIndex((_, n) => !score(n));
  return i < 0 ? 0 : i;
};
function title() {
  run++;
  app.dataset.screen = 'title';
  $('minnaNote').textContent = party ? `つづき ${party.at + 1}／${rounds(party.who.length)}個め` : '2〜6人、1台で。ほしいものはないしょ';
  const n = totalStars();
  $('goName').textContent = n ? 'つづき' : 'はじめる';
  $('goNote').textContent = n ? `${firstOpen() + 1}「${STAGES[firstOpen()].title}」` : `ケーキ${STAGES.length}個`;
  const d = save.day.on === ymd() ? save.day : { used: 0, g: 0 };
  $('dailyNote').textContent = d.used ? `いちばんは${d.g}g${d.used < TRIES ? `・あと${TRIES - d.used}個` : ''}` : `${dailyOf(ymd(), DAILY).who.length + 1}人で、${CAKES[dailyOf(ymd(), DAILY).shape].name}`;
}
function start(what) {
  open(what);
  save.rules = true;
}
function daily() {
  if (save.day.on !== ymd()) save.day = { on: ymd(), used: 0, g: 0 };
  if (save.day.used < TRIES) return start({ kind: 'daily' });
  open({ kind: 'daily' });
  phase = 'done';
  app.dataset.done = '';
  $('tools').hidden = true;
  $('done').hidden = false;
  $('again').hidden = true;
  $('peek').hidden = $('next').hidden = false;
  $('next').textContent = 'はじめの画面へ';
  drawLine();
  say(`<span><span class="won"><small>今日のいちばん</small>${cakeWord(`${save.day.g}g`)}</span>AIは${cake.best}g。あしたは別のケーキです。</span>`);
}
$('go').addEventListener('click', () => start({ kind: 'stage', n: firstOpen() }));
$('goDaily').addEventListener('click', daily);
$('goMinna').addEventListener('click', goMinna);
$('goTwo').addEventListener('click', () => open({ kind: 'two' }));
$('goMore').addEventListener('click', () => start({ kind: 'more', n: save.more }));
$('goList').addEventListener('click', list);
$('home').addEventListener('click', title);
$('how').addEventListener('click', rules);
$('line').addEventListener('click', (e) => e.target.closest('[data-folk]') && folk());
$('cut').addEventListener('click', () => (phase === 'cut' ? cut() : take()));
/** 1本だけもどす。まだ1本も切っていなければ、引きかけの線を消す。 */
function back() {
  if (phase === 'cut' && line && cuts.length) {
    line = null;
    drawLine();
    return say(guide());
  }
  if (phase !== 'cut' || !cuts.length) return fresh();
  const kept = cuts.slice(0, -1);
  fresh();
  for (const [a, d] of kept) pieces = cutAll(pieces, { a, d }, cake, need()).pieces ?? pieces;
  cuts = kept;
  draw();
  say(guide());
}
$('reset').addEventListener('click', back);
board.addEventListener('pointerdown', () => phase === 'serve' && (hurry = true));
$('again').addEventListener('click', () => (duel ? open({ kind: 'two' }) : fresh()));
$('peek').addEventListener('click', peek);
$('next').addEventListener('click', () => {
  if (crew) return nextCrew();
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
    if (e.key === 'Escape') {
      const firm = $('card').querySelector('[data-firm]');
      if (firm && $('card').dataset.again !== '1') party = null; // くばりかけ、ひらきかけでやめた
      close();
      if (firm) title();
    }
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
  if (k === 'r' && !duel && phase === 'cut' && !demo && mode.kind !== 'daily') back();
});
title();
