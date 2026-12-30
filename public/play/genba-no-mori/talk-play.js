/* 1問おくれのインタビューの画面: 台本をならべかえる → 放送 → 田中さんの電話 */
import { ALL_CALLS, TALKS, after, broadcast, callsOf, digits, fromHash, most, move, toHash } from './talk.js';
import { SPOTS } from './spots.js';
import { doorway, paint, size } from './draw.js';
import { play } from './sound.js';
import { PROPS } from './props.js';

const $ = (id) => document.getElementById(id);
const DOTS = ['#f7c52d', '#5fae9f', '#e07b52', '#a68cc7', '#7fb7c4'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** 読める長さだけ待つ（ミリ秒） */
const span = (text, base = 700) => base + text.length * 75;

/** deps: kept（kept.talk を使う）, save, report(text, image, hash), sheet, closeSheet, home */
export function interviews({ app, kept, save, report, sheet, closeSheet, home }) {
  const box = $('script');
  const air = $('air');
  const view = $('airView');
  const pen = view.getContext('2d');
  const mine = (kept.talk ??= {});
  // done[i] = はじめてうまくいくまでの電話の数、heard = 聞いた電話、fine = ふつうに聞こえた組、alone = さいごに聞いたこと
  mine.done ??= {};
  mine.heard ??= [];
  mine.fine ??= [];
  mine.calls ??= {};
  mine.alone ??= [];
  mine.total ??= 0;
  mine.prank ??= [];
  let i = 0;
  let talk = TALKS[0];
  let order = [];
  let held = -1;
  let guest = false;
  let rehearsal = false;
  let prank = false; // 電話をぜんぶ鳴らすのが目当てのとき
  let turn = 0; // 放送の札。やめたら進める
  let skip = null;
  let shown = { said: null, late: false };
  let z = null;
  let t0 = 0;

  const next = () => {
    const k = TALKS.findIndex((_, n) => mine.done[n] === undefined);
    return k < 0 ? 0 : k;
  };

  function begin(k, from = null) {
    turn += 1;
    i = k;
    talk = TALKS[k];
    guest = Boolean(from);
    prank = false;
    rehearsal = !from && mine.done[k] === undefined && mine.calls[k] === undefined;
    order = from ?? digits(talk.first);
    held = -1;
    app.dataset.screen = 'talk';
    app.dataset.talk = 'script';
    $('talkName').textContent = talk.name;
    $('talkLate').textContent = `${talk.delay}問おくれ`;
    $('over').hidden = true;
    draw();
    if (from || rehearsal) goAir();
    else box.querySelector('button')?.focus({ preventScroll: true });
  }
  const lead = () => {
    if (held >= 0) return 'どこへ入れますか。押した所に入ります。';
    if (prank) return `こんどは、電話を${most(talk)}本もらってください。`;
    return talk.lead ?? '質問を押して、つぎに入れたい所を押します。';
  };
  function draw(old = null) {
    const pairs = broadcast(talk, order);
    box.innerHTML = '';
    pairs.forEach(({ q, a }, n) => {
      const li = document.createElement('li');
      li.dataset.q = q;
      const known = a < 0 ? '' : mine.heard.includes(`${i}:${a}${q}`) ? 'bad' : mine.fine.includes(`${i}:${a}${q}`) ? 'ok' : '';
      li.innerHTML = `<button class="ask" aria-pressed="${held === n}"><i style="--dot:${DOTS[q]}"></i><span></span></button><p class="ans${a < 0 ? ' none' : ''}"${known ? ` data-known="${known}"` : ''}>${a < 0 ? '' : `<i style="--dot:${DOTS[a]}"></i>`}<span></span></p>`;
      li.querySelector('.ask span').textContent = talk.cards[q][0];
      li.querySelector('.ans span').textContent = a < 0 ? '……' : talk.cards[a][1];
      if (known) li.querySelector('.ans').append(Object.assign(document.createElement('b'), { textContent: known === 'bad' ? '×' : '○' }));
      if (held >= 0 && a === order[held]) li.querySelector('.ans').classList.add('own');
      li.querySelector('.ask').addEventListener('click', () => pick(n));
      box.append(li);
    });
    const end = document.createElement('li');
    end.className = 'end';
    end.innerHTML = `<p>放送終了<small>ここから下は放送されません</small></p>${after(talk, order).map((a) => `<p class="ans${held >= 0 && a === order[held] ? ' own' : ''}"><i style="--dot:${DOTS[a]}"></i><span>${talk.cards[a][1]}</span></p>`).join('')}`;
    box.append(end);
    $('talkLead').textContent = lead();
    beside();
    if (old && !calm.matches) {
      for (const li of box.querySelectorAll('li[data-q]')) {
        const from = old.get(li.dataset.q);
        const d = from === undefined ? 0 : from - li.offsetTop;
        if (d) li.querySelector('.ask').animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
      }
    }
  }
  function pick(n) {
    const from = held;
    const old = new Map([...box.querySelectorAll('li[data-q]')].map((li) => [li.dataset.q, li.offsetTop]));
    if (from < 0) held = n;
    else {
      if (from !== n) order = move(order, from, n);
      held = -1;
    }
    play.send();
    draw(old);
    box.querySelectorAll('.ask')[n]?.focus({ preventScroll: true });
    if (from >= 0 && from !== n) $('live').textContent = `${n + 1}番めに動かしました。${broadcast(talk, order).filter((p) => p.a >= 0).map((p) => `${talk.cards[p.q][0]}。${talk.cards[p.a][1]}`).join(' ')}`;
  }

  /* 放送 */
  /** bottom = 下の紙にかくれる高さ */
  function fit(bottom = 0) {
    const r = view.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const d = Math.min(2, devicePixelRatio || 1);
    view.width = Math.round(r.width * d);
    view.height = Math.round(r.height * d);
    pen.setTransform(d, 0, 0, d, 0, 0);
    z = size(r.width, r.height);
    // 立って話すだけなので、大きく写す
    Object.assign(z, near(r.width, r.height - bottom));
  }
  const near = (w, h) => ({ H: h, u: Math.min(h / 4.6, w / 5.4), left: w * 0.36, floor: h * 0.86 });
  /** 広い画面では、台本のとなりに現場がうつる */
  function beside() {
    const c = $('deskView');
    const r = c.getBoundingClientRect();
    if (!r.width) return;
    const d = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(r.width * d);
    c.height = Math.round(r.height * d);
    const p = c.getContext('2d');
    p.scale(d, d);
    site(p, { ...size(r.width, r.height), ...near(r.width, r.height) }, {});
  }
  /** 現場を写す: 森さんと、その回の物 */
  function site(p, w, how) {
    paint(p, w, how.scene ?? still(), { plain: how.plain, now: how.now ?? 0, fell: 0, shake: 0 });
    p.save();
    p.translate(w.left + w.u * 2.05, w.floor);
    p.scale(w.u, w.u);
    PROPS[i](p);
    p.restore();
  }
  function still() {
    const p = SPOTS[talk.spot];
    return { t: 0, x: 0, stop: true, jump: 0, duck: 0, queue: [], dead: '', done: false, spot: { ...p, echo: 0, birds: false, end: 1e7, things: [] } };
  }
  let scene = null;
  function frame(ms) {
    if (app.dataset.screen !== 'talk' || app.dataset.talk !== 'air') return;
    requestAnimationFrame(frame);
    if (!z || !scene) return;
    if (air.dataset.is === 'door') return doorway(pen, z);
    // 話しているあいだ、体が少しはずむ
    scene.jump = shown.said && !calm.matches ? Math.max(0, Math.sin((ms - t0) / 70)) * 0.04 : 0;
    site(pen, z, { scene, plain: true, now: ms / 1000 });
  }
  /** もう電話が来ないと分かっている組は、早く送る */
  const known = (p) => p.a >= 0 && mine.fine.includes(`${i}:${p.a}${p.q}`);
  const wait = (ms, mark) => new Promise((ok) => {
    const id = setTimeout(done, ms);
    function done() {
      clearTimeout(id);
      skip = null;
      if (mark === turn) ok();
    }
    skip = done;
  });
  function put(sel, text) {
    const e = $(sel);
    e.textContent = text;
    e.hidden = !text;
    if (text && !calm.matches) e.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160);
  }
  function clearAir() {
    for (const id of ['airAsk', 'airSay', 'airCall']) put(id, '');
    shown.said = null;
  }
  async function goAir() {
    turn += 1;
    const mark = turn;
    held = -1;
    const pairs = broadcast(talk, order);
    const bad = callsOf(talk, order);
    app.dataset.talk = 'air';
    air.dataset.is = 'on';
    $('airEnd').hidden = true;
    clearAir();
    scene = still();
    fit();
    requestAnimationFrame(frame);
    air.focus({ preventScroll: true });
    let n = 0;
    $('airCount').textContent = rehearsal ? 'リハーサル（押すと先へ）' : '';
    for (const p of pairs) {
      const { q, a, call } = p;
      const k = known(p) || (a < 0 && mine.calls[i] !== undefined) ? 0.6 : 1;
      clearAir();
      put('airAsk', talk.cards[q][0]);
      play.send();
      await wait(span(talk.cards[q][0], 500) * k, mark);
      const text = a < 0 ? '……' : talk.cards[a][1];
      t0 = performance.now();
      put('airSay', text);
      if (a >= 0) {
        shown.said = text;
        play.reply(false);
      }
      await wait(span(text, a < 0 ? 700 : 800) * k, mark);
      shown.said = null;
      if (call) {
        n += 1;
        play.ring();
        put('airCall', call);
        $('airCount').textContent = `電話 ${n}本`;
        await wait(span(call, 1500), mark);
      }
    }
    $('airCount').textContent = '';
    remember(pairs, bad);
    if (bad.length) return review(bad);
    prank = false;
    clearAir();
    if (talk.alone) return alone(mark);
    await night(after(talk, order).map((a) => talk.cards[a][1]), mark);
    won();
  }
  let fresh = false;
  function remember(pairs, bad) {
    fresh = !guest && !bad.length && mine.done[i] === undefined;
    const add = (list, k) => list.includes(k) || list.push(k);
    for (const p of pairs) if (p.a >= 0) add(p.call ? mine.heard : mine.fine, `${i}:${p.a}${p.q}`);
    if (!guest) mine.total += bad.length;
    if (!guest) mine.calls[i] = (mine.calls[i] ?? 0) + (mine.done[i] === undefined && !rehearsal ? bad.length : 0);
    if (!bad.length && mine.done[i] === undefined) mine.done[i] = guest ? 0 : (mine.calls[i] ?? 0);
    save();
  }
  /** 灯りの消えたスタジオに、おくれた返事だけがとどく */
  async function night(lines, mark) {
    air.dataset.is = 'night';
    play.off();
    $('airCount').textContent = '放送終了';
    await wait(1100, mark);
    for (const a of lines) {
      play.reply(true);
      put('airSay', a);
      await wait(span(a, 1500), mark);
      put('airSay', '');
      await wait(250, mark);
    }
    $('airCount').textContent = '';
  }
  function end(html, list) {
    const card = $('airEnd');
    card.innerHTML = html;
    const row = document.createElement('div');
    row.className = 'row';
    for (const [text, main, act] of list) {
      const b = Object.assign(document.createElement('button'), { className: main ? 'btn main' : 'btn', textContent: text });
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        act();
      });
      row.append(b);
    }
    card.append(row);
    card.hidden = false;
    row.querySelector('button').focus({ preventScroll: true });
  }
  const back = () => {
    turn += 1;
    guest = false;
    app.dataset.talk = 'script';
    draw();
    box.querySelector('button')?.focus({ preventScroll: true });
  };
  function review(bad) {
    clearAir();
    air.dataset.is = 'after';
    const all = prank && bad.length === most(talk);
    if (all && !mine.prank.includes(i)) mine.prank.push(i);
    save();
    const head = rehearsal ? talk.head : all ? `ぜんぶ鳴りました。${bad.length}本です` : `電話が${bad.length}本ありました`;
    const last = i === TALKS.length - 1;
    end(`<h2>${head}</h2><p>${guest ? '友だちの放送です。' : ''}${bad.length > 1 ? 'ぜんぶ、' : ''}田中さんからです。</p><ul>${bad.map((p) => `<li>${p.call}</li>`).join('')}</ul>`, all ? [[last ? 'はじめの画面へ' : 'つぎの中継', true, last ? home : () => begin(i + 1)], ['もう一度', false, back]] : [['台本を直す', true, back]]);
    rehearsal = false;
    tellSite(bad);
  }
  function won() {
    const calls = mine.done[i];
    const last = i === TALKS.length - 1;
    air.dataset.is = 'after';
    play.done();
    end(`<h2>電話はありませんでした</h2><p>${!fresh ? '' : calls ? `本番の電話は、合わせて${calls}本でした。` : 'いちどで放送できました。'}${talk.quiet}</p>`, last ? [['もう一度', true, () => begin(i)]] : [['つぎの中継', true, () => begin(i + 1)], [`わざと電話を${most(talk)}本もらう`, false, () => { prank = true; back(); }]]);
    tellSite([]);
  }
  /** さいごの放送: 1問だけ、自分で決めて聞く */
  function alone(mark) {
    const last = talk.cards[order.at(-1)][1];
    air.dataset.is = 'on';
    end(`<h2>あと1問だけ聞けます</h2><p>その返事は放送に入りません。あなただけが聞きます。</p>`, talk.alone.map((c, k) => [c.q + (mine.alone.includes(k) ? '（聞いた）' : ''), false, () => ask(c, k)]));
    $('airEnd').classList.add('pick');
    fit($('airEnd').offsetHeight);
    async function ask(c, k) {
      $('airEnd').hidden = true;
      $('airEnd').classList.remove('pick');
      fit();
      air.focus({ preventScroll: true });
      put('airAsk', c.q);
      play.send();
      await wait(span(c.q, 600), mark);
      t0 = performance.now();
      shown.said = last;
      play.reply(false);
      put('airSay', last);
      await wait(span(last, 1300), mark);
      clearAir();
      await night([c.a], mark);
      if (c.then) {
        play.knock();
        await wait(1100, mark);
        air.dataset.is = 'door';
        play.reply(false);
        put('airSay', c.then);
        await wait(3600, mark);
      }
      if (!mine.alone.includes(k)) mine.alone.push(k);
      save();
      const { total } = mine;
      const left = talk.alone.filter((_, n) => !mine.alone.includes(n)).length;
      put('airSay', c.then);
      if (!c.then) air.dataset.is = 'after';
      end(`<h2>${c.note}</h2><p>田中さんの電話は、ぜんぶで${total}本でした。「あしたからかける所がない」と言っているそうです。</p>`, [...(left ? [['ちがう1問を聞く', true, () => { $('talkLate').textContent = `${talk.delay}問おくれ`; turn += 1; clearAir(); alone(turn); }]] : []), ['はじめの画面へ', !left, home]]);
      if (c.then) $('talkLate').textContent = '0秒おくれ';
      if (c.then) fit($('airEnd').offsetHeight);
      play.done();
      tellSite([]);
    }
  }
  function photo(bad) {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const p = c.getContext('2d');
    const y = { ...size(1280, 800), u: 150, left: 300, floor: 640 };
    paint(p, y, still(), { plain: true, now: 0, fell: 0, shake: 0 });
    const pair = bad[0] ?? broadcast(talk, order).findLast((x) => x.a >= 0);
    const font = "'Rock', sans-serif";
    const block = (text, x, top, w, px, bg, ink) => {
      p.font = `${px}px ${font}`;
      const lines = [''];
      for (const ch of text) p.measureText(lines.at(-1) + ch).width > w - px && !'。、」'.includes(ch) ? lines.push(ch) : (lines[lines.length - 1] += ch);
      const h = lines.length * px * 1.4 + px * 0.7;
      p.fillStyle = bg;
      p.beginPath();
      p.roundRect(x, top, w, h, 18);
      p.fill();
      p.fillStyle = ink;
      p.textAlign = 'left';
      p.textBaseline = 'middle';
      lines.forEach((l, k) => p.fillText(l, x + px / 2, top + px * (1.05 + k * 1.4)));
      return top + h + 18;
    };
    let top = block(talk.cards[pair.q][0], 480, 90, 740, 40, '#fff6e3', '#1d1a2b');
    top = block(talk.cards[pair.a][1], 520, top, 700, 46, '#db3127', '#ffffff');
    if (pair.call) block(`電話「${pair.call}」`, 480, Math.max(top + 10, 660), 740, 36, '#1d1a2b', '#fff6e3');
    return c.toDataURL('image/jpeg', 0.82);
  }
  function tellSite(bad) {
    const pair = bad[0];
    const text = pair
      ? `「${talk.cards[pair.q][0]}」\n「${talk.cards[pair.a][1]}」\n返事が${talk.delay}問おくれて、電話が${bad.length}本来ました。`
      : `「${talk.name}」を電話0本で放送しました。\n返事は${talk.delay}問おくれです。`;
    let image;
    try {
      image = photo(bad);
    } catch {
      /* 絵なしで送る */
    }
    // うまくいった順は、答えなので入れない
    report(text, image, pair ? toHash(i, order) : '');
  }
  function list() {
    const upto = next();
    const all = TALKS.every((_, n) => mine.done[n] !== undefined);
    sheet(`<h2>インタビュー</h2><p>聞いた電話 ${mine.heard.length}／${ALL_CALLS}種類</p><div class="list">${TALKS.map((t, n) => `<button data-talk="${n}" ${all || mine.done[n] !== undefined || n === upto ? '' : 'disabled'}>${t.name}<small>${mine.done[n] === undefined ? (n === upto ? 'つぎはここ' : 'まだ') : `聞いた電話 ${mine.heard.filter((k) => k.startsWith(`${n}:`)).length}／${Object.keys(t.calls).length}`}</small></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  }

  $('onair').addEventListener('click', () => goAir());
  $('talkList').addEventListener('click', list);
  $('talkHome').addEventListener('click', home);
  air.addEventListener('click', () => skip?.());
  $('over').addEventListener('click', (e) => {
    const b = e.target.closest('[data-talk]');
    if (!b) return;
    closeSheet();
    begin(Number(b.dataset.talk));
  });
  addEventListener('resize', () => app.dataset.screen === 'talk' && (app.dataset.talk === 'air' ? fit() : beside()));

  return {
    begin: () => begin(next()),
    stop: () => (turn += 1),
    skip: () => skip?.(),
    waiting: () => app.dataset.talk === 'air' && $('airEnd').hidden,
    unhold() {
      if (held < 0) return false;
      held = -1;
      draw();
      return true;
    },
    note() {
      const n = Object.keys(mine.done).length;
      return n >= TALKS.length ? `ぜんぶ放送ずみ・電話${mine.heard.length}種類` : n ? `${n + 1}回め・${TALKS[next()].name}` : '返事が1問おくれて、話がずれる';
    },
    done: () => Object.keys(mine.done).length,
    arrived() {
      let h = location.hash;
      try {
        if (!h.startsWith('#hoso=')) h = parent.location.hash;
      } catch {
        /* サイトの外 */
      }
      const got = fromHash(h);
      if (got) begin(got.i, got.order);
      return Boolean(got);
    },
  };
}
