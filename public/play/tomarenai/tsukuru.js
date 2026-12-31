/*
 * 「面を作る」の画面。物を選んで盤を押すと、いちばん短い道がすぐ出る。
 * 面の決まりと字は made.js、数えるのは judge.js（べつの所ではたらく）
 */
import { at, board, dish, drain, foam, karui, oke, mat, gap, soap } from './draw.js';
import { DOW, HUES, POWER, retrace } from './kyou.js';
import { FIRST, MAX_BIG, SIDE, remark, judge, levelFrom, longest, pack, put, rowsOf, unpack } from './made.js';
import { begin, parse, slide } from './rules.js';
import { sfx } from './sound.js';

const KEY = 'tomarenai:tsukuru';
const $ = (id) => document.getElementById(id);
/** 物をえらんだときに出す、働き */
const DOES = { S: '石けん。押した所から始まる', G: 'ゴール。止まらなくても、通れば終わり', o: '桶。石けんは、当たると止まる', m: 'マット。石けんは、この上で止まる', x: '排水口。小さい石けんは落ちる', '*': '泡。ぜんぶ集めるまで、ゴールにふたがつく', '=': 'すきま。小さい石けんだけが通れる', b: '黄色い桶。当たると、すべっていく', '.': '押した物をどける。\nもう一度「けす」を押すと、ぜんぶ消える' };
const THINGS = [
  ['S', '石けん', soap(false)],
  ['G', 'ゴール', dish(true)],
  ['o', '桶', oke],
  ['m', 'マット', mat],
  ['x', '排水口', drain(false)],
  ['*', '泡', foam],
  ['=', 'すきま', gap],
  ['b', '黄色い桶', karui],
  ['.', 'けす', '<path d="M-24-24 24 24M24-24-24 24" stroke="#fff3dc" stroke-width="13" stroke-linecap="round"/>'],
];
const pic = (h) => `<svg viewBox="-52 -52 104 104" aria-hidden="true">${h}</svg>`;
const mid = (p) => [(p % SIDE) + 1, Math.floor(p / SIDE) + 1];

