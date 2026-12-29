import { SIGNS, clean, countFound, countWrong, isDone, lost, total, wayAt } from './signs.js';
import { K, icon, scene } from './draw.js';
import { hush, sfx, sound } from './sound.js';
import { STREETS, cleanWalks, keyAt, pathOf, walk } from './toori.js';
import { HOME, postX, street, walker } from './tooridraw.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const LOG = 'uchidokoro:kiroku';
const WALKS = 'uchidokoro:toori';
const HERE = 'uchidokoro:ima'; // さいごにいた所（「つづきから」で戻る）
const SOUND = 'uchidokoro:oto';
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const save = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
let log = clean(load(LOG));
let walks = cleanWalks(load(WALKS)); // 通りごとに、見つけた結末
// 進む順: 貼り紙を何枚か読んだら、その読みかたを使う通りが1本はさまる。さいごは、点を3つ打つ貼り紙
const AFTER = [0, 1, 3, 5, 7, 9, 11]; // 何枚めのあとに出るか。このゲームのいちばん面白い所なので、2番めに1本め
const STOPS = SIGNS.flatMap((s, i) => (AFTER.includes(i) ? [s, STREETS[AFTER.indexOf(i)]] : [s]));
let now = 0;
let put = 0; // いま打ってある点の場所（0 はまだ）
let wide = false; // さいごの1枚に、点をぜんぶ打ったところ
const logOf = (s) => (log[s.id] ??= { found: [], miss: 0, flower: false });

/* ---- 記録 ---- */
function keep() {
  save(LOG, log);
  const n = countFound(log);
  if (n) save('arcade:record:uchidokoro', { label: `読みかた ${n}/${total}`, updatedAt: Date.now() });
}
const isStreet = (s) => Boolean(s.signs);
const cleared = (s) => (isStreet(s) ? Boolean(walks[s.id]?.includes('win')) : isDone(s, log));
/** いま紙に出ている貼り紙（通りでは、えらんである1枚） */
const paperSign = () => (isStreet(STOPS[now]) ? STOPS[now].signs[tab] : STOPS[now]);
const flowers = () => SIGNS.filter((s) => log[s.id]?.flower).length;

