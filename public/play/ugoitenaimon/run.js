/*
 * 「走る側」の画面。押しているあいだ走り、はなすと止まる。決まりは nigeru.js、絵は oni.js。
 */
import { KIDS, PHRASE, TOUCH } from './logic.js';
import { FEET, ONI, CHANTS, LINK, STARE, pack, raiseOf, rowOf, start, tick, tidy, unpack, why, won } from './nigeru.js';
import { CREAM, SUN, field, mate, mine, oni, oniAt, tallOf, viewOf } from './oni.js';
import { sfx } from './sound.js';

const VOICE = { tokei: 0.72, ana: 1.12, hic: 0.78, enka: 0.62, jii: 0.52, bucho: 0.42, mimi: 1.35, shashin: 0.9 };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** at: game.js の道具（$, app, cv, c, tell, word, card, read, write, slug, calm, lock, layout） */
export function runner(at) {
  const { $, app, c, slug } = at;
  const kept = at.read(`${slug}:run`) ?? {};
  const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const save = {
    list: ONI.map((_, i) => ({ tries: num(kept.list?.[i]?.tries), best: num(kept.list?.[i]?.best) })),
    mine: tidy(kept.mine),
    me: KIDS[kept.me] && kept.me !== 'bucho' ? kept.me : 'gen',
    took: Math.min(CHANTS, num(kept.took)),
    held: kept.held === true,
  };
  const keep = () => at.write(`${slug}:run`, save);
  const isOpen = (i) => !i || save.list[i - 1].best > 0 || save.list[i - 1].tries >= 3 || save.list[i].tries > 0;

  let who = null; // { kind: 'town' | 'mine' | 'friend', i, name, id, me, rows, need }
  let g = null;
  let V = null;
  let acc = 0;
  let hold = false;
  let over = 0;
  let done = false;
  let beat = 0; // 字を言ってからの秒
  let turn = 0; // ふりむきぐあい
  let stride = 0;

  const town = (i) => ({ kind: 'town', i, ...ONI[i] });
  const self = () => ({ kind: 'mine', id: 'self', name: 'さっきの あなた', me: save.me, rows: save.mine });
  const friend = (f) => ({ kind: 'friend', id: 'friend', name: '友だち', me: f.me, rows: f.rows, took: f.took });

  function begin(w) {
    who = w;
    g = start(w.rows, w.me, 1 + (w.i ?? 0) * 7, w.need, w);
    acc = over = turn = beat = stride = 0;
    done = hold = false;
    app.dataset.screen = 'play';
    app.dataset.view = 'run';
    $('sheet').hidden = $('end').hidden = true;
    $('foot').hidden = $('chalk').hidden = false;
    $('chalk').innerHTML = PHRASE.map((q, i) => `${i === 6 ? '<br>' : ''}<i>${q}</i>`).join('');
    wall();
    at.tell(save.held ? intro() : '');
    at.layout();
    at.cv.focus({ preventScroll: true });
    if (!save.held) FirstHand.show({ at: () => (app.dataset.view === 'run' && !g.over && !save.held ? $('dash') : null), text: '押しているあいだ 走る' });
  }
  function layout() {
    V = viewOf(innerWidth, innerHeight);
  }
  function wall() {
    const rest = CHANTS - g.chant;
    $('where').textContent = rest ? `${who.call ?? who.name}・あと${rest + 1}回` : `${who.call ?? who.name}・さいご`;
    chalk();
  }
  function chalk() {
    [...$('chalk').querySelectorAll('i')].forEach((q, i) => {
      q.classList.toggle('on', i < g.said);
      q.classList.toggle('now', i === g.said - 1);
      if (i === 9) q.textContent = who.holds && g.said === 10 ? 'だ〜' : PHRASE[9];
    });
  }
  /** 押す・はなす */
  function press(on) {
    if (!g || g.over || app.dataset.view !== 'run') return;
    if (on) sfx.wake();
    hold = on;
    $('dash').classList.toggle('on', on);
    if (on && !save.held) {
      save.held = true;
      keep();
      FirstHand.hide();
      at.tell(intro());
    }
  }
  const intro = () => `手前の 影が、あなた（${KIDS[who.me].name}）。\n${FEET[who.me]}`;
  function news(n) {
    if (n === 'look') $('chalk').hidden = true;
    if (n === 'say') {
      beat = 0;
      const gap = rowOf(g)[g.said - 1] ?? 0.3;
      const drawn = g.phase === 'turn' && who.holds ? g.lookAt - g.pt : who.id === 'enka' && gap > 0.8 ? gap * 0.9 : undefined;
      sfx.say(g.said - 1, VOICE[who.id] ?? 1, drawn);
      chalk();
      if (g.phase === 'turn' && !who.holds) sfx.turn();
    }
    if (n === 'look' && who.holds) sfx.turn();
    if (n === 'look' && !g.over) $('live').textContent = `ふりむいた。止まれた。あと${(g.me.d - TOUCH).toFixed(1)}メートル`;
    else if (n === 'wall') {
      $('chalk').hidden = false;
      wall();
      at.tell('');
    }
    if (g.over === 'touch') sfx.touch();
    else if (g.over === 'caught') sfx.no();
    if (g.over) {
      hold = false;
      $('dash').classList.remove('on');
      FirstHand.hide();
      at.tell('');
      $('foot').hidden = $('chalk').hidden = true;
    }
  }
  function frame(dt) {
    if (!g || !V) return;
    if (!g.over) {
      acc += dt;
      while (acc >= 1 / 60 && !g.over) {
        acc -= 1 / 60;
        const n = tick(g, 1 / 60, hold);
        if (n) news(n);
      }
    } else {
      over += dt;
      if (!done && over > (g.over === 'dusk' ? 0.2 : 1.7)) finish();
    }
    beat += dt;
    const facing = g.phase === 'look' || g.over;
    turn = clamp(turn + (facing ? dt / 0.12 : -dt / 0.2));
    const n = Math.floor(g.me.step / Math.PI);
    if (n !== stride && g.me.v) sfx.step(0.8);
    stride = n;
    draw();
  }
  /** となえているあいだの、その人のくせ。つぎの字までの長さが、すこしだけ 体に出る。 */
  function habit() {
    const still = { lean: 0, hop: 0, puff: 1 };
    // しゃしん屋さん: 「はい、」で始めて、「だ」をのばし、手があがったら ふりむく
    if (who.holds && g.phase === 'turn') return { ...still, sign: raiseOf(g) ? 'チー' : '' };
    if (who.holds && g.phase === 'wall' && !g.said) return { ...still, sign: 'はい、' };
    // ばあちゃん: 足音がすると、まず耳が立つ
    if (who.keen) return { ...still, lean: g.ear * 0.05, sign: g.phase === 'wall' && g.ear > 0.4 ? 'おや？' : '' };
    if (g.phase !== 'wall' || !g.said) return still;
    const wait = clamp((beat - 0.5) / 1.4);
    const quick = beat < 0.14 && g.said > 1 && rowOf(g)[g.said - 2] < 0.2;
    if (who.id === 'jii') return { lean: wait * 0.32, hop: 0, puff: 1, sign: wait > 0.3 ? 'ぐう……' : '' };
    if (who.id === 'hic') return { lean: 0, hop: quick ? Math.sin((beat / 0.14) * Math.PI) * 0.07 : 0, puff: 1, sign: quick ? 'ひっく' : '' };
    if (who.id === 'ana') return { lean: 0, hop: 0, puff: 1 + wait * 0.09, sign: wait > 0.1 ? 'すうっ' : '' };
    if (who.id === 'enka') return { lean: Math.sin(beat * 7) * 0.05 * clamp(beat * 2), hop: 0, puff: 1, sign: wait > 0.05 ? 'あ〜' : '' };
    return { lean: 0, hop: 0, puff: 1 + 0.02 * Math.max(0, 1 - beat * 8) };
  }
  function draw() {
    const d = g.me.d;
    const dusk = clamp((g.chant - 1 + (g.over === 'dusk' ? 1 : 0)) / CHANTS);
    const tall = tallOf(who.id);
    // ふりむくと、目が すいよせられて、遠い鬼の顔も 大きく見える
    const zoom = clamp((V.h * 0.24) / (oniAt(V, d).s * tall), 1, 3);
    // しゃしん屋さんの 手は、遠くても 見えないといけないので、あがるときにも 近づく
    const near = Math.max(turn * turn, who.holds ? raiseOf(g) * 0.7 : 0);
    const S = { ...V, f: V.f * (1 + (zoom - 1) * near) };
    field(c, S, d, dusk);
    const p = oniAt(S, d);
    const size = p.s * tall;
    const h = habit();
    const m = Math.abs(turn * 2 - 1); // まわるあいだ、細くなる
    // 足もとの影は、かべのほうへ
    c.fillStyle = 'rgba(59,18,48,.35)';
    c.beginPath();
    c.ellipse(p.x, p.y - size * 0.03, size * 0.2, size * 0.05, 0, 0, 7);
    c.fill();
    c.save();
    c.translate(p.x, p.y - h.hop * size);
    c.rotate(h.lean);
    c.scale(size * (at.calm ? 1 : Math.max(0.12, m)) * h.puff, size * (2 - h.puff));
    const stare = g.over ? 1 : clamp((g.pt - (g.lookAt ?? 0)) / 0.25);
    oni(c, who.id, { front: turn > 0.5, stare, point: g.over === 'caught' ? 0 : null, ear: g.ear, raise: raiseOf(g) });
    c.restore();
    // シャッターの光。1回だけ、うすく
    if (who.holds && g.phase === 'look' && !at.calm) {
      const flash = 0.55 * (1 - (g.pt - g.lookAt) / 0.3);
      if (flash > 0) {
        c.fillStyle = `rgba(255,248,225,${flash})`;
        c.fillRect(0, 0, V.w, V.h);
      }
    }
    // 遠い鬼の 体は 小さいので、くせは 字でも
    if (h.sign) at.word(h.sign, p.x + size * 0.3 + 34, p.y - size * 0.8, Math.max(22, size * 0.16), CREAM);
    // いっしょに走る子。つかまった子は、こちらを向いて泣く
    for (const k of [...g.friends].sort((a, b) => a.d - b.d)) mate(c, S, g.me, k, { t: g.t, face: k.out ? 'cry' : '' });
    const k = g.me;
    const sway = k.sway ? Math.sin(Math.min(g.t - k.freshAt, 0.6) * 16) * Math.max(0, 0.3 - (g.t - k.freshAt)) * 1.2 : 0;
    mine(c, V, k, { step: k.step, tilt: Math.sin(k.step) * 0.04, flap: g.over === 'caught' ? 0.6 : 0, drift: k.v ? -0.18 + Math.sin(k.step) * 0.08 : sway, t: g.t });
    if (!g.over) {
      const left = Math.max(0.1, d - TOUCH).toFixed(1);
      at.word(`あと${left}m`, V.cx, Math.max(p.y - size * (who.holds ? 1.55 : 1.12) - 22, 142), 26, CREAM);
      if (g.phase === 'look') {
        // 見られている長さ。目が合っているあいだは、動けない
        const rest = clamp(1 - (g.pt - g.lookAt) / STARE);
        const w = Math.min(V.w - 60, 420);
        c.fillStyle = 'rgba(59,18,48,.5)';
        c.fillRect(V.cx - w / 2, 108, w, 10);
        c.fillStyle = SUN;
        c.fillRect(V.cx - (w * rest) / 2, 108, w * rest, 10);
        at.word('見ている', V.cx, 82, 32, SUN);
      }
    } else if (g.over !== 'dusk') {
      const pop = Math.min(1, 0.5 + over * 5);
      const text = g.over === 'touch' ? 'タッチ！' : 'うごいた！';
      if (!done) at.word(text, V.cx, V.h * 0.17, Math.min(92, V.w * 0.19) * pop, g.over === 'touch' ? SUN : CREAM);
    }
  }
  function finish() {
    done = true;
    const ok = won(g);
    if (who.kind === 'town') {
      const s = save.list[who.i];
      s.tries++;
      if (ok) s.best = s.best ? Math.min(s.best, g.chant) : g.chant;
    } else if (who.kind === 'mine' && ok) save.took = save.took ? Math.min(save.took, g.chant) : g.chant;
    keep();
    const next = who.kind === 'town' && ok && who.i + 1 < ONI.length;
    $('endTitle').textContent = ok ? `${g.chant}回めで タッチ！` : g.over === 'dusk' ? '日が くれた' : 'うごいた！';
    $('endLine').textContent = ok ? cheer() : why(g);
    $('score').innerHTML = strip();
    $('on').textContent = !ok ? 'もう一度' : next ? 'つぎの 鬼へ' : who.kind === 'town' ? '鬼を えらぶ' : 'もう一度';
    $('again').textContent = ok && who.kind === 'town' ? 'もう一度' : '鬼を えらぶ';
    $('more').hidden = who.kind !== 'mine';
    $('more').textContent = 'この鬼を 友だちに 送る';
    $('end').hidden = false;
    at.lock(1.5);
    $('live').textContent = `${$('endTitle').textContent}。${$('endLine').textContent}`;
    if (ok) sfx.win();
    else if (g.over === 'dusk') sfx.chime();
    report(ok);
  }
  function cheer() {
    if (who.kind === 'mine') return save.took < g.chant ? `いちばん 早かったのは ${save.took}回め。` : '自分の言い方を、自分が いちばん 知っている。';
    if (who.kind === 'friend') return who.took ? (g.chant < who.took ? `友だちは ${who.took}回め。あなたの ほうが 早い。` : g.chant === who.took ? '友だちと 同じ 回。' : `友だちは ${who.took}回めで タッチしている。`) : '鬼の本人も、まだ 自分から 逃げきっていない。';
    return who.id === 'bucho' ? '部長「……もう 1回」' : `${who.name}は、まだ かべを さわっている。`;
  }
  function act(ok) {
    if (!ok) return begin(who);
    if (who.kind !== 'town') return begin(who);
    return who.i + 1 < ONI.length ? begin(town(who.i + 1)) : list();
  }
  /** 言った字は点、走っていた所は太い線。どこで はなせばよかったかが、あとから見える。 */
  function strip() {
    const rows = Array.from({ length: g.chant }, (_, i) => g.heard[i] ?? []);
    const holds = rows.map((r, i) => (who.holds && r.length === 10 ? who.holds[i % who.holds.length] : 0));
    const long = Math.max(2.4, ...rows.map((r, i) => (r.at(-1) ?? 0) + holds[i] + 0.3));
    const X = (t) => (6 + (t / long) * 372).toFixed(1);
    const H = 19;
    const svg = rows
      .map((r, i) => {
        const y = i * H + 10;
        const bars = g.runs.filter((q) => q.chant === i + 1).map((q) => `<path d="M${X(q.from)} ${y}H${X(Math.min(long, q.to))}" stroke="#f0682f" stroke-width="11" stroke-linecap="round"/>`);
        const dots = r.map((t, j) => `<circle cx="${X(t)}" cy="${y}" r="${j === 9 && !holds[i] ? 5 : 3}" fill="${j === 9 && !holds[i] ? SUN : CREAM}"/>`);
        // のばした「だ」は点線。黄色い点が、ふりむいた所
        const held = holds[i] ? `<path d="M${X(r[9])} ${y}H${X(r[9] + holds[i])}" stroke="${CREAM}" stroke-width="2" stroke-dasharray="3 4"/><circle cx="${X(r[9] + holds[i])}" cy="${y}" r="5" fill="${SUN}"/>` : '';
        return bars.join('') + dots.join('') + held;
      })
      .join('');
    return `<svg viewBox="0 0 390 ${rows.length * H + 2}" role="img" aria-label="鬼の言い方と、あなたが走っていた所。1段が1回">${svg}</svg><p class="key">1段が 1回ぶん。<i class="run"></i>走った所 <i class="last"></i>ふりむいた所</p>`;
  }
  function report(ok) {
    try {
      const line = ok ? `${g.chant}回めで タッチした` : g.over === 'dusk' ? `日がくれた（あと${(g.me.d - TOUCH).toFixed(1)}m）` : `あと${Math.max(0.1, g.me.d - TOUCH).toFixed(1)}mで「うごいた！」`;
      let image;
      try {
        image = photo(line);
      } catch {
        /* 絵がなくても、字は送る */
      }
      parent.postMessage({ type: 'arcade:result', slug, text: `うごいてないもん 走る側\n鬼は ${who.name}。${line}`, ...(image ? { image } : {}) }, location.origin);
    } catch {
      /* ひとりで開いている */
    }
  }
  function photo(text) {
    const cc = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const p = cc.getContext('2d');
    const v = viewOf(1280, 800);
    const d = 1.5;
    field(p, v, d, clamp((g.chant - 1) / CHANTS), 0);
    const q = oniAt(v, d);
    p.save();
    p.translate(q.x, 790);
    p.scale(500, 500);
    oni(p, who.id, { front: true, stare: 1, point: g.over === 'caught' ? 0 : null });
    p.restore();
    p.textAlign = 'center';
    p.lineJoin = 'round';
    const put = (s, y, px, col) => {
      p.font = `400 ${px}px 'Yuhi', sans-serif`;
      p.lineWidth = px * 0.26;
      p.strokeStyle = '#3b1230';
      p.strokeText(s, 640, y, 1200);
      p.fillStyle = col;
      p.fillText(s, 640, y, 1200);
    };
    put(text, 120, 78, SUN);
    put(`鬼は ${who.name}`, 760, 44, CREAM);
    return cc.toDataURL('image/jpeg', 0.86);
  }
  /** 鬼の小さな顔を、ボタンに */
  function face(box, id) {
    const n = 2;
    box.width = box.height = 64 * n;
    const p = box.getContext('2d');
    p.translate(32 * n, 146 * n);
    p.scale(128 * n, 128 * n);
    oni(p, id, { front: true, stare: 0.6, point: null });
  }
  function list() {
    const own = save.mine.length >= 3;
    at.card(
      `<h2 id="cardTitle">鬼を えらぶ</h2><p class="lead">こんどは、あなたが 走る。うしろから そっと 近づいて、せなかに タッチ。</p><div class="days onis"><button class="day oni self" data-own${own ? '' : ' disabled'}><canvas data-face="self"></canvas><span><b>さっきの あなた</b>${own ? (save.took ? `${save.took}回めで タッチ` : 'あなたの 言い方で 言う') : '鬼を 1度 やると 来る'}</span></button>${ONI.map((o, i) => {
        const s = save.list[i];
        return `<button class="day oni${s.best ? ' done' : ''}" data-oni="${i}"${isOpen(i) ? '' : ' disabled'}><canvas data-face="${o.id}"></canvas><span><b>${o.name}</b>${s.best ? `${s.best}回めで タッチ` : isOpen(i) ? o.note : '前の 鬼の あとで'}</span></button>`;
      }).join('')}</div><button class="btn" data-close>とじる</button>`,
      () => {
        $('card').querySelectorAll('[data-face]').forEach((b) => face(b, b.dataset.face));
        $('card').querySelectorAll('[data-oni]').forEach((b) => (b.onclick = () => begin(town(Number(b.dataset.oni)))));
        $('card').querySelector('[data-own]').onclick = () => begin(self());
      },
    );
  }
  function welcome(f) {
    at.card(
      `<h2 id="cardTitle">友だちが 鬼</h2><canvas class="big" data-face="friend"></canvas><p class="lead">友だちが 本当に 押した 速さで「だるまさんがころんだ」を 言います。せなかに タッチしたら 勝ち。${f.took ? `<br>本人は ${f.took}回めで タッチしました。` : ''}</p><button class="btn main" data-go>走る</button><button class="btn" data-close>とじる</button>`,
      () => {
        face($('card').querySelector('[data-face]'), 'friend');
        $('card').querySelector('[data-go]').onclick = () => begin(friend(f));
      },
    );
  }
  /** 開いたときのリンク */
  function guest() {
    const own = unpack(location.hash);
    if (own) return own;
    try {
      return parent.location.hash.startsWith(LINK) ? unpack(parent.location.hash) : null;
    } catch {
      return null;
    }
  }
  async function send(button) {
    const url = `${new URL(`../../games/${slug}/`, location.href).href.replace(/[?#].*$/, '')}${pack(save.mine, save.me, save.took)}`;
    const text = `わたしが 鬼の「だるまさんがころんだ」。${save.took ? `わたしは ${save.took}回めで タッチしました。` : 'わたしも まだ 逃げきれません。'}せなかに タッチできますか？`;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      button.textContent = 'コピーしました';
    } catch (e) {
      if (e?.name !== 'AbortError') button.textContent = '送れませんでした';
    }
  }
  /** 鬼で遊んだあと、その言い方をおぼえる。なるのは、つかまえた子（いなければ、いちばん近くまで来た子） */
  function learn(game) {
    const rows = tidy(game.log.filter((l) => !l.cut).map((l) => l.beats));
    if (rows.length < 3) return false;
    const kids = game.kids.filter((k) => !k.kame);
    save.mine = rows;
    save.me = (kids.find((k) => k.out) ?? [...kids].sort((a, b) => a.d - b.d)[0]).id;
    save.took = 0;
    keep();
    return true;
  }
  const f = guest();
  return { begin, layout, press, frame, act: () => act(won(g)), again: () => (won(g) && who.kind === 'town' ? begin(who) : list()), list, learn, send, own: () => begin(self()), welcome: () => f && welcome(f), get on() { return !!g && app.dataset.view === 'run'; }, stop: () => ((g = null), FirstHand.hide()) };
}
