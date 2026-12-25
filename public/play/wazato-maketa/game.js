import { CAUGHT, best, copy, done, find, full, isEyed, legal, open, put, same, settle, solve, theirs, turn, verdict } from './logic.js';
import { DETAIL, DOUBT, GLAD, HABIT, KEPT, RUMOR, SAD, SHORT, STAGES, VISITS, WANT, WHO, make } from './stages.js';
import { SUITS, SUIT_NAMES, face } from './faces.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'wazato-maketa';
const app = $('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const faceOf = (id) => WHO[id].face ?? id;
const nameOf = (q) => `${SUIT_NAMES[q[0]]}の${q[1]}`;
const pick = (a, n) => a[n % a.length];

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
  const d = read(`${SLUG}:kiroku`);
  const won = Array.isArray(d?.won) ? d.won : [];
  return { won: STAGES.map((_, i) => (won[i] === 1 || won[i] === 2 ? won[i] : 0)), run: Number.isFinite(d?.run) ? Math.max(0, Math.floor(d.run)) : 0 };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isFree = (i) => i === 0 || save.won[i] > 0 || save.won[i - 1] > 0;
const nextUp = () => Math.max(0, save.won.findIndex((n) => !n));
const allDone = () => save.won.every(Boolean);
function keep() {
  write(`${SLUG}:kiroku`, save);
  const n = save.won.filter(Boolean).length;
  const label = save.run ? `つづけて${save.run}人に負けた` : `${n}回うまく負けた`;
  if (n || save.run) write(`arcade:record:${SLUG}`, { label, updatedAt: Date.now() });
}

/* ---- いまの勝負 ---- */
let no = 0; // -1 は「つづけて」
let streak = 0;
let rumor = false; // つづけて: 前の人にうたがわれた。次の人は、はじめから1度うたがっている
let stage = null;
let g = null;
let backs = [];
let lost = 0;
let busy = false;
let play = 0; // 勝負の番号。古い勝負の待ち時間を捨てる
let mood = [];
let words = [];
let fresh = []; // いま目のついたカード
let hinted = null;
let warned = false;
let said = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? ms * 0.7 : ms));

function begin(i, again = false) {
  if (i >= 0) {
    if (!again) lost = 0;
    stage = STAGES[i];
  }
  no = i;
  play += 1;
  g = open(stage);
  backs = [];
  busy = false;
  hinted = null;
  fresh = [];
  mood = stage.ids.map(() => 'calm');
  words = stage.ids.map((_, k) => (k ? '' : stage.say));
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('goal').textContent = WANT[stage.want](WHO[stage.ids[0]].name, stage.ids.length > 1);
  tell('');
  $('live').textContent = `${$('goal').textContent}。${WHO[stage.ids[0]].name}「${stage.say}」`;
  draw();
  step(1150);
}
function tell(s) {
  $('say').textContent = s;
  if (s) $('live').textContent = s;
}