/* ---- 紙 ---- */
function layPaper() {
  const s = paperSign();
  const n = s.kana.length;
  const w = $('paper').clientWidth;
  if (!w) return;
  // 1行に入らなければ2行。1字は44pxより小さくしない（あいだを指で押すため）
  const rows = (w - 40) / n >= 46 ? 1 : 2;
  const cols = Math.ceil(n / rows);
  const low = window.innerHeight < 520;
  const cell = Math.max(40, Math.min(low ? 46 : isStreet(STOPS[now]) ? (window.innerHeight < 620 ? 46 : 54) : 66, Math.floor((w - 40) / cols)));
  $('kana').style.setProperty('--cell', `${cell}px`);
  $('kana').style.width = `${cell * cols}px`;
}
function drawPaper() {
  const s = paperSign();
  const cuts = wide ? s.all.cuts : isStreet(STOPS[now]) ? [cuts3[tab]] : put ? [put] : [];
  const known = new Set(isStreet(STOPS[now]) ? [] : logOf(s).found.flatMap((i) => s.ways[i].at));
  const focus = document.activeElement?.dataset?.at;
  $('kana').innerHTML = [...s.kana]
    .map((c, i) => {
      const at = i + 1;
      const gap = at < s.kana.length ? `<button class="gap${cuts.includes(at) ? ' is-put' : ''}${known.has(at) ? ' is-known' : ''}" data-at="${at}" aria-label="${s.kana.slice(0, at)}、${s.kana.slice(at)}"><i aria-hidden="true"></i></button>` : '';
      return `<span class="ji"><b aria-hidden="true">${c}</b>${gap}</span>`;
    })
    .join('');
  if (focus) $('kana').querySelector(`[data-at="${focus}"]`)?.focus({ preventScroll: true });
}
function drawCards(fresh = -1) {
  const s = STOPS[now];
  const found = logOf(s).found;
  $('cards').innerHTML = s.ways
    .map((w, i) => {
      const has = found.includes(i);
      return `<button class="way${has ? ' is-found' : ''}${i === fresh ? ' is-new' : ''}" data-way="${i}" aria-label="${has ? w.read : 'まだ見つけていない読みかた。押すとヒント'}">${icon(w.icon)}</button>`;
    })
    .join('');
  const n = s.ways.length - found.length;
  $('left').innerHTML = n ? `読みかたは、あと<b>${n}</b>つ` : logOf(s).flower ? 'はずれなしで、ぜんぶ読めました' : 'ぜんぶ読めました';
  for (const id of ['walk', 'hint', 'ends']) $(id).hidden = true;
  $('next').hidden = false;
  $('all').hidden = !(s.all && !n);
  $('left').hidden = !$('all').hidden;
  $('next').textContent = now === STOPS.length - 1 ? 'ほかの貼り紙' : isStreet(STOPS[now + 1]) ? '通りへ出る' : '次の貼り紙';
  $('next').classList.toggle('main', !n && $('all').hidden);
  $('all').classList.toggle('main', !n);
  $('where').innerHTML = `<b>${now + 1}</b>/${STOPS.length}　${s.from}`;
}
function show(name) {
  $('scene').innerHTML = scene(name);
}
function talk(read, tell, stamp = '') {
  $('read').textContent = read;
  $('tell').innerHTML = tell.replace(/すなおさん|おばあちゃん/g, '<span class="nb">$&</span>');
  $('talk').classList.toggle('is-only', !read);
  const st = $('stamp');
  st.hidden = !stamp;
  st.textContent = stamp;
  st.classList.toggle('is-right', stamp === 'そのつもり');
  if (stamp) {
    st.classList.remove('is-on');
    void st.offsetWidth;
    st.classList.add('is-on');
  }
}
function start(i) {
  clearTimeout(timer);
  now = i;
  put = 0;
  wide = false;
  const s = STOPS[i];
  save(HERE, s.id);
  app.dataset.screen = 'play';
  app.dataset.kind = isStreet(s) ? 'street' : 'sign';
  document.documentElement.style.setProperty('--wall', s.wall);
  if (isStreet(s)) return enter(s);
  layPaper();
  drawPaper();
  drawCards();
  show('wait');
  talk('', i === 0 && !countFound(log) ? '字と字のあいだを押して「、」を1つ。正しい読みも、へんな読みも、ぜんぶ見つけてください。' : 'どこに打ちますか？');
  // 押したボタンは消えたので、キーボードの人のいる場所を、紙の上に置く
  const here = document.activeElement;
  if (!here || here === document.body || !here.getClientRects().length) $('kana').querySelector('.gap')?.focus({ preventScroll: true });
}

/* ---- 点を打つ ---- */
function hit(at) {
  if (isStreet(STOPS[now])) return mark(at);
  const s = STOPS[now];
  const mine = logOf(s);
  const again = put === at && !wide;
  put = at;
  wide = false;
  const i = wayAt(s, at);
  sfx.put();
  drawPaper();
  if (i < 0) {
    const whole = isDone(s, log);
    if (!whole && !again) mine.miss += 1;
    show('lost');
    talk('', lost(s, at));
    setTimeout(() => sfx.lost(), 90);
    keep();
    drawCards();
    return;
  }
  const w = s.ways[i];
  const fresh = !mine.found.includes(i);
  if (fresh) mine.found.push(i);
  if (fresh && isDone(s, log) && mine.miss === 0) mine.flower = true;
  keep();
  show(w.scene);
  talk(w.read, w.say, w.right ? 'そのつもり' : '打ちどころが悪い');
  drawPaper();
  drawCards(fresh ? i : -1);
  const full = fresh && isDone(s, log);
  setTimeout(() => (full ? sfx.done() : w.right ? sfx.right() : sfx.wrong()), 130);
  if (full) send();
}
function hitAll() {
  const s = STOPS[now];
  if (!s.all) return;
  put = 0;
  wide = true;
  sfx.put();
  drawPaper();
  show('minna');
  talk(s.all.read, '点を3つ打ったら、いままで打ちまちがえたものが、ぜんぶ来ました。', '');
  setTimeout(() => sfx.last(), 200);
  setTimeout(() => {
    if (wide && app.dataset.screen === 'play') ending();
  }, 4200);
}

