import { CARDS, EASE, FIRST_PLAN, HAND, IDLE, LAST_DAY, LIVES, MOST, START, TIMES, TURNS, YEAR_DAY, YEAR_END, boss, canKeep, choices, dealt, dice, firsts, fresh, isLast, isYear, morning, nameOf, offer, step, wins } from './logic.js';
import { look } from './think.js';
import { DAYS, FOUR, HOURS, ZERO, answers, fight, firstFoe } from './hajime.js';
import { LINES, dateOf, diary } from './words.js';
import { STARTS } from './starts.js';
import { hush, sfx, sound } from './sound.js';

const SLUG = 'kinou-no-jibun';
const $ = (id) => document.getElementById(id);
const app = $('app');
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 覚えられないブラウザでも遊べる */
  }
};
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 120) : ms));

/* ---- つづき。1つの時間を終えるたびに覚える ---- */
const okSave = (s) => s && s.v === 1 && Array.isArray(s.deck) && s.deck.every((k) => CARDS[k]) && Array.isArray(s.plan) && s.plan.length === TURNS && s.plan.flat().every((k) => CARDS[k]) && s.hand?.every((k) => CARDS[k]);
let S = read(`${SLUG}:save`);
if (!okSave(S)) S = null;
let best = read(`${SLUG}:best`);
if (typeof best?.day !== 'number') best = { day: 0, lost: 0 };
/** 正月の7日間の、いちばん遠く。1月1日から、いくつ勝ったか */
let bestYear = read(`${SLUG}:year`);
if (typeof bestYear?.days !== 'number') bestYear = { days: 0, lost: 0 };
let taught = !!read(`${SLUG}:rules`);
let put = [];
/** 「あしたへ」のわくに置いた、手札の番号 */
let hold = -1;
/** わくを押したあと、残すカードが押されるのを待っている */
let arm = false;
let busy = false;

const keep = () => write(`${SLUG}:save`, S);
const roll = () => dice((S.seed + S.rolls++ * 7919) >>> 0);
/** はじめの3日（hajime.js）のとちゅう。終わると null */
let P = null;
function begin(plan = FIRST_PLAN) {
  P = null;
  S = { v: 1, seed: Math.floor(Math.random() * 1e9), rolls: 0, day: 1, lives: LIVES, lost: 0, deck: START.slice(), plan: plan.map((c) => c.slice()), size: HAND, owed: 0, margins: [], won9: null, sent: 0, got: 0, days: [], help: [], phase: 'play' };
  deal();
}
/** 正月から: 10日間は、もうだれかが勝っている */
function beginYear(from) {
  begin();
  const won = from.won.map((w) => ({ ...w, plan: w.plan.map((c) => c.slice()) }));
  Object.assign(S, { day: YEAR_DAY, deck: from.deck.slice(), plan: won[1].plan, days: won, won9: won[0], jumped: true, yearLost: 0 });
  S.help = helpFor(S.day);
  deal();
  S.phase = 'meet';
  keep();
}
/** その日に味方で来る6枚。おとといの自分が出した1枚め（前からの続きで記録がないときは、いちばん大きく勝った日） */
const helpFor = (day) => (isYear(day) ? firsts((S.days?.find((d) => d.day === day - 2) ?? S.won9)?.plan ?? []) : []);
const yearDays = () => (S.days ?? []).filter((d) => isYear(d.day) && d.day < YEAR_END);
/** 1月7日に、味方をたのめる日（相手になって来る日のほか） */
const mates = () => yearDays().filter((d) => d !== lastFoe());
const lastFoe = () => (S.day >= YEAR_DAY && yearDays().length ? boss(yearDays()) : S.won9);
const dayName = (day) => (isYear(day) ? dateOf(day) : `${day}日め`);
function deal() {
  const { hand, pile } = dealt(S.deck, S.size, S.had, roll());
  Object.assign(S, { order: [...hand, ...pile], first: hand.length, kept: null, keptAt: -1, phase: 'play', turn: 0, you: fresh(morning(S.day) + S.owed), foe: fresh(), hand, pile, mine: [], hist: [], idle: 0, memo: false });
  put = [];
  hold = -1;
  keep();
}

/* ---- 画面 ---- */
const card = (k, extra = '', tag = 'span') => `<${tag} class="card ${CARDS[k].kind} ${extra}" data-k="${k}"><b>${face(k)}</b><i>${num(k)}</i></${tag}>`;
/** 相手の用事に＋いくつ、自分の用事から−いくつ、いくつまで止めるか。2とおりある数は、そのまま。 */
function num(k) {
  const { kind, n } = CARDS[k];
  if (!/^\d+$/.test(n)) return n;
  return kind === 'push' ? `<sub>＋</sub>${n}` : kind === 'clear' ? `<sub>−</sub>${n}` : kind === 'guard' ? `${n}<sub>まで</sub>` : n;
}
const face = (k) => CARDS[k].name.replaceAll('|', '<wbr>');
const KIND = { push: '押す', guard: 'ことわる', clear: 'へらす', odd: 'そのほか' };
const signed = (n) => (n > 0 ? `＋${n}` : n < 0 ? `−${-n}` : '±0');
const placed = () => put.map((i) => S.hand[i]);
const room = () => MOST - (hold >= 0 ? 1 : 0);
const nightly = () => S.phase === 'play' && S.turn < TURNS && canKeep(S.day, S.turn, S.kept);
const helper = () => S.help?.[S.turn] ?? null;
const ahead = () => step(S.you, S.foe, placed(), S.plan[S.turn], S.turn, helper());

