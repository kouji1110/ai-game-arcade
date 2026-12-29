import { ALL, GOAL, HASH, LAST, LATER, QUIET, add, clean, cs, fromHash, lineup, metAll, off, pull, say, show, sum, title as rank, toHash, weakest } from './logic.js';
import { PEOPLE, catTruth } from './people.js';
import { INK, SKIN, build, onSkin, paint, still } from './draw.js';
import * as gawa from './gawa-play.js';
import * as jibun from './jibun-play.js';
import { hush, ready, sfx, sound, speak } from './sound.js';

const SLUG = 'juubyou-damatte';
const KEY = `${SLUG}:kiroku`;
const SOUND = `${SLUG}:oto`;
const $ = (id) => document.getElementById(id);
const app = $('app');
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

let kept = clean(load(KEY));
let rival = null; // 友だちのリンク { ids, times }
let came = null; // 友だちが書いた、じゃまの言葉
let versus = null; // いま勝負している相手
let ids = [];
let times = [];
let n = 0;
let mode = 'off'; // ready count shown end
let from = 0; // 数えはじめ（performance.now）
let said = 0; // どこまでしゃべったか
let mouthTill = 0;
let mouthFrom = 0;
let syllable = 0.11;
let frame = 0;
let shownAt = 0;
let asked = 0; // いくつきかれたか
let cat = { on: false, left: 0, from: 0, spent: null };
const who = () => ids[n];
const man = () => PEOPLE[who()];
const face = () => man().face ?? who(); // 友だちの言葉は、町のだれかの口が言う
const train = () => PEOPLE.densha.words.map(([, w]) => parseInt(w, 10));