/* ---- 通り: 書いてあるとおりにする人を、歩かせる ---- */
let tab = 0;
let cuts3 = []; // 貼り紙ごとの、点の場所（0 はまだ）
let steps = null; // 歩いているあいだ: { list, i }
let timer = 0;
let tries = 0;
let asked = false; // 点のない貼り紙があると、知らせた
let last = null; // 前に歩いたときの読み
let walked = ''; // 前に歩いたときの、点の場所
let done = false; // 終わりの絵が出ている
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const world = () => $('scene').querySelector('.world');
/** 世界の L から Rr までが、画面の横いっぱいに入るように動かす */
function look(L, Rr) {
  const k = Math.min(1.05, 360 / (Rr - L));
  const free = (360 - (Rr - L) * k) / 2;
  world().style.transform = `translate(${free - L * k}px, ${212 - 206 * k}px) scale(${k})`;
}
const behind = (v) => (v.by === 'kago' ? 222 : v.by?.startsWith('kuma') ? 156 : v.bed && v.croc ? 262 : v.by === 'ghost' && v.croc ? 250 : v.croc || v.by === 'zou' || v.by === 'zouWet' ? 216 : v.by === 'crocBed' ? 190 : v.by === 'ghost' ? 112 : v.bed ? 84 : 48);
function paintMe(v, x, ms = 0, flip = false) {
  const me = world().querySelector('.me');
  me.innerHTML = flip ? `<g transform="scale(-1 1)">${walker(v)}</g>` : walker(v);
  me.style.transitionDuration = `${calm.matches ? 0 : ms}ms`;
  world().style.transitionDuration = `${calm.matches ? 0 : ms || 500}ms`;
  void me.getBoundingClientRect();
  me.style.transform = `translate(${x}px, 206px)`;
}
function layStreet(s) {
  $('scene').innerHTML = `<g class="world"><g class="st">${street(s, { cuts: cuts3 })}</g><g class="me"></g></g>`;
  const first = { feet: 'boots', ...s.start };
  paintMe(first, 90);
  look(s.back ? -110 : 20, s.back ? 320 : 390);
}
function drawTabs() {
  const s = STOPS[now];
  $('cards').innerHTML = s.signs
    .map((g, i) => {
      const c = cuts3[i];
      return `<button class="tab${i === tab ? ' is-on' : ''}" data-tab="${i}" aria-pressed="${i === tab}"><span>${c ? `${g.kana.slice(0, c)}<i>、</i>${g.kana.slice(c)}` : g.kana}</span></button>`;
    })
    .join('');
  const ends = walks[s.id] ?? [];
  const won = ends.includes('win');
  $('where').innerHTML = `<b>${now + 1}</b>/${STOPS.length}　${s.name}`;
  $('all').hidden = true;
  $('left').hidden = true;
  $('ends').hidden = Boolean(steps);
  $('ends').innerHTML = `結末<br /><b>${ends.length}</b>/${Object.keys(s.ends).length}`;
  $('hint').hidden = Boolean(steps) || won || !tries;
  $('hint').classList.toggle('main', tries > 2 && !done);
  $('walk').hidden = false;
  $('walk').textContent = steps ? 'つづき' : done ? '打ちなおす' : '歩かせる';
  app.dataset.turn = steps ? 'walk' : done ? 'end' : 'mark';
  $('walk').classList.toggle('main', !won || Boolean(steps));
  $('next').hidden = Boolean(steps) || (!won && tries < 2);
  $('next').textContent = won ? '次へ' : 'とばす';
  $('next').classList.toggle('main', won);
}
function enter(s) {
  tab = 0;
  cuts3 = s.signs.map(() => 0);
  steps = null;
  done = false;
  last = null;
  asked = false;
  walked = '';
  hintAt = -1;
  tries = 0;
  app.dataset.turn = 'mark';
  $('wish').innerHTML = `<b>${s.who}</b>${s.wish}`;
  layPaper();
  drawPaper();
  drawTabs();
  layStreet(s);
  talk('', s.intro ? s.intro : walks.bus ? '点を打ったら、すなおさんを歩かせてください。' : 'すなおさんは、書いてあるとおりにする人です。貼り紙ぜんぶに点を打って、歩かせてください。');
  $('kana').querySelector('.gap')?.focus({ preventScroll: true });
}
/** 終わりの絵から、点を打つ所へ戻る */
function rewrite() {
  if (!done) return;
  done = false;
  layStreet(STOPS[now]);
}
function choose(i) {
  if (steps) return;
  tab = i;
  rewrite();
  drawTabs();
  layPaper();
  drawPaper();
  drawTabs();
  look(postX(i) - (i ? 170 : 230), postX(i) + (i ? 170 : 140)); // その貼り紙が立っている所を見せる
  $('cards').querySelector(`[data-tab="${i}"]`)?.focus({ preventScroll: true });
  tellMark();
}
function tellMark() {
  const g = paperSign();
  const c = cuts3[tab];
  if (!c) return talk('', 'どこに打ちますか？');
  const w = keyAt(g, c);
  if (w) talk(w.read, 'すなおさんには、こう読めます。');
  else talk('', `${lost(g, c)}（すなおさんも、読めません）`);
}
function mark(at) {
  if (steps) return;
  asked = false;
  cuts3[tab] = cuts3[tab] === at ? 0 : at;
  sfx.put();
  world().querySelector('.st').innerHTML = street(STOPS[now], { cuts: cuts3 });
  drawPaper();
  drawTabs();
  tellMark();
}
function go() {
  const s = STOPS[now];
  if (steps) return step();
  if (done) return (asked = false), choose(0);
  const bare = cuts3.indexOf(0);
  if (bare >= 0 && !asked) {
    asked = true;
    choose(bare);
    return talk('', 'この貼り紙に、まだ点がありません。このまま歩かせるなら、もう1度押してください。');
  }
  const again = cuts3.join();
  if (again === walked && !asked) {
    asked = true;
    return talk('', 'さっきと同じ読みです。このまま歩かせるなら、もう1度押してください。');
  }
  walked = again;
  const r = walk(s, s.signs.map((g, i) => keyAt(g, cuts3[i])?.key ?? null));
  // 前の歩きと同じ所は、もう見たので飛ばす。変えた貼り紙の手前から歩く
  const keys = s.signs.map((g, i) => keyAt(g, cuts3[i])?.key ?? null);
  const same = last ? keys.findIndex((k, i) => k !== last[i]) : 0;
  last = keys;
  const from = Math.max(0, same);
  steps = { r, i: from - 1 };
  done = false;
  $('stamp').hidden = true;
  layStreet(s);
  if (from) {
    // 行って帰る通りも、変えた貼り紙までは、行きの道だけ
    world().querySelector('.st').innerHTML = street(s, { cuts: cuts3, props: r.beats.slice(0, from).map((v) => v.prop) });
    paintMe(r.beats[from - 1].look, postX(from - 1) - 84);
    look(postX(from - 1) - 84 - behind(r.beats[from - 1].look), postX(from - 1) + 62);
  }
  drawTabs();
  step();
}
/** 1枚ぶん進む。つづきを押すか、読むだけの時間がたつと、次へ */
function step() {
  clearTimeout(timer);
  const s = STOPS[now];
  const { r } = steps;
  steps.i += 1;
  const { i } = steps;
  if (i >= r.beats.length) return arrive();
  const n = s.signs.length;
  const post = pathOf(s)[i]; // いま読む貼り紙。n は、行き先に着いたところ
  const home = i > n; // 帰り道
  const before = i ? r.beats[i - 1].look : { feet: 'boots', ...s.start };
  const b = r.beats[i];
  const x = post === n ? postX(n) - 20 : postX(post) + (home ? (b.prop ? 186 : 84) : -84);
  const ms = before.run ? 550 : 900;
  if (post < n) tab = post;
  layPaper();
  drawPaper();
  drawTabs();
  paintMe(before, x, ms, home);
  world().classList.add('is-walking');
  if (home) look(postX(post) - 62, x + behind(b.look));
  else look(x - behind(b.look), post === n ? postX(n) + 270 : postX(post) + (b.prop ? 205 : 62));
  const g = s.signs[post];
  const read = g ? (keyAt(g, cuts3[post])?.read ?? '') : '';
  talk(read, read ? '' : '……');
  timer = setTimeout(
    () => {
      world().classList.remove('is-walking');
      world().querySelector('.st').innerHTML = street(s, { cuts: cuts3, props: r.beats.slice(0, i + 1).map((v) => v.prop), look: b.look });
      paintMe(b.look, x, 0, home);
      talk(read, g && cuts3[post] && !read ? b.tell.replace('点がないので', 'この点では') : b.tell);
      (read ? sfx.wrong : sfx.lost)();
      timer = setTimeout(step, 1500 + b.tell.length * 95);
    },
    calm.matches ? 60 : ms + 150,
  );
}
/** 終わりの絵の左はしと右はし */
const frame = (s, r) => (s.back ? [HOME - 62, HOME + 352] : [postX(s.signs.length) - behind(r.look) - 20, postX(s.signs.length) + 320]);
function arrive() {
  const s = STOPS[now];
  const { r } = steps;
  const ms = r.look.run ? 600 : 900;
  paintMe(r.look, s.back ? HOME + 200 : postX(s.signs.length) - 20, ms, s.back);
  world().classList.add('is-walking');
  look(...frame(s, r));
  talk('', '……');
  timer = setTimeout(
    () => {
      const mine = (walks[s.id] ??= []);
      const fresh = !mine.includes(r.end);
      if (fresh) mine.push(r.end);
      save(WALKS, walks);
      steps = null;
      done = true;
      tries += 1;
      const look3 = r.look;
      world().querySelector('.st').innerHTML = street(s, { cuts: cuts3, props: r.beats.map((v) => v.prop), end: r.end, look: look3 });
      world().querySelector('.me').innerHTML = '';
      world().classList.remove('is-walking');
      talk(s.ends[r.end], r.tell, r.win ? 'たのみどおり' : fresh ? '新しい結末' : '');
      $('stamp').classList.toggle('is-right', r.win);
      (r.win ? sfx.done : sfx.wrong)();
      drawTabs();
      sendWalk(s, r);
    },
    calm.matches ? 60 : ms + 150,
  );
}
function sendWalk(s, r) {
  const reads = s.signs.map((g, i) => keyAt(g, cuts3[i])?.read).filter(Boolean);
  if (!reads.length) return;
  const text = `書いてあるとおりにする人が、\n${reads.map((t) => `「${t}」`).join('')}\nを読んで歩いたら、「${s.ends[r.end]}」。\nたのまれていたのは「${s.wish.split('。')[0]}」でした。`;
  const [L, Rr] = frame(s, r);
  const k = 360 / (Rr - L);
  const picture = `<g transform="translate(${-L * k} ${206 - 206 * k}) scale(${k})">${street(s, { cuts: cuts3, end: r.end, look: r.look })}</g>`;
  post(text, () => photo(s.wall, picture, s.ends[r.end]));
}
function hintStreet() {
  if (done) choose(0);
  const s = STOPS[now];
  const n = (hintAt = (hintAt + 1) % s.hints.length);
  talk('', `ヒント${n + 1}: ${s.hints[n]}`);
}
let hintAt = -1;
function endList() {
  const s = STOPS[now];
  const mine = walks[s.id] ?? [];
  open(`<header><h2 id="cardTitle">${s.name}</h2><button class="btn" data-do="close">とじる</button></header><p>たのまれたこと: ${s.wish}</p><ul class="ends">${Object.entries(s.ends).map(([id, t]) => `<li class="${mine.includes(id) ? 'is-found' : ''}">${mine.includes(id) ? t : 'まだ見ていない結末'}</li>`).join('')}</ul>`);
}