/** 手札の1枚で、この時間に用事がどう変わるか（もう出してある分とくらべて。次の時間に効く分は入らない） */
function does(i) {
  if (i === hold) return '<small>あしたへ</small>';
  const rest = put.filter((x) => x !== i);
  const base = rest.length < room() ? rest : rest.slice(0, room() - 1);
  const end = (list) => step(S.you, S.foe, list.map((x) => S.hand[x]), S.plan[S.turn], S.turn, helper());
  const [a, b] = [end(base), end(put.includes(i) ? put : [...base, i])];
  const [foe, you] = [b.foe.pile - a.foe.pile, b.you.pile - a.you.pile];
  return [foe && `相手${signed(foe)}`, you && `自分${signed(you)}`].filter(Boolean).map((t) => `<small>${t}</small>`).join('') || '<small class="nil">いまは0</small>';
}

function heap(el, n) {
  el.style.setProperty('--n', Math.min(n, 60));
}
function draw() {
  const year = isYear(S.day);
  app.dataset.year = year ? 1 : 0;
  $('where').textContent = year ? `${dateOf(S.day)}${S.day === YEAR_DAY ? '・元日' : S.day === YEAR_END ? '・七草' : ''}` : `${S.day}日め　${dateOf(S.day)}${S.day === LAST_DAY ? '・大みそか' : ''}`;
  $('mate').textContent = year ? (S.day === YEAR_END && S.mate ? `${dateOf(S.mate)}の自分` : 'おとといの自分') : '';
  $('lives').innerHTML = `${'<i></i>'.repeat(S.lives)}${'<i class="gone"></i>'.repeat(LIVES - S.lives)}`;
  $('lives').setAttribute('aria-label', `あと${S.lives}回まで負けられる`);
  const live = S.phase === 'play' && S.turn < TURNS;
  const next = live ? ahead() : null;
  const old = isLast(S.day) ? S.foeDay : 0;
  $('goal').hidden = S.day > 2 && S.day !== YEAR_DAY;
  $('goal').textContent = year ? '1枚めは、あさって味方が出してくれる' : '用事の数が少ないほうの勝ち';
  $('foePile').textContent = S.foe.pile;
  $('youPile').textContent = S.you.pile;
  heap($('foeHeap'), S.foe.pile);
  heap($('youHeap'), S.you.pile);
  $('foeNext').textContent = next ? `→ ${next.foe.pile}` : '';
  $('youNext').textContent = next ? `→ ${next.you.pile}` : '';
  for (const [id, w, p] of [['foeName', 'きのう', S.foe], ['youName', 'きょう', S.you]]) {
    const c = live && carry(p);
    $(id).textContent = c ? `${w}・${c}` : old && w === 'きのう' ? `${dayName(old)}の自分の用事` : `${w}の自分の用事`;
    $(id).classList.toggle('carry', !!c);
  }
  $('board').innerHTML = TIMES.map((t, i) => {
    const now = live && i === S.turn;
    const mine = now ? placed() : (S.mine[i] ?? []);
    const h = S.hist[i];
    const mark = h ? `<small class="l">${signed(h.foe)}</small><small class="r">${signed(h.you)}</small>` : '';
    return `<li class="${now ? 'now' : i < S.turn ? 'past' : 'yet'}"${now ? ' aria-current="step"' : ''}>
      <div class="cell foe">${S.plan[i].map((k) => card(k, '', 'button')).join('') || '<em>何もしない</em>'}</div>
      <div class="time"><b>${t}</b>${mark}</div>
      <div class="cell you">${mine.map((k, j) => card(k, now ? 'mine' : '', 'button').replace('data-k', `${now ? `data-out="${j}" ` : ''}data-k`)).join('')}${now ? `${year && !mine.length ? '<u>あさって<br />味方に</u>' : ''}${'<u></u>'.repeat(room() - mine.length - (year && !mine.length ? 1 : 0))}` : ''}${(now && hold >= 0) || S.keptAt === i ? '<s>1枚<br />あしたへ</s>' : ''}${!now && h && S.keptAt !== i && !mine.length ? '<em>何もしない</em>' : ''}${year ? (S.help?.[i] ? card(S.help[i], 'mate', 'button') : '<i class="none"></i>') : ''}</div></li>`;
  }).join('');
  const night = nightly();
  const many = S.hand.length + (night ? 1 : 0);
  $('hand').style.setProperty('--many', many || 1);
  $('hand').classList.toggle('five', many > 4);
  $('hand').innerHTML = live ? S.hand.map((k, i) => `<button class="card big ${CARDS[k].kind}${put.includes(i) || hold === i ? ' out' : ''}" data-i="${i}" data-k="${k}" aria-pressed="${put.includes(i) || hold === i}"><b>${face(k)}</b><i>${num(k)}</i>${does(i)}<span>${CARDS[k].say}</span></button>`).join('') + (night ? slot() : '') : '';
  $('rest').textContent = `これから来る ${S.pile.length}枚`;
  const left = (room() - put.length) * IDLE;
  // いま押す分は、あしたの同じ時間に、自分へ来る（あしたの相手が、きょうの自分の日だけ）
  const back = next && !isLast(S.day) && !isLast(S.day + 1) ? next.did.you.push + next.did.you.pierce : 0;
  if (live) $('end').innerHTML = `${put.length || hold >= 0 ? LINES.go(TIMES[S.turn]) : LINES.none}${left ? `<small>出さない分、翌朝＋${left}</small>` : back ? `<small>あしたの${TIMES[S.turn]}、＋${back}で来る</small>` : ''}`;
  teach();
}
/** 夜と夜中だけの、点線のわく。先に押したカードが、ここへ入る */
const slot = () => (hold >= 0 ? `<button class="card big slot full" data-slot aria-label="あしたへ残す1枚: ${nameOf(S.hand[hold])}。押すと、もどります"><small>あしたへ</small><b>${face(S.hand[hold])}</b></button>` : `<button class="card big slot${arm ? ' arm' : ''}" data-slot aria-pressed="${arm}" aria-label="1枚をあしたの朝へ残す"><b>${arm ? 'どれを<br />残す？' : '1枚を<br />あしたへ'}</b></button>`);
/** 前の時間から残っているもの */
const carry = (p) => [p.twice && '押す2倍', p.open && 'ことわれない', p.guard && `守り${p.guard}`, p.add && `＋${p.add}がもどる`].filter(Boolean).join('・');
function explain(k) {
  $('say').innerHTML = k ? `<b>${nameOf(k)}</b>${CARDS[k].say}。` : taught || S.turn ? (nightly() && hold < 0 ? LINES.night : isYear(S.day) ? LINES.year : LINES.empty) : '';
}
const tell = (text) => ($('live').textContent = text);

