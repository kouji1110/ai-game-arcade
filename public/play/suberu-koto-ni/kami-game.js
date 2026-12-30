/* 貼り紙の1週間の画面。決まりは kami.js、絵は kami-e.js */
import { DAYS, KINDS, NAME, ORDER, SAY, SHORT, TRUE, absent, allowed, begin, called, guests, night, open, restore, targets, tryAll, used, wantOf, wordsOf } from './kami.js';
import { COUNTER, draw, room, spot } from './kami-e.js';
import { play } from './sound.js';

const KEY = 'suberu-koto-ni:kami';
const $ = (id) => document.getElementById(id);
let kept = { s: null, seen: [], slips: 0, ended: 0 };
try {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  if (raw && typeof raw === 'object') kept = { s: restore(raw.s), seen: Array.isArray(raw.seen) ? raw.seen.filter((k) => KINDS.includes(k)) : [], slips: Number(raw.slips) || 0, ended: Number(raw.ended) || 0 };
} catch {
  /* はじめての人 */
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    /* 残せなくても遊べる */
  }
};
let s = null; // 朝の店と、いまの紙
let morning = {};
let mode = 'edit'; // edit show night end
let word = null;
let thing = null;
let show = null;
let misses = 0;
let hints = 0;
let deps = {};
let dawned = 0;
let sure = false; // 何も変えずにあけるときは、1回たしかめる
const heard = new Set(); // もう読んだ場面は、はじめから全部出す
/** game.js から: { send, home } */
export const connect = (o) => (deps = o);
export const noteOf = () => (kept.s ? `${DAYS[kept.s.day].t}から` : kept.ended ? `貼った紙 ${kept.seen.length}/${KINDS.length}種類` : 'この店長は、いないことにします');
export const began = () => kept.s !== null || kept.ended > 0;