/* ---- 送る ---- */
async function send() {
  const s = STOPS[now];
  const wrong = s.ways.filter((w) => !w.right).slice(-1)[0];
  const rest = s.ways.length - 1;
  const text = `「${wrong.read}」\n貼り紙の「${s.kana}」に点を1つ打ったら、町がこうなった。\n${rest > 1 ? `ちなみに、あと${rest}通りに読める。` : '本当は、ちがう読みかたらしい。'}`;
  await post(text, () => photo(s.wall, scene(wrong.scene), `${s.kana.slice(0, wrong.at[0])}、${s.kana.slice(wrong.at[0])}`));
}
async function post(text, draw) {
  const msg = { type: 'arcade:result', slug: 'uchidokoro', text };
  try {
    msg.image = await draw();
  } catch {
    /* 絵が作れなくても、文は送れる */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 1人で開いているとき */
  }
}
/** 1280×800。左に場面、下に点を打った貼り紙 */
async function photo(wall, picture, t) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="720" viewBox="0 0 360 240"><style>text{font-family:'Yu Mincho','Hiragino Mincho ProN',serif;font-weight:700}</style>${picture}</svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = wall;
  g.fillRect(0, 0, 1280, 800);
  g.drawImage(img, 178, 0, 924, 616);
  g.fillStyle = wall;
  g.fillRect(0, 560, 1280, 240);
  g.fillStyle = '#f8f0dd';
  g.strokeStyle = K;
  g.lineWidth = 8;
  g.beginPath();
  g.rect(60, 584, 1160, 172);
  g.fill();
  g.stroke();
  const z = Math.min(104, 1080 / [...t].length);
  g.font = `400 ${z}px Fude, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = K;
  g.fillText(t, 640, 672);
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- えらぶ・遊び方・おわり ---- */
let back = null;
function open(html) {
  back = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelector('button')?.focus({ preventScroll: true });
}
function close() {
  $('over').hidden = true;
  if (back?.isConnected) back.focus({ preventScroll: true });
}
function list() {
  open(`<header><h2 id="cardTitle">貼り紙と通り</h2><button class="btn" data-do="close">とじる</button></header><div class="signs">${STOPS.map((s, i) => {
    if (isStreet(s)) return `<button class="sign is-street" data-sign="${i}" style="--wall:${s.wall}"><b><small>${i + 1}</small>${s.name}</b><span>${cleared(s) ? 'たのみどおり ' : ''}${walks[s.id]?.length ?? 0}/${Object.keys(s.ends).length}</span></button>`;
    const r = log[s.id];
    const n = r?.found.length ?? 0;
    return `<button class="sign" data-sign="${i}" style="--wall:${s.wall}"><b><small>${i + 1}</small>${s.kana}</b><span>${r?.flower ? 'はずれなし ' : ''}${n}/${s.ways.length}</span></button>`;
  }).join('')}</div>`);
  if (app.dataset.screen === 'play') $('card').querySelector(`[data-sign="${now}"]`)?.scrollIntoView({ block: 'center' });
}
function help() {
  open(`<header><h2 id="cardTitle">遊び方</h2><button class="btn" data-do="close">とじる</button></header>