/* ---- 絵 ---- */
const small = (q, extra = '') => `<span class="mini ${extra}" data-s="${q[0]}"><b>${q[1]}</b><svg viewBox="0 0 24 24">${SUITS[q[0]]}</svg></span>`;
const EYE = '<svg class="eye" viewBox="0 0 40 26" aria-hidden="true"><path d="M2 13Q20-7 38 13 20 33 2 13Z" fill="#fffdf6" stroke="#2a1a1f" stroke-width="3"/><circle cx="20" cy="13" r="7" fill="#2a1a1f"/><circle cx="22.5" cy="10.5" r="2.3" fill="#fffdf6"/></svg>';
function people() {
  const two = stage.ids.length > 1;
  $('them').className = two ? 'two' : '';
  $('them').innerHTML = stage.ids
    .map((id, k) => {
      const w = WHO[id];
      const lid = k ? 0 : g.doubt;
      return `<div class="who" style="--who:${w.col}">
        ${words[k] ? `<p class="bubble">${words[k]}</p>` : ''}
        <div class="face">${face(faceOf(id), mood[k], lid)}</div>
        <div class="held" aria-label="${w.name}のカード: ${g.hands[k + 1].map(nameOf).join('、') || 'なし'}">${g.hands[k + 1].map((q) => small(q)).join('')}</div>
        <button class="habit" data-who="${id}"><b>${w.name}</b><span>${two ? SHORT[w.habit] : HABIT[w.habit]}</span><u>くわしく</u></button>
      </div>`;
    })
    .join('');
}
function score() {
  const n = stage.hands[0].length;
  $('score').innerHTML =
    Array.from({ length: n }, (_, i) => {
      const w = g.log[i];
      const who = w === undefined ? null : w ? WHO[stage.ids[w - 1]] : { name: 'あなた', col: '#2a1a1f' };
      const last = i === n - 1 && stage.want === 'last';
      return `<li class="${who ? 'on' : ''}${last ? ' last' : ''}" style="--who:${who?.col ?? 'transparent'}" aria-label="${i + 1}回め ${who ? `${who.name}の勝ち` : 'まだ'}">${w === 0 ? '私' : who ? who.name[0] : last ? '終' : ''}</li>`;
    }).join('');
}
function table() {
  const w = full(g) ? best(g.table) : null;
  $('table').innerHTML = g.table.map(([i, q]) => `<div class="laid${i ? '' : ' me'}${w && w[0] === i ? ' top' : ''}${w && w[0] !== i ? ' under' : ''}" style="--who:${i ? WHO[stage.ids[i - 1]].col : '#fff8ea'}">${big(q)}<small>${i ? WHO[stage.ids[i - 1]].name : 'あなた'}</small></div>`).join('');
}
const big = (q) => `<span class="big" data-s="${q[0]}"><b>${q[1]}</b><svg viewBox="0 0 24 24" aria-hidden="true">${SUITS[q[0]]}</svg></span>`;
/** 先に出た人のあとなら、出すとどうなるか。あなたのあとにまだ出す人がいるときは、「いまは」 */
function fate(q) {
  if (!g.table.length) return '';
  const w = best(g.table);
  const wins = q[0] === w[1][0] && q[1] > w[1][1];
  const more = g.table.length + 1 < g.hands.length;
  if (wins) return more ? 'いま一番' : '勝つ';
  return isEyed(g, q) ? (g.doubt ? 'ばれる' : 'あやしい') : '負ける';
}
function mine() {
  const my = !busy && !done(g) && turn(g) === 0 && !full(g);
  const can = my ? legal(g.hands[0], g.table) : [];
  const box = $('mine');
  box.style.setProperty('--n', String(stage.hands[0].length));
  box.classList.toggle('off', !my);
  box.innerHTML = g.hands[0]
    .map((q, i) => {
      const ok = can.some((x) => same(x, q));
      const f = ok ? fate(q) : '';
      const eyed = isEyed(g, q);
      const cls = ['card', eyed ? 'eyed' : '', fresh.some((x) => same(x, q)) ? 'fresh' : '', hinted && same(hinted, q) ? 'hinted' : '', my && !ok ? 'no' : ''].join(' ');
      return `<button class="${cls}" data-i="${i}" ${ok ? '' : 'aria-disabled="true"'} aria-label="${nameOf(q)}${eyed ? '、目がついている' : ''}${f ? `、出すと${f}` : ''}">${eyed ? EYE : ''}${big(q)}<em class="${f === 'ばれる' || f === 'あやしい' ? 'bad' : f === '負ける' ? 'down' : ''}">${f}</em></button>`;
    })
    .join('');
}
function draw() {
  const at = document.activeElement?.dataset?.i;
  people();
  score();
  table();
  mine();
  $('undo').disabled = !backs.length || no < 0;
  $('undo').hidden = $('redo').hidden = no < 0;
  // まだ1枚も出していないうちは、もどす物がない。はじめの案内が、その場所に立つ。
  $('foot').classList.toggle('quiet', !g.log.length);
  $('hint').hidden = no < 0 || lost < 2;
  if (at !== undefined) (document.querySelector(`#mine [data-i="${Math.min(Number(at), g.hands[0].length - 1)}"]`) ?? null)?.focus({ preventScroll: true });
}