/* ---- 1人ぶん ---- */
function setScene(id) {
  document.documentElement.style.setProperty('--skin', SKIN[id]);
  document.documentElement.style.setProperty('--on', onSkin(id));
  build($('scene'), id, id === 'densha' || id === 'minna' ? train() : []);
}
function meet() {
  mode = 'ready';
  setScene(face());
  app.dataset.screen = 'play';
  jibun.hide();
  $('over').hidden = true;
  $('result').hidden = true;
  $('air').textContent = '';
  $('answers').hidden = true;
  $('cat').hidden = true;
  $('where').textContent = man().alone ? man().name : n ? `${n}/5　${man().name}` : man().name;
  $('intro').textContent = man().intro;
  $('push').classList.remove('is-in');
  $('push').disabled = false;
  $('push').hidden = false;
  $('pushName').textContent = '押して、数えはじめる';
  $('pushNote').textContent = '10秒だと思ったら、もう1回押す';
  $('push').focus({ preventScroll: true });
  if ((n || man().face) && who() !== 'minna') {
    // あいさつのあいだも、口が動く
    talk(man().intro.replace(/\s/g, '').slice(0, 9), 0.1);
    if (!['neko', 'densha', 'tokei', 'jihou'].includes(who())) speak(face(), man().intro.replace(/\s/g, '').slice(0, 9));
    loop();
  }
}
function begin() {
  mode = 'count';
  from = performance.now();
  said = 0;
  asked = 0;
  mouthTill = 0;
  cat = { on: false, left: 3, from: 0, spent: null };
  $('intro').textContent = '';
  $('push').classList.add('is-in');
  $('pushName').textContent = '10秒だと思ったら押す';
  $('pushNote').textContent = '';
  sfx.start();
  loop();
}
function talk(text, each) {
  mouthFrom = performance.now();
  syllable = each;
  mouthTill = mouthFrom + Math.max(1, [...text].length) * each * 1000;
}
function loop() {
  cancelAnimationFrame(frame);
  const step = () => {
    const now = performance.now();
    const t = mode === 'count' || mode === 'talk' ? (now - from) / 1000 : 0;
    if (mode === 'count') act(t);
    if (mode === 'talk') jibun.clock(t);
    if (mode === 'count' && t * 100 >= LAST) stop(now);
    const o = now < mouthTill ? 0.25 + 0.75 * Math.abs(Math.sin(((now - mouthFrom) / 1000 / syllable) * Math.PI)) : 0;
    if (mode !== 'shown') paint(o, t);
    if (mode === 'count' || mode === 'talk' || (mode === 'ready' && now < mouthTill + 60)) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}
/** t 秒に起きること */
function act(t) {
  const p = man();
  while (said < p.words.length && p.words[said][0] <= t) {
    const [, w, voice] = p.words[said];
    said += 1;
    if (who() === 'neko' && !cat.on && w === 'ぐるる') continue;
    utter(w, 0, voice);
  }
  if (p.asks && asked < p.asks.length && p.asks[asked][0] <= t && $('answers').hidden) ask(p.asks[asked]);
  if (p.sits && !cat.on && cat.spent === null && t >= p.sits) sit(t);
  if (cat.on && t >= p.leaves) shoo(); // なでなくても、いつかはどく
}
let turn = 0;
function utter(text, long = 0, voice = null) {
  const id = face();
  const crowd = id === 'minna';
  const slow = id === 'kame';
  const len = [...text].length;
  talk(id === 'machi' ? '年明け' : text, slow ? 0.72 : id === 'kouchou' || id === 'machi' ? 0.19 : 0.105);
  speak(voice ?? id, text);
  if (id === 'densha') return;
  const el = document.createElement('b');
  const w = $('face').clientWidth;
  const h = $('face').clientHeight;
  const z = Math.min((Math.min(w, h * 1.5) * 0.92) / Math.max(len * (man().face ? 1.1 : 0.92), 2.2), h * (crowd ? 0.17 : 0.36), 190);
  turn += 1;
  const side = [-1, 1, 0.2, -0.5, 0.8][turn % 5];
  const room = Math.max(0, Math.min(w * 0.3, (w - len * z) / 2 - 8));
  // 前の言葉は、すぐどく。重なると、どちらも読めない
  if (!slow && !crowd) for (const old of $('air').children) old.classList.add('is-old');
  el.className = man().face ? 'word is-own' : 'word';
  el.textContent = text;
  el.style.cssText = `--z:${z.toFixed(0)}px;--x:${(side * room).toFixed(0)}px;--y:${(h * (crowd ? [-0.42, 0.2, -0.12, 0.05, -0.28][turn % 5] : -[0.34, 0.2, 0.4, 0.27][turn % 4])).toFixed(0)}px;--r:${[-7, 5, -3, 8][turn % 4]}deg;${long || slow ? `--long:${long || 1.7}s` : ''}`;
  el.addEventListener('animationend', () => el.remove());
  $('air').append(el);
}
/* 質問する子: 答えるまで、ボタンを返してくれない */
function ask([, q, choices]) {
  utter(q, 2.2);
  $('intro').textContent = q;
  $('answers').innerHTML = choices.map((c) => `<button data-a="${c}">${c}</button>`).join('');
  $('answers').hidden = false;
  $('answers').firstChild.focus({ preventScroll: true });
}
function answer(b) {
  if (b.dataset.a !== '7') {
    b.classList.add('is-no');
    sfx.no();
    return void utter('ちがうよ');
  }
  sfx.yes();
  asked += 1;
  $('answers').hidden = true;
  $('intro').textContent = '';
  $('push').focus({ preventScroll: true });
}
/* ねこ: 3回なでるまで、ボタンの上 */
function sit(t) {
  cat = { on: true, left: 3, from: t, spent: null };
  $('cat').classList.remove('is-off');
  $('cat').hidden = false;
  $('cat').querySelector('svg').innerHTML = `<path d="M34 118Q4 92 40 62Q92 22 168 40Q236 56 232 104Q230 122 206 122H60Q44 122 34 118Z" fill="#fff6ee" stroke="${INK}" stroke-width="7"/><path d="M92 38Q120 30 150 37L140 66Q118 74 100 62ZM186 47Q222 62 230 88L202 92Q186 74 186 47Z" fill="#8a83b0"/><path d="M28 74L22 28L54 46Q74 40 94 48L122 32L120 78Q118 112 74 112Q30 110 28 74Z" fill="#a9a3c9" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M42 76Q50 84 59 76M88 76Q96 84 105 76M68 90L74 95L80 90M74 95V100" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M230 106Q262 96 246 66" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M230 106Q262 96 246 66" fill="none" stroke="#8a83b0" stroke-width="8" stroke-linecap="round"/>`;
  $('catSay').textContent = '3回なでると、どく';
  $('cat').focus({ preventScroll: true });
}
function pet() {
  if (!cat.on) return;
  cat.left -= 1;
  sfx.pet();
  $('cat').classList.remove('is-petted');
  void $('cat').offsetWidth;
  $('cat').classList.add('is-petted');
  $('catSay').textContent = `あと${cat.left}回`;
  if (cat.left <= 0) shoo();
}
function shoo() {
  cat = { ...cat, on: false, spent: cs(performance.now() - from) - Math.round(cat.from * 100) };
  $('cat').classList.add('is-off');
  setTimeout(() => ($('cat').hidden = !cat.on), 340);
  $('push').focus({ preventScroll: true });
}

function stop(now) {
  if (mode !== 'count') return;
  const time = cs(now - from);
  mode = 'shown';
  shownAt = now;
  cancelAnimationFrame(frame);
  times[n] = time;
  $('answers').hidden = true;
  $('cat').hidden = true;
  $('intro').textContent = '';
  $('air').textContent = '';
  $('push').disabled = true;
  paint(0.5, time / 100);
  sfx.stop();
  if (Math.abs(off(time)) <= 15) sfx.near();
  const p = man();
  const line = p.face ? '' : time >= LAST ? '（まだ数えていますか）' : p[Math.abs(off(time)) <= 15 ? 'just' : off(time) < 0 ? 'early' : 'late'];
  if (p.face) return void jibun.pressed(time, ruler(time, [p.aim, 'ねらい']));
  const spent = cat.on ? time - Math.round(cat.from * 100) : cat.spent;
  $('result').innerHTML = `<p class="time${Math.abs(off(time)) <= 15 ? ' is-near' : ''}"><b>${(time / 100).toFixed(2)}</b><span>${say(time)}</span></p>
${ruler(time, p.mark, versus?.times[n])}
<p class="said">「${line.replace(/[（）]/g, '')}」</p>
<p class="truth">${who() === 'neko' ? catTruth(spent) : who() === 'minna' ? allTruth(time) : p.truth}</p>
<button class="btn main" id="next">${who() === 'minna' ? 'もう1回' : n === 5 ? '結果を見る' : n ? '次の人' : '次から、じゃまが入ります'}</button>`;
  if (/^（/.test(line)) $('result').querySelector('.said').textContent = line;
  $('result').hidden = false;
  $('next').addEventListener('click', forward);
  $('next').focus({ preventScroll: true });
}
/** 10人いっぺんの1回: いちばん近かった回を覚える */
function allTruth(time) {
  const d = Math.abs(off(time));
  const was = kept.all;
  kept = { ...kept, all: was === null ? d : Math.min(was, d) };
  save(KEY, kept);
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `頭の中で10秒を数えて押すゲーム。\n10人いっぺんに話しかけられて、${(time / 100).toFixed(2)}秒で押しました。` }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
  return was === null ? '10人の中で、10秒を数えました。' : d < was ? `いままでの${show(was)}秒より、近くなりました。` : `いちばん近かったのは、${show(was)}秒のずれ。`;
}
/** ものさし。5秒から15秒まで。まんなかが、本当の10秒 */
function ruler(time, mark, friend, me = 'あなた') {
  const x = (t) => 20 + ((Math.max(500, Math.min(1500, t)) - 500) / 1000) * 440;
  const side = (at) => (at < 80 ? 'start' : at > 400 ? 'end' : 'middle');
  const ticks = Array.from({ length: 11 }, (_, i) => `<path d="M${20 + i * 44} 46V${i === 5 ? 78 : i % 5 ? 58 : 66}" stroke="${INK}" stroke-width="${i === 5 ? 5 : 2.5}"/>`).join('');
  const flag = (at, label, c, up) => `<path d="M${x(at)} 46l-9 ${up ? -14 : 14}h18z" fill="${c}"/><text x="${x(at)}" y="${up ? 25 : 78}" text-anchor="${side(x(at))}" fill="${c}">${label}</text>`;
  const below = [mark && [mark[0] * 100, mark[1], '#6a5a4a'], friend !== undefined && [friend, `友だち ${(friend / 100).toFixed(2)}`, '#1f55b5']].filter(Boolean);
  return `<svg class="rule" viewBox="0 0 480 ${below.length ? 116 : 96}" aria-hidden="true"><path d="M20 46H460" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${ticks}<text x="240" y="94" text-anchor="middle" fill="${INK}" style="font-size:15px">10秒</text><text x="20" y="94" fill="${INK}">5秒</text><text x="460" y="94" text-anchor="end" fill="${INK}">15秒</text><path d="M${x(GOAL)} 46H${x(time)}" stroke="#c93320" stroke-width="9"/>${flag(time, me, '#c93320', true)}${below.map(([at, label, c], i) => {
    const px = x(at);
    const far = Math.abs(px - 240) > 62;
    const both = below.length > 1 && Math.abs(x(below[0][0]) - x(below[1][0])) < 120;
    const y = (far ? 80 : 113) + (i && both && far ? 18 : 0);
    const shift = !far && both ? (i ? 1 : -1) * 70 : 0;
    return `<path d="M${px} 48l-8 13h16z" fill="${c}"/><text x="${px + shift}" y="${y}" text-anchor="${side(px)}" fill="${c}">${label}</text>`;
  }).join('')}</svg>`;
}
/** 自分で書いた言葉を、時計を見ながら言う */
function perform(person) {
  PEOPLE.tomo = person;
  [ids, times, n] = [['tomo'], [], 0];
  meet();
  $('push').hidden = true;
}
function talking() {
  mode = 'talk';
  from = performance.now();
  mouthTill = 0;
  $('intro').textContent = '';
  sfx.start();
  loop();
}
const hushed = () => {
  mode = 'end';
  cancelAnimationFrame(frame);
};
function forward() {
  if (performance.now() - shownAt < 450) return; // 押した勢いで、とばさない
  if (who() === 'minna') return meet();
  if (n === 5) return end();
  n += 1;
  meet();
}

