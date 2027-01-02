/* スーパーにスナイパー: 画面と進みかた。言葉のしくみは logic.js、絵は e-*.js */
import { judge, mask, shape, tray } from './logic.js';
import { DEFS } from './pen.js';
import { SCENES } from './scenes.js';
import { hush, sfx, sound } from './sound.js';

const SLUG = 'super-sniper';
const $ = (id) => document.getElementById(id);
const app = $('app');
const svg = $('scene');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k) => {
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
    /* 覚えられない所では、覚えない */
  }
};
const save = (() => {
  const d = load(`${SLUG}:kiroku`) ?? {};
  const now = SCENES.find((s) => s.id === d.now?.id);
  return {
    /** 絵ごとの、教えてもらった字のいちばん少ない数 */
    done: Object.fromEntries(SCENES.flatMap((s) => (Number.isFinite(d.done?.[s.id]) ? [[s.id, d.done[s.id]]] : []))),
    /** とちゅうの絵 */
    now: now ? { id: now.id, found: now.words.map((w) => w.id).filter((id) => Array.isArray(d.now.found) && d.now.found.includes(id)), hints: Number(d.now.hints) || 0, wrong: Number(d.now.wrong) || 0 } : null,
  };
})();
sound.on = load(`${SLUG}:muted`) !== true;
const isDone = (s) => Object.hasOwn(save.done, s.id);
const nextScene = () => SCENES.find((s) => s.id === save.now?.id) ?? SCENES.find((s) => !isDone(s)) ?? SCENES[0];
function keep() {
  write(`${SLUG}:kiroku`, save);
  const n = Object.keys(save.done).length;
  if (n) write(`arcade:record:${SLUG}`, { label: `絵 ${n}枚・${SCENES.filter(isDone).reduce((sum, s) => sum + s.words.length + 1, 0)}語を見つけた`, updatedAt: Date.now() });
}

/* ---- いまの絵 ---- */
const g = { s: SCENES[0], found: [], order: [], sel: '', fill: [], given: [], letters: [], out: [], hints: 0, wrong: 0, busy: false, over: false };
let timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
const all = () => [...g.s.words, g.s.last];
const word = (id) => all().find((w) => w.id === id);
/* 10から上は「つ」と言わない */
const ko = (n) => (n < 10 ? `${n}つ` : `${n}個`);
const cardsNow = () => (g.found.length >= g.s.words.length ? [g.s.last] : g.s.words);
const say = (t) => {
  $('say').textContent = t;
};

function begin(s, resume = false) {
  timers.forEach(clearTimeout);
  timers = [];
  cancelAnimationFrame(zooming);
  const was = resume && save.now?.id === s.id ? save.now : null;
  Object.assign(g, { s, found: was ? [...was.found] : [], hints: was?.hints ?? 0, wrong: was?.wrong ?? 0, busy: false, over: false, order: s.words.map((w) => w.id), letters: tray(s), out: [] });
  save.now = { id: s.id, found: [...g.found], hints: g.hints, wrong: g.wrong };
  keep();
  app.dataset.screen = 'play';
  $('desk').classList.remove('is-end');
  $('end').hidden = true;
  $('over').hidden = true;
  // カードの多い絵は、せまい画面で小さく並べる
  $('desk').classList.toggle('is-many', s.words.length > 9);
  svg.setAttribute('class', `scene-${s.id}`);
  svg.setAttribute('viewBox', '0 0 800 760');
  svg.setAttribute('aria-label', s.name);
  svg.innerHTML = DEFS + s.svg + '<g id="tags"></g>';
  svg.querySelectorAll('.o').forEach((el, i) => {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', '絵の中の物');
    el.style.setProperty('--i', i);
  });
  for (const id of g.found) tag(word(id));
  $('tray').replaceChildren(
    ...g.letters.map((c, i) => {
      const b = document.createElement('button');
      b.className = 'kana';
      b.textContent = c;
      b.onclick = () => put(i);
      return b;
    }),
  );
  $('tray').classList.remove('is-rest');
  $('tray').style.minHeight = '';
  if (g.found.length === s.words.length) rest();
  pick(cardsNow().find((w) => !g.found.includes(w.id)).id);
  say(was?.found.length ? 'つづきからです。' : (s.intro ?? `「${s.open.join('」と「')}」の入った言葉が${s.words.length}つ。絵の中の物も押せます。`));
}
const holes = (w) => [...w.word].filter((c) => !g.s.open.includes(c));
function spend(c) {
  const i = g.letters.findIndex((l, at) => l === c && !g.out.includes(at));
  if (i >= 0) g.out.push(i);
  return i;
}
/** 見つけた言葉の字。ぜんぶ見つかるまでは手もとに残しておく（へっていくと、のこりから答えが絞れてしまう） */
const spent = () => {
  for (const id of g.found) for (const c of holes(word(id))) spend(c);
};
/** のこった字だけを、まん中に集める */
function rest() {
  if (!g.out.length) spent();
  const t = $('tray');
  t.style.minHeight = `${t.offsetHeight}px`;
  t.classList.add('is-rest');
}
/** さいごのカードの前に、使った字がつぎつぎに落ちて、のこりが見える */
function fall() {
  g.busy = true;
  g.sel = '';
  g.fill = [];
  paint();
  later(() => {
    spent();
    const gone = [...$('tray').children].filter((b, i) => used(i));
    const gap = calm ? 0 : Math.min(60, 1300 / gone.length);
    gone.forEach((b, i) => later(() => {
      b.classList.add('is-falling');
      if (i % 3 === 0) sfx.drop(i / gone.length);
    }, i * gap));
    later(() => {
      gone.forEach((b) => b.classList.remove('is-falling'));
      g.busy = false;
      rest();
      pick(g.s.last.id);
      say('字が少しのこりました。まだ何かいます。');
    }, gone.length * gap + (calm ? 0 : 420));
  }, calm ? 200 : 1000);
}
/** いま書いている字は、手もとからなくなる */
const used = (i) => g.out.includes(i) || g.fill.includes(i);

