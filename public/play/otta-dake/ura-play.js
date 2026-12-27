/*
 * 裏紙の画面。はしを引くと、指についてきた所まで紙が手前へ折れて、裏が見える。放すと、字の切れ目でとまる。
 * お客さん・ふきだし・ボタンは、はじめの紙と同じ置き場所を使う（game.js が、どちらの番かで渡す）。
 */
import { BLANK, isTrue } from './logic.js';
import { face, nameOf } from './people.js';
import { sfx } from './sound.js';
import { URA, fits, most, said, seen } from './ura.js';

const INK = '#1f2a28';
const RED = '#c8391f';
const HAND = "'Klee', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
const PRINT = "'Kaku', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
/** 紙の色・字の色・字の形・紙の柄。裏は、表とひと目でちがう色 */
const LOOK = {
  memo: { paper: '#fffef8', ink: INK, font: HAND, rule: '#a9c6d8' },
  letter: { paper: '#fffdf6', ink: INK, font: HAND, rule: '#e3a493' },
  note: { paper: '#fff1c9', ink: INK, font: HAND },
  sign: { paper: '#ffffff', ink: INK, font: PRINT, frame: '#e2543a' },
  grid: { paper: '#f7fbf4', ink: INK, font: HAND, grid: '#c5e0cf' },
  grid2: { paper: '#f8c9bd', ink: '#6b1f12', font: HAND, grid: '#eda999' },
  kid: { paper: '#f6cf6a', ink: '#5a3a07', font: HAND, rule: '#d9a63a' },
  card: { paper: '#2b4a6b', ink: '#ffffff', font: PRINT },
  magic: { paper: '#3b2a52', ink: '#ffe08a', font: HAND, star: '#6f5896' },
  poem: { paper: '#bfe0ea', ink: '#173f52', font: HAND, rule: '#8dbfcf' },
  table: { paper: '#cfe0b0', ink: '#2f4416', font: HAND, rule: '#a3bd78' },
};
const M = 0.14; // 左右（上下）のはしから、1字めまで
const LINE = 1.46;
const SIDE = 0.55; // 折らないほうのふち

