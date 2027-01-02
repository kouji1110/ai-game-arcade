/* みんなにいい顔: 画面と進み方。決まりは logic.js、公約は topics.js */
import { STAGES, after, board, comes, doubles, fresh, need, rival, spread, vote, votes } from './logic.js';
import { SCHOOLS } from './schools.js';
import { FIRST, HER, HIMURO, NAMES, SAY, TOPICS } from './topics.js';
import { face } from './face.js';
import { himuro } from './himuro.js';
import { picture } from './pictures.js';
import { hush, sfx, sound } from './sound.js';

const SLUG = 'iikao';
const $ = (id) => document.getElementById(id);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${SLUG}:${k}`)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(`${SLUG}:${k}`, JSON.stringify(v)); } catch { /* 覚えられなくても遊べる */ } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = (list, n = Math.random()) => list[Math.floor(n * list.length)];

const met = Object(read('met', {}));
let wins = Number(read('wins', 0)) || 0, straight = Number(read('straight', 0)) || 0;
/** run: 立候補してから当選まで。made: 区切りごとの約束 */
let run = null, at = 0, stage, b, st, topics, sel = null, aim = -1, news = '', busy = false, token = 0, nextKept = () => {}, hurry = false;
const wait = (ms) => new Promise((ok) => setTimeout(ok, calm ? Math.min(ms, 120) : ms));
/** 新聞部とおしゃべりは、名前ではなく係で呼ぶ */
const who = (i) => (b.role[i] === 'press' ? '新聞部' : b.role[i] === 'chat' ? 'おしゃべり' : NAMES[i]);
const words = (k, side) => `${topics[k].what}${side > 0 ? topics[k].a : topics[k].b}`;

/** とちゅうでやめた立候補。はじめの画面から、同じ選挙のはじめにもどれる */
function kept() {
  const r = read('run', null), fits = (i, list) => Number.isInteger(i) && i >= 0 && i < list.length;
  return r && fits(r.at, STAGES) && r.at > 0 && r.order?.length >= FIRST.length && r.order.every((i) => fits(i, TOPICS)) && r.seeds?.length === STAGES.length && r.seeds.every(Number.isInteger) && Array.isArray(r.made) ? r : null;
}
function begin() {
  const was = kept();
  if (was) { ({ at, ...run } = was); return open(); }
  const first = !wins;
  const order = first ? FIRST : TOPICS.map((_, i) => [(met[i] ?? 0) + Math.random(), i]).sort((p, q) => p[0] - q[0]).map((x) => x[1]); // まだ見ていない公約から
  run = { order, seeds: SCHOOLS.map((list) => (first ? list[0] : pick(list))), made: [], tries: 0 };
  // 2校めからは、手ならしのクラスをとばす
  at = first ? 0 : 1;
  open();
}
function open() {
  token++;
  stage = STAGES[at];
  b = board(stage, run.seeds[at]);
  st = fresh(b);
  const skip = STAGES.slice(0, at).reduce((n, s) => n + s.kinds, 0);
  topics = run.order.slice(skip, skip + stage.kinds).map((i) => TOPICS[i]);
  sel = null;
  aim = -1;
  news = [!wins ? '公約を1つえらぶ' : '', 'おしゃべりは、気にしていなくても友だちに伝える', '新聞部が聞くと、全員に知れわたる'][at];
  busy = false;
  $('app').dataset.screen = 'play';
  $('tally').hidden = true;
  $('name').textContent = stage.name;
  $('room').style.setProperty('--n', b.n);
  $('ties').setAttribute('viewBox', `0 0 ${b.n * 100} ${b.n * 100}`);
  $('cards').innerHTML = topics.map((t, k) => `<div role="group" aria-label="${t.what}"><p>${t.what}</p><button data-k="${k}" data-side="1" aria-pressed="false">${t.a}</button><button data-k="${k}" data-side="-1" aria-pressed="false">${t.b}</button></div>`).join('');
  $('kids').innerHTML = b.mind.map((_, i) => `<button class="kid" data-i="${i}"></button>`).join('');
  $('kids').dataset.n = b.n;
  $('bubble').hidden = $('rival').hidden = true;
  paint();
  // はじめて会うとき、氷室さんが自分のすることを言う
  if (stage.rival && !run.met) { run.met = true; busy = true; paint(); void her('calm', HER.hello, `あなたが${stage.rival}人に話したあとから、1回だけ。いちばん困る人に話します。`).then(() => { busy = false; paint(); }); }
}
/** 氷室さんが下から出てくる。押すと引っこむ */
function her(mood, say, did) {
  $('herFace').innerHTML = himuro(mood);
  $('herSay').textContent = `「${say}」`;
  $('herDid').textContent = did;
  $('herNext').hidden = !did;
  $('rival').hidden = false;
  if (!did) return;
  const mine = token;
  $('herNext').focus({ preventScroll: true });
  return new Promise((ok) => { $('herNext').onclick = () => { if (mine !== token) return; $('rival').hidden = true; sfx.pick(); ok(); }; });
}
const likes = (i) => (sel ? b.mind[i][sel.k] * sel.side : 0);
const MOOD = { 1: 'like', 0: 'none', '-1': 'hate' };
/** 話したら、票がどう動くか。氷室さんの番の前なら、そのあとのことも */
function change(next) {
  let up = 0, down = 0;
  for (let i = 0; i < b.size; i++) { const p = vote(b, st, i) > 0, q = vote(b, next.said, i) > 0; if (q && !p) up++; if (p && !q) down++; }
  const own = up || down ? [up && `${up}票ふえる`, down && `${down}票へる`].filter(Boolean).join('、') : '票は動かない';
  return !comes({ ...st, told: [...st.told, 0] }, stage) ? own : `${next.mine}票。氷室さんのあと${next.rival ? '' : 'も'}${next.votes}票`;
}
function score() {
  const now = votes(b, st);
  $('score').innerHTML = `<b>${now}</b>票<small>当選まで${Math.max(0, need(b) - now)}票</small>`;
}
function paint() {
  // えらんだ人に話したら、どこまで届くか
  const steps = sel && aim >= 0 ? spread(b, aim, sel.k).flat() : [], reach = new Map(steps);
  const next = reach.size ? after(b, st, stage, { from: aim, k: sel.k, side: sel.side }) : null;
  const now = votes(b, st), goal = need(b), left = stage.talks - st.told.length;
  $('ties').innerHTML = b.edges.map(([p, q]) => {
    const on = reach.get(p) === q || reach.get(q) === p;
    const [x, y] = [(i) => (i % b.n) * 100 + 50, (i) => Math.floor(i / b.n) * 100 + 50];
    return `<path d="M${x(p)} ${y(p)}L${x(q)} ${y(q)}" class="${on ? 'on' : ''}"/>`;
  }).join('');
  for (const el of $('kids').children) {
    const i = Number(el.dataset.i), v = vote(b, st, i), like = likes(i), role = b.role[i];
    el.dataset.vote = st.liar[i] ? 'liar' : v;
    el.classList.toggle('reach', reach.has(i));
    el.classList.toggle('aim', i === aim);
    el.classList.toggle('cold', !!sel && ((!like && !(st.heard[i][sel.k] & (sel.side > 0 ? 2 : 1))) || !!(st.heard[i][sel.k] & (sel.side > 0 ? 1 : 2))) && !role);
    // もう反対の向きを聞いている人。この公約が届くと、うそつきになる
    const risk = sel && !st.liar[i] && st.heard[i][sel.k] & (sel.side > 0 ? 2 : 1);
    // もう同じ向きを聞いている人には、2度めは効かない
    const old = sel && st.heard[i][sel.k] & (sel.side > 0 ? 1 : 2);
    const mark = old ? '' : risk ? '<i class="ask"><svg viewBox="0 0 20 20"><path d="M10 5v6M10 14.5v.1"/></svg></i>' : sel && like ? `<i class="${like > 0 ? 'yes' : 'no'}">${like > 0 ? '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5.5"/></svg>' : '<svg viewBox="0 0 20 20"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>'}</i>` : '';
    el.innerHTML = face(i, st.liar[i] ? 'liar' : MOOD[v], role) + mark + (next?.rival?.from === i ? `<u>${himuro()}</u>` : '') + `<em class="${role && 'role'}">${role === 'press' ? '新聞部' : role === 'chat' ? 'おしゃべり' : NAMES[i]}</em>`;
    el.setAttribute('aria-label', `${NAMES[i]}、${Math.floor(i / b.n) + 1}列め${(i % b.n) + 1}人め${role === 'press' ? '、新聞部' : role === 'chat' ? '、おしゃべり' : ''}。${st.liar[i] ? 'うそつきだと思っている' : v > 0 ? 'あなたに入れる' : v < 0 ? 'いやだと思っている' : 'まだ決めていない'}${sel ? `。この公約は${like > 0 ? 'いい' : like < 0 ? 'いや' : '気にしない'}` : ''}`);
  }
  for (const c of $('cards').querySelectorAll('button')) {
    const [k, side] = [Number(c.dataset.k), Number(c.dataset.side)];
    c.setAttribute('aria-pressed', String(sel?.k === k && sel.side === side));
    c.classList.toggle('told', st.told.some((t) => t.k === k && t.side === side));
  }
  score();
  $('mine').style.width = `${(now / b.size) * 100}%`;
  $('line').style.left = `${(goal / b.size) * 100}%`;
  $('left').innerHTML = `話せるのは<b>あと${left}人</b>`;
  $('tellIt').hidden = busy || !reach.size;
  if (reach.size) $('tellIt').innerHTML = `${who(aim)}に話す<small>${change(next)}</small>`;
  // えらんだ人が、わけを言う
  const angry = sel ? [...reach.keys()].filter((i) => !st.liar[i] && st.heard[i][sel.k] & (sel.side > 0 ? 2 : 1)).length : 0;
  const own = aim >= 0 && sel ? b.mind[aim][sel.k] : 0;
  $('name').innerHTML = aim < 0 || !sel ? stage.name : angry ? `${angry}人に「さっきと逆」とばれる` : `<b>${who(aim)}</b>${st.liar[aim] ? 'もう、あなたの話は聞かない' : own ? topics[sel.k].why[own > 0 ? 0 : 1][aim % 2] : 'それは、どっちでもいい'}`;
  $('name').classList.toggle('voice', aim >= 0 && !!sel);
  const ready = !busy && !sel && now >= goal && left > 0;
  $('voteNow').hidden = !ready;
  $('voteNow').textContent = `${now}票で投票へ`;
  $('guide').hidden = (!busy && !!reach.size) || ready;
  $('guide').innerHTML = busy ? '' : !sel ? `${news || '公約を1つえらぶ'}${st.told.length ? '<button data-redo>やりなおす</button>' : ''}` : `だれに話す？<span><i class="dot yes"></i>いい</span><span><i class="dot no"></i>いや</span>${$('kids').querySelector('.ask') ? '<span><i class="dot ask"></i>伝わると怒る</span>' : ''}`;
}
function bubble(i, text, hot) {
  const el = $('bubble');
  el.textContent = text;
  el.hidden = false;
  el.classList.toggle('hot', !!hot);
  const x = ((i % b.n) + 0.5) / b.n, y = Math.floor(i / b.n) / b.n;
  el.style.left = `${Math.min(74, Math.max(26, x * 100))}%`;
  el.style.top = `${y * 100}%`;
}
/** 1人から、友だちへ伝わっていくところを見せる。start: 伝わる前の票。もうちがう画面なら false */
async function pass(i, k, side, start) {
  const mine = token;
  for (const [n, step] of spread(b, i, k).entries()) {
    let loud = null;
    for (const [j, from] of step) {
      const was = st.liar[j];
      st.heard[j][k] |= side > 0 ? 1 : 2;
      if (st.heard[j][k] === 3) st.liar[j] = true;
      const m = b.mind[j][k] * side, mood = st.liar[j] ? 'liar' : MOOD[m];
      const weight = st.liar[j] && !was ? 5 : b.role[j] === 'press' ? 4 : b.role[j] === 'chat' ? 3 : m ? 2 : n ? 0 : 1;
      if (!loud || weight > loud[0]) loud = [weight, j, weight === 5 ? 'liar' : weight === 4 ? 'press' : weight === 3 ? 'chat' : mood];
      const el = $('kids').children[j];
      const v = vote(b, st, j), gain = (v > 0) - (start[j] > 0);
      el.dataset.vote = st.liar[j] ? 'liar' : v;
      if (gain) el.insertAdjacentHTML('beforeend', `<b class="${gain > 0 ? 'plus' : 'minus'}">${gain > 0 ? '+1' : '-1'}</b>`);
      el.querySelector('svg').outerHTML = face(j, st.liar[j] ? 'liar' : m ? MOOD[m] : MOOD[vote(b, st, j)], b.role[j]);
      if (from >= 0 && !calm) {
        const dx = (from % b.n) - (j % b.n), dy = Math.floor(from / b.n) - Math.floor(j / b.n);
        el.animate([{ transform: `translate(${dx * 16}%, ${dy * 16}%)` }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
      }
    }
    score();
    if (loud[0]) bubble(loud[1], `${who(loud[1])}「${pick(SAY[loud[2]]).replace(/。$/, '')}」`, loud[2] === 'liar');
    if (loud[2] === 'liar') sfx.liar(); else if (loud[2] === 'press') sfx.press(); else sfx.hop(n, loud[2]);
    await wait(loud[0] >= 3 ? 620 : loud[0] ? 380 : 160);
    if (mine !== token) return false;
  }
  await wait(350);
  if (mine !== token) return false;
  $('bubble').hidden = true;
  return true;
}
const ballots = () => b.mind.map((_, j) => vote(b, st, j));
async function talk(i) {
  if (busy || !sel || st.told.length >= stage.talks) return;
  busy = true;
  aim = -1;
  paint();
  const mine = token, { k, side } = sel, start = ballots();
  $('guide').textContent = `「${words(k, side)}」`;
  if (!(await pass(i, k, side, start))) return;
  st.told.push({ from: i, k, side });
  const now = ballots(), up = now.filter((v, j) => v > 0 && start[j] <= 0).length, down = now.filter((v, j) => v <= 0 && start[j] > 0).length;
  news = `${up && down ? `${up}票ふえ、${down}票へった` : up ? `${up}票ふえた` : down ? `${down}票へった` : '票はふえなかった'}。つぎは？`;
  sel = null;
  if (comes(st, stage)) {
    paint();
    await turn(now);
    if (mine !== token) return;
  }
  busy = false;
  const done = st.told.length >= stage.talks;
  paint();
  $('live').textContent = `いま${votes(b, st)}票。`;
  if (done) { busy = true; $('guide').textContent = `${news.split('。')[0]}。投票日です`; await wait(1100); if (mine === token) count(); }
}
/** 氷室さんの番。あなたの約束を、そのまま伝える */
async function turn(start) {
  const r = rival(b, st), mine = token;
  if (!r) return her('none', HER.none, st.told.length < stage.talks - 1 ? '困る人がいません。つぎの1人のあとに、また来ます。' : '困る人がいません。もう来ません。');
  st.spoken = true;
  her('tell', `${who(r.from)}さん。あの人、${words(r.k, r.side)}そうですよ。`);
  $('kids').children[r.from].insertAdjacentHTML('beforeend', `<u>${himuro()}</u>`);
  await new Promise((ok) => setTimeout(ok, 1500)); // 読むあいだ。動きをへらす設定でも待つ
  if (mine !== token || !(await pass(r.from, r.k, r.side, start))) return;
  news = `あと${stage.talks - st.told.length}人。つぎは？`;
  await her('calm', `${who(r.from)}さん。あの人、${words(r.k, r.side)}そうですよ。`, `${votes(b, st) - start.filter((v) => v > 0).length}票`.replace('-', '') + 'へりました。');
}

/* 開票。「正」の字を1画ずつ */
const SEI = ['M6 8H54', 'M30 8V54', 'M30 30H50', 'M15 28V54', 'M3 54H57'];
const marks = (n) => Array.from({ length: n }, (_, i) => `<path d="${SEI[i % 5]}" transform="translate(${Math.floor(i / 5) % 2 * 76 + 8} ${Math.floor(i / 10) * 62}) scale(.9)"/>`).join('');
function reason(i) {
  const name = `<b>${who(i)}</b>`;
  if (st.liar[i]) return `${name}両方言ってたので、氷室さん`;
  const v = vote(b, st, i), k = b.mind[i].findIndex((m, j) => st.heard[i][j] && m * (st.heard[i][j] === 1 ? 1 : -1) === v);
  if (!v) return name + pick(['なんとなく、氷室さん', '何も聞いてないので、氷室さん', '迷ったので、氷室さん']);
  return `${name}「${words(k, st.heard[i][k] === 1 ? 1 : -1)}」${v > 0 ? 'で1票' : 'がいやで、氷室さん'}`;
}
async function count() {
  const mine = ++token, all = [...Array(b.size).keys()].sort(() => 0);
  const me = all.filter((i) => vote(b, st, i) > 0), hi = all.filter((i) => vote(b, st, i) <= 0), win = me.length >= need(b);
  // せるほうから順に開ける。多いほうの残りが、さいごに出る
  const order = [];
  for (let i = 0; i < Math.max(me.length, hi.length); i++) { const [p, q] = win ? [hi, me] : [me, hi]; if (p[i] !== undefined) order.push(p[i]); if (q[i] !== undefined) order.push(q[i]); }
  $('tally').hidden = false;
  $('after').hidden = true;
  $('after').innerHTML = '';
  $('markMe').innerHTML = $('markHi').innerHTML = $('why').textContent = '';
  let m = 0, h = 0;
  hurry = false;
  for (const [n, i] of order.entries()) {
    const yes = vote(b, st, i) > 0;
    await wait(hurry ? 20 : n > order.length - 4 ? 480 : n < 2 ? 420 : 110);
    if (mine !== token) return;
    yes ? m++ : h++;
    $(yes ? 'markMe' : 'markHi').innerHTML = marks(yes ? m : h);
    $('why').innerHTML = reason(i);
    sfx.chalk(yes);
  }
  await wait(hurry ? 300 : 700);
  if (mine !== token) return;
  result(win, m, h);
}
function result(win, m, h) {
  $('why').textContent = '';
  const box = $('after');
  box.hidden = false;
  $('live').textContent = `あなた${m}票、氷室さん${h}票。${win ? '当選' : '落選'}`;
  if (!win) {
    sfx.lose();
    run.tries++;
    box.innerHTML = `<h2>落選</h2><p>あと${need(b) - m}票でした。</p><button class="btn main" data-do="again">この選挙をやりなおす</button>`;
  } else {
    sfx.win();
    run.made[at] = st.told.map((t) => ({ ...t, topic: run.order[STAGES.slice(0, at).reduce((n, s) => n + s.kinds, 0) + t.k] }));
    if (at < STAGES.length - 1) box.innerHTML = `<h2>${m}票で当選</h2><div class="her">${himuro()}</div><p>氷室さん「${HIMURO[wins % HIMURO.length][at]}」</p><button class="btn main" data-do="next">つぎは、${STAGES[at + 1].name}</button>`;
    else return office(m);
  }
  box.querySelector('button').focus({ preventScroll: true });
}
/** 当選したあと。約束が、ぜんぶ本当になる */
function office(m) {
  const made = run.made.flat(), seen = [...new Set(made.map((t) => t.topic))];
  const list = seen.map((i) => {
    const sides = new Set(made.filter((t) => t.topic === i).map((t) => t.side)), two = sides.size === 2, t = TOPICS[i];
    return { i, two, name: two ? `${t.what}${t.a} ＋ ${t.b}` : `${t.what}${sides.has(1) ? t.a : t.b}`, did: two ? t.both : t.did[sides.has(1) ? 0 : 1] };
  }).sort((p, q) => q.two - p.two);
  const tongue = list.filter((x) => x.two).length, clean = !doubles(st.told);
  wins++;
  keep('wins', wins);
  keep('run', null);
  if (clean) { straight++; keep('straight', straight); }
  try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `生徒会長に${wins}回当選${straight ? `、正直に${straight}回` : ''}`, updatedAt: Date.now() })); } catch { /* なし */ }
  for (const i of seen) met[i] = (met[i] ?? 0) + 1;
  keep('met', met);
  const best = list[0];
  // ひとつずつ。両方に約束したものは、さいごに
  const turn = [...list].reverse(), box = $('after');
  let n = 0;
  const card = () => {
    const x = turn[n];
    box.innerHTML = n < turn.length
      ? `<p>${n ? '' : `${m}票で、生徒会長に当選。約束は全部守りました<br>`}約束 ${n + 1}/${turn.length}</p><div class="kept ${x.two ? 'two' : ''}">${x.two ? picture(x.i) : ''}<small>${x.name}</small>${x.did}</div><button class="btn main" data-do="kept">${n < turn.length - 1 ? 'つぎの約束' : 'おわりに'}</button>`
      : `<h2>生徒会長に当選</h2><div class="her">${himuro(clean || !st.spoken ? 'none' : 'calm')}</div><p>${tongue ? `両方にいい顔をした約束は${tongue}つ。` : 'どちらか片方にしか、いい顔をしていません。'}</p><p>${clean ? '氷室さん「……つぎは、あなたに入れます。」' : `氷室さん「${!st.spoken ? 'あなたのことは、何も言えませんでした。' : '全部、聞こえてましたよ。'}」<br>全校選挙は、両方にいい顔をしなくても勝てます。`}</p><button class="btn main" data-do="new">ほかの学校で立候補</button>`;
    box.querySelector('button').focus({ preventScroll: true });
  };
  nextKept = () => { n++; sfx.pick(); card(); };
  $('tally').classList.add('office');
  card();
  const text = `生徒会長に当選（${m}票）。約束は全部守りました。\n「${best.name}」\n→ ${best.did}`;
  void photo(best).then((image) => { if (parent !== window) parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin); }).catch(() => { /* なし */ });
  note();
}
async function photo(best) {
  try {
    const art = best.two && new Image();
    if (art) { art.src = `data:image/svg+xml,${encodeURIComponent(picture(best.i))}`; await art.decode().catch(() => { /* 字だけで送る */ }); }
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 }), g = c.getContext('2d');
    g.fillStyle = '#24594a';
    g.fillRect(0, 0, 1280, 800);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.font = '800 60px sans-serif';
    if (art?.naturalWidth) g.drawImage(art, 352, 24, 576, 360);
    else g.fillText('約束は全部守りました', 640, 150);
    const row = (text, y, size, colour) => {
      g.fillStyle = colour;
      g.font = `800 ${size}px sans-serif`;
      const cut = []; let line = '';
      for (const ch of text) { if (g.measureText(line + ch).width > 1080 && !'。、」'.includes(ch)) { cut.push(line); line = ''; } line += ch; }
      cut.push(line);
      cut.forEach((l, i) => g.fillText(l, 640, y + i * size * 1.35));
      return y + cut.length * size * 1.35;
    };
    if (art?.naturalWidth) row(best.did, row(best.name, 454, 38, '#ffd23f') + 34, 56, '#fff');
    else row(best.did, row(best.name, 290, 46, '#ffd23f') + 70, 62, '#fff');
    return c.toDataURL('image/jpeg', 0.86);
  } catch { return undefined; }
}
function home() {
  token++;
  run = null;
  $('app').dataset.screen = 'title';
  $('tally').classList.remove('office');
  note();
  $('go').focus({ preventScroll: true });
}
const note = () => { $('goNote').textContent = kept() ? `${STAGES[kept().at].name}から` : wins ? `当選${wins}回` : '約5分'; };

$('cards').addEventListener('click', (e) => {
  const c = e.target.closest('button');
  if (!c || busy) return;
  const k = Number(c.dataset.k), side = Number(c.dataset.side);
  sel = sel?.k === k && sel.side === side ? null : { k, side };
  if (!sel) aim = -1;
  sfx.pick();
  paint();
});
$('kids').addEventListener('click', (e) => {
  const el = e.target.closest('.kid');
  if (!el || busy) return;
  if (!sel) {
    $('name').innerHTML = `<b>${who(Number(el.dataset.i))}</b>で、何をしてくれるの？`;
    $('name').classList.add('voice');
    $('guide').classList.remove('look'); void $('guide').offsetWidth; $('guide').classList.add('look'); return; }
  const i = Number(el.dataset.i);
  if (aim === i) return void talk(i);
  aim = i;
  sfx.pick();
  paint();
});
$('guide').addEventListener('click', (e) => { if (!busy && e.target.closest('[data-redo]')) { sfx.pick(); open(); } });
$('voteNow').onclick = () => { if (!busy) { busy = true; void count(); } };
$('tellIt').onclick = () => aim >= 0 && void talk(aim);
$('tally').addEventListener('pointerdown', () => { hurry = true; }); // 押すと、開票がはやくなる
$('after').addEventListener('click', (e) => {
  const what = e.target.closest('button')?.dataset.do;
  if (!what) return;
  if (what === 'kept') return nextKept();
  $('tally').classList.remove('office');
  if (what === 'next') { at++; keep('run', { ...run, at }); }
  if (what === 'new') return begin();
  open();
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('sheet').hidden) return help(false); if (run) return home(); }
  if (e.key === 'm' || e.key === 'M') toggle();
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -(b?.n ?? 0), ArrowDown: b?.n ?? 0 }[e.key];
  const from = document.activeElement?.closest?.('.kid');
  if (step && from) { const to = $('kids').children[Number(from.dataset.i) + step]; if (to) { e.preventDefault(); to.focus(); } }
});
function toggle() {
  hush(sound.on);
  keep('sound', sound.on);
  tellSound();
}
function tellSound() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
function help(show) {
  $('sheet').hidden = !show;
  if (!show) return $('goHelp').focus();
  $('card').innerHTML = '<h2 id="cardTitle">遊び方</h2><p>公約をえらび、話す相手を1人えらぶ。届く人が、ふちどりで見える。</p><p>○と×の人は友だちに伝える。うすい人は気にしていないので、そこで止まる。</p><p>いいと思う約束が、いやな約束より多い人が1票。同じ公約の両がわを聞いた人は、もう入れない。</p><p>新聞部が聞くと全員に、おしゃべりが聞くと必ず友だちに伝わる。</p><p>全校の選挙では、氷室さんがあなたの約束を1回、いちばん困る人に話す。</p><button class="btn main" id="shut">とじる</button>';
  $('shut').onclick = () => help(false);
  $('shut').focus();
}
$('go').onclick = () => { sfx.wake(); begin(); };
$('home').onclick = home;
$('goHelp').onclick = () => help(true);
$('sheet').onclick = (e) => void (e.target === $('sheet') && help(false));
$('titleSound').onclick = $('sound').onclick = toggle;
if (read('sound', true) === false) hush(true);
tellSound();
note();