<p>字と字のあいだを押して、点（、）を1つ打ちます。打った所で、町に起きることが変わります。何回でも打ちなおせます。</p>
<p>下のカードの影は、まだ見つけていない読みかたです。押すとヒントが出ます。</p>
<p>貼り紙のあいだに、通りがあります。通りでは、貼り紙ぜんぶに点を打ってから「歩かせる」。すなおさんが、書いてあるとおりにしながら歩きます。</p>
<details><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary>
<p>前の貼り紙で起きたことは、次の貼り紙に続きます。</p>
<p>読めない所に1回も打たずにぜんぶ見つけると「はずれなし」のしるしが付きます。</p>
<p>キーボード: ← → で場所、スペースで打つ、N で次の貼り紙、Esc でもどる</p></details>`);
}
function ending() {
  const f = flowers();
  open(`<header><h2 id="cardTitle">点は、これで足りました</h2></header><svg class="end" viewBox="0 0 360 240" aria-hidden="true">${scene('minna')}</svg>
<p>読みかたは${countFound(log)}/${total}。そのうち${countWrong(log)}は、打ちどころが悪かったものです。${f ? `はずれなしで読めた貼り紙は${f}枚。` : ''}</p>
<p>貼り紙屋さんから: 「次からは、点も書いてもらいます」。</p>
<div class="row"><button class="btn main" data-do="list">貼り紙をえらぶ</button><button class="btn" data-do="title">はじめの画面へ</button></div>`);
}
function title() {
  app.dataset.screen = 'title';
  $('over').hidden = true;
  const n = countFound(log);
  $('goNote').textContent = n === total ? 'もう1度、はじめから' : n || Object.keys(walks).length ? 'つづきから' : '貼り紙17枚と、通りが7本';
  clearTimeout(timer);
  steps = null;
  $('listNote').textContent = n ? `読みかた ${n}/${total}` : '';
}
const firstLeft = () => {
  const here = STOPS.findIndex((s) => s.id === load(HERE));
  if (here >= 0 && !cleared(STOPS[here])) return here;
  if (here >= 0 && here + 1 < STOPS.length && !cleared(STOPS[here + 1])) return here + 1;
  const i = STOPS.findIndex((s) => !cleared(s));
  return i < 0 ? 0 : i;
};

/* ---- 操作 ---- */
$('kana').addEventListener('click', (e) => {
  const b = e.target.closest('.gap');
  if (b) hit(Number(b.dataset.at));
});
$('cards').addEventListener('click', (e) => {
  const t = e.target.closest('.tab');
  if (t) return choose(Number(t.dataset.tab));
  const b = e.target.closest('.way');
  if (!b) return;
  const w = STOPS[now].ways[Number(b.dataset.way)];
  if (logOf(STOPS[now]).found.includes(Number(b.dataset.way))) hit(w.at[0]);
  else talk('', `ヒント: ${w.hint}`);
});
$('next').addEventListener('click', () => (now === STOPS.length - 1 ? list() : start(now + 1)));
$('walk').addEventListener('click', go);
$('hint').addEventListener('click', hintStreet);
$('ends').addEventListener('click', endList);
$('town').addEventListener('click', () => steps && step());
$('all').addEventListener('click', hitAll);
$('go').addEventListener('click', () => (sfx.wake(), start(firstLeft())));
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', help);
$('home').addEventListener('click', title);
$('over').addEventListener('click', (e) => {
  if (e.target === $('over')) return close();
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.sign) {
    close();
    start(Number(b.dataset.sign));
  } else if (b.dataset.do === 'close') close();
  else if (b.dataset.do === 'list') (close(), list());
  else if (b.dataset.do === 'title') title();
});
function setSound(on) {
  hush(!on);
  save(SOUND, on);
  $('sound').setAttribute('aria-pressed', String(on));
  $('titleSound').setAttribute('aria-pressed', String(on));
  $('titleSound').textContent = on ? '音 入' : '音 切';
}
$('sound').addEventListener('click', () => setSound(!sound.on));
$('titleSound').addEventListener('click', () => setSound(!sound.on));
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    if (!$('over').hidden) close();
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return setSound(!sound.on);
  if (!$('over').hidden || app.dataset.screen !== 'play') return;
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (step) {
    e.preventDefault();
    const gaps = [...$('kana').querySelectorAll('.gap')];
    const i = gaps.indexOf(document.activeElement);
    gaps[i < 0 ? (step > 0 ? 0 : gaps.length - 1) : (i + step + gaps.length) % gaps.length].focus({ preventScroll: true });
  } else if (e.key === 'n' || e.key === 'N') $('next').click();
});
addEventListener('resize', layPaper);
setSound(load(SOUND) !== false);
title();
