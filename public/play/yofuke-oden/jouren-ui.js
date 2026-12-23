/*
 * 話の札（鍋の途中で、常連が話す）と、常連帳（42の話のます目）。
 * o: icon(k) 具の絵の URL、name(k) 具の名前、book() いまの帳面、onTalkEnd()
 */
function jourenUI(o) {
  const J = window.Jouren;
  const Faces = window.JourenFaces;
  const $ = (id) => document.getElementById(id);
  const talk = $('talk');
  const book = $('book');
  let queue = [];
  let back = null;
  let pick = null;

  const p = (t) => `<p>${t}</p>`;
  const paper = (k) => `<div class="paper"><b>${J.FOODS[k].paper[0]}</b>${J.FOODS[k].paper[1]}</div>`;

  function step() {
    const s = queue.shift();
    if (!s) {
      talk.hidden = true;
      o.onTalkEnd();
      return;
    }
    $('talkWho').innerHTML = s.who || '';
    $('talkWho').hidden = !s.who;
    $('talkFood').src = s.food;
    $('talkText').innerHTML = s.html;
    $('talkGo').textContent = s.go;
    $('talkGo').focus({ preventScroll: true });
  }
  /** 具を1つ出したあとの話。r は Jouren.hear の返事。 */
  function say(id, k, r) {
    const who = J.person(o.book(), id);
    const [half, rest] = J.FOODS[k].talks[id];
    const head = `${Faces.svg(id)}<div><b>${who.name}</b><span>${who.job}</span></div>`;
    queue = [];
    if (r.level === 2) {
      if (r.from !== 1) queue.push({ who: head, food: o.icon(k), html: p(half), go: 'それで？' });
      queue.push({ who: head, food: o.icon(k), html: (r.from === 1 ? '<p class="tip">この前の、続き。</p>' : '') + p(rest), go: 'つづける' });
    } else {
      queue.push({ who: head, food: o.icon(k), html: p(half) + `<p class="tip">ここで、つゆをひと口。続きは、${o.name(k)}を<mark>いちばん</mark>のときに出すと聞けます。</p>`, go: 'つづける' });
    }
    if (r.row) queue.push({ food: o.icon(k), html: p(`${J.FOODS[k].night}。${J.PEOPLE.length}人の話が、そろった。`) + paper(k), go: 'つづける' });
    talk.hidden = false;
    step();
  }

  function detail() {
    const b = o.book();
    if (!pick) {
      const n = J.total(b);
      return n === J.ALL
        ? p(`${J.ALL}の話を、ぜんぶ聞いた。`) + `<p class="tip">${J.PEOPLE.length}人は、あしたの晩も同じ話をする気でいます。具の絵を押すと、町の記録が読めます。</p>`
        : p('横は人、たては具。') + `<p class="tip">常連は「おまかせ」で頼みます。出した具で、思い出す話が変わります。同じ具の話は、${J.PEOPLE.length}人とも同じ日のこと。${J.PEOPLE.length}人ぶんそろうと、町の記録が1枚出てきます。</p>`;
    }
    const { id, k } = pick;
    if (!id) {
      const n = J.PEOPLE.filter((x) => b[x.id][k] === 2).length;
      const rest = J.PEOPLE.length - n;
      if (J.paperOut(b, k)) return paper(k) + (rest ? `<p class="tip more">この日の話は、あと${rest}人から聞けます。</p>` : '');
      return `<h3>${o.name(k)}${n > 1 ? '　' + J.FOODS[k].night : ''}</h3>` + p(`${J.PEOPLE.length}人のうち、${n}人から聞いた。`);
    }
    const who = J.person(b, id);
    if (!k) return `<h3>${who.name}</h3>` + p(who.job) + `<p class="tip">${J.KINDS.length}つのうち、${J.full(b, id)}つ聞いた。</p>`;
    const lv = b[id][k] || 0;
    const t = J.FOODS[k].talks[id];
    const h = `<h3>${who.name}に、${o.name(k)}</h3>`;
    if (!lv) return h + '<p class="tip">まだ、出したことがない。</p>';
    return h + p(t[0]) + (lv === 2 ? p(t[1]) : '<p class="tip">続きは「いちばん」で。</p>');
  }
  function drawBook() {
    const b = o.book();
    $('bookCount').textContent = `${J.total(b)} / ${J.ALL}`;
    const on = (id, k) => `aria-pressed="${!!pick && pick.id === id && pick.k === k}"`;
    let h = '<span></span>';
    for (const x of J.PEOPLE) h += `<button class="who" data-id="${x.id}" ${on(x.id, '')} aria-label="${J.person(b, x.id).name}">${Faces.svg(x.id)}</button>`;
    for (const k of J.KINDS) {
      h += `<button class="food${J.paperOut(b, k) ? ' done' : ''}" data-k="${k}" ${on('', k)} aria-label="${o.name(k)}"><img src="${o.icon(k)}" alt="" /></button>`;
      for (const x of J.PEOPLE) {
        const lv = b[x.id][k] || 0;
        const say = ['まだ', '半分', '聞いた'][lv];
        h += `<button class="l${lv}" data-id="${x.id}" data-k="${k}" ${on(x.id, k)} aria-label="${J.person(b, x.id).name}、${o.name(k)}、${say}"></button>`;
      }
    }
    $('bookGrid').innerHTML = h;
    $('bookText').innerHTML = detail();
  }
  function open() {
    back = document.activeElement;
    pick = null;
    drawBook();
    book.hidden = false;
    $('title').inert = true;
    $('bookClose').focus({ preventScroll: true });
  }
  function close() {
    book.hidden = true;
    $('title').inert = false;
    if (back && back.focus && back !== document.body) back.focus({ preventScroll: true });
  }
  $('talkGo').addEventListener('click', step);
  $('bookClose').addEventListener('click', close);
  $('bookGrid').addEventListener('click', (e) => {
    const c = e.target.closest('button');
    if (!c) return;
    const next = { id: c.dataset.id || '', k: c.dataset.k || '' };
    pick = pick && pick.id === next.id && pick.k === next.k ? null : next;
    drawBook();
    const again = $('bookGrid').querySelector(`button[data-id="${next.id}"][data-k="${next.k}"]`) || $('bookGrid').querySelector(next.id ? `.who[data-id="${next.id}"]` : `.food[data-k="${next.k}"]`);
    if (again) again.focus({ preventScroll: true });
  });

  return {
    say,
    open,
    busy: () => !talk.hidden || !book.hidden,
    /** 重ねた画面が出ているあいだのキー。true なら鍋の側では何もしない。 */
    key(e) {
      if (talk.hidden && book.hidden) return false;
      if (e.code === 'Escape' && !book.hidden) close();
      const onButton = e.target.closest && e.target.closest('button');
      if (!onButton && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        if (!e.repeat) (talk.hidden ? $('bookClose') : $('talkGo')).click();
      }
      return true;
    },
  };
}