/* ---- 進める ---- */
async function step(first = 0) {
  const me = play;
  busy = true;
  if (first && turn(g) !== 0) await wait(first);
  while (me === play) {
    if (full(g)) {
      await wait(420);
      if (me !== play) return;
      await close(me);
      if (me !== play) return;
      if (g.doubt >= CAUGHT || done(g)) {
        await wait(500);
        if (me === play) finish();
        return;
      }
      continue;
    }
    if (turn(g) === 0) break;
    const k = turn(g) - 1;
    if (g.table.length) await wait(420);
    if (me !== play) return;
    put(g, theirs(g));
    mood[k] = 'calm';
    sfx.theirs();
    draw();
  }
  if (me !== play) return;
  busy = false;
  draw();
  guide();
}
/** 1回の終わり: だれが勝って、なにに気づいたか */
async function close(me) {
  const laid = g.table.find((p) => p[0] === 0)[1];
  const all = [...g.table];
  const r = settle(g);
  g.table = all; // 見せてから、片づける
  said += 1;
  stage.ids.forEach((id, k) => {
    const f = faceOf(id);
    const won = r.who === k + 1;
    // ばあちゃんは、勝つと困る
    const happy = WHO[id].habit === 'lose' ? !won : won;
    mood[k] = happy ? 'glad' : 'sad';
    words[k] = pick(won ? GLAD[f] : SAD[f], said);
  });
  if (stage.ids.length > 1) stage.ids.forEach((_, k) => (words[k] = r.who === k + 1 ? words[k] : ''));
  const boss = faceOf(stage.ids[0]);
  if (r.doubt) {
    mood[0] = 'doubt';
    words[0] = DOUBT[boss][g.doubt >= CAUGHT ? 1 : 0].replace('{q}', nameOf(laid));
    sfx.doubt();
  } else if (r.kept) {
    words[0] = KEPT[boss];
    sfx.kept();
  } else if (r.who === 1) sfx.glad();
  else sfx.sad();
  fresh = r.eyed;
  draw();
  $('live').textContent = `${r.who ? WHO[stage.ids[r.who - 1]].name : 'あなた'}の勝ち。${words[0]}`;
  if (r.eyed.length) {
    setTimeout(() => me === play && sfx.eye(), 260);
    if (!warned) {
      tell(`${r.eyed.map(nameOf).join('と')}に目がついた。勝てたのに、出さなかったから。`);
    }
  }
  await wait(r.doubt ? 1500 : r.eyed.length && !warned ? 1900 : 900);
  if (me !== play) return;
  g.table = [];
  fresh = [];
  if (g.doubt < CAUGHT && !done(g)) mood = mood.map(() => 'calm');
  draw();
}
/** あなたの番の1行 */
function guide() {
  const eyes = g.eyed.length;
  if (eyes && !warned) {
    warned = true;
    return tell('目のついたカードは、あとで出して勝てば平気。負けると、わざとだとばれる。');
  }
  if (no < 0 && rumor && !g.log.length && g.hands[0].length === stage.hands[0].length) return tell('うわさを知っていて、うたがっている。1度でばれる。');
  if (no === 0 && !save.won[0]) {
    if (!g.log.length) {
      tell('同じ絵の、大きい数が勝ち。負けてあげよう。');
      const lose = () => [...document.querySelectorAll('#mine .card:not(.no)')].find((b) => /負ける/.test(b.textContent)) ?? null;
      if (lose()) FirstHand.show({ at: () => (app.dataset.screen === 'play' && !busy ? lose() : null), text: 'これなら負ける', label: () => ({ x: innerWidth / 2, y: $('foot').getBoundingClientRect().top + 22 }) });
      return;
    }
    if (g.lead === 0 && !g.table.length) return tell('勝った人が次に先に出す。好きな絵で始められる。');
  }
  const first = g.table[0]?.[1];
  if (!first) return tell('あなたから。どれでも出せる。');
  if (!g.hands[0].some((q) => q[0] === first[0])) return tell(`${SUIT_NAMES[first[0]]}がないので、どれでも出せる。`);
  tell('');
}
function choose(i) {
  const q = g?.hands[0][i];
  if (!q || busy || turn(g) !== 0 || full(g) || done(g) || !$('end').hidden || !$('sheet').hidden) return;
  if (!legal(g.hands[0], g.table).some((x) => same(x, q))) {
    tell(`${SUIT_NAMES[g.table[0][1][0]]}を持っているあいだは、${SUIT_NAMES[g.table[0][1][0]]}しか出せない。`);
    return;
  }
  FirstHand.hide();
  backs.push({ g: copy(g), words: [...words], mood: [...mood] });
  hinted = null;
  busy = true;
  put(g, q);
  sfx.mine();
  tell('');
  draw();
  step();
}
$('mine').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (b) choose(Number(b.dataset.i));
});
$('them').addEventListener('click', (e) => {
  const id = e.target.closest('[data-who]')?.dataset.who;
  if (!id) return;
  const w = WHO[id];
  const when = ['先に出すとき', '勝てるとき', w.habit === 'lose' ? '負けられないとき' : '勝てないとき', '同じ絵がないとき'];
  sheet(`<h2 id="cardTitle">${w.name}の出しかた</h2><dl>${when.map((t, i) => `<dt>${t}</dt><dd>${DETAIL[w.habit][i]}</dd>`).join('')}</dl><p class="fine">同じ数なら、いつも左のカード。考えて出しかたを変えることは、ありません。</p><button class="btn" data-close>とじる</button>`);
});
function undo() {
  const k = backs.pop();
  if (!k || no < 0) return;
  play += 1;
  g = k.g;
  words = k.words;
  mood = k.mood;
  fresh = [];
  hinted = null;
  busy = false;
  $('end').hidden = true;
  sfx.back();
  draw();
  guide();
}
$('undo').onclick = undo;
$('redo').onclick = () => {
  if (g.log.length > 2) lost += 1;
  begin(no, true);
};
$('hint').onclick = () => {
  if (busy || turn(g) !== 0) return;
  const { way } = solve(g);
  if (!way) return tell('ここからでは、もう間に合わない。「1つもどす」で前へ。');
  hinted = way[0];
  draw();
  tell(`次は${nameOf(way[0])}。`);
};

