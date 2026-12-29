import { allPlaces, certain, felt, kinds, lay, mulberry, possible, safeStrokes, twitches } from './logic.js';
import { WAYS, YEARS, wayWords } from './words.js';
import { HOUSES, family } from './days.js';
import { CUFF, MOTIF, SOCK, YARN, knit, portrait, sockSvg } from './faces.js';
import { HASH, LOOK_LIST, MOST_FEET, MOST_NAME, MOST_PEOPLE, WAY_LIST, cleanFamily, fromHash, planOf, toHash, toPeople } from './uchi.js';
import { sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'kono-ashi';
const app = $('app');
const play = $('play');
const svg = $('kotatsu');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const query = new URLSearchParams(location.search);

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
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
const save = (() => {
  const d = read(`${SLUG}:save`) ?? {};
  const years = {};
  // 'sure' ぜんぶ見分けて / 'luck' のこりは運で
  YEARS.forEach((y, i) => { if (d.years?.[i] === 'sure' || d.years?.[i] === 'luck') years[i] = d.years[i]; });
  return { years, days: Number.isInteger(d.days) && d.days > 0 ? d.days : 0 };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const done = () => Object.keys(save.years).length;
const open = () => Math.min(YEARS.length - 1, Array.from(YEARS.keys()).filter((i) => save.years[i]).reduce((m, i) => Math.max(m, i + 1), 0));
function keep() {
  write(`${SLUG}:save`, save);
  if (done() || save.days) write(`arcade:record:${SLUG}`, { label: `${done()}回の大みそか${save.days ? `・今日の家 ${save.days}日` : ''}`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { kind: 'year', i: 0 };
let spec = null; // { people, strokes, first, night, morning }
let owner = []; // 足 → 人（見えない）
let feet = []; // 足ごとの、くすぐられた記録
let seen = []; // 回ごとの、動いた人
let chosen = new Set();
let phase = 'touch'; // touch くすぐる / busy / sock はかせる / morning
let worn = []; // 足 → はかせた人の番号、または -1
let hold = 0; // いま手に持っている靴下の人
let spots = [];
let drag = null;
let lead = 0; // はじめての人に見せる手の何番目か
let hinted = 0;

const dayNo = (ymd) => Math.round(Date.parse(`${ymd}T00:00:00Z`) / 864e5);
function start(m) {
  mode = m;
  let random = Math.random;
  if (m.kind === 'day') {
    const n = dayNo(today()) - dayNo('2026-12-25');
    const h = HOUSES[((n % HOUSES.length) + HOUSES.length) % HOUSES.length];
    spec = { people: family(h[0]), strokes: h[1], first: h[2] };
    random = mulberry(n * 7919 + 31);
  } else if (m.kind === 'uchi') spec = { people: toPeople(m.family), ...m.plan };
  else spec = YEARS[m.i];
  if (query.has('seed')) random = mulberry(Number(query.get('seed')));
  owner = lay(spec.people, random);
  feet = owner.map(() => []);
  seen = [];
  chosen = new Set();
  worn = owner.map(() => -1);
  hold = 0;
  hinted = 0;
  phase = 'touch';
  lead = m.kind === 'year' && m.i === 0 && !read(`${SLUG}:rules`) ? 1 : 0;
  app.dataset.screen = 'play';
  play.dataset.phase = 'touch';
  $('where').textContent = m.kind === 'uchi' ? (m.came ? 'とどいたこたつ' : 'うちのこたつ') : m.kind === 'day' ? '今日の家' : m.i > 0 ? `${spec.year - YEARS[m.i - 1].year}年たって、${spec.year}年めの大みそか` : `${spec.year}年めの大みそか`;
  drawRoom();
  say(m.kind !== 'year' ? `くすぐるのは、${spec.strokes}回まで。${spec.strokes + 1}回めでだれか起きる。` : spec.night);
  controls();
  layout();
  drawFeet();
  guide();
}

/** 1文ずつの、かたまりで折る（「く／すぐるのは」と、語のまん中で折れていた）。 */
const say = (text) => $('say').replaceChildren(...text.split(/(?<=。)(?=.)/).map((one) => Object.assign(document.createElement('i'), { className: 'bun', textContent: one })));

/* ---- 上: 寝ている人 ---- */
function drawRoom(result) {
  const box = $('room');
  box.style.setProperty('--n', spec.people.length);
  box.dataset.n = spec.people.length;
  box.classList.toggle('plain', spec.people.every((p) => p.way === 'futsu'));
  box.replaceChildren(...spec.people.map((p, i) => {
    const b = document.createElement('button');
    b.className = 'who';
    b.id = `who${i}`;
    b.style.setProperty('--yarn', YARN[p.color][0]);
    const mood = result ? (result[i] ? 'ok' : 'no') : 'asleep';
    const way = wayWords(p, spec.people);
    b.innerHTML = `<span class="face">${portrait(p, mood)}</span><b>${p.name}</b><small>${way || '&nbsp;'}</small><span class="legs" aria-label="こたつの中に、足${p.apart ? 2 : 1}本">足 ${p.apart ? 2 : 1}本</span><span class="marks"></span><i class="yarn">${sockSvg(p.color, `s${i}`, p.apart)}</i>`;
    b.onclick = () => (phase === 'sock' ? take(i) : phase === 'touch' && p.way !== 'futsu' ? say(`${p.name}: ${WAYS[p.way][1]}`) : 0);
    return b;
  }));
  marks();
}
/** 何回めに動いたか。足のほうの、何回めにくすぐったか、と同じ形 */
function marks() {
  spec.people.forEach((p, i) => {
    const m = $(`who${i}`)?.querySelector('.marks');
    if (!m) return;
    m.innerHTML = Array.from({ length: spec.strokes }, (_, s) => `<i class="${s < seen.length ? (seen[s][i] ? 'on' : 'off') : ''}"></i>`).join('');
    m.setAttribute('aria-label', seen.map((r, s) => `${s + 1}回め ${r[i] ? '動いた' : '動かない'}`).join('、'));
  });
}

/* ---- 下: こたつの中 ---- */
const W = 360;
let H = 330;
let big = 1;
function layout() {
  const box = $('under').getBoundingClientRect();
  const w = box.width || 360;
  const h = box.height || 340;
  H = Math.max(190, Math.min(640, (W * h) / w));
  const n = allPlaces(spec.people);
  const cols = H < 250 ? Math.min(n, 4) : n <= 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const r = mulberry(n * 101 + (mode.i ?? 40) * 7);
  spots = [];
  const top = H < 250 ? 34 : 52;
  big = Math.max(0.72, Math.min(1.55, W / cols / 92, (H - top) / rows / 122));
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const x = (W * ((i % cols) + 0.5)) / inRow + (r() - 0.5) * 14;
    const y = top + ((H - top) * (row + 0.5)) / rows + (r() - 0.5) * 12;
    const up = rows === 1 || row < rows / 2;
    // 足は、まわりから入ってくる。上の段は上から、下の段は下から、すこし斜めに
    const lean = (r() - 0.5) * 50;
    spots.push({ x, y, a: (up ? 0 : 180) + lean, flip: r() < 0.5 ? -1 : 1, up });
  }
}
const GREY = ['#8f8a86', '#75706d'];
function drawFeet(result) {
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  // 足首は細く、ひざのほうへ太く。どの足も、同じももひき
  const legs = spots.map((s, i) => {
    const wr = [70, 96, 150].map((y, j) => `<path d="M${-15 - y * 0.05} ${-y}q${10 + j * 4} ${7 - j * 3} ${26 + j * 3} 1" fill="none" stroke="#8a4a33" stroke-opacity=".45" stroke-width="2.2" stroke-linecap="round"/>`).join('');
    return `<g transform="translate(${s.x} ${s.y}) rotate(${s.a}) scale(${s.flip * big} ${big}) translate(-12 6)"><path d="M-14-44L-46-520H46L14-44Z" fill="url(#leg)" stroke="#3a120c" stroke-width="2.5"/>${wr}</g>`;
  }).join('');
  const defs = spec.people.map((p, i) => knit(`k${i}`, YARN[p.color], MOTIF[p.color])).join('') + knit('kg', GREY, 'muji');
  const bars = Array.from({ length: 11 }, (_, i) => `<path d="M${118 + i * 12.4} 12v26" stroke="#5a1408" stroke-width="3"/>`).join('');
  svg.innerHTML = `<defs>${defs}<radialGradient id="glow" cx=".5" cy="0" r="1.05">${(result ? ['#fff3d2', '#fbd9a0', '#eeb277', '#d9905f'] : ['#ff9a45', '#d9501f', '#7a1d14', '#451012']).map((c, i) => `<stop offset="${[0, 0.35, 0.8, 1][i]}" stop-color="${c}"/>`).join('')}</radialGradient><linearGradient id="leg"><stop offset="0" stop-color="#b9805c"/><stop offset=".45" stop-color="#e2b48a"/><stop offset="1" stop-color="#8d4f38"/></linearGradient></defs>
  <rect x="-40" y="-20" width="${W + 80}" height="${H + 40}" fill="url(#glow)"/>
  <g>${legs}</g>
  <rect x="104" y="6" width="152" height="38" rx="9" fill="#5a1408"/><rect x="110" y="11" width="140" height="28" rx="5" fill="#ffd27a"/>${bars}
  ${spots.map((s, f) => footSvg(s, f, result)).join('')}<path id="way" fill="none"/>`;
  spots.forEach((_, f) => {
    const g = $(`f${f}`);
    g.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      ev.stopPropagation();
      press(f);
    });
  });
  touched();
}
function footSvg(s, f, result) {
  const w = worn[f];
  const fill = w >= 0 ? `url(#k${w})` : 'url(#kg)';
  const cuff = w >= 0 ? YARN[spec.people[w].color][1] : '#a9a39d';
  const dots = Array.from({ length: spec.strokes }, (_, i) => {
    const on = feet[f][i];
    return `<circle cx="${(i - (spec.strokes - 1) / 2) * 15}" cy="0" r="5.2" fill="${on === 1 ? '#ffe500' : on === 0 ? '#2a0d0a' : 'none'}" stroke="#ffe9c9" stroke-width="1.8" ${on === undefined ? 'stroke-dasharray="2 2.6" opacity=".55"' : ''}/>`;
  }).join('');
  const name = result ? spec.people[owner[f]].name : '';
  const tag = result ? `<g transform="translate(0 ${s.up ? -34 * big : 34 * big})"><rect x="${-name.length * 7.5 - 9}" y="-13" width="${name.length * 15 + 18}" height="25" rx="7" fill="${w === owner[f] ? '#ffffff' : '#ffe500'}"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#1b100d">${name}</text></g>` : '';
  // しるしは、足のうらの側に。朝の名前は、その反対に
  const under = (s.up ? 38 : -38) * big;
  return `<g id="f${f}" class="foot" data-f="${f}" role="button" tabindex="0" transform="translate(${s.x} ${s.y})">
    <circle r="${Math.min(56, 46 * big)}" fill="transparent"/><g class="wig"><g transform="rotate(${s.a}) scale(${s.flip * big} ${big}) translate(-12 6)">
    <path class="ring" d="${SOCK}"/><path d="${SOCK}" fill="${fill}" stroke="#1b0806" stroke-width="2.5"/><path d="${CUFF}" fill="${cuff}" stroke="#1b0806" stroke-width="2.5"/></g></g>
    <g class="dots" transform="translate(0 ${under})"><rect x="${-spec.strokes * 7.5 - 5}" y="-10" width="${spec.strokes * 15 + 10}" height="20" rx="10" fill="#2a0d0a" opacity=".72"/>${dots}</g>${tag}</g>`;
}
function touched() {
  spots.forEach((_, f) => {
    const g = $(`f${f}`);
    if (!g) return;
    g.classList.toggle('chosen', chosen.has(f));
    g.setAttribute('aria-pressed', String(chosen.has(f)));
    const w = worn[f];
    g.setAttribute('aria-label', `足${f + 1}${feet[f].length ? `、${feet[f].map((v, s) => `${s + 1}回め ${v ? 'くすぐった' : 'さわっていない'}`).join('、')}` : ''}${w >= 0 ? `、${spec.people[w].name}の靴下` : ''}`);
  });
  const go = $('tickle');
  if (go) {
    go.disabled = !chosen.size;
    go.textContent = chosen.size ? `${chosen.size}本をくすぐる` : '足をえらぶ';
  }
}

/** 指の下の足 */
function footAt(ev) {
  const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.foot');
  return el ? Number(el.dataset.f) : -1;
}
svg.addEventListener('pointerdown', (ev) => {
  const f = footAt(ev);
  if (f < 0) return;
  if (phase === 'touch') {
    // なぞれば、通った足がみんな入る。はじめの足が、もうえらんであったら、外す
    drag = { on: !chosen.has(f), last: f };
    svg.setPointerCapture?.(ev.pointerId);
  }
  press(f);
});
svg.addEventListener('pointermove', (ev) => {
  if (!drag || phase !== 'touch') return;
  const f = footAt(ev);
  if (f < 0 || f === drag.last) return;
  drag.last = f;
  if (chosen.has(f) !== drag.on) press(f);
});
for (const t of ['pointerup', 'pointercancel']) svg.addEventListener(t, () => (drag = null));

function press(f) {
  if (phase === 'touch') {
    if (chosen.has(f)) chosen.delete(f);
    else chosen.add(f);
    sfx.pick();
    touched();
    if (lead === 1) lead = 2;
    guide();
  } else if (phase === 'sock') put(f);
}

/* ---- くすぐる ---- */
const wait = (ms) => new Promise((r) => setTimeout(r, still ? Math.min(ms, 250) : ms));
async function tickle() {
  if (phase !== 'touch' || !chosen.size) return;
  phase = 'busy';
  play.dataset.phase = 'busy';
  FirstHand.hide();
  const now = [...chosen];
  const at = mode;
  const token = feet;
  sfx.tickle();
  for (const f of now) $(`f${f}`).classList.add('tickled');
  controls();
  await wait(750);
  if (token !== feet || at !== mode) return; // とちゅうでやめた
  feet.forEach((h, f) => h.push(chosen.has(f) ? 1 : 0));
  const hs = spec.people.map((_, i) => felt(feet.filter((_, f) => owner[f] === i)));
  const row = twitches(spec.people, hs, seen.length);
  seen.push(row);
  chosen = new Set();
  let n = 0;
  row.forEach((v, i) => {
    if (!v) return;
    sfx.twitch(n++);
    const el = $(`who${i}`);
    el.classList.remove('jump');
    void el.offsetWidth;
    el.classList.add('jump');
  });
  drawFeet();
  marks();
  const left = spec.strokes - seen.length;
  const names = spec.people.filter((_, i) => row[i]).map((p) => p.name);
  const who = names.length ? `${names.join('と')}がぴくっ。` : 'だれも動かない。';
  if (left) {
    phase = 'touch';
    say(`${who}あと${left}回。`);
  } else {
    phase = 'sock';
    say(who);
  }
  play.dataset.phase = phase;
  play.style.setProperty('--dawn', seen.length / spec.strokes);
  controls();
  if (phase === 'sock') take(0, true);
  if (lead) lead = 3;
  setTimeout(guide, still ? 0 : 500);
}

/* ---- はかせる ---- */
const need = (i) => (spec.people[i].apart ? 2 : 1) - worn.filter((w) => w === i).length;
function take(i, quiet) {
  hold = i;
  spec.people.forEach((_, j) => {
    const el = $(`who${j}`);
    el.classList.toggle('held', phase === 'sock' && j === hold);
    el.classList.toggle('empty', phase === 'sock' && need(j) === 0);
    if (phase === 'sock') el.setAttribute('aria-pressed', String(j === hold));
  });
  if (!quiet) {
    say(need(i) > 0 ? '' : `${spec.people[i].name}の靴下はもう履かせた。直すなら、その足を押す。`);
    controls();
    sfx.pick();
    guide();
  }
}
function put(f) {
  const was = worn[f];
  if (was >= 0) {
    worn[f] = -1;
    if (was !== hold && need(hold) > 0) worn[f] = hold;
    else hold = was;
  } else if (need(hold) > 0) worn[f] = hold;
  else return say(`${spec.people[hold].name}の靴下はもう履かせた。直すなら、その足を押す。`);
  sfx.sock();
  say('');
  if (need(hold) === 0) {
    const next = spec.people.findIndex((_, i) => need(i) > 0);
    if (next >= 0) hold = next;
  }
  drawFeet();
  take(hold, true);
  controls();
  guide();
}

/* ---- 朝 ---- */
/** なぜ見分けがつかなかったか。まちがえた足から */
function why(sure) {
  const bad = owner.flatMap((o, f) => (worn[f] !== o ? [f] : []));
  if (!bad.length) {
    const open_ = spec.people.filter((_, i) => !sure[i]).map((p) => p.name);
    return open_.length ? `${open_.join('と')}は、くすぐり方だけではまだ決まっていなかった。運がよかった。` : '';
  }
  // はかせ方が、見たことと合っているか
  const hs = spec.people.map((_, i) => felt(feet.filter((_, f) => worn[f] === i)));
  for (let s = 0; s < seen.length; s++) {
    const row = twitches(spec.people, hs, s);
    const i = row.findIndex((v, j) => v !== seen[s][j]);
    if (i >= 0) {
      const p = spec.people[i];
      return `${p.name}は${s + 1}回めに${seen[s][i] ? '動いた' : '動かなかった'}。この足なら、${seen[s][i] ? '動かない' : '動く'}はず。${p.way === 'futsu' ? '' : `（${wayWords(p, spec.people)}）`}`;
    }
  }
  const twin = bad.find((f) => bad.some((g) => g !== f && feet[g].join() === feet[f].join() && owner[g] !== owner[f]));
  if (twin !== undefined) {
    const other = bad.find((g) => g !== twin && feet[g].join() === feet[twin].join() && owner[g] !== owner[twin]);
    const h = feet[twin];
    return `${spec.people[owner[twin]].name}の足と${spec.people[owner[other]].name}の足は、${h.every((v) => !v) ? 'どちらも、いちどもくすぐっていない' : h.length === 1 ? 'いっしょにくすぐった' : 'いつもいっしょだった'}。だから、見分けがつかない。`;
  }
  return 'このくすぐり方では、ほかの組み合わせでも同じ動きになる。';
}
function morning() {
  if (phase !== 'sock' || worn.some((w) => w < 0)) return;
  phase = 'morning';
  play.dataset.phase = 'morning';
  FirstHand.hide();
  write(`${SLUG}:rules`, 1);
  const right = spec.people.map((_, i) => owner.every((o, f) => o !== i || worn[f] === i));
  const all = right.every(Boolean);
  const sure = certain(spec.people, feet, seen);
  const clean = sure.every(Boolean);
  sfx.morning(all);
  drawRoom(right);
  drawFeet(true);
  if (all) {
    if (mode.kind === 'year') {
      if (save.years[mode.i] !== 'sure') save.years[mode.i] = clean ? 'sure' : 'luck';
    } else if (mode.kind === 'day') {
      const days = read(`arcade:daily:${SLUG}`);
      const list = Array.isArray(days) ? days : [];
      if (!list.includes(today())) {
        write(`arcade:daily:${SLUG}`, [...list, today()].slice(-400));
        save.days++;
      }
    }
    keep();
  }
  const wrong = owner.filter((o, f) => worn[f] !== o).length;
  const reason = why(sure);
  const head = all ? (clean ? 'みんな、自分の靴下だ。' : 'あてずっぽうが当たった。') : `${wrong}本、ちがう人の靴下を履いている。`;
  const story = all && mode.kind === 'year' ? spec.morning : '';
  $('say').innerHTML = `<b>${head}</b>${story ? `<span class="tale">${story}</span>` : ''}${reason ? `<span>${reason}</span>` : ''}`;
  const foot = $('foot');
  foot.replaceChildren();
  if (all && mode.kind === 'year' && mode.i + 1 < YEARS.length) button(foot, '次の年へ', 'main', () => start({ kind: 'year', i: mode.i + 1 }));
  else if (all && mode.kind === 'year') button(foot, '靴下をはく', 'main', theLast);
  else if (all && mode.kind === 'uchi') button(foot, mode.came ? 'うちの家族でも作る' : 'この家を友だちに送る', 'main', mode.came ? make : sendHome);
  else if (all) button(foot, 'はじめの画面へ', 'main', title);
  button(foot, all ? 'もう一度' : 'もう一度、寝てもらう', all ? '' : 'main', () => start(mode));
  report(all, clean, wrong);
}
/** さいごの年のあと。あまった1足 */
function theLast() {
  sheet('あまった1足', `<div class="amari">${sockSvg('momo', 'amari', true)}</div><p>かかとの色だけちがう。見おぼえのある毛糸だった。机のいちばん上の引き出しにいまも入っている靴下と、同じ。</p><p>「おはよう」と、うしろで声がした。「足、つめたいでしょう」</p>`, [['はじめの画面へ', title]]);
}
function report(all, clean, wrong) {
  try {
    const name = mode.kind === 'uchi' ? (mode.came ? 'とどいたこたつ' : 'うちのこたつ') : mode.kind === 'day' ? `今日の家 ${Number(today().slice(5, 7))}/${Number(today().slice(8))}` : `${spec.year}年めの大みそか`;
    const image = photo();
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `この足、だれの？\n${name}\n${allPlaces(spec.people)}本の足を${seen.length}回くすぐって${all ? (clean ? '、ぜんぶ見分けた' : '、のこりは運で当てた') : `、${wrong}本まちがえた`}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
/** 送る絵。物干しにならんだ、その朝の靴下。だれの足がどこにあったかは、出さない */
function photo() {
  try {
    const k = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = k.getContext('2d');
    g.fillStyle = '#f6c9a0';
    g.fillRect(0, 0, 1280, 800);
    g.fillStyle = '#fff1dc';
    g.beginPath();
    g.arc(980, 640, 210, 0, 7);
    g.fill();
    g.fillStyle = '#17403a';
    g.fillRect(0, 640, 1280, 160);
    g.strokeStyle = '#17403a';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, 190);
    g.quadraticCurveTo(640, 270, 1280, 180);
    g.stroke();
    const n = owner.length;
    const size = Math.min(3.1, 1100 / n / 78);
    owner.map((o, f) => [o, worn[f]]).toSorted((a, b) => a[0] - b[0]).forEach(([o, w], i) => {
      const x = 90 + ((i + 0.4) * 1100) / n;
      const y = 215 + Math.sin(((i + 0.5) / n) * Math.PI) * 28;
      const [a, b] = YARN[spec.people[w].color];
      g.save();
      g.translate(x, y + 50 * size);
      g.rotate(o === w ? 0.03 : -0.35);
      g.scale(size, size);
      const sock = new Path2D(SOCK);
      g.fillStyle = a;
      g.fill(sock);
      g.save();
      g.clip(sock);
      g.strokeStyle = b;
      g.lineWidth = 2.4;
      for (let v = -44; v < 20; v += 12) for (let u = -20; u < 60; u += 8) {
        g.beginPath();
        g.moveTo(u, v);
        g.lineTo(u + 4, v + 5);
        g.lineTo(u + 8, v);
        g.stroke();
      }
      g.restore();
      g.strokeStyle = '#1b100d';
      g.lineWidth = 3;
      g.stroke(sock);
      g.fillStyle = b;
      const cuff = new Path2D(CUFF);
      g.fill(cuff);
      g.stroke(cuff);
      g.restore();
    });
    return k.toDataURL('image/jpeg', 0.86);
  } catch {
    return '';
  }
}

/* ---- ボタン ---- */
function button(box, text, cls, fn) {
  const b = document.createElement('button');
  b.className = `btn ${cls}`;
  b.textContent = text;
  b.onclick = fn;
  box.append(b);
  return b;
}
function controls() {
  const foot = $('foot');
  foot.replaceChildren();
  if (phase === 'touch' || phase === 'busy') {
    const go = button(foot, '足をえらぶ', 'main', tickle);
    go.id = 'tickle';
    if (!lead && seen.length) button(foot, 'もう分かった', 'side', early).disabled = phase === 'busy';
    if (lead !== 1 && lead !== 2) button(foot, 'ヒント', 'side', hint).disabled = phase === 'busy';
    if (phase === 'busy') { go.disabled = true; go.textContent = 'こちょこちょ…'; } else touched();
  } else if (phase === 'sock') {
    const ready = worn.every((w) => w >= 0);
    const go = button(foot, ready ? '朝にする' : `${spec.people[hold].name}の足は、どれ？`, 'main', morning);
    go.id = 'asa';
    go.disabled = !ready;
    if (!lead) button(foot, 'ヒント', 'side', hint);
  }
}
/** のこりの回数を使わずに、はかせはじめる */
function early() {
  if (phase !== 'touch') return;
  chosen = new Set();
  phase = 'sock';
  play.dataset.phase = phase;
  touched();
  say('くすぐるのは、ここまで。');
  controls();
  take(0, true);
}
function hint() {
  hinted++;
  if (phase === 'touch') {
    let plan = null;
    if (!seen.length) plan = [{ key: '', take: spec.first }];
    else plan = safeStrokes(spec.people, feet, seen, spec.strokes)[0] ?? null;
    if (!plan) return say(possible(spec.people, feet, seen).length > 1 ? 'のこりの回数では、ぜんぶは見分けられない。やりなおすか、運にまかせる。' : 'もうぜんぶ決まっている。どこをくすぐってもいい。');
    chosen = new Set();
    for (const c of plan) {
      let n = c.take;
      feet.forEach((h, f) => { if (n > 0 && h.join('') === c.key) { chosen.add(f); n--; } });
    }
    touched();
    return say(chosen.size ? `この${chosen.size}本をいっしょにくすぐる。` : 'ここは、だれもくすぐらなくていい。');
  }
  if (phase !== 'sock') return;
  const sure = certain(spec.people, feet, seen);
  const i = sure.findIndex((fs, j) => fs && fs.some((f) => worn[f] !== j));
  if (i >= 0) {
    for (const f of sure[i]) worn[f] = -1;
    worn = worn.map((w) => (w === i ? -1 : w));
    for (const f of sure[i]) worn[f] = i;
    const next = spec.people.findIndex((_, j) => need(j) > 0);
    hold = Math.max(0, next);
    sfx.sock();
    drawFeet();
    take(hold, true);
    controls();
    const p = spec.people[i];
    const at = seen.flatMap((r, s) => (r[i] ? [s + 1] : []));
    return say(`${p.name}は、${at.length ? `${at.join('回めと')}回めに動いた` : 'いちども動かなかった'}${p.way === 'futsu' ? '' : `（${wayWords(p, spec.people)}）`}。だから、ここ。`);
  }
  const rest = spec.people.filter((_, j) => !sure[j]).map((p) => p.name);
  say(rest.length ? `${rest.join('と')}は見分けがつかない。あとは運。` : 'ぜんぶ、合っている。');
}

/* ---- はじめての人に ---- */
function guide() {
  if (!lead || app.dataset.screen !== 'play') return FirstHand.hide();
  const foot = (f) => () => $(`f${f}`)?.querySelector('.wig');
  if (phase === 'touch') {
    if (!chosen.size) return FirstHand.show({ at: foot(0), text: 'どちらかをえらぶ', key: 1 });
    return FirstHand.show({ at: () => $('tickle'), x: 0.86, y: 0.98, text: '', key: 2 });
  }
  if (phase === 'sock') {
    if (worn.every((w) => w >= 0)) return FirstHand.show({ at: () => $('asa'), x: 0.86, y: 0.98, text: '', key: 5 });
    // 動いた人と、くすぐった足を、いっしょに見せる
    const f = worn.findIndex((w, k) => w < 0 && feet[k][0] === (seen[0][hold] ? 1 : 0));
    if (f < 0) return FirstHand.hide();
    return FirstHand.show({ at: foot(f), text: seen[0][hold] ? `動いたのは${spec.people[hold].name}` : `のこりは${spec.people[hold].name}`, key: 3 + hold });
  }
  FirstHand.hide();
}

/* ---- 紙 ---- */
function sheet(head, html, acts = [['とじる', null]]) {
  $('card').innerHTML = `<h2 id="cardTitle">${head}</h2>${html}<div class="acts"></div>`;
  for (const [t, fn] of acts) button($('card').lastElementChild, t, t === acts[0][0] ? 'main' : '', () => { closeSheet(); fn?.(); });
  $('sheet').hidden = false;
  $('card').querySelector('button').focus({ preventScroll: true });
}
const closeSheet = () => { $('sheet').hidden = true; };
$('sheet').onclick = (ev) => { if (ev.target === $('sheet')) closeSheet(); };
function help() {
  sheet('遊び方', `<ul class="help"><li>足をいくつでもえらんで、いっしょにくすぐる。すると、くすぐられた人がみんな動く。</li><li>くすぐれる回数は決まっている。こたつの中の足はねこもカメもみんな同じに見える。</li><li>人の下の黄色いギザギザは動いた回、横線は動かなかった回。足のそばの黄色い丸は、くすぐった回。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul class="help"><li>「足 2本」の人の足はべつべつの所にある。どちらをくすぐっても動く。</li></ul><h3>寝方</h3><dl class="ways">${Object.values(WAYS).filter((w) => w[0]).map((w) => `<dt>${w[0]}</dt><dd>${w[1]}</dd>`).join('')}</dl></details><p class="keys">キーボード: 1〜8 足をえらぶ／Enter くすぐる・朝にする／H ヒント</p>`);
}
function choose() {
  const top = open();
  sheet('どの年？', `<div class="years">${YEARS.map((y, i) => `<button data-i="${i}" ${i > top ? 'disabled' : ''} class="${save.years[i] ?? ''}"><b>${y.year}年め</b><span>${i > top ? '' : `${allPlaces(y.people)}本・${y.strokes}回`}</span></button>`).join('')}</div><p class="note"><i class="sure"></i>ぜんぶ見分けた　<i class="luck"></i>運もあった</p>`);
  for (const b of $('card').querySelectorAll('[data-i]')) b.onclick = () => { closeSheet(); start({ kind: 'year', i: Number(b.dataset.i) }); };
}
function title() {
  app.dataset.screen = 'title';
  FirstHand.hide();
  feet = [];
  const n = open();
  const all = done() === YEARS.length;
  $('go').firstElementChild.textContent = done() ? (all ? 'もう一度、1年めから' : 'つづき') : 'はじめる';
  $('goNote').textContent = done() && !all ? `${YEARS[n].year}年めの大みそか` : '';
  const days = read(`arcade:daily:${SLUG}`);
  $('dayNote').textContent = Array.isArray(days) && days.includes(today()) ? 'はかせた' : '毎日ちがう家族';
  $('goList').hidden = !done();
}
/* ---- うちの家族で ---- */
const BLANK = [{ name: 'お父さん', look: 'otou', way: 'futsu', apart: true }, { name: 'お母さん', look: 'otona', way: 'okure', apart: false }, { name: 'わたし', look: 'juudai', way: 'nibui', apart: false }];
const came = (() => {
  try {
    return fromHash(location.hash.startsWith(HASH) ? location.hash : parent.location.hash);
  } catch {
    return null;
  }
})();
const WAY_SAY = { futsu: 'すぐ動く', okure: 'おくれる', nibui: '2回めから', ichido: '1回だけ動く', ugokanai: '動かない', gyaku: '止まる(ねこ)' };
let home = cleanFamily(read(`${SLUG}:uchi`)) ?? BLANK;
/** 家族を作る紙。1人1段: 顔（押すと次の顔）、名前、寝方、足の数 */
function make() {
  let list = home.map((p) => ({ ...p }));
  sheet('うちの家族で', '<p>家族の顔と名前と寝方をきめると、こたつで寝ます。顔は押すとかわります。名前は送るリンクの中にだけ入り、このサイトには届きません。</p><div class="uchi"></div><p class="uchi-say" role="status"></p>', [['とじる', null]]);
  const box = $('card').querySelector('.uchi');
  const word = $('card').querySelector('.uchi-say');
  const acts = $('card').querySelector('.acts');
  const count = () => list.reduce((n, p) => n + (p.apart ? 2 : 1), 0);
  const rows = () => {
    box.replaceChildren(...toPeople(list).map((p, i) => {
      const row = document.createElement('div');
      row.className = 'uchi-row';
      row.innerHTML = `<button type="button" class="uchi-face" aria-label="${i + 1}人めの顔をかえる">${portrait(p)}</button><input maxlength="${MOST_NAME}" aria-label="${i + 1}人めの名前" autocomplete="off" enterkeyhint="done"><button type="button" class="uchi-off" aria-label="${i + 1}人めをはずす" ${list.length > 2 ? '' : 'disabled'}>×</button><select aria-label="${i + 1}人めの寝方">${WAY_LIST.map((w) => `<option value="${w}" ${w === p.way ? 'selected' : ''}>${WAY_SAY[w]}</option>`).join('')}</select><button type="button" class="uchi-feet" aria-pressed="${p.apart}" aria-label="${i + 1}人めの足">足 ${p.apart ? 2 : 1}本</button>`;
      const [face, off, feetBtn] = row.querySelectorAll('button');
      const name = row.querySelector('input');
      name.value = list[i].name;
      name.oninput = () => (list[i].name = name.value);
      face.onclick = () => { list[i].look = LOOK_LIST[(LOOK_LIST.indexOf(list[i].look) + 1) % LOOK_LIST.length]; rows(); box.querySelectorAll('.uchi-face')[i].focus(); };
      off.onclick = () => { list.splice(i, 1); rows(); };
      row.querySelector('select').onchange = (ev) => (list[i].way = ev.target.value);
      feetBtn.onclick = () => {
        if (!list[i].apart && count() >= MOST_FEET) return (word.textContent = `足は、みんなで${MOST_FEET}本まで。`);
        list[i].apart = !list[i].apart;
        word.textContent = '';
        rows();
      };
      return row;
    }));
    if (list.length < MOST_PEOPLE && count() < MOST_FEET) button(box, '＋ もう1人', 'more', () => { list.push({ name: '', look: LOOK_LIST[(list.length * 4 + 5) % LOOK_LIST.length], way: 'futsu', apart: false }); rows(); box.querySelectorAll('input')[list.length - 1].focus(); });
  };
  rows();
  const settle = (then) => {
    const family = cleanFamily(list);
    if (!family) return;
    word.textContent = 'くすぐる回数を数えています…';
    // 先に字を出してから数える（長いと3秒）
    setTimeout(() => {
      const plan = planOf(family);
      if (!plan) return (word.textContent = 'この寝方だと、4回くすぐっても見分けられません。だれか1人を「すぐ動く」にしてください。');
      home = family;
      write(`${SLUG}:uchi`, family);
      word.textContent = '';
      then({ kind: 'uchi', family, plan });
    }, 60);
  };
  acts.replaceChildren();
  button(acts, 'この家で遊ぶ', 'main', () => settle((m) => { closeSheet(); start(m); }));
  button(acts, 'リンクを送る', '', () => settle((m) => share(m, word)));
  button(acts, 'とじる', '', closeSheet);
}
/** 送るリンク。サイトのページから開いたときは、そのページの番地で */
async function share(m, word) {
  let at = location;
  try {
    if (parent.location.pathname.startsWith('/games/')) at = parent.location;
  } catch { /* ひとりで開いているとき */ }
  const url = `${at.origin}${at.pathname}${toHash(m.family, m.plan)}`;
  const text = 'こたつに、うちの家族の足があります。だれの足か、くすぐって当ててください。';
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text}\n${url}`);
    word.textContent = 'コピーしました。友だちに貼って送れます。';
  } catch (e) {
    if (e?.name !== 'AbortError') word.innerHTML = `送れませんでした。このリンクをコピーしてください。<input readonly aria-label="リンク" value="${url}">`;
  }
}
const sendHome = () => {
  sheet('友だちに送る', `<p>${mode.family.map((p) => p.name).join('、')}が、友だちのスマホのこたつでも寝ます。足の場所は、開くたびに変わります。</p><p class="uchi-say" role="status"></p>`, [['リンクを送る', null], ['とじる', null]]);
  const m = mode;
  $('card').querySelector('.acts .main').onclick = () => share(m, $('card').querySelector('.uchi-say'));
};
function mute() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
$('go').onclick = () => start({ kind: 'year', i: done() === YEARS.length ? 0 : open() });
$('goDaily').onclick = () => start({ kind: 'day' });
$('goList').onclick = choose;
$('goUchi').onclick = make;
$('goCame').onclick = () => start({ kind: 'uchi', came: true, ...came });
if (came) {
  $('goCame').hidden = false;
  $('goCame').lastElementChild.textContent = `${came.family[0].name}と、ほか${came.family.length - 1}人の足`;
  $('goCame').classList.add('main');
  $('go').classList.remove('main');
}
$('goHelp').onclick = help;
$('home').onclick = title;
$('sound').onclick = mute;
$('titleSound').onclick = mute;
addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (ev.key === 'Escape') return $('sheet').hidden ? title() : closeSheet();
  if (!$('sheet').hidden || ev.target.closest?.('input,select')) return;
  if (ev.key === 'm' || ev.key === 'M') return mute();
  if (app.dataset.screen !== 'play') return;
  const n = Number(ev.key) - 1;
  if (n >= 0 && n < owner.length) return press(n);
  if (ev.key === 'h' || ev.key === 'H') return hint();
  if (ev.key === 'Enter' && !(ev.target instanceof Element && ev.target.closest('button,.foot'))) {
    ev.preventDefault();
    $('foot').querySelector('.main')?.click();
  }
  if (/^Arrow|^ $/.test(ev.key) && ev.target === document.body) ev.preventDefault();
});
// 下の言葉が長くなると、こたつの高さが変わる。足は、そのたびに並べなおす
let size = '';
new ResizeObserver(() => {
  const box = $('under');
  const now = `${box.clientWidth}x${box.clientHeight}`;
  if (app.dataset.screen !== 'play' || now === size || drag) return;
  size = now;
  layout();
  drawFeet(phase === 'morning');
}).observe($('under'));
shown();
title();
if (query.has('look')) window.look = { start, state: () => ({ owner, feet, seen, phase, worn, spec }), kinds };
if (query.has('year')) start({ kind: 'year', i: Number(query.get('year')) - 1 });
