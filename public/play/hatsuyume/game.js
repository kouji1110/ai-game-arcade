import { ALL, DREAMS, FREE, NIGHTS, PLAIN, SMELLS, TOOLS, begin, solve, touch } from './logic.js';
import { picture } from './dreams.js';
import { PEOPLE, face, icon, room } from './room.js';
import { hush, sfx, sound } from './sound.js';
import { linkOf as nightLink, makeNeru } from './neru.js';
import { LEAST, MINE, MOST, decode } from './wake.js';

const $ = (id) => document.getElementById(id);
const KEY = 'hatsuyume:v1';
const save = { night: 0, best: 0, seen: [], mute: false, mine: 0, found: 0 };
try {
  const old = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  if (Number.isInteger(old.night) && old.night >= 0 && old.night < NIGHTS.length) save.night = old.night;
  if (Number.isInteger(old.best) && old.best >= 0) save.best = Math.min(NIGHTS.length, old.best);
  if (Array.isArray(old.seen)) save.seen = old.seen.filter((k) => Object.hasOwn(DREAMS, k));
  save.mute = old.mute === true;
  if (Number.isInteger(old.mine) && old.mine >= 0) save.mine = Math.min(MINE.length, old.mine);
  if (Number.isInteger(old.found) && old.found >= 0) save.found = old.found;
} catch {
  /* はじめてか、こわれた記録 */
}
const TOTAL = Object.keys(DREAMS).length;
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (save.seen.length) localStorage.setItem('arcade:record:hatsuyume', JSON.stringify({ label: `見せた夢 ${save.seen.length}/${TOTAL}`, updatedAt: Date.now() }));
  } catch {
    /* 覚えられなくても遊べる */
  }
}
/** それが夢に出るわけ。1回めのヒント */
const CLUE = {
  fuji: '富士山は三角で大きくて雪がある。三角のにおいといえば？',
  taka: '鷹は茶色くて空をとぶ。重い物がどくと、体はふわっと軽くなる。',
  nasu: 'なすびは紫でへたが緑。似た色の物が、1つある。なるのは夏。',
  hinode: '丸くて、大きくて、下が海。',
  minami: '大きな三角が水にかこまれて、寒くない。',
  hyouzan: '大きな三角が水にかこまれて、寒い。',
  hiyoko: 'たまごは、あたためるとかえる。たまごくらいの丸い物は？',
  hula: '足のたくさんある物があたたかい所へ行くと。',
  mangetsu: '丸い物が空にうかぶ、寒い夜。体が軽くなるのは重い物がどいたとき。',
};
const WAKE = {
  chichi: { musubi: '……なんでおにぎりを持ってるんだ。', surume: '……つまみか。', kutsu: '……それ、おれのくつ下だな？', mikan: '……むいてくれ。', senko: '……蚊もいないのに焚くな。' },
  imouto: { musubi: 'たべる！', surume: 'くさい！', mikan: 'たべる！', senko: 'なつの におい！' },
  haha: { musubi: '……夜中に食べると太るわよ。', kutsu: '……洗ってないでしょう、それ。', mikan: '……もう朝？', surume: '……お酒は出ないわよ。', senko: '……季節を考えなさいよ。' },
  jii: { mikan: '……ばあさんか？', senko: '……お盆かと思うたわ。' },
  neko: { mikan: '（いやな顔をして、行ってしまいました）', surume: '（取られました）', shock: '（天井までとびました）', senko: '（くしゃみをして、こちらをにらんでいます）' },
  kame: { mikan: '……いま、起きました。5分前に。', musubi: '……いただきます。', senko: '……夏は半年後ですよ。' },
};
let s;
let log = [];
let index = 0;
let free = false;
let hints = 0;

sound.on = !save.mute;
function showSound() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
function flipSound() {
  hush(sound.on);
  save.mute = !sound.on;
  keep();
  showSound();
  if (sound.on) sfx.dream();
}
function title() {
  $('app').dataset.screen = 'title';
  $('goNote').textContent = save.best >= NIGHTS.length ? `見せた夢 ${save.seen.length}/${TOTAL}` : `第${save.night + 1}夜　${PEOPLE[NIGHTS[save.night].who].name}`;
  $('mineNote').textContent = save.mine >= MINE.length ? `見やぶった夜 ${save.found}` : save.mine ? `${save.mine + 1}夜め` : '何をされたか当てる';
  $('goFree').hidden = $('goBook').hidden = $('goList').hidden = save.best < 1;
  $('go').focus({ preventScroll: true });
}
const label = (id) => (DREAMS[id] ?? PLAIN[id])[0];