/* ---- 結果 ---- */
const FAIL = {
  caught: ['わざと負けたでしょ', '目のついたカードは勝てるときに出す。同じ絵がないときに、目のつく前の大きいカードを捨てるのも手。'],
  lost: ['勝ってしまった', '大きいカードで勝つのは少しだけでいい。先に出すときは相手が勝てる絵で。'],
  easy: ['らくに勝たせすぎた', '「手をぬいたな」と言われました。ちょうど1つ差に。'],
  last: ['さいごに勝ってしまった', 'さいごの1枚に弱いカードを残しておく。'],
  early: ['配達に行ってしまった', '4回めまでに3回、勝たせる。はじめの4回は、できるだけ負ける。'],
  sulk: ['2回つづけて勝ってしまった', '部屋に帰ってしまいました。1回勝ったら、次は負ける。'],
  rookie: ['新人が勝ってしまった', '新人は部長より大きいカードなら出す。そこはあなたが止める。'],
};
function finish() {
  const v = verdict(g);
  const ok = v === 'ok' || v === 'perfect';
  const a = WHO[stage.ids[0]];
  const f = faceOf(stage.ids[0]);
  busy = true;
  const lines = $('endLines');
  lines.replaceChildren();
  $('endFace').innerHTML = face(f, ok ? 'glad' : v === 'caught' || v === 'easy' ? 'doubt' : 'sad', v === 'caught' ? 2 : ok ? 0 : g.doubt);
  const talk = (id, s, k) => {
    const p = document.createElement('p');
    const b = document.createElement('b');
    const t = document.createElement('span');
    b.textContent = id === 'me' ? 'あなた' : WHO[id].name;
    b.style.background = id === 'me' ? '#fffdf6' : WHO[id].col;
    t.textContent = s;
    p.append(b, t);
    if (!calm) p.style.animationDelay = `${0.2 + k * 0.75}s`;
    lines.append(p);
  };
  const [me, them] = g.got;
  if (ok) {
    if (no >= 0) {
      save.won[no] = Math.max(save.won[no], v === 'perfect' ? 2 : 1);
      stage.after.forEach(([id, s], k) => talk(id, s, k));
    } else {
      streak += 1;
      rumor = v === 'ok';
      save.run = Math.max(save.run, streak);
      talk(stage.ids[0], pick(GLAD[f], said), 0);
    }
    keep();
    lost = 0;
    $('endTitle').textContent = no === STAGES.length - 1 ? 'ふたりとも負けた' : v === 'perfect' ? 'ばれなかった' : 'あやしまれた';
    $('endNote').textContent = `${a.name} ${them}勝、あなた ${me}勝。${v === 'perfect' ? '1度もうたがわれずに負けた' : '1度うたがわれた（2度めでばれる）'}${no < 0 ? `。つづけて${streak}人${rumor ? '。うわさが次の人へ行く' : ''}` : ''}`;
    $('on').textContent = no < 0 ? '次の人' : no + 1 < STAGES.length ? '次の勝負' : 'つづけて負ける';
    $('again').textContent = no < 0 ? 'やめる' : 'もう一度';
    sfx.win();
  } else {
    lost += 1;
    if (v === 'caught') talk(stage.ids[0], DOUBT[f][1], 0);
    $('endTitle').textContent = v === 'caught' ? 'ばれた' : FAIL[v][0];
    $('endNote').textContent = no < 0 ? `つづけて${streak}人。いちばん多くて${save.run}人` : FAIL[v][1];
    $('on').textContent = no < 0 ? 'はじめの人から' : 'もう一度';
    $('again').textContent = no < 0 ? 'やめる' : '1つもどす';
    sfx.lose();
  }
  $('end').className = ok ? 'ok' : 'bad';
  $('end').hidden = false;
  $('on').disabled = $('again').disabled = true;
  const now = play;
  setTimeout(() => {
    if (now !== play) return;
    $('on').disabled = $('again').disabled = false;
    $('on').focus({ preventScroll: true });
  }, 450);
  $('live').textContent = `${$('endTitle').textContent}。${lines.textContent}${$('endNote').textContent}`;
  try {
    const marks = g.log.map((w) => (w === 1 ? '○' : '●')).join('');
    const head = no < 0 ? `つづけて${streak}人に負けた` : `${no + 1}回め、${a.name}に${ok ? (v === 'perfect' ? 'ばれずに負けた' : '負けた。あやしまれた') : v === 'caught' ? 'わざとだと、ばれた' : 'うまく負けられなかった'}`;
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `わざと負けたでしょ\n${head}\n${marks}（○が${a.name}の勝ち）` }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
function visit() {
  const [ids, want, each] = VISITS[streak < 4 ? streak : Math.floor(Math.random() * VISITS.length)];
  const who = make(ids, want, []).who;
  const hard = Math.min(1, streak / 12);
  const doubt = rumor ? 1 : 0;
  const s = find({ want, each, who, doubt }, Math.floor(Math.random() * 2 ** 31), [0.03, 0.34 - 0.2 * hard]);
  stage = { ...make(ids, want, s.hands), doubt, say: ['もう1回、いい？', 'つぎはわたしの番。', 'こんどは負けないよ。'][streak % 3], after: [] };
  if (faceOf(ids.split(' ')[0]) === 'bucho') stage.say = '次は、わたしですね。';
  if (ids === 'haitatsu') stage.say = 'お正月の配達です。急いで1つ、やりましょう。';
  if (rumor) stage.say = RUMOR[faceOf(ids.split(' ')[0])];
  begin(-1);
}
$('on').onclick = () => {
  const ok = $('end').className === 'ok';
  if (no < 0) {
    if (!ok) {
      streak = 0;
      rumor = false;
    }
    visit();
  } else if (!ok) begin(no, true);
  else if (no + 1 < STAGES.length) begin(no + 1);
  else {
    streak = 0;
    rumor = false;
    visit();
  }
};
$('again').onclick = () => {
  if (no < 0) return title();
  if ($('end').className === 'ok') begin(no, true);
  else undo();
};

/* ---- 重ねて出す紙 ---- */
function sheet(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function list() {
  const open18 = save.won.slice(0, 3).every(Boolean);
  sheet(`<h2 id="cardTitle">相手をえらぶ</h2><div class="seats">${STAGES.map((s, i) => `<button class="seat${save.won[i] === 2 ? ' best' : save.won[i] ? ' done' : ''}" data-i="${i}"${isFree(i) ? '' : ' disabled'} aria-label="${i + 1}回め ${s.ids.map((id) => WHO[id].name).join('と')}${save.won[i] === 2 ? ' ばれなかった' : ''}"><i>${isFree(i) ? face(faceOf(s.ids.at(-1)), save.won[i] ? 'glad' : 'calm') : ''}</i><b>${i + 1}</b></button>`).join('')}</div><button class="btn main" id="goRun"${open18 ? '' : ' disabled'}>つづけて何人に負けられる？</button><p class="fine">${open18 ? (save.run ? `いちばん多くて${save.run}人。もどすボタンはありません。うたがわれると、うわさが次の人へ行きます。` : '毎回ちがうカード。もどすボタンはありません。') : '3回めまで終わると、ひらきます。'}</p><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i))));
  $('goRun').onclick = () => {
    streak = 0;
    rumor = false;
    visit();
  };
}
$('goList').onclick = list;
$('goHelp').onclick = () =>
  sheet(`<h2 id="cardTitle">遊び方</h2><ul><li>1人が1枚出したら、ほかの人も<b>同じ絵</b>を出す。その絵がなければ、どれでもいい。</li><li>先に出た絵でいちばん大きい数の人が勝ち。勝った人が次に先に出す。</li><li class="with">${EYE}<span>勝てたのに出さなかったカードには、目がつく。あとで出して勝てば「とっておいた」で済む。負けると「さっき出せたよね？」とうたがわれる。2回で、ばれる。</span></li><li>相手のカードは丸見え。本人は気づいていない。</li><li class="keys">キーボード：左右の矢印でカード、Enter で出す、Z で1つもどす、R ではじめから。</li></ul><button class="btn" data-close>とじる</button>`);
$('go').onclick = () => {
  sfx.wake();
  if (allDone()) {
    streak = 0;
    rumor = false;
    visit();
  } else begin(nextUp());
};
function title() {
  play += 1;
  FirstHand.hide();
  app.dataset.screen = 'title';
  $('sheet').hidden = $('end').hidden = true;
  const n = save.won.filter(Boolean).length;
  $('goNote').textContent = allDone() ? 'つづけて何人？' : n ? `${nextUp() + 1}回め` : '';
  $('go').focus({ preventScroll: true });
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  marks();
}
function marks() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  if (e.key.startsWith('Arrow')) e.preventDefault();
  if (e.key === 'z' || e.key === 'Z') return $('end').hidden || $('end').className === 'bad' ? undo() : undefined;
  if ((e.key === 'r' || e.key === 'R') && no >= 0) return begin(no, true);
  const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!by || !$('end').hidden) return;
  const all = [...$('mine').children];
  const at = all.indexOf(document.activeElement);
  let to = at < 0 ? (by > 0 ? 0 : all.length - 1) : at;
  if (at >= 0) to = (at + by + all.length) % all.length;
  all[to]?.focus({ preventScroll: true });
});
marks();
title();