/* ---- 1つの時間 ---- */
function toggle(i) {
  if (busy || S.phase !== 'play') return;
  if (arm) return store(i);
  explain(S.hand[i]);
  if (hold === i) (hold = -1), sfx.back();
  else if (put.includes(i)) (put = put.filter((x) => x !== i)), sfx.back();
  else if (put.length < room()) put.push(i), sfx.put();
  else (put = [...put.slice(0, room() - 1), i]), sfx.put();
  draw();
  const n = ahead();
  tell(`${nameOf(S.hand[i])}。${CARDS[S.hand[i]].say}。いま終えると、きのう${n.foe.pile}、きょう${n.you.pile}`);
}
/** 「あしたへ」のわく: 押してから、残すカードを押す（入っていれば、もどす） */
function stow() {
  if (busy || !nightly()) return;
  if (hold >= 0) (hold = -1), sfx.back(), explain();
  else if (arm) (arm = false), sfx.back(), explain();
  else (arm = true), sfx.put(), ($('say').innerHTML = LINES.keep);
  draw();
  $('hand').querySelector('[data-slot]')?.focus({ preventScroll: true });
  tell(arm ? LINES.keep : 'あしたへ残すのをやめました');
}
function store(i) {
  arm = false;
  put = put.filter((x) => x !== i).slice(0, MOST - 1);
  hold = i;
  sfx.put();
  const foe = isLast(S.day + 1) ? '' : `あしたの朝、相手が出すのは${S.mine[0].map((k) => `「${nameOf(k)}」`).join('') || '何もなし'}。`;
  $('say').innerHTML = `<b>${nameOf(S.hand[i])}</b>あしたの朝の手札に足されます。${foe}`;
  draw();
  tell(`${nameOf(S.hand[i])}をあしたへ残します。${foe}`);
}
async function finish() {
  if (busy || S.phase !== 'play') return;
  busy = true;
  window.FirstHand.hide();
  if (!taught && S.turn >= 1) (taught = true), write(`${SLUG}:rules`, 1);
  const mine = placed();
  const was = [S.foe.pile, S.you.pile];
  const r = step(S.you, S.foe, mine, S.plan[S.turn], S.turn, helper());
  const kept = hold >= 0 ? S.hand[hold] : null;
  const hand = S.hand.filter((_, i) => !put.includes(i) && i !== hold);
  const need = Math.max(0, S.size - hand.length);
  if (kept) (S.kept = kept), (S.keptAt = S.turn);
  S.hand = hand.concat(S.pile.slice(0, need));
  S.pile = S.pile.slice(need);
  S.mine.push(mine);
  S.idle += room() - mine.length;
  S.hist.push({ foe: r.foe.pile - was[0], you: r.you.pile - was[1] });
  S.sent += r.did.foe.got + r.did.foe.back;
  S.got += r.did.you.got + r.did.you.back;
  S.memo ||= r.memo;
  S.you = r.you;
  S.foe = r.foe;
  S.turn++;
  put = [];
  hold = -1;
  arm = false;
  if (S.turn === TURNS) settle();
  keep();
  const over = S.phase !== 'play';
  const [a, b] = [r.foe.pile - was[0], r.you.pile - was[1]];
  if (r.did.you.stopped || r.did.foe.stopped) sfx.stop();
  if (a > 0) sfx.hit(a, 0.08);
  if (b > 0) sfx.hit(b, 0.22);
  draw();
  for (const [id, n] of [['foePile', a], ['youPile', b]]) {
    const el = $(id).closest('.side');
    el.dataset.pop = signed(n);
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  }
  tell(`${TIMES[S.turn - 1]}が終わった。きのう${S.foe.pile}、きょう${S.you.pile}`);
  await wait(over ? 1100 : 420);
  busy = false;
  if (!over && !put.length) explain(), told(r);
  if (over) (S.won ? sfx.win : sfx.lose)(), result();
}
/** 用事がなぜそう動いたかを、終えた時間について1行で */
function told(r) {
  const { you, foe } = r.did;
  const side = (e, got) => [got && `${got}来た`, e.stopped && `${e.stopped}止めた`, e.back && `${e.back}返した`, e.clear && `${e.clear}へらした`, e.add && `自分のカードで${e.add}ふえた`].filter(Boolean).join('、') || '何もなし';
  $('say').innerHTML = `<b>${TIMES[S.turn - 1]}</b>相手: ${side(foe, foe.got + you.back)}。<br />自分: ${side(you, you.got + foe.back)}。`;
}
/** 出さなかった分と、「あとでやる」の残りは、あしたの朝にのこる */
const tomorrow = () => S.idle * IDLE + S.you.add;
function settle() {
  S.won = wins(S.you, S.foe);
  S.margin = S.foe.pile - S.you.pile;
  S.phase = 'result';
  if (S.won) {
    S.margins.push(S.margin);
    if (S.day < LAST_DAY) S.won9 = boss([...(S.won9 ? [S.won9] : []), { day: S.day, margin: S.margin, plan: S.mine }]);
    S.days = [...(S.days ?? []), { day: S.day, margin: S.margin, plan: S.mine }].slice(-8);
    if (isYear(S.day)) wonYear();
    else if (S.day > best.day || (S.day === best.day && S.lost < best.lost)) best = { day: S.day, lost: S.lost };
    write(`${SLUG}:best`, best);
    write(`arcade:record:${SLUG}`, { label: bestYear.days ? `正月に${Math.min(bestYear.days, 7)}日勝った・負け${bestYear.lost}回` : `${best.day}日つづけて勝った・負け${best.lost}回`, updatedAt: Date.now() });
  } else {
    S.lives--;
    S.lost++;
    if (isYear(S.day)) (S.yearLost = (S.yearLost ?? 0) + 1), (S.owed -= EASE);
  }
  S.offer = offer(S.deck, roll(), choices(S.won ? S.margin : 0), isYear(S.day));
}
function wonYear() {
  const days = S.day - LAST_DAY;
  const lost = S.yearLost ?? 0;
  if (days > bestYear.days || (days === bestYear.days && lost < bestYear.lost)) bestYear = { days, lost };
  write(`${SLUG}:year`, bestYear);
}

