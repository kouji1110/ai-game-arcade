import { begin, canSay, echoes, far, fillable, flying, free, gaps, heard, lost, order, over, own, replay, shout, solve, wait, won } from './logic.js';
import { LAST, STAGES, ownDone, reply } from './stages.js';
import { INK, along, ball, other, paint, place, tagOf, text } from './scene.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'yamabiko-denwa';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');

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
/** won[id] = 何回めで伝わったか、tries[id] = 伝わらなかった回数、last = 元日の声を聞いたか */
const save = (() => {
  const d = read(`${SLUG}:koe`) ?? {};
  const only = (o) => Object.fromEntries(STAGES.filter((s) => Number.isFinite(o?.[s.id]) && o[s.id] > 0).map((s) => [s.id, Math.floor(o[s.id])]));
  return { won: only(d.won), tries: only(d.tries), last: d.last === true };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const count = () => Object.keys(save.won).length;
const isOpen = (i) => i === 0 || !!save.won[STAGES[i].id] || !!save.won[STAGES[i - 1].id] || (save.tries[STAGES[i - 1].id] ?? 0) >= 6;
const nextUp = () => STAGES.findIndex((s) => !save.won[s.id]);
function keep() {
  write(`${SLUG}:koe`, save);
  if (count()) write(`arcade:record:${SLUG}`, { label: `${count()}回、伝わった`, updatedAt: Date.now() });
}

/* ---- いまの言葉 ---- */
let no = 0; // -1 = 自分の言葉
let g = null;
let moves = [];
let tray = []; // 下にならぶ字。さけんだ字の所は、空いたまま残る（ずれると押しまちがえる）
let pick = -1;
let mode = 'off'; // play / roll（字がなくなって、届くのを待つ）/ end / demo / last
let P = null;
let dpr = 1;
let now = 0;
let shown = 0; // 絵の中の時刻。g.t を追いかける
let pace = 0.36;
let hearAt = 0;
let shoutAt = -9;
let granAt = -9;
let fellAt = {};
let script = null;
let gap = 0;
let built = '';

function layout() {
  const r = $('valley').getBoundingClientRect();
  if (!r.width || !g) return;
  dpr = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr);
  cv.height = Math.round(r.height * dpr);
  P = place(r.width, r.height, g.stage.yama.length);
  // 山のボタンは、顔の上に重ねる
  const w = Math.min(190, r.width * 0.46);
  [...$('yama').children].forEach((b, i) => {
    const h = Math.max(50, Math.min(92 * P.s, i + 1 < P.peaks.length ? P.peaks[i + 1].y - P.peaks[i].y + 6 : 92 * P.s));
    b.style.cssText = `left:${P.peaks[i].x - w / 2}px;top:${P.peaks[i].y - 10}px;width:${w}px;height:${h}px`;
  });
}

/** 句読点と | の所でだけ折れるように */
const folded = (t) => t.replaceAll('、|', '、').split(/(?<=[、。？！])(?![、。？！」])|\|/).flatMap((z, i) => (i ? [document.createElement('wbr'), z] : [z]));
const lead = (t = g.stage.lead ?? '山がこたえる順に、さけぶ。') => $('lead').replaceChildren(...folded(t));

function open(i, stage = STAGES[i]) {
  no = i;
  FirstHand.hide();
  $('sheet').hidden = true;
  app.dataset.screen = 'play';
  mode = 'play';
  script = null;
  start(stage, []);
  warned = false;
  hintAt = 0;
  $('when').textContent = stage.when ?? '自分の言葉';
  lead();
  $('say').textContent = `「${stage.say}」`;
  $('panel').toggleAttribute('data-long', stage.say.length > 5);
  $('panel').toggleAttribute('data-many', stage.voices.length > 6);
  $('after').hidden = true;
  $('during').hidden = false;
  $('yama').replaceChildren(
    ...stage.yama.map((m, k) => {
      const b = document.createElement('button');
      b.onclick = () => call(k);
      return b;
    }),
  );
  show();
  layout();
  $('live').textContent = `${$('when').textContent}。${$('lead').textContent}つたえる言葉は、${stage.say}。`;
  guide();
}
/** moves の所まで、場面を作りなおす */
function start(stage, list) {
  moves = list;
  g = replay(stage, list);
  shown = g.t;
  hearAt = g.t;
  pick = -1;
  tray = stage.voices.map((ch) => ({ ch, used: false }));
  for (const mv of list) if (mv) use(mv[0]);
  fellAt = {};
  stage.yama.forEach((m, i) => {
    if (m.kind === 'yuki' && g.shouts.some((s) => s.m === i)) fellAt[i] = -9;
  });
}
const use = (ch, k = tray.findIndex((q) => !q.used && q.ch === ch)) => (tray[k].used = true);
const step = (mv, tell = true) => {
  if (mv) {
    const k = g.rest.indexOf(mv[0]);
    const was = g.stage.yama[mv[1]].kind === 'yuki' && !g.shouts.some((s) => s.m === mv[1]);
    if (k < 0 || !shout(g, k, mv[1])) return false;
    use(mv[0], tray[pick]?.ch === mv[0] ? pick : undefined);
    shoutAt = now;
    sfx.shout(mv[0]);
    if (was) {
      fellAt[mv[1]] = now + 0.35;
      setTimeout(() => sound.on && sfx.snow(), 350);
    }
  } else {
    wait(g);
    sfx.tick();
  }
  if (tell) moves = [...moves, mv];
  pick = -1;
  if (mode === 'play') {
    const was = warned;
    if (hintAt || warned || trouble()) advise();
    // はじめての人には、1回めの声で、山のきまりを言う
    if (mv && !was && !warned && !count() && g.shouts.length === 1) lead('さけんだ山は、返し終わるまで|次の声を聞かない。');
  }
  show(true);
  return true;
};
function call(i) {
  if (mode !== 'play') return;
  sfx.wake();
  if (pick < 0) return hint('先に、さけぶ字をえらぶ');
  if (!free(g, i)) return hint('その山は、まだ前の声を返しています');
  step([tray[pick].ch, i]);
  if (!g.rest.length) {
    mode = 'roll';
    gap = 0.5;
  }
  guide();
}
let hintAt = 0;
function hint(t) {
  lead(t);
  $('live').textContent = t;
  hintAt = now;
}

/* ---- すきまと、ぶつかり ---- */
/** このままでは伝わらないと決まったら、そのわけ（やり終える前に言う） */
function trouble() {
  if (new Set(g.lands.map((l) => l.at)).size < g.lands.length) return '2つが同じ時に届くと、ぶつかる。「1つもどす」でやり直せる。';
  if (lost(g)) return 'すきまがあくと、伝わらない。「1つもどす」でやり直せる。';
  return '';
}
let warned = false;
/** 上の一言を、いまの場面に合わせる */
function advise() {
  const t = trouble();
  warned = !!t;
  hintAt = 0;
  if (t) {
    lead(t);
    $('live').textContent = t;
  } else lead();
}

/* ---- 下の板 ---- */
function show(slide = false) {
  const st = g.stage;
  const playing = mode === 'play';
  const cell = Array.from({ length: 9 }, () => []);
  for (const l of g.lands) if (l.at > g.t && l.at <= g.t + 9) cell[l.at - g.t - 1].push({ ch: l.ch, in: true });
  if (pick >= 0 && playing) {
    st.yama.forEach((m, i) => {
      if (!free(g, i)) return;
      for (const e of echoes(m, tray[pick].ch, far(g, i))) cell[e.in - 1].push({ ch: e.ch });
    });
  }
  const hole = new Set(gaps(g));
  $('cells').replaceChildren(
    ...cell.map((q, i) => {
      const b = document.createElement('div');
      b.dataset.n = i + 1;
      const real = q.filter((z) => z.in);
      const may = q.filter((z) => !z.in);
      const clash = real.length > 1 || (real.length > 0 && may.length > 0);
      const empty = !q.length && hole.has(g.t + i + 1);
      b.textContent = clash ? '※' : (real[0]?.ch ?? may[0]?.ch ?? (empty ? '…' : ''));
      b.className = clash ? 'bad' : real.length ? 'in' : may.length ? 'may' : empty ? (fillable(g, g.t + i + 1) ? 'gap' : 'gap lost') : '';
      return b;
    }),
  );
  if (slide) {
    $('cells').classList.remove('slide');
    void $('cells').offsetWidth;
    $('cells').classList.add('slide');
  }
  $('belt').setAttribute('aria-label', `これから届く字: ${cell.flatMap((q, i) => q.filter((z) => z.in).map((z) => `${i + 1}つあとに「${z.ch}」`)).join('、') || 'まだない'}${hole.size ? '。あいだに、すきまがある' : ''}`);
  $('voices').replaceChildren(
    ...tray.map(({ ch, used }, k) => {
      const b = document.createElement('button');
      b.textContent = used ? '' : ch;
      b.disabled = used;
      b.setAttribute('aria-pressed', String(k === pick));
      b.onclick = () => choose(k);
      return b;
    }),
  );
  [...$('yama').children].forEach((b, i) => {
    const m = st.yama[i];
    b.disabled = !playing;
    b.setAttribute('aria-label', `${far(g, i)}つで届く山${tagOf(m) ? `（${tagOf(m)}）` : ''}${free(g, i) ? '' : '。いまは返事の途中'}`);
  });
  // 何も飛んでいなければ、待っても何も起きない
  $('wait').disabled = !playing || g.t >= 14 || !flying(g);
  $('undo').disabled = !moves.length;
  $('model').hidden = no < 0 ? !moves.length : (save.tries[st.id] ?? 0) < 3 && !save.won[st.id];
}
function choose(k) {
  if (mode !== 'play') return;
  sfx.wake();
  sfx.pick();
  pick = pick === k ? -1 : k;
  if (hintAt) advise();
  show();
  $('voices').children[k]?.focus({ preventScroll: true });
  guide();
}
/** はじめての人に: 字を押す、山を押す */
function guide() {
  if (no !== 0 || save.won.oi || save.tries.oi || mode !== 'play' || moves.length) return FirstHand.hide();
  requestAnimationFrame(() => {
    if (mode !== 'play' || !P) return;
    if (pick < 0) FirstHand.show({ key: 'ji', at: () => $('voices').children[0], text: 'さけぶ字をえらぶ', side: 'up' });
    else FirstHand.show({ key: 'yama', at: () => $('yama').children[1], text: '山へさけぶ', side: 'down' });
  });
}
function undo() {
  if (!moves.length || !['play', 'end', 'roll'].includes(mode)) return;
  mode = 'play';
  // 声が届いたあとの「待つ」は、何もない所を1つずつもどることになるので、まとめてもどす
  let list = moves.slice(0, -1);
  while (list.length && list.at(-1) === null && !flying(replay(g.stage, list))) list = list.slice(0, -1);
  start(g.stage, list);
  back();
}
function back() {
  $('after').hidden = true;
  $('during').hidden = false;
  advise();
  show();
  layout();
}

/* ---- 時計と絵 ---- */
let before = 0;
function frame(ms) {
  const dt = Math.min(0.1, (ms - before) / 1000 || 0);
  before = ms;
  if (app.dataset.screen === 'play' && $('sheet').hidden && g) {
    now += dt;
    if (shown < g.t) shown = Math.min(g.t, shown + dt / pace);
    listen();
    if ((mode === 'roll' || script) && shown >= g.t) {
      gap -= dt;
      if (gap <= 0) {
        gap = script ? script.gap : 0.06;
        if (script?.moves.length) step(script.moves.shift(), false);
        else if (flying(g)) (wait(g), show(true));
        else if (mode === 'roll') finish();
        else if (script) ended();
      }
    }
    draw();
  }
  requestAnimationFrame(frame);
}
/** 絵の時刻が字の届く時をこえたら、ばあちゃんに聞こえる。山の口もここで開く */
function listen() {
  for (const l of g.lands) {
    const [a, z] = [hearAt, shown];
    const passed = (t) => a < t && t <= z;
    if (l.s) {
      const mid = l.at - l.s.d / 2;
      if (passed(mid)) sfx.echo(l.ch, l.s.d, l.s.said);
    } else if (passed(l.at - 2)) l.by === 'yagi' ? sfx.goat() : sfx.bell();
    if (passed(l.at) && !script) sfx.tick();
  }
  hearAt = shown;
}
function view() {
  const st = g.stage;
  const t = shown;
  const lets = [];
  for (const l of g.lands) {
    if (t >= l.at || l.at > 90) continue;
    if (!l.s) {
      if (t < l.at - 2) continue;
      const o = other(P);
      const k = (t - l.at + 2) / 2;
      lets.push({ ch: l.ch, x: o.x + 24 + (P.gran.x - 20 - o.x - 24) * k, y: o.y - 14 + (P.gran.y - 38 * P.s - o.y + 14) * k - Math.sin(k * Math.PI) * 22 });
      continue;
    }
    const s = t - l.s.from - l.late;
    if (t < l.s.from || (l.late && s < l.s.d / 2)) continue;
    const p = along(P, l.s.m, l.s.d, s);
    lets.push({ ch: s < l.s.d / 2 ? l.s.ch : l.ch, ...p });
  }
  const done = g.lands.filter((l) => l.at <= t);
  return {
    P,
    sky: st.sky ?? 'hiru',
    lets,
    heard: mode === 'last' ? LAST.heard : heard(done),
    shout: now - shoutAt < 0.4,
    gran: now - granAt < 2 || (mode === 'last' && now % 1.4 < 0.5),
    others: (st.others ?? []).map((o) => ({ by: o.by, open: t > o.at - 2.2 && t < o.at - 1.2 })),
    yama: st.yama.map((m, i) => {
      const mine = g.lands.filter((l) => l.s?.m === i);
      const open = mine.some((l) => Math.abs(t - (l.at - l.s.d / 2)) < 0.45);
      const sel = pick >= 0 && mode === 'play' && free(g, i);
      return {
        m,
        d: far(g, i),
        busy: g.busy[i] > t && mode !== 'end',
        open,
        want: sel,
        way: sel || g.busy[i] > t,
        say: sel ? echoes(m, tray[pick].ch).map((e) => e.ch).filter((ch, k, a) => !k || ch !== a[0]).join('') : '',
        clash: sel && echoes(m, tray[pick].ch, far(g, i)).some((e) => g.lands.some((l) => l.at === g.t + e.in)),
        rest: mode === 'play' ? Math.max(0, g.busy[i] - g.t) : 0,
        look: mode === 'end' ? 1 : -1,
        fell: fellAt[i] === undefined ? 0 : Math.max(0, Math.min(1, (now - fellAt[i]) / 0.7)),
      };
    }),
  };
}
function draw() {
  if (!P) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  paint(c, view());
}

/* ---- おわり ---- */
function finish() {
  mode = 'end';
  granAt = now;
  const st = g.stage;
  const h = heard(g.lands);
  const ok = won(g);
  const tried = save.tries[st.id] ?? 0;
  if (no >= 0) {
    if (ok) save.won[st.id] ??= tried + 1;
    else save.tries[st.id] = tried + 1;
    keep();
  }
  ok ? sfx.win() : sfx.miss();
  const said = ok ? (st.done ?? ownDone(st.say)) : reply(st, h, tried);
  // わけは下に出るので、上の一言はもとにもどす
  warned = false;
  hintAt = 0;
  lead();
  after(said, ok ? `さけんだ順「${order(g)}」` : h.includes('※') ? '同じ時に届くと、ぶつかる' : h.includes('…') ? 'すきまなく届くと、言葉になる' : no === 0 ? '遠い山の声は、おくれて届く' : `さけんだ順「${order(g)}」`);
  const last = no === STAGES.length - 1;
  if (ok) {
    $('on').textContent = no < 0 ? '別の言葉で' : last ? '返事を聞く' : 'つぎの言葉';
    $('on').onclick = () => (no < 0 ? jibun() : last ? granny() : open(no + 1));
    $('again').textContent = 'もう一度聞く';
    $('again').onclick = listenAgain;
  } else {
    $('on').textContent = 'はじめから';
    $('on').onclick = () => open(no, st);
    $('again').textContent = '1つもどす';
    $('again').onclick = undo;
  }
  $('live').textContent = `${ok ? '伝わった。' : `「${h}」と聞こえた。`}ばあちゃん: ${said}`;
  $('on').focus({ preventScroll: true });
  send(`やまびこ電話\n「${order(g)}」とさけんだら、\nばあちゃんには「${h}」と聞こえた。\n${said}`, photo(order(g), h, said));
}
function after(said, small) {
  const s = document.createElement('small');
  s.textContent = small;
  $('line').replaceChildren(s, ...folded(said));
  $('during').hidden = true;
  $('after').hidden = false;
  show();
  layout();
}
function send(t, image) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: t.slice(0, 200), ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* 送れなくても遊べる */
  }
}
/** できた手を、つづけて鳴らす */
function listenAgain() {
  if (script) return;
  const list = moves.slice(moves.findIndex(Boolean));
  start(g.stage, []);
  moves = list;
  script = { moves: [...list], gap: 0.02, then: () => {} };
  gap = 0.3;
  show();
}
function model() {
  const w = solve(g.stage, { long: 12 })[0];
  if (!w) return;
  FirstHand.hide();
  start(g.stage, []);
  mode = 'demo';
  lead('遠い山と近い山の、|数のちがいを見て');
  script = { moves: [...w], gap: 0.55 };
  gap = 0.6;
  show();
}
function ended() {
  script = null;
  if (mode !== 'demo') return;
  mode = 'end';
  after('お手本でした。', `さけんだ順「${order(g)}」`);
  const st = g.stage;
  $('on').textContent = '自分でやる';
  $('on').onclick = () => open(no, st);
  $('again').textContent = 'もう一度見る';
  $('again').onclick = () => (back(), model());
}
/** 元日の朝、こんどはばあちゃんがさけぶ。遠い山と近い山があるのを知らずに */
function granny() {
  no = -2;
  FirstHand.hide();
  app.dataset.screen = 'play';
  $('sheet').hidden = true;
  mode = 'last';
  built = '';
  start({ ...STAGES.at(-1), others: [], voices: [...LAST.heard] }, []);
  $('when').textContent = LAST.from;
  lead('「まだ、落とし……」？ ばあちゃんは、|山の遠い近いを|知らない。');
  $('panel').removeAttribute('data-long');
  $('panel').removeAttribute('data-many');
  $('after').hidden = true;
  $('during').hidden = false;
  if (!$('yama').children.length) $('yama').replaceChildren(...g.stage.yama.map(() => document.createElement('button')));
  show();
  $('wait').disabled = $('undo').disabled = true;
  $('model').hidden = true;
  layout();
  [...LAST.heard].forEach((ch, i) => setTimeout(() => mode === 'last' && !built && sfx.gran(ch), 300 + i * 360));
  spell();
  $('live').textContent = $('lead').textContent;
}
function spell() {
  const left = [...LAST.heard];
  for (const ch of built) left.splice(left.indexOf(ch), 1);
  $('say').textContent = `「${built}${'＿'.repeat(5 - built.length)}」`;
  $('voices').replaceChildren(
    ...left.map((ch) => {
      const b = document.createElement('button');
      b.textContent = ch;
      b.onclick = () => {
        sfx.pick();
        built += ch;
        if (!LAST.say.startsWith(built)) {
          built = '';
          sfx.miss();
          lead('ちがう。元日に、ばあちゃんが|言いそうなこと……。');
        }
        if (built === LAST.say) return gift();
        spell();
      };
      return b;
    }),
  );
}
function gift() {
  save.last = true;
  keep();
  mode = 'end';
  $('say').textContent = `「${LAST.say}」`;
  sfx.win();
  after('「道があいたら、もらいに行く！」とさけんだ。', '「まだおとし」を、ならべかえた');
  $('on').textContent = '自分の言葉でさけぶ';
  $('on').onclick = jibun;
  $('again').textContent = '言葉をえらぶ';
  $('again').onclick = list;
  $('live').textContent = 'おとしだま。道があいたら、もらいに行く。';
  $('on').focus({ preventScroll: true });
  send('やまびこ電話\n元日の朝、谷のむこうのばあちゃんから\n「まだおとし」と聞こえてきた。', photo('', LAST.heard, '……まだ、何を落としたんだろう。'));
}
function photo(cry, h, said) {
  try {
    const p = document.createElement('canvas');
    p.width = 1280;
    p.height = 800;
    const q = p.getContext('2d');
    const was = P;
    P = place(640, 800, g.stage.yama.length);
    q.save();
    q.beginPath();
    q.rect(0, 0, 640, 800);
    q.clip();
    paint(q, { ...view(), heard: '' });
    q.restore();
    P = was;
    q.fillStyle = INK;
    q.fillRect(640, 0, 640, 800);
    const row = (word, y, r) => [...word].forEach((ch, i, a) => ball(q, ch, 960 + (i - (a.length - 1) / 2) * Math.min(r * 2.3, 560 / a.length), y, Math.min(r, 250 / a.length), { fill: '#fffef8', ring: '#ff7a4d' }));
    if (cry) {
      text(q, 'さけんだ', 960, 90, 34, '#ffd98a');
      row(cry, 165, 40);
    }
    text(q, '聞こえた', 960, 290, 34, '#ffd98a');
    row(h, 385, 56);
    q.font = "700 34px 'Hiragino Sans','Noto Sans JP',sans-serif";
    q.textAlign = 'center';
    q.fillStyle = '#ffffff';
    const lines = said.split(/(?<=[。？！……])(?![。？！…])/).reduce((a, z) => (a.length && (a.at(-1) + z).length <= 16 ? [...a.slice(0, -1), a.at(-1) + z] : [...a, ...(z.match(/.{1,16}/gu) ?? [])]), []);
    lines.slice(0, 5).forEach((z, i) => q.fillText(z.trim(), 960, 540 + i * 52));
    return p.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

/* ---- ほかの画面 ---- */
let from = null;
function sheet(html) {
  from = document.activeElement;
  FirstHand.hide();
  release();
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('[data-shut]')?.addEventListener('click', shut);
}
function shut() {
  $('sheet').hidden = true;
  from?.focus?.({ preventScroll: true });
}
const HELP = `<h2 id="cardTitle">遊び方</h2><ul><li>字を1つ押して、山を1つ押すと、その山へさけびます。声は山にはね返って、ばあちゃんに届きます。</li><li>山の数字は、あと何回で届くか。さけぶか「だまって待つ」を1回押すと、時間が1つ進みます。長くおすと、つづけて待てます。</li><li>紺色の9つのますは、これから届く字。左から順に聞こえます。黄色は、いまえらんだ字が入る所。赤い所は、ほかの字とぶつかります。「…」はすきまで、赤い「…」は、もううめられません。すきまなく言葉になれば、伝わります。</li><li>返しおわるまで、その山は次の声を聞きません。</li><li class="keys">キーボード: 左右の矢印で字、1〜4で山（1がいちばん遠い）。スペースで待つ、Zで1つもどす。</li></ul><button class="btn main" data-shut>とじる</button>`;
function help() {
  sheet(HELP);
  $('card').querySelector('[data-shut]').focus({ preventScroll: true });
}
function list() {
  sheet(`<h2 id="cardTitle">言葉をえらぶ</h2><div class="words">${STAGES.map((s, i) => `<button class="word" data-i="${i}" ${isOpen(i) ? '' : 'disabled'}>${isOpen(i) ? s.say : `${[...s.say].length}文字`}${save.won[s.id] ? `<em>${save.won[s.id] === 1 ? '1回で' : `${save.won[s.id]}回め`}</em>` : ''}</button>`).join('')}</div><div class="row"><button class="btn" id="mine">自分の言葉</button><button class="btn main" data-shut>とじる</button></div>`);
  $('mine').onclick = jibun;
  for (const b of $('card').querySelectorAll('.word')) b.addEventListener('click', () => open(Number(b.dataset.i)));
  $('card').querySelector('.word:not(:disabled)')?.focus({ preventScroll: true });
}
function jibun() {
  sheet('<h2 id="cardTitle">自分の言葉でさけぶ</h2><p>ひらがな2文字から7文字まで。「っ」「ゃ」「ゅ」「ょ」「ー」も使えます。</p><input id="mineWord" maxlength="7" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="さけぶ言葉" placeholder="だいすき" /><p id="mineNote" role="status"></p><div class="row"><button class="btn main" id="mineGo">この言葉でさけぶ</button><button class="btn" data-shut>とじる</button></div>');
  const go = () => {
    const w = $('mineWord').value.trim().replace(/[ァ-ヴ]/g, (z) => String.fromCharCode(z.charCodeAt(0) - 0x60)) || 'だいすき';
    if (!canSay(w)) return void ($('mineNote').textContent = 'ひらがな2〜7文字で。小さい字と「ー」は、先頭には使えません。');
    const st = own(w);
    if (!st) return void ($('mineNote').textContent = 'この言葉は、どの山でもうまく返せません。別の言葉で。');
    open(-1, { ...st, sky: 'hinode', when: '自分の言葉', lead: '4つの山で、すきまなく届ける。' });
  };
  $('mineGo').onclick = go;
  $('mineWord').onkeydown = (e) => e.key === 'Enter' && !e.isComposing && go();
  $('mineWord').focus({ preventScroll: true });
}
function title() {
  FirstHand.hide();
  mode = 'off';
  script = null;
  app.dataset.screen = 'title';
  const k = nextUp();
  $('goNote').textContent = count() ? (k < 0 ? '全部、伝わった' : `つぎは「${STAGES[k].say}」`) : '';
  $('go').focus({ preventScroll: true });
}
function mute() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  label();
}
function label() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return $('sheet').hidden ? app.dataset.screen === 'play' && title() : shut();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'm') return mute();
  if (k === 'z' && !e.repeat) return undo();
  if (mode !== 'play') return;
  if (k === 'arrowright' || k === 'arrowleft') {
    e.preventDefault();
    const n = tray.length;
    const by = k === 'arrowright' ? 1 : n - 1;
    let to = pick < 0 ? (by === 1 ? 0 : n - 1) : (pick + by) % n;
    for (let q = 0; tray[to].used && q < n; q++) to = (to + by) % n;
    pick = -1;
    choose(to);
  } else if (/^[1-4]$/.test(k) && !e.repeat && g.stage.yama[k - 1]) call(k - 1);
  else if (k === ' ' && (e.target?.tagName !== 'BUTTON' || e.target === $('wait') || $('voices').contains(e.target))) keyWait(e);
  else if (k === 'enter' && e.target === $('wait')) keyWait(e);
});
$('go').onclick = () => (sfx.wake(), open(Math.max(0, nextUp())));
$('goList').onclick = list;
$('goHelp').onclick = $('help').onclick = help;
$('home').onclick = title;
$('sound').onclick = $('titleSound').onclick = mute;
/* 「だまって待つ」は、長くおすと、つづけて待つ */
const waits = () => mode === 'play' && !$('wait').disabled && step(null);
let holding = 0;
let waited = 0;
const release = () => (clearTimeout(holding), (holding = 0));
function hold(ms) {
  // 声が1つ届いたら止まる。行きすぎると、もう間に合わない
  holding = setTimeout(() => (waits() && !g.lands.some((l) => l.at === g.t) ? hold(260) : release()), ms);
}
$('wait').addEventListener('pointerdown', (e) => {
  if (e.button) return;
  release();
  if (waits()) hold(420);
});
for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) $('wait').addEventListener(t, release);
addEventListener('pointerup', release);
$('wait').addEventListener('contextmenu', (e) => e.preventDefault());
/* キーボードは、押しっぱなしでも同じ速さ。指とマウスの click は、上で数えてある */
function keyWait(e) {
  e.preventDefault();
  if (e.repeat && performance.now() - waited < 260) return;
  waited = performance.now();
  waits();
}
$('wait').onclick = (e) => e.detail === 0 && waits();
$('undo').onclick = undo;
$('model').onclick = model;
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => (before = performance.now()));
document.fonts?.load("20px 'Reggae'").then(layout).catch(() => {});
label();
requestAnimationFrame(frame);
{
  const a = Number(new URLSearchParams(location.search).get('n'));
  if (a >= 1 && a <= STAGES.length) open(a - 1);
  else if (a === STAGES.length + 1) granny();
}