function pick(id) {
  g.sel = id;
  g.fill = id ? holes(word(id)).map(() => null) : [];
  g.given = [];
  paint();
}
function paint() {
  const left = g.s.words.length - g.found.filter((id) => id !== g.s.last.id).length;
  $('count').textContent = g.over ? g.s.name : left ? `${g.s.name}　あと${ko(left)}` : 'のこった字でさいごの1つ';
  const boxes = [...g.order, ...(left ? [] : [g.s.last.id])].map((id) => {
    const w = word(id);
    const done = g.found.includes(w.id);
    const on = !done && w.id === g.sel;
    const b = document.createElement('button');
    b.className = `word${done ? ' is-done' : ''}${on ? ' is-on' : ''}`;
    b.dataset.id = w.id;
    let at = 0;
    const first = g.fill.indexOf(null);
    b.innerHTML = shape(w.word, g.s.open)
      .map((c, n) => {
        if (c) return `<i class="open">${c}</i>`;
        if (done) return `<i>${[...w.word][n]}</i>`;
        const h = at++;
        const v = on && g.fill[h] !== null ? g.letters[g.fill[h]] : '';
        return `<i class="hole${on && h === first ? ' next' : ''}">${v}</i>`;
      })
      .join('');
    b.setAttribute('aria-label', done ? w.word : mask(w.word, g.s.open));
    if (on) b.setAttribute('aria-current', 'true');
    b.onclick = () => (done ? look(w.id) : !g.busy && w.id !== g.sel && (sfx.look(), pick(w.id)));
    return b;
  });
  const had = document.activeElement?.closest?.('.word')?.dataset.id;
  $('cards').replaceChildren(...boxes);
  if (had) boxes.find((b) => b.dataset.id === had)?.focus({ preventScroll: true });
  [...$('tray').children].forEach((b, i) => b.classList.toggle('is-out', used(i)));
  $('back').disabled = g.fill.every((v) => v === null);
}
function put(i) {
  if (g.busy || g.over || used(i)) return;
  if (!g.sel) {
    sfx.back();
    return say('先にうめるカードを押してください。');
  }
  const at = g.fill.indexOf(null);
  if (at < 0) return;
  g.fill[at] = i;
  sfx.put(g.fill.filter((v) => v !== null).length);
  paint();
  if (!g.fill.includes(null)) check();
}
function back() {
  if (g.busy || g.over) return;
  const at = g.fill.findLastIndex((v) => v !== null);
  if (at < 0) return;
  g.fill[at] = null;
  sfx.back();
  paint();
}
function check() {
  let at = 0;
  const text = shape(word(g.sel).word, g.s.open).map((c) => c ?? g.letters[g.fill[at++]]).join('');
  const r = judge(g.s, g.found, text);
  g.busy = true;
  if (r.kind === 'ok') return later(() => found(r.id), 180);
  if (r.kind === 'no') g.wrong += 1;
  later(() => {
    sfx.no();
    say(r.say);
    $('cards').querySelector('.is-on')?.classList.add('shake');
  }, 160);
  later(() => {
    g.busy = false;
    pick(g.sel);
  }, 1000);
}
function found(id) {
  g.busy = false;
  g.found.push(id);
  const w = word(id);
  if (id === g.s.last.id) return finish(w);
  sfx.found();
  tag(w);
  hop(id, 'hit');
  const left = g.s.words.filter((v) => !g.found.includes(v.id));
  save.now = { id: g.s.id, found: [...g.found], hints: g.hints, wrong: g.wrong };
  keep();
  say(`「${w.word}」、いました。${left.some((v) => v.word === w.word) ? 'もう1つ、同じ名前がいます。' : left.length ? '' : '使った字が落ちます。'}`);
  // 押したカードがうまるように、同じ形どうしで席をかわる
  const [a, b] = [g.order.indexOf(g.sel), g.order.indexOf(id)];
  [g.order[a], g.order[b]] = [g.order[b], g.order[a]];
  // 次のカードは自分でえらぶ。勝手に移ると、思いついた言葉が別の形に入った
  if (!left.length) return fall();
  pick(left.length > 1 ? '' : left[0].id);
}
function hop(id, name) {
  const el = svg.querySelector(`.o[data-id="${id}"]`);
  if (!el) return;
  el.classList.remove('hit', 'looked');
  void el.getBoundingClientRect();
  el.classList.add(name);
  later(() => el.classList.remove(name), 750);
}
/** 見つけた物に、名前のラベルをはる */
function tag(w, end = false) {
  const [x, y] = w.label;
  const wide = [...w.word].length * 27 + 20;
  const letters = [...w.word].map((c, i) => `<tspan x="${x - wide / 2 + 23.5 + i * 27}"${g.s.open.includes(c) ? ' fill="#d8351f"' : ''}>${c}</tspan>`).join('');
  $('tags').insertAdjacentHTML('beforeend', `<g class="tag${end ? ' is-end' : ''}" transform="translate(${x} ${y}) scale(${w.big ?? 1}) translate(${-x} ${-y})"><g><rect x="${x - wide / 2 + 4}" y="${y - 17}" width="${wide}" height="42" fill="#1c2140"/><rect x="${x - wide / 2}" y="${y - 21}" width="${wide}" height="42" fill="#fff"/><text class="n" y="${y + 10}" font-size="27" text-anchor="middle" fill="#1c2140">${letters}</text></g></g>`);
}
function look(id) {
  if (g.over) return;
  hop(id, 'looked');
  sfx.look();
  const w = g.s.words.find((v) => v.id === id);
  if (g.found.length === g.s.words.length) return say(g.s.last.hint);
  if (!w) return say(g.s.others[id] ?? '');
  say(g.found.includes(id) ? `${w.word}。${w.hint}` : w.hint);
}