function open(i, isFree = false, who = 'chichi', asked = null) {
  index = i;
  free = isFree;
  hints = 0;
  s = begin(asked ?? (isFree ? { ...FREE, who } : NIGHTS[i]));
  if (!isFree && !asked) save.night = i;
  keep();
  log = [];
  $('app').dataset.screen = 'play';
  $('app').classList.toggle('free', isFree);
  $('count').textContent = asked ? 'あなたへのたのみごと' : isFree ? '好きにさわる夜' : `第${i + 1}夜　${PEOPLE[s.night.who].name}`;
  $('bed').innerHTML = room(s.night.who);
  $('tools').innerHTML = s.night.tools.map((t, k) => `<button class="tool" data-tool="${t}" aria-pressed="false" aria-keyshortcuts="${k + 1}">${icon[t](s.night.who)}<b>${toolName(t).replace('蚊取り', '蚊取り<wbr>')}</b></button>`).join('');
  $('tools').dataset.n = String(s.night.tools.length);
asking = isFree ? 'だれにも、たのまれていません。何回さわっても起きません。' : s.night.ask.startsWith('（') ? s.night.ask : `「${s.night.ask}」`;
  $('view').innerHTML = '';
  shown = '';
  show();
}
const toolName = (t) => (t === 'neko' && s.night.who === 'neko' ? 'カメ' : TOOLS[t].name);