/* ---- おわり ---- */
const small = (id) => `<svg viewBox="70 60 260 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="background:${SKIN[id]}">${still(id, 0.7, id === 'densha' ? train() : [])}</svg>`;
function openCard(html) {
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelector('button')?.focus({ preventScroll: true });
}
function end() {
  mode = 'end';
  const total = sum(times);
  const worst = weakest(times);
  const first = kept.best === null;
  const better = !first && total < kept.best;
  const was = kept.best;
  kept = add(kept, ids, times);
  save(KEY, kept);
  save(`arcade:record:${SLUG}`, { label: `6回で ${show(kept.best)}秒ずれ`, updatedAt: Date.now() });
  const drift = pull(times);
  const theirs = versus ? sum(versus.times) : 0;
  const head = versus
    ? `<h2 id="cardTitle">${total < theirs ? 'あなたの勝ち' : total > theirs ? '友だちの勝ち' : '引き分け'}</h2><p class="versus"><span>あなた<b>${show(total)}</b></span><span>秒</span><span>友だち<b>${show(theirs)}</b></span></p>`
    : `<h2 id="cardTitle">${rank(total)}</h2><p class="total">6回ぜんぶで<b>${show(total)}</b>秒のずれ</p>`;
  const why = Math.abs(drift) < 20 ? 'じゃまがあっても、数える速さは変わりませんでした。' : `じゃまが入ると、しずかなときより平均${show(drift)}秒<br />${drift < 0 ? 'はやく' : 'おそく'}なりました。`;
  const turn2 = !versus && gawa.progress().done === 0; // まだ、じゃまする側をしていない人
  openCard(`${head}<div class="rows">${ids.map((id, i) => `<div class="row${i === worst ? ' is-worst' : ''}">${small(id)}<span>${PEOPLE[id].name}${i === worst ? '<small>いちばん、つられた相手</small>' : versus ? `<small>友だち ${(versus.times[i] / 100).toFixed(2)}</small>` : ''}</span><em><b>${(times[i] / 100).toFixed(2)}</b><small>${say(times[i])}</small></em></div>`).join('')}</div>
<p class="word-end">${why}${better ? `<br />いままでの${show(was)}秒より、よくなりました。` : ''}${kept.games === 1 && !versus ? '<br />次は、ちがう5人が来ます。' : !versus && !LATER.every((id) => kept.met[id]) ? '<br />次は、新しい人が2人来ます。' : kept.games > 1 && kept.all === null && metAll(kept) ? '<br />はじめの画面に「10人いっぺんに」が出ました。' : ''}</p>
<div class="acts">${turn2 ? '<button class="btn main" data-do="gawa">つぎは、じゃまする番</button>' : ''}<button class="btn${turn2 ? '' : ' main'}" data-do="send">${versus ? 'この結果を送りかえす' : '同じ6回で、友だちに挑む'}</button><button class="btn" data-do="again">もう1回</button>${turn2 ? '' : '<button class="btn" data-do="gawa">じゃまする側になる</button>'}<button class="btn" data-do="title">はじめの画面</button></div>`);
  sfx.end();
  void post(total, worst, theirs);
}
async function post(total, worst, theirs) {
  const w = PEOPLE[ids[worst]].name;
  const text = `横から話しかけられながら、頭の中で10秒を数えるゲーム。\n6回数えて、ずれは合わせて${show(total)}秒。${versus ? `友だちは${show(theirs)}秒。` : ''}\nいちばんつられた相手は「${w}」（${(times[worst] / 100).toFixed(2)}秒）`;
  const msg = { type: 'arcade:result', slug: SLUG, text };
  try {
    msg.image = await photo(ids[worst], `${(times[worst] / 100).toFixed(2)}秒`, `6回で ${show(total)}秒ずれ`);
  } catch {
    /* 絵なしで送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
/** 1280×800。いちばんつられた相手の口と、そのときの秒 */
async function photo(id, large, small) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="-120 0 640 400"><rect x="-700" y="-400" width="1900" height="1500" fill="${SKIN[id]}"/>${still(id, 1, id === 'densha' ? train() : [])}</svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  await Promise.all([document.fonts.load('800 100px Koe', '10秒'), document.fonts.load('800 100px KoeGawa', small)]);
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = SKIN[id];
  g.fillRect(0, 0, 1280, 800);
  g.drawImage(img, 0, 0);
  const write = (s, x, y, z, align = 'left') => {
    g.font = `800 ${z}px Koe, KoeGawa, serif`;
    g.textAlign = align;
    g.lineJoin = 'round';
    g.lineWidth = z * 0.2;
    g.strokeStyle = INK;
    g.strokeText(s, x, y);
    g.fillStyle = '#fff6e2';
    g.fillText(s, x, y);
  };
  write(large, 640, 250, 220, 'center');
  write(small, 1236, 756, 62, 'right');
  return c.toDataURL('image/jpeg', 0.86);
}
function send() {
  const url = new URL(`../../games/${SLUG}/`, location.href).href.replace(/[?#].*$/, '') + toHash(ids, times);
  const total = show(sum(times));
  const text = versus ? `数えました。わたしは${total}秒のずれ。` : `10秒を6回数えて、ずれは合わせて${total}秒でした。あなたは？`;
  openCard(`<h2 id="cardTitle">友だちに挑む</h2><p class="total">あなたのずれは<b>${total}</b>秒</p><p class="word-end" id="sendSay">リンクを開くと、同じ人たちが同じ順で来ます。1回ごとに、あなたが押した所も見えます。</p><input id="url" readonly aria-label="送るリンク" /><div class="acts"><button class="btn main" id="sendIt">リンクを送る</button><button class="btn" data-do="again">もう1回</button><button class="btn" data-do="title">はじめの画面</button></div>`);
  $('url').value = url;
  $('sendIt').focus({ preventScroll: true });
  $('sendIt').addEventListener('click', async () => {
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('sendSay').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
    } catch (err) {
      if (err?.name === 'AbortError') return;
      $('url').focus();
      $('url').select();
      $('sendSay').textContent = '上のリンクをコピーして、送ってください。';
    }
  });
}
function list() {
  openCard(`<h2 id="cardTitle">つられた記録</h2><div class="rows">${ALL.map((id) => {
    const m = kept.met[id];
    if (!m) return `<div class="row"><svg viewBox="0 0 44 40" style="background:#d9ccb0" aria-hidden="true"></svg><span>まだ会っていない人</span><em></em></div>`;
    const mean = Math.round(m[1] / m[0]);
    return `<div class="row">${small(id)}<span>${PEOPLE[id].name}<small>${m[0]}回　いちばん近くて ${show(m[2])}秒</small></span><em><small>いつもは</small>${mean === 0 ? 'ぴったり' : `<b>${show(mean)}</b> ${mean < 0 ? 'はやい' : 'おそい'}`}</em></div>`;
  }).join('')}</div><div class="acts"><button class="btn main" data-do="title">とじる</button></div>`);
}
function title() {
  mode = 'off';
  gawa.close();
  jibun.hide();
  cancelAnimationFrame(frame);
  app.dataset.screen = 'title';
  $('over').hidden = true;
  $('goName').textContent = rival || came ? '受けて立つ' : '数えはじめる';
  $('goNote').textContent = came ? '1回だけ、10秒' : rival ? '同じ6回で勝負' : kept.best === null ? '6回、2分くらい' : `いままで ${show(kept.best)}秒`;
  $('goOwn').hidden = !rival && !came;
  $('goAll').hidden = !!rival || !!came || !metAll(kept);
  $('allNote').textContent = kept.all === null ? '1回だけ、10秒' : `ずれ ${show(kept.all)}秒`;
  $('goList').hidden = !kept.games;
  const { done, all } = gawa.progress();
  $('goPair').hidden = !!rival || !!came;
  $('jibunNote').textContent = jibun.note();
  $('gawaNote').textContent = done ? `${done}/${all}` : '9組';
  if (came) $('lead').textContent = jibun.LEAD.came;
  if (rival) $('lead').textContent = `友だちは10秒を6回数えて、ずれは合わせて${show(sum(rival.times))}秒。横から話しかけられても、あなたのほうが近いですか。`;
}
function start(against = null) {
  ready();
  versus = against;
  ids = against ? against.ids : lineup(kept.games, Math.random, kept.met);
  times = [];
  n = 0;
  meet();
}

/* ---- 操作。押した時刻は、指がふれた瞬間でとる ---- */
function press(at) {
  if (mode === 'ready') return begin();
  if (mode !== 'count' || performance.now() - from < 700) return; // 2度押しは数えない
  if (cat.on || !$('answers').hidden) return;
  stop(at);
}
let byPointer = 0;
$('push').addEventListener('pointerdown', (e) => {
  if (e.button) return;
  byPointer = performance.now();
  press(performance.now());
});
// 読み上げソフトや補助の道具は click だけを送る
$('push').addEventListener('click', () => {
  if (performance.now() - byPointer > 1200) press(performance.now());
});
$('cat').addEventListener('pointerdown', (e) => {
  byPointer = performance.now();
  e.preventDefault();
  pet();
});
$('cat').addEventListener('click', () => {
  if (performance.now() - byPointer > 1200) pet();
});
$('answers').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) answer(b);
});
$('go').addEventListener('click', () => (came ? jibun.listen(came) : start(rival)));
$('goAll').addEventListener('click', () => {
  ready();
  versus = null;
  [ids, times, n] = [['minna'], [], 0];
  meet();
});
gawa.setup({ photo, leave: title });
$('goGawa').addEventListener('click', gawa.open);
$('goOwn').addEventListener('click', () => {
  came = null;
  start();
});
jibun.setup({ openCard, perform, talking, hushed, utter, small, ruler, leave: title });
$('goJibun').addEventListener('click', () => (ready(), jibun.open()));
$('goList').addEventListener('click', list);
$('home').addEventListener('click', title);
$('over').addEventListener('click', (e) => {
  const what = e.target.closest('button')?.dataset.do;
  if (what === 'send') send();
  else if (what === 'again') start(versus);
  else if (what === 'gawa') gawa.open();
  else if (what === 'title') title();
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
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target.matches?.('input') && e.key !== 'Escape')) return;
  if (e.key === 'Escape') return void (app.dataset.screen !== 'title' || !$('over').hidden ? title() : 0);
  if (e.key === 'm' || e.key === 'M') return setSound(!sound.on);
  if (app.dataset.screen === 'gawa') return gawa.key(e);
  if (app.dataset.screen !== 'play' || !$('over').hidden) return;
  if (who() === 'tomo' && jibun.key(e)) return;
  const many = [...$('answers').children];
  if (!$('answers').hidden) {
    const b = many.find((x) => x.dataset.a === e.key);
    if (b) return answer(b);
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) {
      e.preventDefault();
      many[(many.indexOf(document.activeElement) + step + many.length) % many.length].focus();
    }
    return;
  }
  if (e.key !== ' ' && e.key !== 'Enter') return;
  if (document.activeElement?.classList.contains('icon') || mode === 'shown') return;
  e.preventDefault();
  if (e.repeat) return;
  if (cat.on) pet();
  else press(performance.now());
});
// 数えているあいだに画面をはなれたら、その1回はやりなおし
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'talk') return void jibun.again();
  if (document.hidden && mode === 'count') {
    cancelAnimationFrame(frame);
    meet();
    $('intro').textContent = '画面をはなれたので、もう1回。';
  }
});
setSound(load(SOUND) !== false);
let hash = location.hash;
try {
  if (!hash.startsWith(HASH)) hash = parent.location.hash;
} catch {
  /* ひとりで開いている */
}
rival = fromHash(hash);
const letter = jibun.read(hash);
if (letter && letter.time === null) came = letter;
title();
if (letter && letter.time !== null) jibun.back(letter);
else if (!letter && hash.startsWith(jibun.HASH)) $('lead').textContent = jibun.LEAD.broken;
