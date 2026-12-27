/* 館長になる: 画面と進みかた。部屋の絵・音・手形は game.js のものを借りる */
import { act, room } from './logic.js';
import { DID, FREE, HASH, JOBS, SAYS, asked, finish, fromHash, met, toHash } from './boss.js';
import { sfx } from './sound.js';

const $ = (id) => document.getElementById(id);
/** 貼り紙をさげる所（部屋の座標）。2枚めからは、少しずつずらす */
const HANG = { button: [48, 344], cards: [132, 330], cat: [226, 384], pic: [210, 150], vase: [324, 284], win: [72, 138], fire: [324, 196], ball: [430, 206] };
const TAG = (n) => `<path d="M-17 -23H17V23H-17Z" fill="#fff" stroke="#1b1210" stroke-width="1.500"/><circle cy="-8" r="9" fill="none" stroke="#d5281b" stroke-width="4"/><path d="M-6.500 -14.500L6.500 -1.500" stroke="#d5281b" stroke-width="4"/><text y="19" text-anchor="middle" font-size="19" class="no">${n}</text>`;

export function boss({ app, svg, stage, later, stop, paint, happen, leaveHand, over, title, report, save, keep, step }) {
  const b = { on: false, no: 0, kind: 'job', job: JOBS[0], plan: [], phase: '', hands: 0, missed: 0, theirs: null };
  const next = () => Math.max(0, JOBS.findIndex((_, i) => !save.boss.includes(i)));
  const allDone = () => JOBS.every((_, i) => save.boss.includes(i));
  const kinds = { job: () => `館長の仕事 ${b.no + 1}`, make: () => '朝を作る', friend: () => '友だちの朝' };

  function open(kind, no = 0, theirs = null) {
    Object.assign(b, { on: true, kind, no, theirs, plan: [], missed: 0, thought: false, job: kind === 'job' ? JOBS[no] : kind === 'make' ? FREE : asked(theirs) });
    set();
  }
  /** 夕方。貼ったものは残して、部屋をはじめに */
  function set() {
    stop();
    b.phase = 'plan';
    b.hands = 0;
    stage(b.job.items, kinds[b.kind]());
    app.classList.add('is-boss', 'is-day');
    slips();
    paint(room(b.job.items));
    tags();
    foot();
    $('live').textContent = `${$('signs').textContent}。貼り紙は${b.job.n}枚まで。`;
  }
  const wants = () => (b.kind === 'make' ? [] : (b.job.shows ?? Object.keys(b.job.want)));
  function slips() {
    const ask = b.kind === 'job' ? b.job.ask : b.kind === 'make' ? '好きな物に貼って、夜にする。できた朝を、友だちに送れます。' : '友だちの美術館の朝です。同じ朝を作ってください。';
    const box = $('signs');
    box.className = 'wants';
    box.innerHTML = `<p class="ask">${ask}</p>${wants().map((k) => `<div class="want" data-id="${k}"><i></i><b>${SAYS[k][b.job.want[k]]}</b></div>`).join('')}`;
  }
  function tags(fresh = false) {
    svg.querySelector('#fuda')?.remove();
    const seen = {};
    const all = b.plan.map((k, i) => {
      const n = (seen[k] = (seen[k] ?? 0) + 1) - 1;
      return `<g class="fuda${i === b.plan.length - 1 && fresh ? ' is-new' : ''}" data-i="${i}" transform="translate(${HANG[k][0] + n * 24} ${HANG[k][1] + n * 12}) rotate(${n % 2 ? 5 : -4})"><g>${TAG(i + 1)}</g></g>`;
    });
    svg.insertAdjacentHTML('beforeend', `<g id="fuda">${all.join('')}</g>`);
  }
  function foot() {
    const { phase, plan, job } = b;
    const planning = phase === 'plan';
    $('left').textContent = planning ? (plan.length ? `貼り紙 ${plan.length} / ${job.n}枚` : b.kind === 'job' && b.no === 0 ? 'さわってほしい物を押して、貼り紙を貼る' : b.kind === 'job' && b.no === 2 ? '貼った順にさわられます。同じ物に2枚貼ってもよい' : `貼り紙は${job.n}枚まで。貼った順にさわられます`) : '';
    $('again').hidden = false;
    $('again').textContent = '1枚はがす';
    $('again').disabled = !planning || !plan.length;
    $('again').classList.remove('call');
    $('hint').hidden = b.kind !== 'job' || b.no === 0;
    $('hint').disabled = !planning;
    $('hint').textContent = b.thought ? '場所は？' : 'ヒント';
    $('leave').hidden = false;
    $('leave').disabled = !(planning ? plan.length : phase === 'bad');
    $('leave').textContent = phase === 'bad' ? '貼りなおす' : '夜にする';
  }
  function tap(k) {
    if (b.phase !== 'plan' || !b.job.items.includes(k)) return;
    window.FirstHand.hide();
    sfx.wake();
    if (b.plan.length >= b.job.n) {
      $('left').textContent = `${b.job.n}枚までです。「1枚はがす」で、はがせます`;
      $('again').classList.add('call');
      return;
    }
    b.plan.push(k);
    sfx.touch();
    tags(true);
    foot();
    $('live').textContent = `${b.plan.length}枚めを貼りました`;
  }
  function peel() {
    if (b.phase !== 'plan') return;
    b.plan.pop();
    tags();
    foot();
  }
  /** 1回めは考えることを、2回めからは場所を */
  function hint() {
    const { items, want, n, think } = b.job;
    if (!b.thought) {
      b.thought = true;
      $('left').textContent = $('live').textContent = `ヒント: ${think}`;
      $('hint').textContent = '場所は？';
      return;
    }
    const way = finish(items, want, n, b.plan);
    if (way?.length) return pointAt(way[0], `ヒント: ${b.plan.length + 1}枚めは、ここ`);
    if (way) {
      $('left').textContent = 'ヒント: もう、これでよい。「夜にする」';
      return;
    }
    let ok = b.plan.length;
    while (!finish(items, want, n, b.plan.slice(0, ok))) ok -= 1;
    $('left').textContent = `ヒント: ${ok + 1}枚めから、はがす`;
    $('again').classList.add('call');
  }
  function pointAt(k, text) {
    $('left').textContent = text;
    window.FirstHand.show({ key: `b${b.no}${k}${b.plan.length}`, text: '', at: () => (b.on && b.phase === 'plan' && $('over').hidden && app.dataset.screen === 'play' ? svg.querySelector(`[data-k="${k}"] .hit`) : null) });
  }
  /** 夜。貼った順に、手がのびる */
  function night() {
    window.FirstHand.hide();
    b.phase = 'run';
    app.classList.remove('is-day');
    foot();
    $('left').textContent = '夜になりました';
    let s = room(b.job.items);
    let at = 900;
    b.steps = [];
    b.plan.forEach((k, i) => {
      const r = act(s, k);
      const chain = r.log.map((e) => DID[e.id]);
      b.steps.push({ s: r.s, chain });
      const same = Object.keys(s).every((x) => s[x] === r.s[x]) && !r.log.length;
      later(() => {
        svg.querySelector(`.fuda[data-i="${i}"]`)?.classList.add('gone');
        b.hands = i;
        leaveHand(k);
        (r.log.length ? sfx.tear : sfx.touch)();
        $('left').textContent = same ? `${i + 1}枚め。さわっても、何も起きない` : `${i + 1}枚めにさわった`;
        if (!r.log.length) paint(r.s);
      }, at);
      r.log.forEach((e, j) => later(() => {
        happen(e);
        $('left').textContent = `${i + 1}枚め: ${chain.slice(0, j + 1).join(' → ')}`;
      }, at + 160 + j * step));
      at += 160 + r.log.length * step;
      later(() => paint(r.s), at);
      at += 560;
      s = r.s;
    });
    later(() => dawn(s), at + 200);
  }
  function dawn(s) {
    app.classList.add('is-day');
    if (b.kind === 'make') return later(() => made(s), 900);
    const ok = met(s, b.job.want);
    for (const d of $('signs').querySelectorAll('.want')) {
      const good = s[d.dataset.id] === b.job.want[d.dataset.id];
      d.classList.add(good ? 'is-ok' : 'is-bad');
      d.firstElementChild.textContent = good ? '○' : '×';
    }
    b.phase = ok ? 'good' : 'bad';
    foot();
    if (ok) {
      sfx.clear();
      $('left').textContent = '朝になりました';
      later(b.kind === 'job' ? done : same, 1500);
      return;
    }
    b.missed += 1;
    const wrong = Object.keys(b.job.want).filter((k) => s[k] !== b.job.want[k]);
    const shown = wrong.filter((k) => wants().includes(k));
    // 友だちの朝: 貼り紙にない所が変わってしまったとき
    const key = (shown[0] ? shown : wrong)[0];
    // その形になったのは、何枚めのせいか。つながりごと見せる
    let i = b.steps.length - 1;
    while (i > 0 && b.steps[i - 1].s[key] === s[key]) i -= 1;
    const { chain } = b.steps[i];
    const why = s[key] !== room(b.job.items)[key] && chain.length > 1 ? `${i + 1}枚め: ${chain.join(' → ')}` : '';
    $('left').textContent = why || `朝。${SAYS[(shown[0] ? shown : wrong)[0]][s[(shown[0] ? shown : wrong)[0]]]}${shown[0] ? '' : '。これは、頼まれていない'}`;
    $('live').textContent = $('left').textContent;
    $('leave').focus({ preventScroll: true });
  }
  const diary = (lines) => `<div class="diary">${lines.map((t) => `<p>${t}</p>`).join('')}</div>`;
  function done() {
    const { no, job, plan } = b;
    if (!save.boss.includes(no)) save.boss.push(no);
    keep();
    const last = no === JOBS.length - 1;
    over(`<small class="day">貼り紙${plan.length}枚で、片づきました</small><h2 id="cardTitle">館長の日誌</h2>${diary(job.after)}<button class="btn main" id="toNext">${last ? '自分で朝を作って、友だちに送る' : '次の仕事'}</button><button class="btn" id="toHome">はじめの画面へ</button>`);
    $('toNext').onclick = () => (last ? open('make') : open('job', no + 1));
    $('toHome').onclick = title;
    $('live').textContent = job.after.join('');
    report(`館長になって、貼り紙${plan.length}枚だけで頼みごとを片づけた\n「${job.ask}」`, '', plan.length, '館長は、さわっていません');
  }
  function same() {
    const [mine, theirs] = [b.plan.length, b.theirs.length];
    over(`<small class="day">友だちの朝</small><h2 id="cardTitle">同じ朝になりました</h2><p>${mine < theirs ? `友だちは${theirs}枚使いました。あなたは${mine}枚。教えてあげてください。` : `貼り紙${mine}枚。友だちと同じ枚数です。`}</p><button class="btn main" id="toMake">自分の朝を作って、送り返す</button><button class="btn" id="toHome">はじめの画面へ</button>`);
    $('toMake').onclick = () => open('make');
    $('toHome').onclick = title;
    report(`友だちの美術館と同じ朝を、貼り紙${mine}枚で作った${mine < theirs ? `（友だちは${theirs}枚）` : ''}`, '', mine, '同じ朝になりました');
  }
  function made(s) {
    b.phase = 'good';
    const { shows, want } = asked(b.plan);
    if (!shows.length) {
      b.phase = 'bad';
      foot();
      $('left').textContent = '朝。何も変わっていません';
      return;
    }
    const few = finish(FREE.items, want, FREE.n).length;
    const n = b.plan.length;
    let base = location;
    try {
      if (parent.location.pathname.startsWith('/games/')) base = parent.location;
    } catch {
      /* サイトの外 */
    }
    const url = `${base.origin}${base.pathname}${toHash(b.plan)}`;
    over(`<small class="day">貼り紙${n}枚で、こうなりました</small><h2 id="cardTitle">この朝を、友だちに送る</h2><ul>${shows.map((k) => `<li>${SAYS[k][s[k]]}</li>`).join('')}</ul><p>友だちに見えるのは、この朝だけ。どこに貼ったかは見えません。${few < n ? `じつは${few}枚でも同じ朝になります。先に見つけられるかも。` : ''}</p><button class="btn main" id="send">リンクを送る</button><input id="url" readonly aria-label="送るリンク" value="${url}"><p id="sendSay" role="status"></p><button class="btn" id="toFix">貼りなおす</button><button class="btn" id="toHome">はじめの画面へ</button>`);
    $('toFix').onclick = again;
    $('toHome').onclick = title;
    $('send').onclick = () => send(`夜のあいだに、美術館がこうなっていました。「${shows.map((k) => SAYS[k][s[k]]).join('。')}」貼り紙${n}枚までで、同じ朝を作れますか？`, url);
  }
  async function send(text, url) {
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('sendSay').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
    } catch (err) {
      if (err?.name === 'AbortError') return;
      $('url').focus();
      $('url').select();
      $('sendSay').textContent = '上のリンクをコピーして、送ってください。';
    }
  }
  function again() {
    $('over').hidden = true;
    set();
  }
  /** リンクで来たとき。{ plan } か、切れたリンクなら { broken } */
  function arrived() {
    let h = location.hash;
    try {
      if (!h.startsWith(HASH)) h = parent.location.hash;
    } catch {
      /* サイトの外 */
    }
    if (!h.startsWith(HASH)) return null;
    const plan = fromHash(h);
    return plan && asked(plan).shows.length ? { plan } : { broken: true };
  }
  return {
    b,
    open,
    tap,
    peel,
    hint,
    arrived,
    next,
    allDone,
    go: () => (b.phase === 'plan' ? b.plan.length && night() : b.phase === 'bad' && again()),
    reset() {
      if (b.phase === 'run' || b.phase === 'good') return;
      b.plan = [];
      set();
    },
    close() {
      b.on = false;
      app.classList.remove('is-boss', 'is-day');
      $('again').textContent = '元にもどす';
      $('hint').textContent = 'ヒント';
      $('leave').textContent = '帰る';
      $('leave').disabled = false;
    },
  };
}
export { JOBS };