let shown = '';
let asking = '';
let oldTimer = 0;
function show() {
  // 夢
  if (shown !== s.dream) {
    const first = !shown;
    shown = s.dream;
    clearTimeout(oldTimer);
    const view = $('view');
    while (view.children.length > 1) view.firstElementChild.remove();
    const old = view.lastElementChild;
    old?.classList.add('gone');
    view.insertAdjacentHTML('beforeend', `<div class="pic${first ? '' : ' in'}">${picture(s.dream)}</div>`);
    oldTimer = setTimeout(() => old?.remove(), 700);
  }
  const [name, words] = DREAMS[s.dream] ?? PLAIN[s.dream];
  $('name').textContent = name;
  $('name').hidden = s.dream === 'none';
  // はじめは、たのみごと。さわったあとは、寝言
  $('ask').textContent = s.moves === 0 ? asking : s.dream === 'none' ? '（夢にはまだ何も出てきません）' : `「${words}」`;
  // 部屋
  const bed = $('bed').firstElementChild;
  for (const t of ALL) bed.classList.toggle(`has-${t}`, SMELLS.includes(t) ? s.smell === t : !!s.on[t]);
  bed.classList.toggle('light', s.light > 0 && !s.on.neko);
  bed.classList.toggle('up', s.awake);
  bed.classList.toggle('morning', s.done);
  bed.querySelector('.zz').innerHTML = `<text x="14" y="0" font-size="17">${s.awake ? '！' : s.light > 0 && !s.on.neko ? 'ふわっ' : 'ぐう'}</text>`;
  // 目あて
  $('wants').innerHTML = s.night.wants.map((w, i) => `<span class="${i < s.step ? 'did' : i === s.step ? 'now' : ''}">${i < s.step ? '<i aria-label="見せた">✓</i>' : ''}${label(w)}</span>`).join('') || `<span class="did">見せた夢 ${save.seen.length}/${TOTAL}</span>`;
  // ボタン
  for (const b of $('tools').children) {
    const t = b.dataset.tool;
    const on = SMELLS.includes(t) ? s.smell === t : !!s.on[t];
    b.setAttribute('aria-pressed', String(on));
    b.classList.remove('call');
    b.disabled = s.awake || s.done;
  }
  const n = s.night.limit - s.moves;
  $('left').innerHTML = s.done ? '見せました。' : s.awake ? wakeLine() : free ? '' : `あと<b>${n}</b>回さわると、起きます${s.light > 0 && !s.on.neko ? `<small>${toolName('neko')}がどいて、体が軽くなっています</small>` : s.night.rule ? `<small>${s.night.rule}</small>` : ''}`;
  $('left').classList.toggle('near', !free && !s.done && (s.awake || n <= 2));
  $('tools').hidden = $('low').hidden = s.done || s.awake;
  $('next').hidden = !(s.done || s.awake);
  $('next').textContent = s.done ? '朝にする' : 'もう1度、寝てもらう';
  $('again').disabled = s.moves === 0;
  $('hint').hidden = free;
  $('give').hidden = !free || log.length < LEAST;
  $('give').disabled = log.length > MOST;
  $('give').textContent = log.length > MOST ? `友だちに当てさせるのは${MOST}回まで` : `この${log.length}回を、友だちに当てさせる`;
}
function wakeLine() {
  const w = WAKE[s.night.who] ?? {};
  return (s.shock && w.shock) || w[s.smell] || '……何してるの。';
}
let last = 0;
function use(t) {
  if ($('app').dataset.screen !== 'play' || !$('over').hidden) return;
  const now = touch(s, t);
  if (now === s) {
    if (!s.awake && !s.done) $('live').textContent = $('left').textContent = `${TOOLS[t].name}はもう鼻の前にあります。ほかのにおいとなら、持ちかえられます。`;
    return;
  }
  const before = s.dream;
  s = now;
  last = Date.now();
  log.push(t);
  if (now.awake) sfx.up();
  else {
    if (SMELLS.includes(t)) sfx.smell();
    else sfx[t]();
    if (now.hit) setTimeout(sfx.hit, 260);
    else if (before !== now.dream) setTimeout(sfx.dream, 160);
  }
  if (now.turned) {
    sfx.turn();
    const el = $('bed').firstElementChild;
    el.classList.remove('turning');
    void el.getBoundingClientRect();
    el.classList.add('turning');
  }
  const fresh = Object.hasOwn(DREAMS, now.dream) && !save.seen.includes(now.dream);
  if (fresh) save.seen.push(now.dream);
  keep();
  show();
  $('dream').classList.toggle('fresh', fresh && free);
  $('live').textContent = `${now.turned ? '寝がえりをうちました。' : ''}夢は${label(now.dream)}。${now.awake ? wakeLine() : ''}${now.done ? '見せました。' : free ? '' : `あと${now.night.limit - now.moves}回`}`;
  if (now.done || now.awake) $('next').focus({ preventScroll: true });
}
function hint() {
  const want = s.night.wants[s.step];
  hints += 1;
  if (hints === 1 && CLUE[want]) {
    $('left').textContent = CLUE[want];
    $('live').textContent = CLUE[want];
    return;
  }
  const way = solve(s, s.night.limit - s.moves);
  if (!way) {
    $('left').textContent = 'ここからでは、起きるまでに間に合いません。寝なおしてもらいましょう。';
    return;
  }
  const t = way[0];
  $('left').textContent = `つぎは「${toolName(t)}」を${!SMELLS.includes(t) && s.on[t] ? (t === 'mado' ? 'しめる' : 'どける') : SMELLS.includes(t) ? 'かがせる' : t === 'mado' ? 'あける' : t === 'mizu' ? '手の下へ' : 'のせる'}`.replace('「ゆたんぽ」をのせる', '「ゆたんぽ」を足もとへ').replace('「洗面器」を手の下へ', '「洗面器」。手を水に');
  for (const b of $('tools').children) b.classList.toggle('call', b.dataset.tool === t);
}

