import { ANIMALS, after, build, dailyIndex, hiragana, how, pass, rng, seeks, shuffle, solve, tag, touched, why } from './logic.js';
import { ART, SAY } from './animals.js';
import { ADDED_IN_FRONT, CHAPTERS, DAILY, DAILY_SIZE } from './stages.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'tanuki-ga-tooru';
const app = $('app');
const pic = (name) => `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[name]}</svg>`;
const ymd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const STAGES = CHAPTERS.flatMap((c) => c.stages.map((s) => ({ s, size: c.size, only: c.only })));

/* ---- 記録 ---- */
const KEY = `${SLUG}:save`;
const save = (() => {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    /* はじめから */
  }
  const list = (v, ok) => (Array.isArray(v) ? [...new Set(v.filter(ok))] : []);
  return {
    met: list(d.met, (x) => ANIMALS.includes(x)),
    v: 2,
    // v のない記録は、はじめの章を前に足す前のもの
    solved: list(Array.isArray(d.solved) && d.v !== 2 ? d.solved.map((x) => x + ADDED_IN_FRONT) : d.solved, (x) => Number.isInteger(x) && x >= 0 && x < STAGES.length),
    daily: list(d.daily, (x) => typeof x === 'string'),
    // 解いた問題で、何回通ったか。3回通った動物の読みかたは、しずかに出す
    uses: Object.fromEntries(Object.entries(d.uses ?? {}).filter(([a, n]) => ANIMALS.includes(a) && Number.isInteger(n) && n > 0)),
    rules: d.rules === 3 ? 3 : 0, // 遊び方を変えたら、番号を上げてもう1回だけ出す
    mute: d.mute === true,
    at: Number.isInteger(d.at) && d.at >= 0 && d.at < STAGES.length ? d.at : 0, // さいごに開いた問題。とばした章へは、もどさない
  };
})();
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    const n = save.solved.length + save.daily.length;
    if (n) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${n}問・ずかん ${save.met.length}/${ANIMALS.length}`, updatedAt: Date.now() }));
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
const tone = (freq, at = 0, len = 0.12, type = 'triangle', vol = 0.15, to = freq) => {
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
const SCALE = [392, 494, 587, 698, 784];
/** 動物が乗る音と、字が変わる音。ぬけるときは下がる。 */
const passSound = (n, shrink) => {
  tone(150, 0, 0.09, 'sine', 0.25, 90);
  tone(SCALE[n % 5], 0.16, 0.16, 'triangle', 0.15, shrink ? SCALE[n % 5] / 2 : SCALE[n % 5]);
};
const winSound = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3));

/* ---- いまの問題 ---- */
let mode; // { kind: 'stage', n } | { kind: 'daily' } | { kind: 'free' }
let game; // { word, goal, note, steps, hand }
let line = []; // 通った動物
let hinted = 0;
let over = false;
let day = ymd();
let page = 0;
let missed = false; // この問題で、ちがう動物を押したか
let clean = 0; // まよわず解いた数
const words = () => line.reduce((all, a) => [...all, after(a, all[all.length - 1])], [game.word]);

function open(next) {
  mode = next;
  if (mode.kind === 'stage') {
    game = build(STAGES[mode.n].s, STAGES[mode.n].size, STAGES[mode.n].only);
    save.at = mode.n;
  } else if (mode.kind === 'daily') {
    day = ymd();
    game = build(DAILY[dailyIndex(day, DAILY.length)], DAILY_SIZE);
  } else {
    game = { word: mode.word ?? 'たぬき', goal: '', steps: 5, hand: [] };
    page = 0;
  }
  begin();
}
/** 遊び方は、名前の形が新しくなる問題で、1つずつ言う（例に出す動物は、その問題の候補にいて、答えではないもの）。 */
const LESSONS = {
  0: '「くわがた」が通ると、「くわ」が「た」になる。「うめ」にできるのは？',
  6: '名前に「が」がなくても同じ。「わし」は「わ」が「し」に。',
  7: '動物の下の小さな字がその動物のすること。',
};
function begin() {
  line = [];
  hinted = 0;
  over = false;
  missed = false;
  for (const node of document.querySelectorAll('.fly, .fallen')) node.remove();
  app.dataset.screen = 'play';
  const free = mode.kind === 'free';
  $('road').dataset.few = free ? 0 : game.steps;
  $('road').style.setProperty('--rows', free ? 6 : game.steps + 2);
  $('ask').hidden = !free || !!mode.word;
  $('aim').hidden = free;
  $('done').hidden = true;
  $('hand').hidden = $('msg').hidden = $('tools').hidden = false;
  $('hint').textContent = free ? 'できた' : 'ヒント';
  $('where').textContent = mode.kind === 'daily' ? `今日の1問 ${Number(day.slice(5, 7))}/${Number(day.slice(8))}` : free ? '名前を通す' : `${mode.n + 1}問目・${CHAPTERS[chapterOf(mode.n)].name}`;
  if (free) refill();
  const lesson = mode.kind === 'stage' && !save.solved.includes(mode.n) && LESSONS[mode.n];
  say(lesson ? lesson : free ? '動物をおすと、上のことばを通ります' : mode.kind === 'stage' && game.steps === 1 ? `どの動物が通れば「${game.goal}」になる？` : `「${game.word}」を「${game.goal}」に。${game.steps}ひき通ります`);
  draw();
}
const chapterOf = (n) => {
  let i = 0;
  for (let left = n; left >= CHAPTERS[i].stages.length; i++) left -= CHAPTERS[i].stages.length;
  return i;
};
const say = (text, wrong = false) => {
  $('msg').textContent = text;
  $('msg').classList.toggle('wrong', wrong);
  $('undo').classList.toggle('main', wrong);
};

/** passes: いま動物が右から左へ通っていく段。踏まれた字から変わる。 */
const tiles = (list, passes = false) => `<div class="word">${list.map(([c, cls, i]) => `<span class="tile ${cls}" style="animation-delay:${passes ? 0.26 + (list.length - 1 - (i ?? 0)) * 0.1 : 0.16 + (i ?? 0) * 0.05}s">${c}</span>`).join('')}</div>`;

function draw(fresh = -1) {
  const all = words();
  const rows = [];
  $('road').style.setProperty('--n', Math.max(3, ...[...all, game.goal].map((w) => [...w].length)));
  for (let i = 0; i <= game.steps; i++) {
    const a = line[i - 1];
    if (i > line.length) {
      if (mode.kind === 'free' && i > line.length + 1) break;
      rows.push(`<li><span class="spot empty ${i === line.length + 1 && !over ? 'now' : ''}">${i}ぴき目</span><div class="word ghost"></div></li>`);
      continue;
    }
    const made = i ? pass(a, all[i - 1]) : [...all[0]].map((c, k) => [c, k, false]);
    const lost = line[i] ? touched(line[i], all[i]) : [];
    const list = made.map(([c, , isNew], k) => [c, `${isNew ? 'new' : ''} ${isNew && i === fresh ? 'pop' : ''} ${lost.includes(k) ? 'gone' : ''}`, k]);
    rows.push(`<li>${i ? `<button class="spot${i === fresh ? ' in' : ''}" data-back="${i}" ${over ? 'disabled' : ''} aria-label="${a}。ここから先をもどす">${pic(a)}</button>` : `<span class="spot start">${game.steps > 3 ? 'はじめ' : 'この<br>ことばが'}</span>`}${tiles(list, i > 0 && i === fresh && !calm.matches)}</li>`);
  }
  $('chain').innerHTML = rows.join('');
  if (mode.kind !== 'free') {
    $('aim').className = over ? 'won' : '';
    $('aim').innerHTML = `<b>${over ? 'できた！' : game.steps > 3 ? 'めあて' : 'これに<br>なれば'}</b>${tiles([...game.goal].map((c, i) => [c, over ? 'hop' : '', i]))}`;
  }
  // 名前を通すときは、もどしきったら、ことばを入れなおせる。
  const retype = mode.kind === 'free' && !!mode.word && !line.length;
  $('undo').textContent = retype ? 'べつのことば' : '1ぴきもどす';
  $('undo').disabled = !line.length && !retype;
  drawHand();
}
/** 名前の下の読みかた。「し→か」は、変わったあとの字を、上の段と同じ黄色い札にする。 */
const sign = (a) => {
  const rows = tag(a).split('\n').map((t) => {
    const [from, to] = t.split('→');
    return `<span>${to ? `${from}<u></u><i>${to}</i>` : t}</span>`;
  });
  return `<small class="${rows.length > 1 ? 'two' : ''}${save.uses[a] >= 3 ? ' known' : ''}">${rows.join('')}</small>`;
};
/** {漢字|よみ} を、ふりがなに。 */
const ruby = (text) => text.replace(/\{(.+?)\|(.+?)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
function drawHand() {
  const cols = game.hand.length <= 3 ? 3 : game.hand.length <= 6 && mode.kind !== 'free' ? 3 : 4;
  $('hand').style.setProperty('--cols', cols);
  $('hand').innerHTML = game.hand.map((a) => `<button class="beast${line.includes(a) ? ' used' : ''}" data-a="${a}" aria-label="${a}。${how(a)}">${pic(a)}<b${a.length > 5 ? ' class="long"' : ''}>${a}</b>${sign(a)}</button>`).join('') + (mode.kind === 'free' ? '<button class="beast more" data-more><b>ほかの<br>動物</b></button>' : '');
}
/** 名前を通すとき: いまのことばに手を出せる動物を7ひき。 */
function refill() {
  const all = words();
  const word = all[all.length - 1];
  const able = shuffle(ANIMALS.filter((a) => !line.includes(a) && after(a, word)), rng(`${word}${page}`));
  // どのことばにもきく「かえる」「ぞう」ばかりにならないよう、うしろへ。
  able.sort((a, b) => Number(['かえる', 'ぞう'].includes(a)) - Number(['かえる', 'ぞう'].includes(b)));
  const at = able.length > 7 ? (page * 7) % able.length : 0;
  game.hand = [...able.slice(at), ...able.slice(0, at)].slice(0, 7);
}

function press(name, from) {
  if (over || line.includes(name)) return;
  if (line.length >= game.steps) {
    say(mode.kind === 'free' ? '5ひき通りました。「できた」で見せられます' : `${game.steps}ひき通っても「${game.goal}」になりません。通った動物をおすと、もどせます`);
    return shake(from);
  }
  const word = words().at(-1);
  if (!after(name, word)) {
    tone(140, 0, 0.12, 'square', 0.05);
    missed = true;
    const lack = seeks(name).filter((c) => !word.includes(c));
    say(lack.length && lack.length === seeks(name).length ? `「${word}」には${lack.map((c) => `「${c}」`).join('も')}がないので、${name}は通りすぎました` : `${name}は通りすぎました。「${word}」には、することがないようです`);
    return shake(from);
  }
  const box = from.querySelector('svg').getBoundingClientRect();
  const spot = $('chain').children[line.length + 1].firstElementChild.getBoundingClientRect();
  line.push(name);
  const now = words().at(-1);
  passSound(line.length, [...now].length < [...word].length);
  const first = !save.met.includes(name);
  if (first) {
    save.met.push(name);
    keep();
  }
  say(`${why(name)}${first ? 'ずかんにのりました' : `「${now}」になりました`}`);
  if (mode.kind === 'free') {
    page = 0;
    refill();
  }
  const out = dropped(name, word);
  draw(line.length);
  fly(name, box, spot);
  out.forEach(fall);
  if (mode.kind !== 'free' && now === game.goal) finish();
  else if (mode.kind !== 'free' && line.length === game.steps) say(`「${now}」になりました。「${game.goal}」ではありません。もどしてやり直せます`, true);
  $('hand').querySelector('.beast:not(.used)')?.focus({ preventScroll: true });
}
function fly(name, from, to) {
  if (calm.matches || !from.width) return;
  const node = document.createElement('span');
  node.className = 'fly';
  node.innerHTML = pic(name);
  Object.assign(node.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(node);
  const seat = $('chain').querySelector('.in svg');
  if (seat) seat.style.opacity = '0';
  const dx = to.left + to.width / 2 - from.left - from.width / 2;
  const dy = to.top + to.height / 2 - from.top - from.height / 2;
  // とんで、字の右はしに下り、字の上を左へ歩いて、自分の席へ
  const row = $('chain').querySelector('.in + .word');
  const n = row?.children.length || 1;
  const end = (row?.lastElementChild ?? seat).getBoundingClientRect();
  const ex = end.right - from.left - from.width / 2;
  const high = dy - to.height * 0.28;
  const all = 200 + n * 100 + 140;
  const steps = Array.from({ length: n * 2 }, (_, k) => {
    const u = (k + 1) / (n * 2);
    return { transform: `translate(${ex + (dx - ex) * u}px, ${high - (k % 2 ? 0 : 7)}px) rotate(${k % 2 ? 4 : -4}deg)`, offset: (200 + n * 100 * u) / all };
  });
  node.animate([{ transform: 'none' }, { transform: `translate(${ex}px, ${high}px) rotate(-8deg)`, offset: 200 / all }, ...steps, { transform: `translate(${dx}px, ${dy}px)` }], { duration: all }).finished.finally(() => {
    node.remove();
    if (seat) seat.style.opacity = '';
  });
}
/** ぬけて、どの字にもならなかった字の、いまの場所。 */
function dropped(name, word) {
  if (calm.matches || [...after(name, word)].length >= [...word].length) return [];
  const row = $('chain').children[line.length - 1]?.querySelector('.word');
  return touched(name, word).map((k) => {
    const node = row?.children[k];
    return node && { c: node.textContent, box: node.getBoundingClientRect(), size: getComputedStyle(node).fontSize, wait: 260 + (row.children.length - 1 - k) * 100 };
  }).filter(Boolean);
}
function fall({ c, box, size, wait }, i) {
  const node = document.createElement('span');
  node.className = 'fallen';
  node.textContent = c;
  Object.assign(node.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, fontSize: size });
  document.body.append(node);
  const side = 40 + i * 26;
  node
    .animate([{ transform: 'none', easing: 'ease-out' }, { transform: `translate(${side * 0.4}px, -34px) rotate(40deg)`, offset: 0.28, easing: 'ease-in' }, { transform: `translate(${side}px, ${innerHeight - box.top + 60}px) rotate(300deg)` }], { duration: 900, delay: wait, fill: 'backwards' })
    .finished.catch(() => {})
    .finally(() => node.remove());
}
function shake(node) {
  node.classList.remove('shake');
  void node.offsetWidth;
  node.classList.add('shake');
}
function back(to) {
  if (over || !line.length) return;
  missed = true;
  line = line.slice(0, to);
  tone(300, 0, 0.09, 'triangle', 0.12, 220);
  if (mode.kind === 'free') refill();
  say('もどしました');
  draw();
}
function hint() {
  if (over) return; // the word is there already: nothing comes next
  if (mode.kind === 'free') return line.length ? finish() : say('まず動物を1ぴき通してください');
  const word = words().at(-1);
  let path = solve(word, game.goal, game.hand.filter((a) => !line.includes(a)), game.steps - line.length);
  if (!path) {
    // 行きづまり: 正しい所までもどす。
    let k = line.length;
    while (!path) {
      k--;
      path = solve(words()[k], game.goal, game.hand.filter((a) => !line.slice(0, k).includes(a)), game.steps - k);
    }
    line = line.slice(0, k);
    draw();
    say(k ? `${k}ぴき目までは合っています。その次を考えましょう` : '1ぴき目からちがうようです。はじめにもどしました');
    return;
  }
  hinted++;
  missed = true;
  $('hand').querySelector(`[data-a="${path[0]}"]`).classList.add('tip');
  say(`つぎは${path[0]}`);
}

function finish() {
  over = true;
  const free = mode.kind === 'free';
  clean += mode.kind === 'stage' && !missed ? 1 : 0;
  for (const a of line) save.uses[a] = (save.uses[a] ?? 0) + 1;
  if (mode.kind === 'stage' && !save.solved.includes(mode.n)) save.solved.push(mode.n);
  if (mode.kind === 'daily') {
    if (!save.daily.includes(day)) save.daily.push(day);
    save.daily = save.daily.slice(-400);
    markDaily(day);
  }
  keep();
  $('undo').disabled = true;
  setTimeout(() => {
    if (!over) return;
    draw();
    winSound();
    $('hand').hidden = $('msg').hidden = $('tools').hidden = true;
    $('ask').hidden = true;
    $('done').hidden = false;
    const all = words();
    $('note').innerHTML = free ? `「${all[0]}」は、${line.length}ひき通ると「${all.at(-1)}」です。` : ruby(game.note);
    const last = mode.kind === 'stage' && mode.n === STAGES.length - 1;
    if (mode.kind === 'stage' && save.solved.length === STAGES.length) $('note').insertAdjacentHTML('beforeend', `<small>${STAGES.length}問、ぜんぶ通りました。</small>`);
    else if (last) $('note').insertAdjacentHTML('beforeend', `<small>さいごの問題でした。のこりは${STAGES.length - save.solved.length}問です。</small>`);
    else if (mode.kind === 'daily') $('note').insertAdjacentHTML('beforeend', '<small>あしたは、べつのことばが通ります。</small>');
    // 1ぴきずつの問題が、まよわず2つ解けた人には、先の章をすすめる
    const ahead = jump();
    if (ahead) $('note').insertAdjacentHTML('beforeend', `<small>かんたんなら「とばす」で、${ahead.steps}ひき通る問題へ。</small>`);
    $('again').textContent = free ? 'べつのことば' : ahead ? 'とばす' : 'もう一度';
    $('next').textContent = free || last || (mode.kind === 'daily' && save.solved.length === STAGES.length) ? 'はじめの画面へ' : mode.kind === 'daily' ? 'ほかの問題へ' : 'つぎの問題';
    $('next').focus({ preventScroll: true });
    report(all);
  }, calm.matches ? 100 : 700 + [...game.word].length * 100);
}
/** やさしすぎる人の行き先: つぎに通る数がふえる章の、まだ解いていない1問め。 */
function jump() {
  if (mode.kind !== 'stage' || clean < 2 || game.steps > 1) return null;
  const n = STAGES.findIndex(({ s }, i) => i > mode.n + 1 && s[2].split(' ').length > game.steps && !save.solved.includes(i));
  return n < 0 ? null : { n, steps: STAGES[n].s[2].split(' ').length };
}
const firstOpen = () => {
  const free = (_, n) => !save.solved.includes(n);
  const on = STAGES.findIndex((s, n) => n >= save.at && free(s, n));
  return on >= 0 ? on : Math.max(0, STAGES.findIndex(free));
};
function next() {
  if (mode.kind === 'stage' && mode.n < STAGES.length - 1) open({ kind: 'stage', n: mode.n + 1 });
  else if (mode.kind === 'daily' && save.solved.length < STAGES.length) open({ kind: 'stage', n: firstOpen() });
  else title();
}

/* ---- 結果を送る ---- */
function cardSvg(all) {
  const free = mode.kind === 'free';
  const font = 'font-family="Hiragino Sans, Noto Sans JP, Yu Gothic UI, sans-serif" font-weight="900" text-anchor="middle"';
  const row = (word, y, s, bg, ink) => {
    const n = [...word].length;
    const w = Math.min(s, 1120 / n - 12);
    const x0 = 640 - (n * (w + 12) - 12) / 2;
    return [...word].map((c, i) => `<rect x="${x0 + i * (w + 12)}" y="${y}" width="${w}" height="${s}" rx="22" fill="${bg}"/><text x="${x0 + i * (w + 12) + w / 2}" y="${y + s * 0.71}" font-size="${Math.min(w, s) * 0.62}" fill="${ink}" ${font}>${c}</text>`).join('');
  };
  const k = line.length;
  const size = Math.min(220, 1160 / k - 10);
  // 今日の1問の答えは出さない。通った動物は、影だけ。
  const beasts = line
    .map((a, i) => {
      const x = 640 - (k * (size + 10) - 10) / 2 + i * (size + 10);
      return free ? `<svg x="${x}" y="${290 + (220 - size) / 2}" width="${size}" height="${size}" viewBox="0 0 100 100">${ART[a]}</svg>` : `<circle cx="${x + size / 2}" cy="400" r="${size * 0.44}" fill="#1d1b22"/><text x="${x + size / 2}" y="${400 + size * 0.17}" font-size="${size * 0.48}" fill="#ffe500" ${font}>？</text>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><rect width="1280" height="800" fill="#8ccb72"/>${row(all[0], 80, 170, '#fffdf6', '#1d1b22')}${beasts}${row(all.at(-1), 550, 170, '#ffe500', '#1d1b22')}</svg>`;
}
async function report(all) {
  const free = mode.kind === 'free';
  const head = mode.kind === 'daily' ? `たぬきが通ると、たがぬける ${Number(day.slice(5, 7))}/${Number(day.slice(8))}` : 'たぬきが通ると、たがぬける';
  const text = free ? `${head}\n「${all[0]}」は、${line.join('・')}が通ると「${all.at(-1)}」` : `${head}\n「${all[0]}」が「${all.at(-1)}」に。${line.length}ひき通った${hinted ? `（ヒント${hinted}回）` : ''}\nどの動物か、わかる？`;
  const msg = { type: 'arcade:result', slug: SLUG, text };
  try {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cardSvg(all))}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 800;
    c.getContext('2d').drawImage(img, 0, 0);
    msg.image = c.toDataURL('image/jpeg', 0.86);
  } catch {
    /* 絵がなくても、文は送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 単独で開いているとき */
  }
}

/* ---- ずかん・問題の一覧・遊び方 ---- */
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
const turn = (name, at, count) => `<div class="turn"><button class="btn" data-${name}="${at - 1}" ${at ? '' : 'disabled'}>まえ</button><button class="btn main" data-close>とじる</button><button class="btn" data-${name}="${at + 1}" ${at < count - 1 ? '' : 'disabled'}>つぎ</button></div>`;
let bookAt = 0;
function book(at = 0) {
  bookAt = at;
  const per = matchMedia('(min-aspect-ratio: 1/1)').matches ? 12 : 9;
  const list = ANIMALS.slice(at * per, at * per + per);
  sheet(`<h2 id="cardTitle">ずかん<small>${save.met.length} / ${ANIMALS.length}</small></h2><div class="pages">${list.map((a) => (save.met.includes(a) ? `<button class="leaf" data-leaf="${a}">${pic(a)}<b>${a}</b><span>${how(a)}</span></button>` : `<div class="leaf dim">${pic(a)}<b>？</b><span>まだ通っていない</span></div>`)).join('')}</div>${turn('book', at, Math.ceil(ANIMALS.length / per))}`);
}
function leaf(a) {
  sheet(`<h2 id="cardTitle">ずかん</h2><div class="pages"><div class="leaf open">${pic(a)}<b>${a}</b><span>${how(a)}</span><em>${ruby(SAY[a])}</em></div></div><div class="turn"><button class="btn" data-book="${bookAt}">もどる</button><button class="btn main" data-close>とじる</button><span></span></div>`);
}
function list(at = chapterOf(firstOpen())) {
  const from = CHAPTERS.slice(0, at).reduce((n, c) => n + c.stages.length, 0);
  sheet(`<h2 id="cardTitle">${CHAPTERS[at].name}<small>${at + 1} / ${CHAPTERS.length}</small></h2><div class="list">${CHAPTERS[at].stages.map((s, i) => `<button data-stage="${from + i}" class="${save.solved.includes(from + i) ? 'solved' : ''}">${s[0]}<small>${save.solved.includes(from + i) ? `→ ${s[1]}` : `${from + i + 1}`}</small></button>`).join('')}</div>${turn('list', at, CHAPTERS.length)}`);
}
function rules() {
  sheet(`<h2 id="cardTitle">遊び方</h2><div class="rules"><p>動物は名前のとおりのことをします。</p>${[['たがめ', ['た', 'が', 'め'], '「た」が「め」に変わる。', 'かた → かめ'], ['しか', ['し', '', 'か'], '「が」がなくても同じ。', 'いし → いか'], ['たぬき', ['た', '', 'ぬき'], '「た」をぬく。', 'わたし → わし']].map(([a, [from, ga, to], does, eg]) => `<div class="row">${pic(a)}<p><b class="cut"><i>${from}</i>${ga}<i>${to}</i></b>${does}<br><strong>${eg}</strong></p></div>`).join('')}<p>順番に通して、黒いことばにすれば、できあがり。</p></div><button class="btn main" data-close>わかった</button>`);
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('close' in d) close();
  else if (d.book) book(Number(d.book));
  else if (d.list) list(Number(d.list));
  else if (d.leaf) leaf(d.leaf);
  else if (d.stage) {
    close();
    open({ kind: 'stage', n: Number(d.stage) });
  }
});

/* ---- はじめの画面 ---- */
function title() {
  app.dataset.screen = 'title';
  const n = save.solved.length;
  $('goName').textContent = n ? 'つづき' : 'はじめる';
  $('goNote').textContent = n === STAGES.length ? 'ぜんぶ できました' : n ? `${firstOpen() + 1}問目「${STAGES[firstOpen()].s[0]}」` : `${STAGES.length}問・1ぴきずつ`;
  $('dailyNote').textContent = save.daily.includes(ymd()) ? '今日は できた' : `「${DAILY[dailyIndex(ymd(), DAILY.length)][0]}」を何に？`;
  $('bookCount').textContent = `${save.met.length}/${ANIMALS.length}`;
}
function start(what) {
  open(what);
  save.rules = 3;
}

$('go').addEventListener('click', () => start({ kind: 'stage', n: firstOpen() }));
$('goDaily').addEventListener('click', () => start({ kind: 'daily' }));
function askName() {
  open({ kind: 'free' });
  $('name').value = '';
  $('name').focus();
}
$('goFree').addEventListener('click', askName);
$('goBook').addEventListener('click', () => book());
$('goHelp').addEventListener('click', rules);
$('goList').addEventListener('click', () => list());
$('book').addEventListener('click', () => book());
$('home').addEventListener('click', title);
$('undo').addEventListener('click', () => (line.length ? back(line.length - 1) : askName()));
$('hint').addEventListener('click', hint);
$('again').addEventListener('click', () => {
  const ahead = jump();
  if (mode.kind === 'free') askName();
  else if (ahead) {
    clean = 0;
    open({ kind: 'stage', n: ahead.n });
  } else begin();
});
$('next').addEventListener('click', next);
$('ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const word = hiragana($('name').value);
  if (!word) return say($('name').value.trim() ? 'ひらがな・カタカナで、8字までにしてください' : '名前を入れてください');
  $('name').blur();
  open({ kind: 'free', word });
});
$('hand').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('more' in b.dataset) {
    page++;
    refill();
    drawHand();
  } else press(b.dataset.a, b);
});
$('chain').addEventListener('click', (e) => {
  const b = e.target.closest('[data-back]');
  if (b) back(Number(b.dataset.back) - 1);
});
const mute = () => {
  save.mute = !save.mute;
  $('sound').setAttribute('aria-pressed', String(!save.mute));
  keep();
};
$('sound').addEventListener('click', mute);
$('sound').setAttribute('aria-pressed', String(!save.mute));
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.id === 'name') return;
  if (!$('sheet').hidden && e.key === 'Escape') return close();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
    if (e.key !== ' ' || document.activeElement === document.body) e.preventDefault();
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!step) return;
    const area = !$('sheet').hidden ? '#card button' : app.dataset.screen === 'title' ? '#title button' : over ? '#done button' : '#hand button:not(.used)';
    const all = [...document.querySelectorAll(area)].filter((b) => b.offsetParent && !b.disabled);
    const at = all.indexOf(document.activeElement);
    all[at < 0 ? 0 : (at + step + all.length) % all.length]?.focus();
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'm') mute();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  if (/^[1-8]$/.test(k) && !over) $('hand').children[Number(k) - 1]?.click();
  else if (k === 'z' || e.key === 'Backspace') back(line.length - 1);
  else if (k === 'h' && !over) hint();
  else if (k === 'r') begin();
  else if (e.key === 'Escape') title();
});
title();
