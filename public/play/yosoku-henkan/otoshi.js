/* 「落とし物係」の画面。7台のスマホの予測変換を見て、持ち主を当てる。決まりと言葉は otoshi-logic.js。 */
'use strict';
function otoshiFace(p) {
  const { b, e, n, m, hair, wear } = p.look;
  const t = (ch, x, y, s, cls) => `<text class="${cls}" x="${x}" y="${y}" font-size="${s}" text-anchor="middle">${ch}</text>`;
  const K = '#1d1c1a', W = '#fff6ea', R = '#a92c1c', D = '#5e1f17';
  const body = (c) => `<path d="M10 172C10 134 32 122 60 122s50 12 50 50z" fill="${c}"/>`;
  const wears = {
    tie: body(K) + `<path d="M46 122l14 22 14-22z" fill="${W}"/><path d="M56 130h8l3 34-7 8-7-8z" fill="${R}"/>`,
    hood: body(R) + `<path d="M34 128c8 16 44 16 52 0" fill="none" stroke="${W}" stroke-width="4"/><path d="M52 138v18M68 138v14" stroke="${W}" stroke-width="3"/>`,
    vest: body(W) + `<path d="M12 172c0-34 14-44 30-48l18 30 18-30c16 4 30 14 30 48z" fill="${D}"/>`,
    robe: body(W) + `<path d="M24 172v-38M40 172v-46M80 172v-46M96 172v-38M46 123l14 30 14-30" stroke="${R}" stroke-width="4" fill="none"/>`,
    apron: body(D) + `<path d="M38 172v-30h44v30zM42 144L36 126M78 144l6-18" fill="${W}" stroke="${W}" stroke-width="4"/>`,
    bag: body(W) + `<path d="M22 130L98 172" stroke="${K}" stroke-width="9"/><path d="M48 122l12 16 12-16" fill="${R}"/>`,
    sailor: body(W) + `<path d="M34 125l26 28 26-28 12 6-38 38-38-38z" fill="${K}"/><path d="M60 150l-14 18h28z" fill="${R}"/>`,
    coat: body(D) + `<path d="M44 122l16 26 16-26 10 4-26 46-26-46z" fill="${R}"/>`,
    baby: body(K) + `<path d="M22 172c0-26 14-34 38-34s40 10 40 34z" fill="${W}"/><circle cx="74" cy="138" r="21" fill="${W}" stroke="${K}" stroke-width="3"/>${t('へ', 66, 138, 13, 'x')}${t('へ', 82, 138, 13, 'x')}${t('ろ', 74, 153, 13, 'x')}`,
    cat: body(R) + `<path d="M54 172c-4-24 0-42 4-54l10 9h16l10-9c4 14 10 30 6 54z" fill="${W}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>${t('ー', 67, 145, 13, 'x')}${t('ー', 85, 145, 13, 'x')}${t('み', 76, 158, 13, 'x')}`,
    box: body(D) + `<path d="M22 138h76v34H22z" fill="#d9a066"/><path d="M52 138h16v34H52z" fill="${W}"/>`,
    brush: body(K) + `<path d="M96 172L92 76" stroke="${D}" stroke-width="6"/><path d="M92 52l-19 25 19-7 19 7-19-25zM74 60l36 16M110 60L74 76" stroke="${K}" stroke-width="6" fill="none"/>`,
    black: body(K) + `<path d="M34 126c8 12 44 12 52 0l6 8c-14 16-50 16-64 0z" fill="#3b3833"/>`,
    hato: body(W) + `<path d="M74 124q-4-16 10-18 12-1 13 9l8 3-8 3q0 10-10 12l-22 4z" fill="${D}"/><circle cx="88" cy="114" r="2.4" fill="${W}"/>`,
    cape: body(R) + `<path d="M46 122l14 14 14-14v50H46z" fill="${W}"/><path d="M60 134l-15-9v18zM60 134l15-9v18z" fill="${K}"/>`,
    star: body(K) + `<path d="M60 134l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="${W}"/><path d="M32 148l3 6 6 1-5 4 1 6-5-3-6 3 1-6-4-4 6-1zM90 142l3 6 6 1-5 4 1 6-5-3-6 3 1-6-4-4 6-1z" fill="${R}"/>`,
    umbrella: body(W) + `<path d="M22 172v-34c0-10 14-10 14 0M44 172v-30c0-10 14-10 14 0" fill="none" stroke="${R}" stroke-width="6"/><path d="M94 172v-32c0-10-14-10-14 0" fill="none" stroke="${K}" stroke-width="6"/>`,
  };
  const back = {
    long: `<path d="M22 66c0-62 76-62 76 0v60H22z" fill="${K}"/>`,
    bob: `<path d="M20 68c0-60 80-60 80 0v36H20z" fill="${K}"/>`,
    bun: `<circle cx="60" cy="19" r="15" fill="${D}"/><path d="M24 72c0-56 72-56 72 0z" fill="${D}"/>`,
    curl: `<g fill="${D}"><circle cx="30" cy="46" r="17"/><circle cx="52" cy="32" r="17"/><circle cx="76" cy="34" r="17"/><circle cx="93" cy="52" r="15"/><circle cx="24" cy="70" r="13"/><circle cx="97" cy="74" r="12"/></g>`,
  }[hair] || '';
  const front = {
    part: `<path d="M27 66c0-46 66-48 66-2-20 0-40-6-46-18-4 10-10 16-20 20z" fill="${K}"/>`,
    bed: `<path d="M25 64l-7-15 12 2-4-19 15 10 3-18 12 13 13-15 2 18 17-9-4 18 12-1-8 17c-20-14-44-14-63-1z" fill="${K}"/>`,
    cap: `<path d="M27 58c0-40 66-40 66 0z" fill="${D}"/><path d="M20 58c26-9 54-9 80 0l-4 8c-24-8-48-8-72 0z" fill="${K}"/>`,
    long: `<path d="M28 74c2-40 62-40 64 0-8-10-14-22-16-26-10 14-30 20-48 26z" fill="${K}"/>`,
    bun: `<path d="M27 68c2-40 64-40 66 0-20-20-46-20-66 0z" fill="${D}"/>`,
    curl: `<path d="M28 62c8-26 56-26 64 0-20-10-44-10-64 0z" fill="${D}"/>`,
    bob: `<path d="M27 66c0-42 66-42 66 0z" fill="${K}"/>`,
    thin: `<path d="M50 32c6-9 12-9 18-1M42 37c8-12 22-14 32-2" stroke="${K}" stroke-width="3" fill="none"/>`,
    knit: `<path d="M26 60c0-44 68-44 68 0z" fill="${K}"/><path d="M24 54h72v12H24z" fill="#3b3833"/>`,
  }[hair] || '';
  const wide = p.name.length % 2 ? 34 : 36;
  return `<svg viewBox="6 20 108 128" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${back}<g>${wears[wear]}</g><ellipse cx="60" cy="80" rx="${wide}" ry="${74 - wide}" fill="${W}"/>${front}<g class="kao">${t(b, 44, 73, 19, 'k1')}${t(b, 76, 73, 19, 'k2')}${t(e, 44, 90, 22, 'k3 eye')}${t(e, 76, 90, 22, 'k4 eye')}${t(n, 60, 98, 16, 'k5')}${t(m, 60, 115, 20, 'k6')}</g></svg>`;
}