/* ---- さいごの1語 ---- */
const FAR = { zoo: [-330, -640, 1460, 1720], sabaku: [-620, 40, 1420, 1000], uchuu: [-170, -120, 1140, 1083], hara: [-480, -420, 1800, 1710] };
let zooming = 0;
function zoom(to, ms) {
  const from = [0, 0, 800, 760];
  const t0 = performance.now();
  const step = (t) => {
    const q = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / ms));
    const e = q * q * (3 - 2 * q);
    svg.setAttribute('viewBox', from.map((v, i) => (v + (to[i] - v) * e).toFixed(1)).join(' '));
    if (q < 1) zooming = requestAnimationFrame(step);
  };
  zooming = requestAnimationFrame(step);
}
function finish(w) {
  g.over = true;
  const { s } = g;
  const first = !isDone(s);
  save.done[s.id] = Math.min(save.done[s.id] ?? Infinity, g.hints);
  save.now = null;
  keep();
  sfx.last();
  paint();
  say('…………');
  $('desk').classList.add('is-end');
  svg.classList.add('is-last');
  if (FAR[s.id]) {
    zoom(FAR[s.id], 2600);
    sfx.far();
  }
  if (s.id === 'super') sfx.straw();
  if (s.id === 'ame') sfx.rise();
  if (s.id === 'pool') svg.querySelectorAll('.st').forEach((el, i) => later(() => sfx.peel(i), Number(el.style.getPropertyValue('--i')) * 200 + 600));
  const wait = calm ? 300 : 3300;
  if (s.id !== 'zoo') later(() => tag(w, true), s.id === 'super' ? 900 : wait - 300);
  later(() => {
    say(w.after);
    result(first);
  }, wait);
}
function result(first) {
  const { s } = g;
  const n = s.words.length + 1;
  const next = SCENES.slice(SCENES.indexOf(s) + 1).find((v) => !isDone(v)) ?? SCENES.find((v) => !isDone(v));
  const end = $('end');
  const bits = [g.hints ? `教えてもらった字 ${g.hints}` : '1字も教わらずに', g.wrong ? `いない言葉 ${g.wrong}回` : ''].filter(Boolean).join('・');
  end.innerHTML = `<h2>「${s.last.word}」で、${ko(n)}ぜんぶ</h2><p>${bits}${first && !next ? '。<br>${SCENES.length}枚の絵をぜんぶ見つけました。' : ''}</p><div class="row"><button class="btn main" id="on">${next ? `つぎは「${next.name}」` : '絵をえらぶ'}</button><button class="btn" id="re">もう1回</button></div>`;
  end.hidden = false;
  $('on').onclick = () => (next ? begin(next) : list());
  $('re').onclick = () => begin(s);
  $('on').focus({ preventScroll: true });
  photo(s).catch(() => undefined).then((image) => {
    if (!g.over || g.s !== s) return;
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `スーパーにスナイパー「${s.name}」\n${s.words.slice(0, 5).map((w) => mask(w.word, s.open)).join('・')}…\n${ko(n)}ぜんぶ見つけた（${bits}）`, ...(image ? { image } : {}) }, location.origin);
    } catch {
      /* 送れない所では、送らない */
    }
  });
}
/** 送る絵。名前は開いた字だけなので、もらった人への問題になる */
async function photo(s) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const x = c.getContext('2d');
  const body = s.svg.replace(/<g class="(us|bed|note|reach|kame|tansu)"[\s\S]*?<\/g>(?=\n|<\/g>\n|<path|\$|$)/g, '');
  const css = '.us,.bed,.note,.reach,.kame,.tansu{visibility:hidden}.rim *{fill:#fff!important;stroke:#fff!important;stroke-width:22!important;stroke-linejoin:round}';
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="842" height="800" viewBox="0 0 800 760"><style>${css}</style>${DEFS}${body}</svg>`)}`;
  await img.decode();
  await Promise.all([document.fonts.load('30px Moji', 'こ'), document.fonts.load('900 30px Kana', 'ス')]);
  x.fillStyle = '#1d6f70';
  x.fillRect(0, 0, 1280, 800);
  x.drawImage(img, 0, 0);
  x.fillStyle = '#ffffff';
  x.font = '34px Moji, sans-serif';
  x.fillText('この絵の中に', 876, 78);
  s.words.forEach((w, i) => {
    const y = 108 + i * 68;
    x.fillStyle = '#fcf3df';
    x.fillRect(876, y, [...w.word].length * 46 + 22, 56);
    x.font = '900 36px Kana, sans-serif';
    [...w.word].forEach((ch, n) => {
      const open = s.open.includes(ch);
      x.fillStyle = open ? '#d8351f' : '#1c2140';
      if (open) x.fillText(ch, 892 + n * 46, y + 41);
      else x.fillRect(890 + n * 46, y + 44, 36, 4);
    });
  });
  return c.toDataURL('image/jpeg', 0.86);
}
function hint() {
  if (g.busy || g.over) return;
  if (!g.sel) return say('先に教わるカードを押してください。');
  const w = word(g.sel);
  const right = holes(w);
  // まちがった字は、手もとへもどす
  const at = right.findIndex((c, i) => g.fill[i] === null || g.letters[g.fill[i]] !== c);
  if (at < 0) return;
  for (let i = at; i < g.fill.length; i += 1) g.fill[i] = null;
  g.fill[at] = g.letters.findIndex((c, i) => c === right[at] && !used(i));
  g.hints += 1;
  sfx.put(at + 1);
  say(w.hint);
  hop(w.id, 'looked');
  paint();
  if (!g.fill.includes(null)) check();
}