/* ---- 夜: 結果、カードをもらう、すてる ---- */
const strip = (plan, who = '') => `<ol class="strip ${who}">${plan.map((c, i) => `<li><small>${TIMES[i]}</small>${c.map((k) => card(k, 'mini', 'button')).join('')}</li>`).join('')}</ol>`;
function panel(html, full = false, paint = draw) {
  paint();
  window.FirstHand.hide();
  $('after').innerHTML = html;
  $('after').hidden = false;
  $('after').classList.toggle('full', full);
  $('desk').inert = true;
  $('after').querySelector('h2')?.focus();
}
/** 負けた日の手札と、来る順番のままで、勝てた出し方があったか */
function couldWin() {
  try {
    const [end] = look({ turn: 0, you: fresh(morning(S.day) + S.owed), foe: fresh(), hand: S.order.slice(0, S.first ?? S.size) }, S.order.slice(S.first ?? S.size), S.plan, S.size, 60, S.help);
    return wins(end.you, end.foe) ? end : null;
  } catch {
    return null;
  }
}
function result() {
  const n = Math.abs(S.margin);
  const tsu = (v) => (v < 10 ? `${v}つ` : v);
  if (!S.won && S.lives <= 0) return over();
  const eve = S.won && S.day === LAST_DAY;
  const end = S.won && S.day === YEAR_END;
  if (eve) report(`大みそかまで勝った・負け${S.lost}回`);
  if (end) report(`正月の7日間、ぜんぶ勝った・負け${S.yearLost ?? 0}回`);
  const way = S.won ? null : couldWin();
  const big = S.won && !isLast(S.day) && !isLast(S.day + 1) && (isYear(S.day) ? S.day > YEAR_DAY && lastFoe()?.day === S.day && S.day < YEAR_END : S.day > 1 && S.won9.day === S.day);
  const words = S.won
    ? `<p class="diary">${diary(S.day)}</p><p>${eve ? `10日で押しつけた用事は${S.sent}、押しつけられた用事は${S.got}。どちらも自分です。` : end ? `${S.jumped ? '7日' : '17日'}で押しつけた用事は${S.sent}、押しつけられた用事は${S.got}。ぜんぶ自分です。` : S.margin >= 8 ? `差は${n}。勝ちすぎた。いまの出し方がそっくりあしたの相手。` : S.margin <= 3 ? `たった${tsu(n)}の差。いまの出し方がそっくりあしたの相手。` : 'いま出したカードがあしたの相手。出す順番も同じ。'}${S.idle && !end ? `出さなかった${S.idle}枚ぶん、あしたの朝に用事が${S.idle * IDLE}。` : ''}${S.kept ? `残した「${nameOf(S.kept)}」は、あしたの朝の手札に。` : ''}</p>`
    : `<p>${n ? `あと${tsu(n + 1)}少なければ勝てた。` : '同じ数なら、きのうの自分の勝ち。'}相手はもう一度まったく同じことをする。${isYear(S.day) ? `あなたの朝の用事は${EASE}つ少なくなる。` : ''}</p><p>負けられるのは、あと${S.lives - 1 > 0 ? `${S.lives - 1}回` : '0回。次で負けると終わり'}。</p>${way ? `<p class="cap">こう出せば、${way.you.pile}対${way.foe.pile}で勝てた。次の手札はちがう</p>${strip(way.all)}<p class="tip" id="tip"></p>` : ''}`;
  panel(`<h2 tabindex="-1">${S.won ? (eve ? '年が明けた' : end ? '七草がゆの朝' : 'きょうの勝ち') : 'きのうの勝ち'}</h2>${words}
    ${eve ? '<p>でも、だれかがもう1人、こたつに入っている。</p>' : ''}${big ? `<p>${isYear(S.day) ? '正月で' : 'これまでで'}、いちばん大きい勝ち。${isYear(S.day) ? '1月7日' : '大みそか'}には、この日の自分がもう一度来る。</p>` : ''}<div class="row">${eve || end ? `<button class="btn" data-act="new">1日めから</button><button class="btn main" data-act="swap">${eve ? '正月も続ける' : 'まだ続ける'}</button>` : '<button class="btn main" data-act="swap">カードを1枚もらう</button>'}</div>`, !!way);
  tell(S.won ? 'きょうの勝ち' : 'きのうの勝ち');
}
function swap() {
  S.phase = 'swap';
  keep();
  const foe = S.won ? nextFoe() : S.plan;
  panel(`<h2 tabindex="-1">1枚もらう</h2>${S.won ? `<p>差が${S.margin}なので、${S.offer.length}枚からえらべる。${S.offer.length < 4 ? `差が${S.margin < 5 ? 5 : 10}なら、${S.offer.length + 1}枚。` : ''}</p>` : ''}
    <div class="gift">${S.offer.map((k) => `<button class="card big ${CARDS[k].kind}" data-take="${k}"><b>${face(k)}</b><i>${num(k)}</i><span>${CARDS[k].say}</span></button>`).join('')}</div>
    <p class="cap">${ahd()}</p>${strip(foe)}${mateStrip()}<p class="tip" id="tip"></p>
    <div class="row"><button class="btn" data-act="skip">もらわない</button></div>`, true);
}
/** 大みそかと1月7日だけは、きのうではなく、いちばん大きく勝った日の自分が来る */
const nextFoe = () => (isLast(S.day + 1) ? lastFoe().plan : S.mine);
/** 正月は、次の日の味方も見せる（1月7日は、これからえらぶ） */
function mateStrip() {
  const day = S.won ? S.day + 1 : S.day;
  if (!isYear(day) || (S.won && day === YEAR_END) || day === YEAR_DAY) return '';
  return `<p class="cap mate">味方は、${S.won || !S.mate ? 'おととい' : dateOf(S.mate)}の自分の1枚め</p>${strip((S.won ? helpFor(day) : S.help).map((k) => (k ? [k] : [])), 'one')}`;
}
/** なぜその数から始まるのかを、内わけで言う（勝ちすぎの罰だと思われた）。 */
const why = (end, idle, add) => {
  const parts = [end && `${isYear(S.day) || (S.won && S.day === LAST_DAY) ? '正月' : '年末'}でふえた用事が${end}`, idle && `出さなかった分が${idle}`, add && `「あとでやる」が${add}`].filter(Boolean);
  return parts.length ? `（${parts.join('、')}）` : '';
};
const ahd = () => (S.won ? `${isLast(S.day + 1) ? `${S.day + 1 === LAST_DAY ? '大みそか' : '1月7日'}の相手は、差が${lastFoe().margin}だった${dayName(lastFoe().day)}の自分` : 'あしたの相手'}。あなたは用事${morning(S.day + 1) + tomorrow()}から始まる${why(morning(S.day + 1), S.idle * IDLE, S.you.add)}` : `もう一度この相手。あなたは用事${S.owed + morning(S.day)}から始まる`);
let take = null;
function drop(k) {
  take = k;
  const many = {};
  for (const c of S.deck) many[c] = (many[c] ?? 0) + 1;
  const order = Object.keys(CARDS).filter((c) => many[c]);
  panel(`<h2 tabindex="-1">かわりに1枚すてる</h2><p>もらうのは「${nameOf(k)}」。持てるのは、いつも${S.deck.length}枚。</p>
    <div class="deck">${order.map((c) => `<button class="card ${CARDS[c].kind}" data-drop="${c}"><b>${face(c)}</b><i>${num(c)}</i>${S.won && S.kept === c ? '<small>あしたへ残した</small>' : many[c] > 1 ? `<small>${many[c]}枚</small>` : ''}</button>`).join('')}</div>
    <p class="cap">${ahd()}</p>${strip(S.won ? nextFoe() : S.plan)}${mateStrip()}<p class="tip" id="tip"></p>
    <div class="row"><button class="btn" data-act="swap">えらびなおす</button></div>`, true);
}
async function morrow() {
  if (S.won) {
    const foe = lastFoe();
    S.foeDay = foe?.day ?? 0;
    S.plan = nextFoe();
    S.size = HAND + (S.memo ? 1 : 0);
    S.owed = tomorrow();
    S.had = S.kept;
    S.day++;
    S.help = helpFor(S.day);
    S.mate = 0;
    if (S.day === YEAR_DAY) (S.lives = LIVES), (S.yearLost = 0);
  }
  const moved = S.won;
  deal();
  if (moved && S.day === YEAR_DAY) S.phase = 'meet';
  if (moved && S.day === YEAR_END && mates().length) S.phase = 'pick';
  keep();
  show();
  if (!moved) return;
  sfx.turn();
  $('board').classList.add('slide');
  tell(`${S.day}日め。相手は、前に出したカードを同じ順に出します`);
  await wait(900);
  $('board').classList.remove('slide');
}
/** 元日の朝: 味方が来たことと、1枚めの意味 */
function meet() {
  panel(`<h2 tabindex="-1">おとといの自分が、いる</h2>
    <p class="diary">元日の朝。12月30日の自分が、先にこたつに入っていた。手伝ってくれるらしい。</p>
    <p class="cap mate">おとといの自分が出すのは、30日の1枚めだけ</p>${strip(S.help.map((k) => (k ? [k] : [])), 'one')}<p class="tip" id="tip"></p>
    <ul><li>同じ時間に、<b>あなたの3枚めのカード</b>として出ます。</li><li>きょうの<b>1枚め</b>は、あしたは相手が、あさっては味方が出します。</li><li>元日は用事${S.you.pile}から始まる。1月7日まで、負けられるのは3回まで。</li></ul>
    <div class="row"><button class="btn main" data-act="play">元日をはじめる</button></div>`, true);
}
/** 1月7日の朝: 味方を、これまでの正月の日から1人えらぶ */
function pick() {
  const foe = lastFoe();
  panel(`<h2 tabindex="-1">だれに手伝ってもらう？</h2><p>きょうの相手は、いちばん大きく勝った${dateOf(foe.day)}の自分。味方は、好きな日の自分をえらべる。</p>
    <p class="cap">相手</p>${strip(foe.plan)}<p class="cap">味方</p>
    <div class="mates">${mates().map((d) => `<button data-mate="${d.day}"><b>${dateOf(d.day)}</b>${firsts(d.plan).map((k) => (k ? card(k, 'mini') : '<span class="card nil"></span>')).join('')}</button>`).join('')}</div>`, true);
}
function over() {
  S.phase = 'over';
  keep();
  const year = isYear(S.day);
  const days = S.day - 1 - (year ? LAST_DAY : 0);
  report(year ? `正月に${days}日勝った` : `${days}日つづけて勝った`);
  const wide = S.margins.length ? Math.round(S.margins.reduce((a, b) => a + b, 0) / S.margins.length) : 0;
  panel(`<h2 tabindex="-1">きのうの自分に、3回負けた</h2><p>${year ? '正月に' : ''}勝った日は${days}日。いちばん遠くまで行ったのは${year ? dateOf(LAST_DAY + Math.max(1, bestYear.days)) : `${best.day}日め`}。</p>${year ? '<p>1枚めに何を出したかで、2日あとの味方が決まる。</p>' : ''}${wide >= 8 ? `<p>勝った日の差は平均${wide}。大きく勝つほど、次の日の相手は強くなる。</p>` : ''}<div class="row"><button class="btn main" data-act="new">1日めから</button>${year ? '<button class="btn main" data-act="year">正月から</button>' : ''}</div>`);
}
/** どの去年から正月をはじめるか */
function chooseYear() {
  const going = S && S.phase !== 'over' && (S.day > 1 || S.turn > 0);
  $('card').innerHTML = `<h2 id="cardTitle">どんな去年だった？</h2><p>大みそかまで勝ったことにして、元日から7日間。おとといの自分が、味方で来ます。${going ? `<b>いまのつづき（${dateOf(S.day)}）は消えます。</b>` : ''}</p>
    <div class="years">${STARTS.map((y, i) => `<button data-year="${i}"><b>${y.name}</b><span>${y.say}</span></button>`).join('')}</div>
    <div class="row"><button class="btn" id="close">やめる</button></div>`;
  $('sheet').hidden = false;
  $('card').querySelector('[data-year]').focus();
}