/** app の画面を make に替えて使う。play(面): ためす。sheet(中の字): 上に開く板 */
export function maker({ app, play, openSheet, closeSheet, letters }) {
  const read = () => {
    try {
      const list = JSON.parse(localStorage.getItem(KEY))?.faces;
      return Array.isArray(list) ? list.slice(-40).filter((s) => unpack(s)) : [];
    } catch {
      return [];
    }
  };
  let faces = read(); // 直すたびに1つ。さいごが、いまの面
  let f = unpack(faces.at(-1))?.f ?? FIRST;
  let hold = 'o';
  let got = null; // いまの面を数えた結果
  let said = ''; // つぎの結果の上に出す、ひとこと
  let cursor = -1;
  let ask = 0;
  let waiting = null;
  let job;

  /* ---- 数える係 ---- */
  function worker() {
    try {
      const w = new Worker(new URL('judge.js', import.meta.url), { type: 'module' });
      w.addEventListener('message', ({ data }) => data.id === ask && waiting?.(data.got));
      w.addEventListener('error', () => {
        job = null;
        w.terminate();
        waiting?.(undefined);
      });
      return w;
    } catch {
      return null;
    }
  }
  /** c があれば、c を置いていちばん長くなる所。なければ、いまの面の道 */
  function count(c, then) {
    if (job && waiting) {
      job.terminate(); // 前の面は、もう数えなくてよい
      job = undefined;
    }
    if (job === undefined) job = worker();
    const id = ++ask;
    const here = () => id === ask && then(c ? longest(f, c, Date.now() + 2000) : judge(f, 12000));
    waiting = (r) => {
      waiting = null;
      if (r === undefined) here();
      else then(r);
    };
    if (job) job.postMessage({ id, f, c });
    else setTimeout(() => waiting?.(undefined), 30);
  }

  function keep() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ faces }));
    } catch {
      /* 覚えておけなくても作れる */
    }
  }
  function change(next, words = '') {
    f = next;
    faces = [...faces, pack(f)].slice(-40);
    keep();
    said = words;
    look();
  }

  /* ---- 描く ---- */
  function look() {
    got = null;
    draw();
    $('mSay').textContent = said || '数えています';
    count(null, (r) => {
      got = r;
      draw();
      $('mSay').textContent = said || remark(r);
      said = '';
    });
  }
  function draw() {
    const L = parse(rowsOf(f), f.big, f.kit);
    const ways = got?.p ? retrace({ rows: rowsOf(f), big: f.big, kit: f.kit }, got.p) : null;
    let h = board(L) + at(...L.goal, dish(!L.foam.length));
    for (const p of L.foam) h += at(p % L.w, Math.floor(p / L.w), foam);
    for (const p of L.crates) h += at(p % L.w, Math.floor(p / L.w), karui);
    if (ways) h += `<path d="${ways[0].map((p, i, all) => (p ? `${i && all[i - 1] ? 'L' : 'M'}${p[0] * 100 + 50} ${p[1] * 100 + 50}` : '')).join('')}" fill="none" stroke="#ffcf2e" stroke-opacity=".85" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 21"/>`;
    if (f.kit !== null && got?.p) h += patches(L, got.p);
    h += at(...L.start, `<g class="soap">${soap(f.big > 0, f.big)}</g>`);
    if (cursor >= 0) {
      const [x, y] = mid(cursor);
      h += `<rect x="${x * 100 + 5}" y="${y * 100 + 5}" width="90" height="90" rx="14" fill="none" stroke="#fff" stroke-width="8"/>`;
    }
    const svg = $('mSvg');
    svg.setAttribute('viewBox', `70 70 ${SIDE * 100 + 60} ${SIDE * 100 + 72}`);
    svg.innerHTML = h;
    $('mLen').innerHTML = got ? (got.len ? `いちばん短い道<b>${got.len}</b>手` : got.cut ? '長すぎる' : '着けない') : '<span>いちばん短い道</span><b>…</b>';
    $('mTry').disabled = !got?.len;
    $('mUndo').disabled = faces.length < 2;
    for (const b of $('mThings').children) {
      const c = b.dataset.c;
      b.setAttribute('aria-pressed', String(c === hold));
      if (c === '*') b.classList.toggle('no', f.kit !== null);
    }
    const kinds = [f.kit === null && !f.big, f.big > 0, f.kit !== null];
    [...$('mKind').children].forEach((b, i) => b.setAttribute('aria-pressed', String(kinds[i])));
    $('mBig').textContent = f.big ? `大きい あと${f.big}回` : 'はじめは大きい';
    $('mKit').textContent = f.kit === null ? 'かけらを使う' : `かけら ${DOW.slice(0, 6).filter((_, i) => f.kit & (1 << i)).join('')}`;
  }

  /** かけらを貼る所に、その曜日 */
  function patches(L, p) {
    let s = begin(L);
    let h = '';
    for (const m of p.match(/[a-f]?[0-3]/g)) {
      const k = 'abcdef'.indexOf(m.length > 1 ? m[0] : '-');
      if (k >= 0) h += `<g transform="translate(${s.x * 100 + 80} ${s.y * 100 + 18})"><circle r="21" fill="${HUES[k]}" stroke="#101b3a" stroke-width="4"/><text y="9" text-anchor="middle" font-size="26" font-weight="800" fill="#101b3a">${DOW[k]}</text></g>`;
      s = slide(L, s, Number(m.at(-1)), k).next;
    }
    return h;
  }

  /* ---- 置く ---- */
  function place(p) {
    const next = put(f, p, hold);
    if (typeof next === 'string') {
      sfx.bump();
      $('mSay').textContent = next;
      return;
    }
    if (pack(next) === pack(f)) return;
    if (hold === '.' || (hold !== 'S' && hold !== 'G' && next.cells[p] === '.')) sfx.pop();
    else sfx.tick();
    change(next, hold === '*' && !f.cells.includes('*') ? 'ゴールにふたがついた。\n泡をぜんぶ集めると、あく' : '');
  }
  $('mThings').innerHTML = THINGS.map(([c, name, h]) => `<button data-c="${c}" aria-pressed="false">${pic(h)}<span>${name}</span></button>`).join('');
  $('mThings').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    sfx.tick();
    if (hold === '.' && b.dataset.c === '.' && /[^.]/.test(f.cells)) return change({ ...f, cells: '.'.repeat(f.cells.length) }, 'ぜんぶ消した。「もどす」で戻る');
    hold = b.dataset.c;
    $('mSay').textContent = DOES[hold];
    for (const o of $('mThings').children) o.setAttribute('aria-pressed', String(o === b));
  });
  $('mSvg').addEventListener('click', (e) => {
    const m = $('mSvg').getScreenCTM()?.inverse();
    if (!m) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    const [x, y] = [Math.floor(q.x / 100) - 1, Math.floor(q.y / 100) - 1];
    if (x < 0 || y < 0 || x >= SIDE || y >= SIDE) return;
    cursor = -1;
    place(y * SIDE + x);
  });
  $('mRoom').addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: SIDE, ArrowUp: -SIDE }[e.key];
    if (step) {
      const next = cursor < 0 ? f.s : cursor + step;
      const wraps = Math.abs(step) === 1 && cursor >= 0 && Math.floor(next / SIDE) !== Math.floor(cursor / SIDE);
      if (next >= 0 && next < SIDE * SIDE && !wraps) cursor = next;
      draw();
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0) place(cursor);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  addEventListener('keydown', (e) => {
    if (app.dataset.screen !== 'make' || !$('sheet').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const i = Number(e.key) - 1;
    if (THINGS[i]) $('mThings').children[i].click();
    else if (e.key === 'z' || e.key === 'Z') $('mUndo').click();
  });
  $('mUndo').addEventListener('click', () => {
    if (faces.length < 2) return;
    faces = faces.slice(0, -1);
    f = unpack(faces.at(-1)).f;
    keep();
    sfx.tick();
    look();
  });

  /* ---- 石けんの種類 ---- */
  $('mSmall').addEventListener('click', () => (f.big || f.kit !== null) && change({ ...f, big: 0, kit: null }));
  $('mBig').addEventListener('click', () => {
    sfx.tick();
    change({ ...f, big: (f.big % MAX_BIG) + 1, kit: null }, f.big ? '' : `大きいあいだは、排水口に落ちない。すきまは通れない。\nもう一度押すと、回数がふえる`);
  });
  $('mKit').addEventListener('click', () => {
    openSheet(`<h2 id="cardTitle">使えるかけら</h2><div id="mPieces">${HUES.map((hue, i) => `<button data-k="${i}" style="--h: ${hue}" aria-pressed="${Boolean((f.kit ?? 0) & (1 << i))}"><b>${DOW[i]}</b><span>${POWER[i]}</span></button>`).join('')}</div><button class="btn main" data-close>これで作る</button>`);
  });
  /** 板の中を押したとき。true なら、板は開いたまま */
  function pressed(b) {
    if (!b?.dataset.k) return false;
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    sfx.tick();
    return true;
  }
  /** 板をとじたとき */
  function closed() {
    const all = document.querySelectorAll('#mPieces [data-k]');
    if (!all.length) return;
    let kit = 0;
    for (const b of all) if (b.getAttribute('aria-pressed') === 'true') kit |= 1 << Number(b.dataset.k);
    $('card').innerHTML = '';
    if (kit === (f.kit ?? 0)) return;
    const foams = kit && f.cells.includes('*');
    change({ ...f, big: kit ? 0 : f.big, kit: kit || null, cells: kit ? f.cells.replaceAll('*', '.') : f.cells }, foams ? 'かけらの面には置けないので、泡をどけた' : '');
  }

  /* ---- おまかせ ---- */
  $('mHelp').addEventListener('click', () => {
    if ($('mHelp').disabled) return;
    const c = 'SG.'.includes(hold) || (hold === '*' && f.kit !== null) ? 'o' : hold;
    const name = THINGS.find((t) => t[0] === c)[1];
    const was = got?.len ?? 0;
    $('mHelp').disabled = true;
    $('mSay').textContent = `${name}を置く所を、さがしています`;
    const me = ask + 1;
    count(c, (best) => {
      $('mHelp').disabled = false;
      if (ask !== me) return;
      if (!best) {
        sfx.bump();
        got ??= { len: 0 };
        $('mSay').textContent = 'もう、これより長くならない';
        return;
      }
      sfx.bucket();
      const what = best.put.map((k) => THINGS.find((t) => t[0] === k)[1]);
      const words = what.length > 1 ? (what[0] === what[1] ? `${what[0]}を2つ` : `${what.join('と')}を`) : best.put[0] === c ? `${name}を` : `${name}では長くならないので、${what[0]}を`;
      change(best.f, `${words}置いた。\n${was ? `${was}手だった道が${best.len}手に` : `${best.len}手で着く`}`);
    });
  });
  $('mTry').addEventListener('click', () => got?.len && play(levelFrom(f, got.len, { mine: true })));

  function open(face, words) {
    if (face && pack(face) !== pack(f)) {
      f = face;
      faces = [...faces, pack(f)].slice(-40);
      keep();
    }
    app.dataset.screen = 'make';
    $('mHelp').disabled = false;
    said = words ?? (faces.length ? '' : '下の物をえらんで、盤を押す。\n点々が、いちばん短い道');
    if (!faces.length) faces = [pack(f)];
    look();
  }

  /* ---- 送る ---- */
  async function pass(face, n, reply, text, button, tell) {
    const url = `${new URL('../../games/tomarenai/', location.href).href.replace(/[?#].*$/, '')}${letters(face, n, reply)}`;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      button.textContent = 'コピーした';
      tell('LINEなどのトークに貼ってください。');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      openSheet('<h2 id="cardTitle">このリンクを送る</h2><textarea id="mUrl" rows="4" readonly></textarea><button class="btn main" data-close>とじる</button>');
      $('mUrl').value = `${text}\n${url}`;
      $('mUrl').focus();
      $('mUrl').select();
    }
  }
  return { open, pass, pressed, closed, closeSheet };
}