/* ---- 重ねる紙 ---- */
let from = null;
function sheet(html) {
  from = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').querySelector('button')?.focus({ preventScroll: true });
}
function shut() {
  $('over').hidden = true;
  from?.focus?.({ preventScroll: true });
}
function list() {
  sheet(`<h2 id="cardTitle">絵をえらぶ</h2><p>字のたりないカードを、絵の中にいる物の名前でうめます。</p>${SCENES.map((s) => `<button class="pick" data-id="${s.id}"><svg viewBox="0 0 800 760" aria-hidden="true">${isDone(s) ? s.svg : `<rect width="800" height="760" fill="#1d6f70"/><text class="n" x="400" y="490" font-size="${s.mark ? 180 : s.open.length > 1 ? 300 : 400}" text-anchor="middle" fill="#fcf3df">${s.mark ?? s.open.join('')}</text>`}</svg><span><b>${s.name}</b><small>${s.about ?? `「${s.open.join('」「')}」の入った言葉`}${isDone(s) ? `・見つけた${save.done[s.id] ? `（教わった字 ${save.done[s.id]}）` : '（教わらずに）'}` : ''}</small></span></button>`).join('')}<button class="btn" id="shut">とじる</button>`);
  $('card').querySelectorAll('.pick').forEach((b) => (b.onclick = () => begin(SCENES.find((s) => s.id === b.dataset.id), true)));
  $('shut').onclick = shut;
}
function help() {
  sheet('<h2 id="cardTitle">遊び方</h2><p>カードのあいた所を、絵の中にいる物の名前でうめます。</p><p>絵の中の物を押すと、ひとこと教えてくれます。</p><button class="btn" id="shut">とじる</button>');
  $('shut').onclick = shut;
}
function title() {
  timers.forEach(clearTimeout);
  timers = [];
  app.dataset.screen = 'title';
  const n = nextScene();
  $('goNote').textContent = SCENES.every(isDone) && !save.now ? `${SCENES.length}枚ぜんぶ見つけました` : `${SCENES.indexOf(n) + 1}枚め「${n.name}」`;
  marks();
}
function marks() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('sound').setAttribute('aria-pressed', String(sound.on));
}
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  marks();
  sfx.look();
}