/** 送る絵: 左がきのう、右がきょう。棒は、その日についた差 */
async function report(line) {
  let image;
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = c.getContext('2d');
    await document.fonts.load("80px 'Potta'").catch(() => {});
    g.fillStyle = '#0b5d63';
    g.fillRect(0, 0, 1280, 800);
    g.fillStyle = '#ff5a36';
    g.beginPath();
    g.moveTo(760, 0);
    g.lineTo(1280, 0);
    g.lineTo(1280, 800);
    g.lineTo(520, 800);
    g.fill();
    g.fillStyle = '#fff4d6';
    g.font = "76px 'Potta', sans-serif";
    g.fillText('きのうの自分が', 60, 130);
    g.textAlign = 'right';
    g.fillText('強すぎる', 1220, 740);
    const list = S.margins.slice(-12);
    const top = Math.max(10, ...list);
    list.forEach((m, i) => {
      const h = Math.max(10, (m / top) * 380);
      const x = 100 + i * 92;
      g.fillStyle = '#fff4d6';
      g.fillRect(x, 610 - h, 66, h);
      g.fillStyle = '#16262b';
      g.font = '900 30px sans-serif';
      g.textAlign = 'center';
      g.fillText(`${S.margins.length - list.length + i + 1}`, x + 33, 602);
    });
    image = c.toDataURL('image/jpeg', 0.86);
  } catch {
    /* 絵がなくても、言葉は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `きのうの自分が強すぎる\n${line}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}

/* ---- はじめての人 ---- */
function teach() {
  const hand = window.FirstHand;
  const off = taught || S.day !== 1 || S.phase !== 'play' || S.turn > 0 || app.dataset.screen !== 'play';
  // 吹き出しが、カードの説明にかからないだけの高さ
  $('say').classList.toggle('teach', !off);
  if (off) return hand.hide();
  // カードの説明が出ているあいだは、指だけ（スマホで、吹き出しが説明にかかっていた）
  const quiet = $('say').offsetParent && $('say').textContent;
  if (!put.length) hand.show({ at: () => $('hand').children[0], text: quiet ? '' : LINES.first, key: 1 });
  else if (put.length === 1) hand.show({ at: () => $('hand').children[put[0] === 1 ? 2 : 1], text: quiet ? '' : LINES.second, key: 2 });
  else hand.show({ at: () => $('end'), text: LINES.end, key: 3 });
}
function help() {
  $('card').innerHTML = `<h2 id="cardTitle">遊び方</h2>
    <ul><li>朝から夜中まで、6つの時間。どの時間も、2人いっぺんにカードを2枚まで出します。</li><li>夜中が終わって、<b>用事が少ないほうの勝ち</b>。同じ数なら、きのうの自分の勝ち。</li><li>「押す」は相手の用事をふやし、「ことわる」は、その時間に来る分を止めます。へらすのは、ふえたあとです。</li><li>きのうの自分は、きのう出したカードを同じ時間にそのまま出します。だから、先に全部見えます。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>出さなかったカードは手に残り、出した枚数だけ新しく来ます。<b>2枚出さないと、足りない1枚につき、あしたの朝に用事が${IDLE}つ</b>たまります。</li><li>夜か夜中に、1日1枚だけ出すかわりに<b>あしたへ残せます</b>。あしたの相手は、きょう自分が出したカード。それに勝てる1枚を。</li><li>勝った差が大きいほど、夜にもらうカードを多くの中からえらべます。</li><li>年末に近づくほど、朝から用事がたまっています。負けた日はもう一度。3回負けると、終わり。</li><li>大みそかには、<b>いちばん大きく勝った日の自分</b>がもう一度来ます。</li>${isYear(S?.day ?? 0) ? '<li>正月は、<b>おとといの自分が味方</b>。2日前の1枚めを同じ時間に出してくれます。あなたの3枚めとして数えます。</li>' : ''}</ul></details>
    <p class="kinds">${Object.entries(KIND).map(([k, v]) => `<span class="card ${k}"><b>${v}</b></span>`).join('')}</p>
    <div class="row"><button class="btn" id="mute">${sound.on ? '音を消す' : '音を出す'}</button><button class="btn main" id="close">とじる</button></div>`;
  $('sheet').hidden = false;
  $('close').focus();
}
function rest() {
  const many = {};
  for (const c of S.pile) many[c] = (many[c] ?? 0) + 1;
  $('card').innerHTML = `<h2 id="cardTitle">これから来るカード</h2><p>来る順番は分かりません。</p><div class="deck">${Object.keys(CARDS).filter((c) => many[c]).map((c) => `<button class="card ${CARDS[c].kind}" data-k="${c}"><b>${face(c)}</b><i>${num(c)}</i>${many[c] > 1 ? `<small>${many[c]}枚</small>` : ''}</button>`).join('') || 'もうありません。'}</div><p class="tip" id="cardTip"></p><div class="row"><button class="btn main" id="close">とじる</button></div>`;
  $('sheet').hidden = false;
  $('close').focus();
}
const shut = () => ($('sheet').hidden = true);

/* ---- はじめの3日: 1枚押すと、その時間がそのまま終わる ---- */
function drawP() {
  const [now, foe] = [P.mine.length, P.foe];
  const at = fight(P.mine, foe);
  app.dataset.year = 0;
  app.dataset.three = 1;
  $('where').textContent = `はじめの3日　${dateOf(P.day - DAYS)}`;
  $('lives').innerHTML = '';
  $('mate').textContent = '';
  $('goal').hidden = false;
  $('goal').textContent = P.day === 1 ? '用事の数が少ないほうの勝ち' : '相手は、きのうのあなた。用事の少ないほうの勝ち';
  $('foeName').textContent = 'きのうの自分の用事';
  $('youName').textContent = 'きょうの自分の用事';
  for (const [id, w] of [['foe', at.foe], ['you', at.you]]) {
    $(`${id}Name`).classList.remove('carry');
    $(`${id}Pile`).textContent = w.pile;
    $(`${id}Next`).textContent = '';
    heap($(`${id}Heap`), w.pile);
  }
  $('board').innerHTML = HOURS.map((t, i) => `<li class="${i === now ? 'now' : i < now ? 'past' : 'yet'}"${i === now ? ' aria-current="step"' : ''}>
      <div class="cell foe">${foe[i] ? card(foe[i], '', 'button') : '<em>何もしない</em>'}</div>
      <div class="time"><b>${TIMES[t]}</b></div>
      <div class="cell you">${P.mine[i] ? card(P.mine[i], '', 'button') : i === now ? '<u></u>' : ''}</div></li>`).join('');
  const end = now >= HOURS.length;
  $('hand').style.setProperty('--many', FOUR.length);
  $('hand').classList.remove('five');
  $('hand').innerHTML = FOUR.map((k, i) => {
    const used = P.mine.includes(k);
    const next = used || end ? at : fight([...P.mine, k], foe);
    const idle = fight([...P.mine, null], foe);
    const sum = [[next.foe.pile - idle.foe.pile, '相手'], [next.you.pile - idle.you.pile, '自分']].filter(([n]) => n).map(([n, who]) => `<small>${who}${signed(n)}</small>`).join('');
    return `<button class="card big ${CARDS[k].kind}${used ? ' out' : ''}" data-i="${i}" data-k="${k}"${used || end ? ' disabled' : ''}><b>${face(k)}</b><i>${num(k)}</i>${used || end ? '' : sum || '<small class="nil">いまは0</small>'}<span>${CARDS[k].say}</span></button>`;
  }).join('');
  $('end').hidden = true;
  $('rest').textContent = '10日間へとばす';
  const first = P.day === 1 && !now;
  $('say').classList.remove('teach');
  if (first) window.FirstHand.show({ at: () => $('hand').children[1], text: '1枚押すと、朝に出ます', key: 11 });
  else window.FirstHand.hide();
}
function sayP(html) {
  $('say').innerHTML = html ?? (P.day === 1 ? '' : `<b>左は、きのうのあなた</b>${P.foe.includes('dosa') ? '「どさっと置く」は、ことわれば9つとも相手にもどる。' : '同じ時間に、また出してきます。'}`);
}
async function pressP(i) {
  const k = FOUR[i];
  if (busy || !k || P.mine.includes(k) || P.mine.length >= HOURS.length) return;
  busy = true;
  const me = P;
  const was = fight(P.mine, P.foe);
  P.mine.push(k);
  const is = fight(P.mine, P.foe);
  sfx.put();
  const gone = [is.foe.pile - was.foe.pile, is.you.pile - was.you.pile];
  gone.forEach((n, j) => n > 0 && sfx.hit(n, 0.08 + j * 0.14));
  drawP();
  [['foePile', gone[0]], ['youPile', gone[1]]].forEach(([id, n]) => {
    const el = $(id).closest('.side');
    el.dataset.pop = signed(n);
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  });
  tell(`${nameOf(k)}。きのう${is.foe.pile}、きょう${is.you.pile}`);
  const over = P.mine.length === HOURS.length;
  await wait(over ? 1000 : 300);
  busy = false;
  if (P !== me) return;
  if (over) endP();
}
/** 3つの時間が終わった。勝てば、いまの3枚が、つぎの相手になる */
function endP() {
  const r = fight(P.mine, P.foe);
  const score = `きのう${r.foe.pile}、きょう${r.you.pile}`;
  (r.won ? sfx.win : sfx.lose)();
  if (r.won && P.day === DAYS) {
    panel(`<h2 tabindex="-1">3日つづけて、勝った</h2><p>${score}。あしたから1日は6つの時間、カードは2枚ずつ。出さないと、<b>1枚につき、つぎの朝に用事が${IDLE}つ</b>たまる。</p><p class="cap">1日めの相手。朝・昼・夜は、いま出した3枚</p>${strip(firstFoe(P.mine))}<p class="tip" id="tip"></p><div class="row"><button class="btn main" data-act="ten">10日間をはじめる</button></div>`, false, drawP);
  } else if (r.won) {
    panel(`<h2 tabindex="-1">きょうの勝ち</h2><p class="diary">${score}。${P.day === 1 ? 'これで終わりなら、よかった。' : 'あしたの自分は、これに勝たないといけない。'}</p><p>いまの3枚が、そっくりあしたの相手になる。</p><div class="row"><button class="btn main" data-act="next">あしたへ</button></div>`, false, drawP);
  } else {
    P.lost++;
    const same = P.mine.join() === P.foe.join();
    const way = P.lost > 1 ? answers(P.foe)[0] : null;
    panel(`<h2 tabindex="-1">きのうの勝ち</h2><p>${same ? 'きのうと同じ出し方だと、同じ数。' : ''}${r.foe.pile === r.you.pile ? '同じ数なら、きのうの自分の勝ち。' : `${score}。`}</p><p>${way ? `朝に「${nameOf(way[0])}」、昼に「${nameOf(way[1])}」なら勝てる。` : '相手は、もう一度まったく同じことをする。'}</p><div class="row"><button class="btn main" data-act="again">きょうをやりなおす</button></div>`, false, drawP);
  }
}
async function nextP() {
  Object.assign(P, { day: P.day + 1, foe: P.mine, mine: [], lost: 0 });
  show();
  sfx.turn();
  $('board').classList.add('slide');
  await wait(900);
  $('board').classList.remove('slide');
}

/* ---- 行き来 ---- */
function show() {
  app.dataset.screen = 'play';
  if (P) {
    $('after').hidden = true;
    $('desk').inert = false;
    sayP();
    drawP();
    return P.mine.length === HOURS.length && !busy ? endP() : undefined;
  }
  delete app.dataset.three;
  $('end').hidden = false;
  $('after').hidden = true;
  $('desk').inert = false;
  explain();
  if (S.phase === 'result') result();
  else if (S.phase === 'swap') swap();
  else if (S.phase === 'over') over();
  else if (S.phase === 'meet') meet();
  else if (S.phase === 'pick') pick();
  else draw();
}
function title() {
  app.dataset.screen = 'title';
  window.FirstHand.hide();
  const going = S && S.phase !== 'over' && (S.day > 1 || S.turn > 0);
  $('goName').textContent = going ? 'つづきから' : 'はじめる';
  $('goNote').textContent = going ? (isYear(S.day) ? `${dateOf(S.day)}・おとといの自分と` : `${S.day}日め・${dateOf(S.day)}`) : best.day ? `さいこう ${best.day}日` : '10日、勝ちつづける';
  $('goNew').hidden = !going;
  const now = new Date();
  // 一度でも遊んだ人と、本当の正月に来た人。?shougatsu=1 のリンクからも
  $('goYear').hidden = !taught && !best.day && !bestYear.days && !(now.getMonth() === 0 && now.getDate() <= 7) && !new URLSearchParams(location.search).has('shougatsu');
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  $('titleSound').setAttribute('aria-pressed', sound.on);
}
function mute() {
  hush(sound.on);
  write(`${SLUG}:sound`, sound.on ? 1 : 0);
}
if (read(`${SLUG}:sound`) === 0) hush(true);

$('go').onclick = () => {
  if (!P && (!S || S.phase === 'over')) {
    if (taught || best.day) begin();
    else P = { day: 1, foe: ZERO, mine: [], lost: 0 };
  }
  show();
};
$('goNew').onclick = () => (begin(), show());
$('goYear').onclick = chooseYear;
$('goHelp').onclick = $('help').onclick = help;
$('titleSound').onclick = () => (mute(), title());
$('home').onclick = title;
$('end').onclick = finish;
$('rest').onclick = () => (P ? (begin(), show()) : rest());
$('hand').onclick = (e) => {
  if (e.target.closest('[data-slot]')) return stow();
  const b = e.target.closest('[data-i]');
  if (b && P) return void pressP(Number(b.dataset.i));
  if (b) toggle(Number(b.dataset.i)), $('hand').querySelector(`[data-i="${b.dataset.i}"]`)?.focus({ preventScroll: true });
};
$('board').onclick = (e) => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  if (P) return explain(b.dataset.k);
  if (b.dataset.out && !busy) return toggle(put[Number(b.dataset.out)]);
  if (S.phase === 'play') explain(b.dataset.k);
};
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse' || P || S?.phase !== 'play' || app.dataset.screen !== 'play') return;
  const b = e.target.closest?.('#board [data-k]');
  if (b) explain(b.dataset.k);
});
$('after').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { act, take: t, drop: d, k, mate } = b.dataset;
  if (mate) {
    const day = S.days.find((x) => x.day === Number(mate));
    Object.assign(S, { help: firsts(day.plan), mate: day.day, phase: 'play' });
    keep();
    return show();
  }
  if (act === 'play') return (S.phase = 'play'), keep(), show();
  if (act === 'year') return chooseYear();
  if (act === 'next') return void nextP();
  if (act === 'again') return (P.mine = []), show();
  if (act === 'ten') return begin(firstFoe(P.mine)), show();
  if (k && $('tip')) return void ($('tip').textContent = `${nameOf(k)}: ${CARDS[k].say}。`);
  if (t) return drop(t);
  if (d) {
    S.deck.splice(S.deck.indexOf(d), 1, take);
    return void morrow();
  }
  if (act === 'swap') swap();
  if (act === 'skip') void morrow();
  if (act === 'new') begin(), show();
};
$('sheet').onclick = (e) => {
  const from = e.target.closest('button[data-year]');
  if (from) return shut(), beginYear(STARTS[Number(from.dataset.year)]), show();
  if (e.target.id === 'mute') mute(), help();
  else if (e.target === $('sheet') || e.target.id === 'close') shut();
  else if (e.target.closest('[data-k]')) $('cardTip').textContent = `${CARDS[e.target.closest('[data-k]').dataset.k].say}。`;
};
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!$('sheet').hidden) return void (e.key === 'Escape' && shut());
  if (e.key.toLowerCase() === 'm') return mute();
  if (app.dataset.screen !== 'play') return;
  if (e.key === 'Escape') return title();
  if (P) return void (Number(e.key) && $('after').hidden && pressP(Number(e.key) - 1));
  if (S.phase !== 'play') return;
  const n = Number(e.key);
  if (n >= 1 && n <= S.hand.length) toggle(n - 1);
  if (e.key === '0') stow();
  if (e.key === ' ' || (e.key === 'Enter' && !document.activeElement?.closest('button'))) e.preventDefault(), finish();
});
title();