const Otoshi = (() => {
  const root = document.getElementById('otoshi');
  const LAST = OTOSHI.length - 1; // 番号。さいごの1台は、自分のスマホ
  let api = null, at = 0, phone = null, line = [], memo = [], left = 0, pick = -9, gave = [], good = [], mode = 'off', timers = [], best = '', spare = 0;
  const q = (s) => root.querySelector(s);
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  const btn = (cls, text, f) => { const x = el('button', cls, text); x.type = 'button'; x.addEventListener('click', f); return x; };

  function open(a) {
    api = a;
    root.hidden = false;
    gave = []; good = []; spare = 0; best = '';
    start(0);
  }
  function close() { stop(); mode = 'off'; root.hidden = true; root.className = ''; api.close(); }

  function start(i) {
    stop();
    at = i; phone = i === LAST ? otoshiLast(gave) : OTOSHI[i];
    line = []; memo = []; left = phone.power; pick = -9; mode = 'look';
    root.className = i === 0 ? 'is-first' : '';
    q('.o-n').textContent = `${i + 1}台め / ${LAST + 1}台`;
    const hall = q('.o-hall'); hall.textContent = '';
    phone.people.forEach((p, k) => {
      const b = btn('o-man', '', () => choose(k));
      b.innerHTML = otoshiFace(p) + '<b></b>';
      b.lastChild.textContent = p.name;
      b.setAttribute('aria-pressed', 'false');
      b.style.setProperty('--d', `${k * -1.3}s`);
      hall.append(b);
    });
    const none = q('.o-none');
    none.hidden = !phone.none;
    none.setAttribute('aria-pressed', 'false');
    q('.o-end').hidden = true;
    q('.o-phone').hidden = false;
    tell(i === 0 ? '3人とも、自分のだと言っています。人を押すと、言い分が聞けます。スマホの黄色い言葉を押すと、持ち主の打ちぐせが分かります。' : i === 2 ? '持ち主が、まだ来ていないこともあります。そのときは「この中にはいない」。' : i === LAST ? 'きょう最後の1台。窓口の台の上に置いてありました。' : '人を押すと、言い分が聞けます。');
    draw();
  }
  function tell(text, who, buttons) {
    const say = q('.o-say'); say.textContent = '';
    say.classList.toggle('is-who', !!who);
    const p = el('p');
    if (who) p.append(el('b', '', who));
    p.append(el('span', '', text));
    say.append(p);
    (buttons || []).forEach((b) => say.append(b));
  }
  function choose(k) {
    if (mode !== 'look') return;
    pick = k;
    root.classList.remove('is-first');
    api.tick();
    root.querySelectorAll('.o-man').forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
    q('.o-none').setAttribute('aria-pressed', String(k < 0));
    if (k < 0) tell('3人とも帰ってもらい、持ち主が来るまであずかります。', '', [btn('o-give', 'そうする', give)]);
    else tell(phone.people[k].claim, phone.people[k].name, [btn('o-give', 'この人に返す', give)]);
  }

  function draw(fresh) {
    const cells = q('.o-power'); cells.textContent = '';
    for (let i = 0; i < phone.power; i++) cells.append(el('i', i < left ? '' : 'is-out'));
    cells.parentNode.setAttribute('aria-label', `電池、あと${left}回`);
    q('.o-left').textContent = left ? `あと${left}回` : '電池切れ';
    const box = q('.o-memo'); box.textContent = '';
    memo.forEach((l) => box.append(row(l)));
    const now = row(line, fresh);
    if (left) now.append(el('i', 'o-caret'));
    if (!line.length && !memo.length) now.append(el('em', '', '下の言葉を押すと、打てる'));
    if (line.length || left) box.append(now);
    box.scrollTop = box.scrollHeight;
    const words = left ? otoshiWords(phone, line) : [];
    root.querySelectorAll('.o-chip').forEach((c, i) => {
      c.textContent = words[i] || '';
      c.disabled = !words[i];
      c.classList.toggle('is-long', (words[i] || '').length > 6);
    });
    q('.o-nl').disabled = !line.length || !left;
    q('.o-phone').classList.toggle('is-dead', !left);
  }
  const row = (words, fresh) => { const r = el('p'); words.forEach((w, i) => r.append(el('span', fresh && i === words.length - 1 ? 'is-new' : '', w))); return r; };

  function press(i) {
    if (mode !== 'look' || !left) return;
    const w = otoshiWords(phone, line)[i];
    if (!w) return;
    root.classList.remove('is-first');
    api.tick();
    line.push(w); left--;
    if (line.join('').length > best.length && at < LAST) best = line.join(' ');
    const ends = !phone.next[w];
    draw(true);
    api.say(line.join(''));
    if (ends || line.length > 6) newLine();
    if (!left) api.say('電池が切れました。だれに返すか決めてください。');
  }
  function newLine() {
    if (!line.length) return;
    memo.push(line); line = [];
    draw();
    if (memo.length) { const last = q('.o-memo').children[memo.length - 1]; if (last && last.lastChild) last.lastChild.classList.add('is-new'); }
  }

  function give() {
    if (mode !== 'look' || pick === -9) return;
    mode = 'given'; stop();
    gave[at] = pick; good[at] = pick === phone.right;
    if (good[at]) spare += left;
    const men = [...root.querySelectorAll('.o-man')];
    men.forEach((b, i) => { b.disabled = true; b.classList.toggle('is-off', i !== pick); });
    q('.o-none').hidden = true;
    root.classList.add('is-given');
    const ok = good[at];
    const man = men[pick];
    if (man) man.classList.add(ok ? 'is-glad' : 'is-sad');
    if (ok) api.ring(); else api.low();
    if (at === LAST) { last(ok); return; }
    if (pick >= 0) tell(ok ? phone.people[pick].yes : phone.people[pick].no, phone.people[pick].name);
    else if (ok) tell(phone.call[0] + phone.call[1], '電話のむこうの人');
    else { tell(phone.people[phone.right].yes, phone.people[phone.right].name + '（帰りかけて）'); men[phone.right].classList.remove('is-off'); }
    if (!ok && pick >= 0) later(() => {
      if (phone.right >= 0) { men[phone.right].classList.remove('is-off'); men[phone.right].classList.add('is-glad'); }
    }, 900);
    after(ok);
  }
  /** 決め手になる打ちかたを、そのスマホで打った形のまま見せる */
  function chain(way) {
    const p = el('p', 'o-way');
    [...way, ''].forEach((w, i) => p.append(el('span', '', w || (OTOSHI[at].next[way[i - 1]] || [''])[0])));
    return p;
  }
  function after(ok) {
    const end = q('.o-end'); end.textContent = ''; end.hidden = false; q('.o-phone').hidden = true;
    end.append(el('h2', '', ok ? (phone.right < 0 ? '当たり！' : '返せた！') : phone.right >= 0 ? (pick < 0 ? 'いました' : `${phone.people[phone.right].name}のでした`) : '持ち主は、いませんでした'));
    end.append(el('small', '', 'いちばんの決め手'), chain(phone.way), el('p', '', phone.why));
    if (!ok && phone.call) end.append(el('p', 'o-call', `そのとき電話が鳴る。「${phone.call.join('')}」`));
    const go = btn('o-go', at < LAST - 1 ? '次のスマホ' : '最後のスマホ', () => { api.tick(); start(at + 1); });
    end.append(go);
    later(() => go.focus({ preventScroll: true }), 50);
  }
  function last(ok) {
    if (pick >= 0) tell(phone.people[pick].no, phone.people[pick].name);
    else tell('3人とも帰りました。窓口には、あなただけです。');
    const end = q('.o-end'); end.textContent = ''; end.hidden = false; q('.o-phone').hidden = true;
    end.append(el('h2', '', 'じゃあ、だれの？'), chain(phone.way), el('p', '', phone.why.split('。')[0] + '。'));
    const two = el('div', 'o-two');
    two.append(btn('o-go', 'わたしの', () => finish(ok, true)), btn('o-go', 'きのうの係の人の', () => finish(false, false)));
    end.append(two);
  }
  function finish(ok, me) {
    good[LAST] = ok && me;
    const n = good.filter(Boolean).length;
    mode = 'end';
    api.ring();
    root.classList.add('is-over');
    const hall = q('.o-hall'), you = el('div', 'o-man');
    hall.textContent = '';
    you.innerHTML = otoshiFace({ name: 'わたし', look: { b: 'わ', e: 'た', n: 'し', m: 'ん', hair: 'curl', wear: 'vest' } }) + '<b>わたし</b>';
    hall.append(you);
    tell(me ? 'ポケットをさわる。……ない。' : '電話すると「きのうは休みでしたよ」。……ポケットをさわる。ない。');
    const end = q('.o-end'); end.textContent = '';
    end.append(el('h2', '', 'わたしの、でした'), el('p', '', `${LAST + 1}台のうち${n}台、当たりました。のこした電池は、ぜんぶで${spare}回ぶん。`));
    const list = el('ol', 'o-list');
    ['大学生', '編集者', 'お父さん', 'ねこの人', '星の服の人', '来年来る人', 'わたし'].forEach((t, i) => { const li = el('li', good[i] ? 'is-ok' : '', t); li.append(el('small', '', good[i] ? (i === LAST - 1 ? 'あずかった' : '返せた') : 'まちがえた')); list.append(li); });
    end.append(list);
    const row2 = el('div', 'o-two');
    row2.append(btn('o-go', 'もう一度', () => { gave = []; good = []; spare = 0; start(0); }), btn('o-go', 'はじめの画面へ', close));
    end.append(row2);
    api.done(n, best, spare);
  }

  root.addEventListener('click', (e) => {
    const c = e.target.closest('.o-chip');
    if (c) press(+c.dataset.i);
    else if (e.target.closest('.o-nl')) { if (mode === 'look') { newLine(); api.tick(); } }
    else if (e.target.closest('.o-none')) choose(-1);
    else if (e.target.closest('.o-quit')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (mode === 'off' || e.repeat) return;
    const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code);
    if (e.code === 'Escape') close();
    else if (mode !== 'look') return;
    else if (m) press(m[1] - 1);
    else if (e.code === 'Backspace') { e.preventDefault(); newLine(); }
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
      const to = pick < 0 ? (e.code === 'ArrowRight' ? 0 : 2) : (pick + (e.code === 'ArrowRight' ? 1 : 2)) % 3;
      choose(to); root.querySelectorAll('.o-man')[to].focus({ preventScroll: true });
    }
  });
  return { open, isOpen: () => mode !== 'off' };
})();