export function week(fresh = false) {
  if (fresh || !kept.s) {
    kept.s = begin();
    kept.slips = 0;
  }
  dawn(kept.s);
}
function dawn(next) {
  s = { ...next, put: { ...next.put } };
  morning = { ...next.put };
  kept.s = structuredClone(next);
  save();
  word = null;
  thing = null;
  misses = 0;
  hints = 0;
  mode = 'edit';
  dawned = performance.now();
  sure = false;
  $('app').dataset.screen = 'kami';
  paint();
  tell([
    '下の「いない」を押して、だれのことかを店の中からえらんでください。',
    '「店長」の紙がとどきました。田所さんに、きのうと同じ手はききません。',
    '雨です。「わざと」の紙がとどきました。はがすのは何枚でも。',
    '「売り物」の紙がとどきました。',
    '「お客」の紙がとどきました。',
    '本部が、店に紙を貼っていきました。',
    'きょうは紙がありません。はがすことだけできます。',
  ][s.day]);
}
const short = (k) => SHORT[k] ?? NAME[k];
const left = () => DAYS[s.day].papers - used(morning, s.put);
const words = () => ORDER.slice(0, DAYS[s.day].words);
/** 文の帯: 何も持っていないときは、いま起きたことが出る */
let note = '';
function tell(text) {
  note = text;
  $('kamiSay').textContent = text;
  if (mode === 'edit') desk();
}
function paint(only = null) {
  const here = guests(s).filter((k) => k !== 'N' && k !== 'Z');
  const all = targets(s);
  const at = (k) => here.indexOf(k);
  const back = all.filter((k) => ['T', 'W', 'N', 'A'].includes(k));
  const front = all.filter((k) => !back.includes(k));
  // 話しているあいだ、まだ来ていない人は出さない
  const hidden = (k) => only && here.includes(k) && !only.includes(k) && !wordsOf(s, k).length;
  const d = (k) => (hidden(k) ? '' : draw(s, k, at(k)));
  $('kamiArt').innerHTML = `<svg viewBox="0 0 360 270" aria-hidden="true">${room(s)}${back.map(d).join('')}${COUNTER}${front.map(d).join('')}</svg>`;
  $('kamiTap').innerHTML = mode !== 'edit' ? '' : all.map((k) => {
    const [x, y, w, h] = spot(s, k, at(k));
    // 上に出ている紙も、押せる所に入れる
    const up = k === 'W' || k === 'A' || k === 'N' ? 0 : wordsOf(s, k).length * 19;
    const top = k === 'W' ? 0 : k === 'N' ? y - h / 2 : k === 'A' ? y - h / 2 : y - h - up;
    const on = wordsOf(s, k).map((q) => TRUE[q].t).join('、');
    return `<button data-k="${k}" aria-label="${NAME[k]}${on ? `（${on}）` : ''}" aria-pressed="${thing === k}" data-can="${word && s.put[word] !== k ? 'yes' : 'no'}" style="left:${((x - w / 2) / 360) * 100}%;top:${(top / 270) * 100}%;width:${(w / 360) * 100}%;height:${((h + up) / 270) * 100}%"></button>`;
  }).join('');
  $('kamiDay').textContent = `${DAYS[s.day].t}`;
  $('kamiDesk').dataset.mode = mode;
  if (mode === 'edit') desk();
}
function desk() {
  const put = word ? s.put[word] : null;
  const who = thing ?? put;
  const n = left();
  $('kamiDesk').innerHTML = `<ul class="want">${guests(s).map((k) => `<li><b>${NAME[k]}</b><span>${wantOf(s, k)}</span></li>`).join('')}</ul>
${note && !(word && put) ? `<p class="kamiLine note">${note}</p>` : `<p class="kamiLine"><span>この<i>${who ? short(who) : '　　　'}</i>は<i>${word ? called(word, who ?? 'T') : '　　　'}</i>${word && word !== 'inai' ? 'という' : ''}ことにします</span>${put ? '<button id="kamiOff">はがす</button>' : ''}</p>`}
<div class="words">${words().map((w, i) => `<button data-w="${w}" aria-pressed="${word === w}" aria-keyshortcuts="${i + 1}"><b>${TRUE[w].t}</b><small>${s.put[w] ? short(s.put[w]) : '―'}</small></button>`).join('')}</div>
<div class="kamiActs">${misses >= 2 ? '<button class="btn" id="kamiHint">ヒント</button>' : ''}<span class="papers">${DAYS[s.day].papers ? `きょうの紙 あと<b>${n}</b>枚` : 'きょうの紙はない'}</span><button class="btn main" id="kamiOpen">店をあける</button></div>`;
}
function pick(w) {
  if (mode !== 'edit' || !words().includes(w)) return;
  if (thing && s.put[w] !== thing) {
    word = w;
    return post(thing);
  }
  thing = null;
  word = word === w ? null : w;
  play.take();
  tell('');
  paint();
}
function touch(k) {
  if (mode !== 'edit') return;
  if (word && !thing && s.put[word] !== k) return post(k);
  // 貼ってある物を押すと、その紙が出て、はがせる。もう一度押すと、つぎの紙
  const on = wordsOf(s, k);
  const i = thing === k && word ? on.indexOf(word) + 1 : 0;
  if (thing === k && i >= on.length) thing = null;
  else thing = k;
  word = thing ? (on[i] ?? null) : null;
  play.take();
  tell('');
  paint();
}
function post(k) {
  const w = word;
  thing = null;
  const old = s.put[w];
  if (old === k) return paint();
  if (!allowed(w, k)) {
    tell('子どもに値札はつけられません。');
    play.bonk();
    return paint();
  }
  const next = { ...s.put, [w]: k };
  if (used(morning, next) > DAYS[s.day].papers) {
    word = null;
    tell(DAYS[s.day].papers ? `きょう新しく貼れる紙は${DAYS[s.day].papers}枚です。べつの紙をはがすと、貼れます。` : 'きょうは紙がありません。はがすことだけできます。');
    play.bonk();
    return paint();
  }
  s.put = next;
  word = null;
  play.put();
  const id = `${w}:${k}`;
  if (!kept.seen.includes(id)) {
    kept.seen.push(id);
    save();
  }
  tell(SAY[w][k] ?? `${NAME[k]}は「${TRUE[w].t}」ということになった。`);
  paint();
}
function off() {
  const k = s.put[word];
  if (!k) return;
  const w = word;
  const next = { ...s.put };
  thing = null;
  delete next[w];
  s.put = next;
  word = null;
  play.take();
  tell(w === 'inai' ? `${NAME[k]}は、${'AWN'.includes(k) ? 'ある' : 'いる'}ことにもどった。` : `${NAME[k]}の「${TRUE[w].t}」をはがした。`);
  paint();
}
/** 2回だめだったら。1回めは使う紙、2回めは貼る所 */
function hint() {
  const near = (p) => ORDER.filter((w) => (p.put[w] ?? null) !== (s.put[w] ?? null)).length;
  const best = tryAll({ ...s, put: morning }).wins.sort((a, b) => near(a) - near(b))[0].put;
  const w = ORDER.find((q) => best[q] && best[q] !== s.put[q]) ?? ORDER.find((q) => s.put[q] && !best[q]);
  hints += 1;
  if (!w) return tell('いまの紙のまま、店をあけてみてください。');
  tell(!best[w] ? `「${TRUE[w].t}」の紙は、はがしたほうがよさそうです。` : hints % 2 ? `「${TRUE[w].t}」の紙を${s.put[w] ? 'べつの所へ' : '使います'}。` : `「${TRUE[w].t}」の紙を、${NAME[best[w]]}に。`);
}
function start() {
  if (performance.now() - dawned < 700) return; // 連打で、貼る前にあけてしまわない
  if (!sure && ORDER.every((w) => (s.put[w] ?? null) === (morning[w] ?? null))) {
    sure = true;
    return tell(`まだ、${DAYS[s.day].papers ? '紙を貼っていません' : '何もはがしていません'}。このままあけるなら、もう一度。`);
  }
  sure = false;
  mode = 'show';
  word = null;
  thing = null;
  const r = open(s);
  show = { r, i: 0, n: first(r.scenes[0]) };
  play.out();
  scene();
}
const first = (c) => (heard.has(c.lines.join()) ? c.lines.length : 1);
function scene() {
  const { r, i, n } = show;
  const c = r.scenes[i];
  const last = n >= c.lines.length;
  // 売れたものは、売れたあと絵からも消える
  const sold = r.scenes.slice(0, i).map((q) => q.sold).filter(Boolean);
  const real = s;
  s = { ...s, gone: [...s.gone, ...sold] };
  paint([c.k]);
  s = real;
  tell('');
  if (last) heard.add(c.lines.join());
  const lines = c.lines.slice(0, n);
  const done = last && i === r.scenes.length - 1;
  $('kamiDesk').innerHTML = `<div class="scene" data-ok="${last ? (c.ok ? 'yes' : 'no') : ''}"><h3>${NAME[c.k]}</h3>${lines.map((t, q) => `<p class="${/「/.test(t) ? 'talk' : ''}${q === n - 1 ? ' new' : ''}">${t}</p>`).join('')}</div>
<div class="kamiActs"><button class="btn main" id="kamiNext">${!done ? 'つぎへ' : r.ok ? '店をしめる' : '朝にもどる'}</button></div>`;
  if (last && !c.ok) $('kamiArt').querySelector(`[data-k="${c.k}"] .body`)?.classList.add('bad');
  $('kamiNext').focus({ preventScroll: true });
}
function step() {
  if (mode === 'show') {
    const { r } = show;
    const c = r.scenes[show.i];
    if (show.n < c.lines.length) {
      show.n += 1;
      if (show.n === c.lines.length) (c.ok ? play.land : play.fell)();
      else play.take();
      return scene();
    }
    if (show.i < r.scenes.length - 1) {
      show.i += 1;
      show.n = first(r.scenes[show.i]);
      play.edge();
      return scene();
    }
    if (!r.ok) {
      misses += 1;
      kept.slips += 1;
      save();
      mode = 'edit';
      dawned = performance.now();
      sure = false;
      note = '朝です。貼った紙はそのままです。';
      return paint();
    }
    return r.next.day < DAYS.length ? close(r.next) : finish(r.next);
  }
  if (mode === 'night') return dawn(show.next);
}
function close(next) {
  mode = 'night';
  show = { next };
  play.done();
  const line = night(s);
  s = { ...s, gone: next.gone };
  paint([]);
  $('kamiDesk').innerHTML = `<div class="scene night"><h3>${DAYS[s.day].t}の夜</h3><p class="new">${line}</p></div><div class="kamiActs"><button class="btn main" id="kamiNext">${DAYS[next.day].t}</button></div>`;
  kept.s = structuredClone(next);
  save();
  $('kamiNext').focus({ preventScroll: true });
}
function finish(next) {
  mode = 'end';
  play.done();
  paint();
  const papers = Object.values(s.put).length;
  const w = wordsOf(s, 'N')[0];
  const bosses = next.week.map((d, i) => `${DAYS[i].t[0]} ${d.boss ? short(d.boss) : 'いない'}`);
  $('kamiDesk').innerHTML = `<div class="scene ending"><h3>日曜日の夜</h3><p class="new">${w ? `閉店の紙の上に、紙が1枚のこっている。「この閉店は${TRUE[w].line}」。だれも、はがさない。` : papers ? '閉店の紙は、もうない。店はあしたもあく。' : '紙は、もう1枚もない。店はあしたもあく。'}</p><h3>今週の店長</h3><ol>${bosses.map((t) => `<li><b>${t[0]}</b>${t.slice(2)}</li>`).join('')}</ol><p class="count">朝にもどった回数 ${kept.slips}　貼った紙 ${kept.seen.length}/${KINDS.length}種類</p></div><div class="kamiActs"><button class="btn" id="kamiHome">はじめの画面</button><button class="btn main" id="kamiAgain">べつの1週間</button></div>`;
  const slips = kept.slips;
  kept.ended += 1;
  kept.s = null;
  save();
  const sold = Object.values(next.sold).map((k) => short(k));
  deps.send?.(`今週の店長\n${bosses.join('\n')}\n${sold.length ? `売れたもの: ${sold.join('、')}\n` : ''}${absent(next) >= 4 ? '本物の店長は、ほとんど、いないことになっていました。' : `朝にもどった回数 ${slips}`}`, picture());
}
/** 送る絵: 土曜までに貼った紙のまま、店長が変わった日の店 */
let shot = null;
function picture() {
  return shot;
}
export function snap() {
  // SVG を先に絵にしておく（送るときに待たない）
  const t = { ...begin(), day: 2, put: { inai: 'T', tencho: 'K', wazato: 'A' } };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="960" viewBox="0 0 360 270" font-family="'Hiragino Sans','Noto Sans JP',sans-serif" font-weight="900">${room(t)}${['T', 'W', 'A'].map((k) => draw(t, k, 0)).join('')}${COUNTER}${draw(t, 'K', 0)}${draw(t, 'D', 0)}${draw(t, 'P', 1)}</svg>`;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 960;
    c.getContext('2d').drawImage(img, 0, 0);
    try {
      shot = c.toDataURL('image/jpeg', 0.84);
    } catch {
      /* 絵なしで送る */
    }
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
$('kami').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return void (mode === 'show' && e.target.closest('.scene, #kamiShop') && step());
  if (b.dataset.w) pick(b.dataset.w);
  else if (b.dataset.k) touch(b.dataset.k);
  else if (b.id === 'kamiOff') off();
  else if (b.id === 'kamiHint') hint();
  else if (b.id === 'kamiOpen') start();
  else if (b.id === 'kamiNext') step();
  else if (b.id === 'kamiAgain') week(true);
  else if (b.id === 'kamiHome' || b.id === 'kamiBack') deps.home?.();
});
addEventListener('keydown', (e) => {
  if ($('app').dataset.screen !== 'kami' || !$('over').hidden) return;
  const w = words()[Number(e.key) - 1];
  if (w && mode === 'edit') return pick(w);
  const go = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (go && mode === 'edit') {
    e.preventDefault();
    const list = [...$('kamiTap').children].sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left));
    const i = list.indexOf(document.activeElement);
    list[i < 0 ? 0 : (i + go + list.length) % list.length]?.focus();
  }
  if (e.key === ' ' && !e.repeat && !document.activeElement?.closest?.('button')) {
    e.preventDefault();
    if (mode === 'edit') start();
    else step();
  }
});