/* ---- 重ねて出す紙 ---- */
let back = null;
function card(html, kind = '') {
  back = back ?? document.activeElement;
  $('card').className = kind;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('over').scrollTop = 0;
  $('card').scrollTop = 0;
  ($('card').querySelector('[data-first]') ?? $('card').querySelector('button'))?.focus({ preventScroll: true });
}
function shut() {
  $('over').hidden = true;
  if (back?.isConnected) back.focus({ preventScroll: true });
  back = null;
}
function morning() {
  const night = s.night;
  if (night.asked) {
    sfx.morning();
    card(`<div class="was" data-n="1"><div>${picture(night.wants[0])}</div></div><h2 id="cardTitle">たのまれた夢を見せました</h2><p>${s.moves}回さわって、${s.moves <= night.limit - 2 ? 'これより少なくはできません。' : '起こさずに。'}</p><button class="btn main" data-first data-do="start">ほかの夜へ</button><button class="btn" data-do="tell" data-id="${night.wants[0]}">この夢をだれかにたのむ</button>`, 'dawn');
    send(night);
    return;
  }
  if (index + 1 > save.best) save.best = index + 1;
  save.night = Math.min(NIGHTS.length - 1, index + 1);
  keep();
  sfx.morning();
  const lastOne = index === NIGHTS.length - 1;
  const p = PEOPLE[night.who];
  card(
    `<div class="was" data-n="${night.wants.length}">${night.wants.map((w) => `<div>${picture(w)}</div>`).join('')}</div>
    <div class="tell"><div class="who">${face(night.who)}</div><div><h2 id="cardTitle">朝の${p.name}</h2>${night.morning.map((l) => `<p>${l}</p>`).join('')}</div></div>
    ${lastOne ? `<p class="end">8つの夜が終わりました。夢はぜんぶで${TOTAL}あります。いままでに見せたのは${save.seen.length}。</p><p>寝ている人に水をかけた1958年の実験では、4割ほどの夢に水が出てきたそうです。</p>` : ''}
    <button class="btn main" data-first data-do="${lastOne ? 'free' : 'on'}">${lastOne ? '好きにさわる夜へ' : `第${index + 2}夜　${PEOPLE[NIGHTS[index + 1].who].name}`}</button>
    <button class="btn" data-do="same">この夜をもう1度</button>`,
    'dawn',
  );
  send(night);
}
async function send(night) {
  const p = PEOPLE[night.who];
  const names = night.wants.map(label).join('と');
  const text = `${p.name}に${names}の夢を見せました。\n${s.moves}回さわって起こさずに。\n「${night.morning[1].replace(/[（）]/g, '')}」`;
  let image;
  try {
    image = await photo(night);
  } catch {
    /* 絵がなくても、言葉は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: 'hatsuyume', text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
const load = (svg, w, h) =>
  new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = no;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `))}`;
  });
/** 寝る側の写真: 見た夢を順番に。何をされたかは書かない */
async function strip(seen) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const g = c.getContext('2d');
  g.fillStyle = '#23225a';
  g.fillRect(0, 0, 1280, 800);
  const cols = seen.length > 4 ? Math.ceil(seen.length / 2) : seen.length;
  const rows = seen.length > 4 ? 2 : 1;
  const w = Math.floor(1240 / cols);
  const hi = Math.floor(590 / rows);
  for (const [i, d] of seen.entries()) g.drawImage(await load(picture(d), w - 12, hi - 12), 26 + (i % cols) * w, 20 + Math.floor(i / cols) * hi);
  g.drawImage(await load(face('me').replace(/<g class="opened">.*?<\/g>/g, ''), 240, 154), 50, 630);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.font = '700 46px "Hiragino Sans", sans-serif';
  g.fillText('わたしは、何をされた？', 340, 710);
  return c.toDataURL('image/jpeg', 0.86);
}
async function photo(night) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const g = c.getContext('2d');
  const n = night.wants.length;
  const w = Math.ceil(1280 / n);
  for (const [i, id] of night.wants.entries()) g.drawImage(await load(picture(id), w, 600), i * w, 0);
  g.fillStyle = '#23225a';
  g.beginPath();
  g.moveTo(0, 800);
  g.lineTo(0, 600);
  for (let i = 0; i < 16; i += 1) g.quadraticCurveTo(i * 80 + 40, 556 + (i % 2) * 14, (i + 1) * 80, 600);
  g.lineTo(1280, 800);
  g.fill();
  g.drawImage(await load(face(night.who).replace(/<g class="shut">.*?<\/g>/g, ''), 260, 167), 50, 610);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  const said = night.morning[1];
  for (let z = 44; z > 20; z -= 2) {
    g.font = `700 ${z}px "Hiragino Sans", sans-serif`;
    if (g.measureText(said).width < 900) break;
  }
  g.fillText(said, 340, 700);
  return c.toDataURL('image/jpeg', 0.86);
}
function nights() {
  card(
    `<h2 id="cardTitle">夜をえらぶ</h2><div class="nights">${NIGHTS.map((n, i) => `<button data-do="go" data-i="${i}" ${i > save.best ? 'disabled' : ''}${i === save.night ? ' data-first' : ''} class="${i < save.best ? 'done' : ''}">${face(n.who)}<b>第${i + 1}夜</b><small>${i > save.best ? 'まだ' : n.wants.map(label).join('・')}</small></button>`).join('')}</div>
    <button class="btn" data-do="shut">もどる</button>`,
  );
}
function book() {
  const of = { musubi: 8, surume: 7, kutsu: 7, mikan: 9 };
  const ids = Object.keys(DREAMS);
  let at = 0;
  const groups = SMELLS.map((t) => {
    const mine = ids.slice(at, at + (of[t] ?? 99));
    at += mine.length;
    return `<h3>${icon[t]()}${TOOLS[t].name}から　${mine.filter((d) => save.seen.includes(d)).length}/${mine.length}</h3><div class="seen">${mine.map((d) => (save.seen.includes(d) ? `<button data-do="look" data-id="${d}">${picture(d)}<b>${label(d)}</b></button>` : '<span><i>？</i></span>')).join('')}</div>`;
  });
  card(`<h2 id="cardTitle">見せた夢　${save.seen.length}/${TOTAL}</h2><p>どの夢にも、もとのにおいが少し残っています。</p>${groups.join('')}<button class="btn main" data-do="free">好きにさわる夜へ</button><button class="btn" data-first data-do="shut">もどる</button>`, 'book');
}
function look(d) {
  card(`<div class="was one" data-n="1"><div>${picture(d)}</div></div><h2 id="cardTitle">${label(d)}</h2><p>「${DREAMS[d][1]}」</p><button class="btn main" data-do="tell" data-id="${d}">この夢をだれかにたのむ</button><button class="btn" data-first data-do="book">もどる</button>`);
}
/** 夢をたのむ: 相手には夢の名前だけがとどいて、作りかたは自分で見つける */
const linkOf = (d) => `${new URL('../../games/hatsuyume/', location.href).href.replace(/[?#].*$/, '')}#yume-wo-misete-ne=${d}`;
function tell(d) {
  card(`<h2 id="cardTitle">「${label(d)}」の夢をたのむ</h2><p id="tellSay">相手にとどくのは夢の名前だけ。どうやって見せるかは相手が考えます。</p><input id="url" readonly aria-label="たのみごとのリンク" /><button class="btn main" data-first data-do="copy" data-id="${d}">リンクを送る</button><button class="btn" data-do="shut">とじる</button>`);
  $('url').value = linkOf(d);
}
const copy = (d) => pass(`「${label(d)}」の夢が見たいです。寝ているあいだにお願いします。`, linkOf(d));
async function pass(text, url) {
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
    await navigator.clipboard.writeText(`${text}\n${url}`);
    $('tellSay').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
  } catch (err) {
    if (err?.name === 'AbortError') return;
    $('url').focus();
    $('url').select();
    $('tellSay').textContent = '上のリンクをコピーして、送ってください。';
  }
}
/** さわった順番ごと送る: 友だちは寝る側になって、何をされたかを当てる */
function give(way) {
  card(`<h2 id="cardTitle">友だちに寝てもらう</h2><p id="tellSay">相手に見えるのは夢だけ。${way.length}回とも当てられるでしょうか。</p><input id="url" readonly aria-label="夜のリンク" /><button class="btn main" data-first data-do="copyNight">リンクを送る</button><button class="btn" data-do="shut">とじる</button>`);
  $('url').value = nightLink(way);
}
const copyNight = () => pass('寝ているあいだに、わたしが何をしたか当ててください。見えるのは夢だけです。', $('url').value);
function askedNight(d) {
  const who = ['chichi', 'imouto', 'haha', 'jii'][Object.keys(DREAMS).indexOf(d) % 4];
  const night = { who, wants: [d], tools: ALL, limit: 8, asked: true, ask: `だれかからの、たのみごと。${label(d)}の夢が見たい。`, morning: ['', DREAMS[d][1]] };
  return { ...night, limit: solve(begin(night)).length + 2 };
}
const leave = () => {
  $('over').hidden = true;
  back = null;
};
const ACTS = {
  on: () => (leave(), open(index + 1), focusTool()),
  same: () => (leave(), open(index), focusTool()),
  free: () => (leave(), open(index, true), focusTool()),
  go: (b) => (leave(), open(Number(b.dataset.i)), focusTool()),
  look: (b) => look(b.dataset.id),
  tell: (b) => tell(b.dataset.id),
  copy: (b) => copy(b.dataset.id),
  start: () => (leave(), open(save.night, save.best >= NIGHTS.length), focusTool()),
  copyNight,
  book,
  shut,
};
const focusTool = () => $('tools').querySelector('button')?.focus({ preventScroll: true });
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (b) ACTS[b.dataset.do](b);
});
$('tools').addEventListener('click', (e) => {
  const b = e.target.closest('.tool');
  if (b) use(b.dataset.tool);
});
$('next').addEventListener('click', () => {
  // さわった指が、そのまま「朝にする」まで押さないように
  if (Date.now() - last < 450) return;
  if (s.done) morning();
  else {
    again();
    focusTool();
  }
});
const again = () => open(index, free, s.night.who, s.night.asked ? s.night : null);
$('again').addEventListener('click', again);
$('hint').addEventListener('click', hint);
$('home').addEventListener('click', title);
$('sound').addEventListener('click', flipSound);
$('titleSound').addEventListener('click', flipSound);
$('go').addEventListener('click', () => {
  sfx.wake();
  if (save.best >= NIGHTS.length) open(save.night, true);
  else open(save.night);
});
$('goMine').addEventListener('click', () => {
  sfx.wake();
  neru.go();
});
$('give').addEventListener('click', () => give([...log]));
$('goList').addEventListener('click', nights);
$('goFree').addEventListener('click', () => open(save.night, true));
$('goBook').addEventListener('click', book);
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'm' || e.key === 'M') return flipSound();
  if (!$('over').hidden) {
    if (e.key === 'Escape' && $('card').className !== 'dawn') shut();
    if (e.key === 'Tab') {
      const list = [...$('card').querySelectorAll('button:not(:disabled)')];
      const at = list.indexOf(document.activeElement);
      e.preventDefault();
      list[(at + (e.shiftKey ? list.length - 1 : 1)) % list.length]?.focus();
    }
    return;
  }
  if ($('app').dataset.screen !== 'play') return;
  const t = s.night.tools[Number(e.key) - 1];
  if (t) use(t);
  else if (e.key === 'r' || e.key === 'R') again();
  else if (e.key === 'h' || e.key === 'H') { if (!free && !s.done && !s.awake) hint(); }
  else if (e.key === 'Escape') title();
  else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const list = [...$('tools').children];
    const at = list.indexOf(document.activeElement);
    list[(at + (/Left|Up/.test(e.key) ? list.length - 1 : 1)) % list.length]?.focus();
  } else if (e.key === ' ' && document.activeElement === document.body) e.preventDefault();
});
const neru = makeNeru({ save, keep, card, leave, title, photo: strip, send: give });
showSound();
title();
const came = (() => {
  const from = (h) => /#yume-wo-misete-ne=([a-z]+)/.exec(h)?.[1];
  let d = from(location.hash);
  try {
    d ??= from(parent.location.hash);
  } catch {
    /* サイトの外 */
  }
  return d && Object.hasOwn(DREAMS, d) ? d : null;
})();
if (came) open(save.night, false, '', askedNight(came));
const night = (() => {
  const from = (h) => /#neteiru-aida-ni-nani-shita=([0-9a]+)/.exec(h)?.[1];
  let n = from(location.hash);
  try {
    n ??= from(parent.location.hash);
  } catch {
    /* サイトの外 */
  }
  return n ? decode(n) : null;
})();
if (night) neru.friend(night);