export function table({ $, FirstHand, calm, done, found, keep, leave }) {
  const cv = $('uraPaper');
  const pen = cv.getContext('2d');
  const s = { no: 0, stage: null, f: [0, 0], tries: 0, won: false, back: false };
  let sheet = null;
  let drag = null; // { side: 0 | 1, from: 折り目がはしから何目盛りか }
  let soft = null; // 動いているとちゅうの [左, 右]: 折り目がはしから何目盛りか
  let flip = 0; // 0 表 … 1 裏
  let anim = 0;
  let timer = 0;
  let huh = 0;
  let ask = null; // キーボードで、どちらのはしか

  /* ---- 紙 ---- */
  /** 折る向きの長さ L と、もう片ほうの長さ T。どちらも字の目盛り */
  function sizes() {
    const { stage } = s;
    const wide = Math.max(...stage.lines.concat(stage.ura).map((l) => [...l].length));
    return stage.updown ? { L: (stage.front.length * LINE) + 2 * M, T: wide * 0.96 + 2 * SIDE, step: LINE } : { L: wide + 2 * M, T: stage.front.length * LINE + 2 * SIDE, step: 1 };
  }
  function print(cells, look, k) {
    const { stage } = s;
    const { L, T } = sizes();
    const c = document.createElement('canvas');
    const [w, h] = stage.updown ? [T, L] : [L, T];
    c.width = Math.ceil(w * k);
    c.height = Math.ceil(h * k);
    const p = c.getContext('2d');
    p.scale(k, k);
    p.fillStyle = look.paper;
    p.fillRect(0, 0, w, h);
    const [x0, y0] = stage.updown ? [SIDE, M] : [M, SIDE];
    const line = (a, b, c2, d, col, t) => {
      p.strokeStyle = col;
      p.lineWidth = t;
      p.beginPath();
      p.moveTo(a, b);
      p.lineTo(c2, d);
      p.stroke();
    };
    if (look.grid) {
      for (let x = 0.25; x < w; x += 0.5) line(x, 0, x, h, look.grid, 0.025);
      for (let y = 0.25; y < h; y += 0.5) line(0, y, w, y, look.grid, 0.025);
    }
    if (look.frame) for (const y of [0.2, h - 0.2]) line(0, y, w, y, look.frame, 0.12);
    if (look.star)
      for (let i = 0; i < 9; i += 1) {
        const [x, y] = [((i * 1.37 + 0.4) % w), i % 2 ? 0.24 : h - 0.24];
        p.fillStyle = look.star;
        p.beginPath();
        for (let q = 0; q < 8; q += 1) p.lineTo(x + Math.cos((q * Math.PI) / 4) * (q % 2 ? 0.05 : 0.17), y + Math.sin((q * Math.PI) / 4) * (q % 2 ? 0.05 : 0.17));
        p.fill();
      }
    p.textAlign = 'center';
    p.textBaseline = 'alphabetic';
    p.fillStyle = look.ink;
    cells.forEach((row, r) => {
      const y = y0 + r * LINE + LINE / 2;
      if (look.rule) line(0, y0 + (r + 1) * LINE - 0.1, w, y0 + (r + 1) * LINE - 0.1, look.rule, 0.03);
      row.forEach((ch, i) => {
        if (ch === BLANK) return;
        const step = stage.updown ? 0.96 : 1;
        p.save();
        p.translate(x0 + (i + 0.5) * step, y + 0.31);
        p.scale(0.0086, 0.0086);
        p.font = `${look.font === PRINT ? 900 : 600} 100px ${look.font}`;
        p.fillText(stage.sums && ch >= '0' && ch <= '9' ? '０１２３４５６７８９'[Number(ch)] : ch === '+' ? '＋' : ch, 0, 0);
        p.restore();
      });
    });
    return c;
  }
  function size() {
    if (!s.stage) return;
    const r = $('desk').getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
    const { L, T, step } = sizes();
    const [w, h] = s.stage.updown ? [T, L] : [L, T];
    const k = Math.max(8, Math.floor(Math.min((r.width - 44) / w, (r.height - 40) / h, 72) * dpr));
    sheet = { L, T, step, k, dpr, front: print(s.stage.front, LOOK[s.stage.look], k), back: print(s.stage.back2, LOOK[s.stage.back], k) };
    draw();
  }
  /** 折った字数を、折り目がはしから何目盛りか、に */
  const deep = (n) => (n ? M + n * sheet.step : 0);
  const now = () => soft ?? [deep(s.f[0]), deep(s.f[1])];
  /** 紙の左上。折ると見えている所がまん中へ */
  function origin(f = now()) {
    const { L, T, k } = sheet;
    const mid = (f[0] + (L - f[1])) / 2;
    return s.stage.updown ? { x: (cv.width - T * k) / 2, y: cv.height / 2 - mid * k } : { x: cv.width / 2 - mid * k, y: (cv.height - T * k) / 2 };
  }
  let home = null; // 引いているあいだは、紙を動かさない
  function draw() {
    if (!sheet) return;
    const { L, T, k, front, back } = sheet;
    const up = s.stage.updown;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, cv.width, cv.height);
    const f = now();
    const o = home ?? origin(f);
    const [a, b] = [f[0], L - f[1]];
    /** 紙の from〜to を、at から置く（目盛り） */
    const slab = (img, from, len, at, lift) => {
      if (len <= 0) return;
      const [x, y] = up ? [o.x, o.y + at * k] : [o.x + at * k, o.y];
      const [w, h] = up ? [T * k, len * k] : [len * k, T * k];
      pen.save();
      pen.shadowColor = 'rgba(20,34,30,.45)';
      pen.shadowBlur = k * lift;
      pen.shadowOffsetY = k * lift * 0.3;
      pen.fillStyle = '#fff';
      pen.fillRect(x, y, w, h);
      pen.restore();
      if (up) pen.drawImage(img, 0, from * k, T * k, len * k, x, y, w, h);
      else pen.drawImage(img, from * k, 0, len * k, T * k, x, y, w, h);
    };
    if (flip > 0) {
      // 紙を、横（縦）に返す
      const t = Math.abs(1 - 2 * flip);
      pen.translate(cv.width / 2, cv.height / 2);
      pen.scale(up ? 1 : Math.max(0.02, t), up ? Math.max(0.02, t) : 1);
      pen.translate(-cv.width / 2, -cv.height / 2);
      return slab(flip < 0.5 ? front : back, 0, L, 0, 0.28);
    }
    slab(front, a, b - a, a, 0.28);
    // 折り返し: 裏の、返して読める向きのまま
    const shade = (at, dir) => {
      const w = 0.3 * k;
      const c = (up ? o.y : o.x) + at * k;
      const g = up ? pen.createLinearGradient(0, c, 0, c + dir * w) : pen.createLinearGradient(c, 0, c + dir * w, 0);
      g.addColorStop(0, 'rgba(20,34,30,.3)');
      g.addColorStop(1, 'rgba(20,34,30,0)');
      pen.fillStyle = g;
      if (up) pen.fillRect(o.x, Math.min(c, c + dir * w), T * k, w);
      else pen.fillRect(Math.min(c, c + dir * w), o.y, w, T * k);
    };
    if (f[0] > 0) {
      slab(back, L - f[0], f[0], a, 0.2);
      shade(a, 1);
    }
    if (f[1] > 0) {
      slab(back, 0, f[1], b - f[1], 0.2);
      shade(b, -1);
    }
    if (!s.won) for (const side of [0, 1]) if (!drag && !f[side] && (f[1 - side] === 0 || s.stage.folds > 1)) corner(side, o);
    if (ask !== null && document.activeElement === cv && !s.won) edge(ask, o, f);
  }
  /** 引けるはし: 角が少しめくれて、裏の色が見える */
  function corner(side, o) {
    const { L, T, k } = sheet;
    const c = 0.56 * k;
    const up = s.stage.updown;
    const [w, h] = up ? [T * k, L * k] : [L * k, T * k];
    // 左右の紙は下の角、上下の紙は右の角
    const x = up ? o.x + w : side ? o.x + w : o.x;
    const y = up ? (side ? o.y + h : o.y) : o.y + h;
    const dx = up ? -1 : side ? -1 : 1;
    const dy = up ? (side ? -1 : 1) : -1;
    pen.fillStyle = '#8fae9f';
    pen.beginPath();
    pen.moveTo(x - dx * 2, y - dy * 2);
    pen.lineTo(x + dx * c, y - dy * 2);
    pen.lineTo(x - dx * 2, y + dy * c);
    pen.fill();
    pen.fillStyle = LOOK[s.stage.back].paper;
    pen.beginPath();
    pen.moveTo(x + dx * c, y);
    pen.lineTo(x, y + dy * c);
    pen.lineTo(x + dx * c, y + dy * c);
    pen.fill();
    pen.strokeStyle = 'rgba(20,34,30,.5)';
    pen.lineWidth = Math.max(1, k * 0.025);
    pen.stroke();
  }
  function edge(side, o, f) {
    const { L, T, k } = sheet;
    const at = side ? L - f[1] : f[0];
    for (const [w, col] of [[k * 0.2, '#ffffff'], [k * 0.1, '#14181a']]) {
      pen.strokeStyle = col;
      pen.lineWidth = w;
      pen.beginPath();
      if (s.stage.updown) {
        pen.moveTo(o.x, o.y + at * k);
        pen.lineTo(o.x + T * k, o.y + at * k);
      } else {
        pen.moveTo(o.x + at * k, o.y);
        pen.lineTo(o.x + at * k, o.y + T * k);
      }
      pen.stroke();
    }
  }
  function run(ms, step, end) {
    cancelAnimationFrame(anim);
    const t0 = performance.now();
    const go = (t) => {
      const u = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / ms));
      step(u * u * (3 - 2 * u));
      draw();
      if (u < 1) anim = requestAnimationFrame(go);
      else {
        anim = 0;
        end?.();
      }
    };
    anim = requestAnimationFrame(go);
  }

  /* ---- 折る ---- */
  /** 折り目の深さから、字数。はじめの1字は、軽く引いただけでは折れない */
  const near = (d, side) => Math.max(0, Math.min(most(s.stage, s.f[1 - side]), Math.round((d - M) / sheet.step)));
  const taken = (side) => !s.f[side] && s.f[1 - side] > 0 && s.stage.folds < 2;
  function hold(side, d) {
    const top = deep(most(s.stage, s.f[1 - side]));
    const at = Math.max(0, d > top ? top + Math.min(0.25, (d - top) * 0.12) : d);
    const was = near(soft?.[side] ?? deep(s.f[side]), side);
    soft = [deep(s.f[0]), deep(s.f[1])];
    soft[side] = at;
    const n = near(at, side);
    if (n !== was && n) sfx.tick(n);
    $('left').textContent = n ? `放すと、裏の字が${n}${s.stage.updown ? '行' : s.stage.front.length > 1 ? '列' : '字'}出る` : s.f[side] ? '放すと、ひらく' : ' ';
    draw();
  }
  function drop(side) {
    const n = near(soft[side], side);
    const from = [...soft];
    const to = [deep(s.f[0]), deep(s.f[1])];
    to[side] = deep(n);
    const old = home ?? origin([deep(s.f[0]), deep(s.f[1])]);
    const rest = origin(to);
    const changed = n !== s.f[side];
    s.f[side] = n;
    run(190, (u) => {
      soft = from.map((v, i) => v + (to[i] - v) * u);
      home = { x: old.x + (rest.x - old.x) * u, y: old.y + (rest.y - old.y) * u };
    }, () => {
      soft = home = null;
      draw();
    });
    if (!changed) return foot();
    if (n) sfx.crease();
    else sfx.open();
    if (s.f[0] || s.f[1]) judge();
    else {
      react('');
      mood('calm');
      foot();
    }
  }
  function refuse() {
    sfx.stuck();
    react('折れるはしは、1つだけ。先に折った所をひらいてください。');
    $('live').textContent = $('re').textContent;
  }
  /** もとの1枚へ */
  function flatten() {
    if (s.won || drag || !(s.f[0] || s.f[1])) return;
    const from = now();
    s.f = [0, 0];
    sfx.open();
    run(260, (u) => (soft = from.map((v) => v * (1 - u))), () => ((soft = null), draw()));
    react('');
    mood('calm');
    foot();
    $('live').textContent = `ひらいた。表の字: ${s.stage.lines.join('、')}`;
  }
  /** 裏を見る。ひらいて、返す */
  function turn(to = !s.back, quiet = false) {
    clearTimeout(timer);
    if (s.won || drag) return;
    FirstHand.hide();
    if (to) flatten();
    s.back = to;
    if (!quiet) sfx.open();
    const from = flip;
    soft = null;
    run(300, (u) => (flip = from + ((to ? 1 : 0) - from) * u));
    foot();
    if (!quiet) $('live').textContent = to ? `裏の字: ${s.stage.ura.join('、')}` : `表の字: ${s.stage.lines.join('、')}`;
  }

  /* ---- お客さん ---- */
  const row = (t) => Object.assign(document.createElement('span'), { textContent: t });
  function mood(m) {
    $('face').innerHTML = face(s.stage.who, m);
    $('face').classList.remove('hop');
    if (m !== 'calm') {
      void $('face').offsetWidth;
      $('face').classList.add('hop');
    }
  }
  function react(text) {
    $('re').hidden = !text;
    $('re').replaceChildren(...(Array.isArray(text) ? text.map(row) : [text]));
  }
  const HUH = ['『{t}』……読めません。', '『{t}』。何語ですか。', '『{t}』？ もう少しで何か出そう。', '『{t}』って、書いてません。'];
  function judge() {
    s.tries += 1;
    FirstHand.hide();
    const t = said(s.stage, s.f);
    if (fits(s.stage, s.f)) return win(t);
    mood('huh');
    let line;
    let tag = '';
    if (s.stage.sums) {
      const n = seen(s.stage, s.f).filter((r) => isTrue(r.join(''))).length;
      line = n ? `${n}つ合った。3つとも合わせたいんです。` : seen(s.stage, s.f).every((r) => /^\d+[+−×]\d+=\d+$/.test(r.join(''))) ? '式にはなった。でも、合ってません。' : '式じゃなくなった。';
    } else if (Object.hasOwn(s.stage.also, t)) {
      line = s.stage.also[t];
      if (!found[s.no].includes(t)) {
        found[s.no].push(t);
        keep();
        sfx.found();
        tag = `別の読みかたを見つけた ${found[s.no].length} / ${Object.keys(s.stage.also).length}`;
      }
    } else line = t.length > 14 ? '声に出して読めません。' : HUH[huh++ % HUH.length].replace('{t}', t);
    react(line);
    foot();
    if (tag) $('left').textContent = tag;
    $('live').textContent = `${t.replaceAll('/', '、')}。${line}`;
  }
  function win(t) {
    s.won = true;
    ask = null;
    mood('glad');
    $('ask').replaceChildren();
    react(s.stage.ok[t]);
    sfx.win();
    done[s.no] = true;
    keep();
    foot();
    $('next').disabled = true;
    const { stage } = s;
    setTimeout(() => {
      if (stage !== s.stage || !s.won) return;
      $('next').disabled = false;
      if (document.activeElement === cv || document.activeElement === document.body) $('next').focus({ preventScroll: true });
    }, 500);
    $('live').textContent = `できました。${t.replaceAll('/', '、')}。${nameOf(stage.who)}「${stage.ok[t].join('')}」`;
    const text = `折っただけです\n裏紙の${s.no + 1}枚め「${nameOf(stage.who)}」の紙を折った${s.tries > stage.folds ? `（${s.tries}回ためした）` : ''}\n裏の字が、表に出てきた`;
    let image;
    // 折り目に動きがおさまってから撮る
    setTimeout(() => {
      if (stage !== s.stage) return;
      try {
        image = photo();
      } catch {
        /* 写真なしで送る */
      }
      try {
        parent.postMessage({ type: 'arcade:result', slug: 'otta-dake', text, ...(image ? { image } : {}) }, location.origin);
      } catch {
        /* ひとりで開いている */
      }
    }, 320);
  }
  function photo() {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const p = c.getContext('2d');
    p.fillStyle = '#8fae9f';
    p.fillRect(0, 0, 1280, 800);
    const k = Math.min(1140 / cv.width, 1140 / (sheet.L * sheet.k), 660 / ((s.stage.updown ? sheet.L : sheet.T) * sheet.k));
    p.translate(640, 400);
    p.rotate(-0.025);
    p.scale(k, k);
    p.drawImage(cv, -cv.width / 2, -cv.height / 2);
    return c.toDataURL('image/jpeg', 0.86);
  }
  function foot() {
    const n = (s.f[0] ? 1 : 0) + (s.f[1] ? 1 : 0);
    const all = Object.keys(s.stage.also).length;
    const ends = s.stage.updown ? '上か下のはし' : '左か右のはし';
    $('left').textContent = s.won ? (all ? `ほかにも読める折りかた ${found[s.no].length} / ${all}` : '') : s.back ? 'これが裏の字' : s.stage.folds > 1 ? (n ? `${n}つ折った（${s.stage.updown ? '上下' : '左右'}で2つまで）` : `${s.stage.updown ? '上下' : '左右'}のはしを1つずつ引ける`) : n ? 'もう1度引けば、折りなおせる' : `${ends}を引く`;
    $('open').hidden = s.won;
    $('open').disabled = false;
    $('open').textContent = s.back ? '表にもどす' : '裏を見る';
    $('open').classList.toggle('call', s.back);
    $('hint').hidden = s.won;
    $('hint').disabled = false;
    $('hint').textContent = 'ヒント';
    $('next').hidden = !s.won;
    $('next').textContent = s.no + 1 < URA.length ? '次の人' : '紙をえらぶ';
    $('again').hidden = !s.won;
  }

  /* ---- 指 ---- */
  const along = (e) => (s.stage.updown ? e.clientY : e.clientX);
  cv.addEventListener('pointerdown', (e) => {
    if (s.won || drag || !sheet || !e.isPrimary) return;
    clearTimeout(timer);
    // 返しているとちゅうでも、裏が見えていても、つまんだら表から: はじめの1引きを、むだにさせない
    cancelAnimationFrame(anim);
    [anim, flip, soft, home] = [0, 0, null, null];
    if (s.back) {
      s.back = false;
      foot();
    }
    ask = null;
    cv.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, at: along(e), side: null };
    cv.classList.add('held');
    sfx.grab();
    draw();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = along(e) - drag.at;
    if (drag.side === null) {
      if (Math.abs(d) < 7) return;
      // 折り返しの上から外へ引けば、ひらく。ほかは、引いた向きのはしが、ついてくる
      const r = cv.getBoundingClientRect();
      const o = origin();
      const p = ((drag.at - (s.stage.updown ? r.top : r.left)) * sheet.dpr - (s.stage.updown ? o.y : o.x)) / sheet.k;
      const [a, b] = now();
      const side = b > 0 && p > sheet.L - 2 * b && d > 0 ? 1 : a > 0 && p < 2 * a && d < 0 ? 0 : d < 0 ? 1 : 0;
      if (taken(side)) {
        end();
        return refuse();
      }
      drag.side = side;
      drag.from = now()[side];
      home = o;
      FirstHand.hide();
    }
    const go = ((drag.side ? -d : d) * sheet.dpr) / sheet.k / 2;
    hold(drag.side, drag.from + go);
  });
  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const { side } = drag;
    drag = null;
    cv.classList.remove('held');
    if (side === null) return draw();
    if (e?.type === 'pointercancel') {
      soft = home = null;
      foot();
      return draw();
    }
    drop(side);
  }
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('blur', () => ((ask = null), draw()));
  /** 矢印: はじめの1回で、はしをえらぶ。つづけて同じ向きで1字ずつ折れ、逆でひらく */
  function keys(e) {
    if (s.won || anim || drag) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step || (e.key === 'ArrowUp' || e.key === 'ArrowDown') !== !!s.stage.updown) return;
    clearTimeout(timer);
    if (s.back) return turn(false);
    const side = ask !== null && s.f[ask] ? ask : step < 0 ? 1 : 0;
    if (taken(side)) return refuse();
    ask = side;
    const n = s.f[side] + (side ? -step : step);
    if (n < 0 || n > most(s.stage, s.f[1 - side])) return sfx.stuck();
    soft = [deep(s.f[0]), deep(s.f[1])];
    soft[side] = deep(n);
    drop(side);
  }

  /* ---- 手本 ---- */
  function lead(way, text = '') {
    const side = way[1] ? 1 : 0;
    FirstHand.show({
      key: `ura${s.no}${way}`,
      text,
      side: 'down',
      at: () => {
        if ($('app').dataset.screen !== 'play' || $('app').dataset.mode !== 'ura' || s.won || drag || anim || s.back || !$('over').hidden) return null;
        const r = cv.getBoundingClientRect();
        const o = origin();
        const { L, T, k, dpr } = sheet;
        const pt = (v) => {
          const [p, q] = [v * k, (T / 2) * k];
          return s.stage.updown ? { x: r.left + (o.x + q) / dpr, y: r.top + (o.y + p) / dpr } : { x: r.left + (o.x + p) / dpr, y: r.top + (o.y + q) / dpr };
        };
        const d = 2 * deep(way[side]);
        return side ? [pt(L - 0.2), pt(L - 0.2 - d)] : [pt(0.2), pt(0.2 + d)];
      },
    });
  }
  function hint() {
    if (s.won || drag || anim) return;
    if (s.back) turn(false, true);
    const { way } = s.stage;
    const bad = [0, 1].some((i) => s.f[i] && s.f[i] !== way[i]);
    if (bad) flatten();
    const f = bad ? [0, 0] : s.f;
    const side = way[1] && f[1] !== way[1] ? 1 : 0;
    react('ヒント: ここまで引いてみてください。');
    mood('calm');
    lead(side ? [0, way[1]] : [way[0], 0]);
  }
  function begin(no) {
    cancelAnimationFrame(anim);
    anim = 0;
    clearTimeout(timer);
    FirstHand.hide();
    Object.assign(s, { no, stage: URA[no], f: [0, 0], tries: 0, won: false, back: false });
    [drag, soft, home, ask, flip] = [null, null, null, null, 0];
    $('app').dataset.screen = 'play';
    $('app').dataset.mode = 'ura';
    $('over').hidden = true;
    $('count').textContent = `裏紙 ${no + 1} / ${URA.length}`;
    cv.setAttribute('aria-label', `紙。${s.stage.updown ? '上と下' : '左と右'}の矢印ではしを折る。スペースで裏を見る`);
    $('ask').replaceChildren(...s.stage.ask.map(row));
    react('');
    mood('calm');
    size();
    foot();
    $('live').textContent = `${nameOf(s.stage.who)}「${s.stage.ask.join('')}」表の字: ${s.stage.lines.join('、')}。裏の字: ${s.stage.ura.join('、')}`;
    // 着いた紙は、1度返して裏も見せる
    timer = setTimeout(() => {
      if (s.stage !== URA[no] || $('app').dataset.screen !== 'play') return;
      turn(true, true);
      timer = setTimeout(() => {
        if (s.stage === URA[no] && s.back) turn(false, true);
        if (no === 0 && !done[0]) lead(s.stage.way, 'はしを引く');
        else if (s.stage.updown && !done[no]) lead([0, 1], '下からも、上からも');
      }, calm ? 1600 : 1500);
    }, 700);
  }
  return {
    begin,
    size: () => !drag && !anim && size(),
    keys,
    turn: () => turn(),
    flatten,
    hint,
    again: () => begin(s.no),
    next: () => (s.no + 1 < URA.length ? begin(s.no + 1) : leave()),
    stop: () => {
      clearTimeout(timer);
      cancelAnimationFrame(anim);
      anim = 0;
      drag = soft = home = null;
    },
  };
}