svg.addEventListener('click', (e) => {
  const el = e.target.closest?.('.o');
  if (el) look(el.dataset.id);
});
$('go').onclick = () => (sfx.wake(), SCENES.every(isDone) && !save.now ? list() : begin(nextScene(), true));
$('goSagasu').onclick = () => (sfx.wake(), list());
$('goHelp').onclick = help;
$('titleSound').onclick = toggle;
$('sound').onclick = toggle;
$('home').onclick = title;
$('back').onclick = back;
$('hint').onclick = hint;
$('over').onclick = (e) => e.target === $('over') && shut();
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return $('over').hidden ? app.dataset.screen !== 'title' && title() : shut();
  if (!$('over').hidden || app.dataset.screen !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.o')) {
    e.preventDefault();
    look(e.target.closest('.o').dataset.id);
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    back();
  } else if (/^Arrow/.test(e.key) && !g.busy && !g.over) {
    e.preventDefault();
    const open = (cardsNow().length > 1 ? g.order.map(word) : cardsNow()).filter((w) => !g.found.includes(w.id));
    const at = open.findIndex((w) => w.id === g.sel);
    pick(open[(Math.max(at, 0) + (at < 0 ? 0 : /Left|Up/.test(e.key) ? open.length - 1 : 1)) % open.length].id);
  } else if (e.key === 'm' || e.key === 'M') toggle();
});
document.fonts?.load('900 20px Kana', 'ス');
/* 「字をうつ」は「アイスのアをうつ」になった。その数がのこった「あなたの記録」を、絵の数に書きなおす */
try {
  if (localStorage.getItem(`arcade:record:${SLUG}`)?.includes('全員が喜んだ')) {
    localStorage.removeItem(`arcade:record:${SLUG}`);
    keep();
  }
} catch {
  /* 読めない所では、そのまま */
}
title();
