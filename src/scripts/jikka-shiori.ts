/** 「実家のしおり」 (/tools/jikka-shiori/): turning, writing, sending and printing. Words and sums: src/lib/jikka-shiori.ts. */
import {
  BRING, DAYS, DUTIES, KINDS, KIND_NAME, LONG, MOST_BRING, MOST_PEOPLE, MOST_PLAN, MOST_ROOMS, MOST_RULES, PAPERS, PER, PLANS, RULES,
  bringWords, clock, dayName, decode, drawDuties, emptyState, encode, fitOf, futonLink, mineOf, nameOf, planWords, sampleState, shopping, spread,
  type Kind, type State, type Word,
} from '../lib/jikka-shiori';
import { H, INK, PAGE_NAMES, SHEET, W, drawPage, paperOf, toSvg, type Mark } from '../lib/jikka-shiori-pages';
import { JO, type Jo } from '../lib/futon';
import { MONEY, moneyName, newYear, readState, yen } from '../lib/otoshidama';
import { jpegPdf } from '../lib/calendar/pdf';

const KEY = 'tool:jikka-shiori:state';
const OTOSHIDAMA = 'tool:otoshidama:state';
const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const options = (list: [string | number, string][], now: string | number) =>
  list.map(([v, name]) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${esc(name)}</option>`).join('');

export function initJikkaShiori(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-ks]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-ks-${name}]`)!;
  const leaf = $('leaf');
  const svg = $<SVGSVGElement>('svg');
  const pane = $('pane');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cleaned = () => decode(encode(state)) ?? state;

  let mode: 'sample' | 'edit' | 'read' = 'sample';
  let state: State = sampleState();
  let page = 0;
  let me = -1;
  const per = { ...PER };
  let timer = 0;
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    document.documentElement.classList.remove('ks-printing');
  });

  const saved = (): State | null => {
    try {
      return decode(localStorage.getItem(KEY) ?? '');
    } catch {
      return null;
    }
  };
  const save = () => {
    if (mode !== 'edit') return;
    try {
      localStorage.setItem(KEY, encode(state));
    } catch {
      /* it still works until the page is closed */
    }
  };

  /* ---------- the book ---------- */
  const draw = () => {
    leaf.style.background = paperOf(state, page);
    svg.innerHTML = toSvg(drawPage(state, page, me));
    svg.setAttribute('aria-label', page === 0 ? 'しおりの表紙' : `しおりの「${PAGE_NAMES[page]}」のページ`);
  };
  const go = (to: number) => {
    const next = Math.max(0, Math.min(7, to));
    const by = Math.sign(next - page);
    page = next;
    for (const b of root.querySelectorAll<HTMLElement>('[data-ks-page]')) b.setAttribute('aria-pressed', String(Number(b.dataset.ksPage) === page));
    root.querySelector<HTMLButtonElement>('[data-ks-turn="-1"]')!.disabled = page === 0;
    root.querySelector<HTMLButtonElement>('[data-ks-turn="1"]')!.disabled = page === 7;
    draw();
    if (by && !calm.matches) leaf.animate([{ transform: `perspective(1400px) rotateY(${by * 38}deg)`, filter: 'brightness(.8)' }, { transform: 'none', filter: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
    if (mode === 'edit') write();
  };

  /* ---------- what one writes, page by page ---------- */
  const text = (name: string, value: string, most: number, hint: string, label: string) =>
    `<input type="text" data-in="${name}" value="${esc(value)}" maxlength="${most}" placeholder="${esc(hint)}" aria-label="${esc(label)}" autocomplete="off" enterkeyhint="done" />`;
  const drop = (name: string, label: string) => `<button type="button" class="ks-x" data-do="${name}" aria-label="${esc(label)}">×</button>`;
  const own = (w: Word) => typeof w === 'string';

  const panes: (() => string)[] = [
    () => `<h2>表紙</h2>
      <label class="ks-line"><span>家の名前</span>${text('house', state.house, LONG.house, '例: わたなべ家', '家の名前')}</label>
      <div class="ks-line"><span>いつから</span><select data-in="from" aria-label="いつから">${options(DAYS.map((_, i) => [i, dayName(i)]), state.from)}</select></div>
      <div class="ks-line"><span>いつまで</span><select data-in="to" aria-label="いつまで">${options(DAYS.flatMap((_, i) => (i >= state.from ? [[i, dayName(i)] as [number, string]] : [])), state.to)}</select></div>
      <div class="ks-line"><span>紙の色</span>${PAPERS.map((p, i) => `<button type="button" class="ks-paint" data-do="paper.${i}" aria-pressed="${i === state.paper}" aria-label="${p.name}" style="background:${p.color}"></button>`).join('')}</div>`,

    () => `<h2>だれが来ますか<small>${state.people.length}人</small></h2>
      ${state.people.length < MOST_PEOPLE
        ? `<div class="ks-chips">${KINDS.map((k) => `<button type="button" data-do="+person.${k}.">＋${KIND_NAME[k]}</button>`).join('')}${[['おばあちゃん', 'ah'], ['おじいちゃん', 'ah'], ['お母さん', 'a'], ['お父さん', 'a'], ['姉', 'a'], ['兄', 'a'], ['妹', 'a'], ['弟', 'a']]
            .map(([n, k]) => `<button type="button" data-do="+person.${k}.${n}"${state.people.some((p) => p.name === n) ? ' disabled' : ''}>${n}</button>`).join('')}</div>`
        : '<p>16人まで書けます。</p>'}
      <ul class="ks-rows">${state.people
        .map((p, i) => `<li>${text(`name.${i}`, p.name, LONG.name, '名前', `${i + 1}人目の名前`)}<select data-in="kind.${i}" aria-label="${esc(nameOf(p, i))}は">${options(
          KINDS.flatMap((k) => [[k, KIND_NAME[k]], [`${k}h`, `${KIND_NAME[k]}・住人`]] as [string, string][]), p.kind + (p.home ? 'h' : ''),
        )}</select>${drop(`-person.${i}`, `${nameOf(p, i)}をのぞく`)}</li>`)
        .join('')}</ul>`,

    () => {
      const order = state.plan.map((l, i) => ({ l, i })).sort((x, y) => x.l.day - y.l.day || x.l.at - y.l.at);
      return `<h2>よてい</h2><ul class="ks-rows">${order
        .map(({ l, i }) => `<li><select data-in="pday.${i}" aria-label="日">${options(DAYS.map((d, k) => [k, `${d.month}/${d.date}`]), l.day)}</select><input type="time" data-in="pat.${i}" value="${l.at < 0 ? '' : clock(l.at).padStart(5, '0')}" aria-label="時刻" />${text(`pwhat.${i}`, planWords(l.what), LONG.plan, 'すること', 'すること')}${drop(`-plan.${i}`, `「${planWords(l.what)}」を消す`)}</li>`)
        .join('')}</ul>
      ${state.plan.length < MOST_PLAN ? `<div class="ks-chips">${PLANS.flatMap((p, i) => (state.plan.some((l) => l.what === i) ? [] : [`<button type="button" data-do="+plan.${i}">＋${p.what}</button>`])).join('')}<button type="button" data-do="+plan.">＋自分で書く</button></div>` : `<p>${MOST_PLAN}こまで書けます。</p>`}`;
    },

    () => `<h2>ねる部屋</h2><ul class="ks-rows">${state.rooms
      .map((r, i) => `<li>${text(`rname.${i}`, r.name, LONG.room, '例: 2階の奥', `${i + 1}つめの部屋の名前`)}<select data-in="rjo.${i}" aria-label="広さ">${options([...JO.map((j) => [j, `${j}畳`] as [number, string]), [0, '広さは不明']], r.jo)}</select>${state.rooms.length > 1 ? drop(`-room.${i}`, `${r.name || '部屋'}をなくす`) : ''}<p class="ks-fit" data-fit="${i}"></p></li>`)
      .join('')}</ul>
      ${state.rooms.length < MOST_ROOMS ? '<div class="ks-chips"><button type="button" data-do="+room">＋部屋</button></div>' : ''}
      <div class="ks-chips" data-spread hidden><button type="button" class="is-main" data-do="spread">布団が入るように分けなおす</button></div>
      <h3>だれがどこで</h3><ul class="ks-rows is-two">${state.people
        .map((p, i) => `<li><b>${esc(nameOf(p, i))}</b><select data-in="proom.${i}" aria-label="${esc(nameOf(p, i))}の部屋">${options([...state.rooms.map((r, k) => [k, r.name.trim() || `部屋${k + 1}`] as [number, string]), [-1, 'とまらない']], p.room)}</select></li>`)
        .join('')}</ul>${state.people.length ? '' : '<p>先に「人」のページで来る人を書いてください。</p>'}`,

    () => `<h2>かかり</h2>${state.people.length ? '<div class="ks-chips"><button type="button" class="is-main" data-do="draw">くじで決めなおす</button></div>' : '<p>先に「人」のページで来る人を書いてください。</p>'}
      <ul class="ks-rows is-two">${state.people
        .map((p, i) => `<li><b>${esc(nameOf(p, i))}</b><select data-in="duty.${i}" aria-label="${esc(nameOf(p, i))}の係">${options([['', 'まだ'], ...DUTIES.map((d, k) => [k, d.name] as [number, string]), ['own', '自分で書く']], p.duty === null ? '' : own(p.duty) ? 'own' : (p.duty as number))}</select>${own(p.duty as Word) ? text(`dutyown.${i}`, String(p.duty).trim(), LONG.duty, '例: カニ係', '係の名前') : ''}</li>`)
        .join('')}</ul><p>「何もしない係」は、くじでは動きません。いつも働いている人にどうぞ。</p>`,

    () => `<h2>もちもの</h2>${ticks(BRING.map((_, i) => bringWords(i, state)), state.bring, 'bring', LONG.bring, MOST_BRING)}`,
    () => `<h2>ちゅうい</h2>${ticks([...RULES], state.rules, 'rules', LONG.rule, MOST_RULES)}`,
    () => `<h2>裏表紙</h2><label class="ks-line"><span>ひとこと</span>${text('last', state.last, LONG.last, '例: 駅に着いたら電話を', '裏表紙のひとこと')}</label>`,
  ];
  const ticks = (list: string[], chosen: Word[], name: string, long: number, most: number) =>
    `<div class="ks-ticks${name === 'rules' ? ' is-long' : ''}">${list.map((w, i) => `<button type="button" data-do="${name}.${i}" aria-pressed="${chosen.includes(i)}"${chosen.length >= most && !chosen.includes(i) ? ' disabled' : ''}>${esc(w)}</button>`).join('')}</div>
    <ul class="ks-rows">${chosen.flatMap((w, i) => (own(w) ? [`<li>${text(`${name}.${i}`, String(w).trim(), long, '自分で書く', '自分で書く')}${drop(`-${name}.${i}`, '消す')}</li>`] : [])).join('')}</ul>
    ${chosen.length < most ? `<div class="ks-chips"><button type="button" data-do="+${name}">＋自分で書く</button></div>` : `<p>${most}こまで選べます。</p>`}`;

  /** The words under each room come a little later: measuring the futons takes a moment. */
  const measure = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      for (const p of pane.querySelectorAll<HTMLElement>('[data-fit]')) {
        const i = Number(p.dataset.fit);
        const fit = fitOf(state, i);
        const say = { unknown: '', empty: '', ok: '布団が入ります。', tight: '布団を少し重ねれば入ります。', no: 'この人数の布団は入りません。' }[fit];
        p.dataset.v = fit;
        p.innerHTML = say ? `${say}<a href="/tools/futon/?${esc(futonLink(state, i))}" target="_blank" rel="noopener">置き方を別の画面で見る</a>` : '';
      }
      pane.querySelector<HTMLElement>('[data-spread]')!.hidden = !pane.querySelector('[data-v="no"]');
    }, 30);
  };
  const write = () => {
    pane.innerHTML = panes[page]!();
    $('on').textContent = page < 7 ? `次は「${PAGE_NAMES[page + 1]}」` : '表紙にもどる';
    if (page === 3) measure();
    adult();
  };

  /* ---------- for the grown-ups ---------- */
  const adult = () => {
    const s = shopping(state, per);
    const rows: [string, string, string][] = [
      ['布団', `${s.futon}組`, s.babies ? `赤ちゃん${s.babies}人ぶんをふくむ` : ''],
      ['そば', `${s.soba}人ぶん`, ''],
      ['おもち（1食）', `${s.mochi}個`, `<span class="ks-per"><button type="button" data-per="mochi.-1" aria-label="おもちを1個へらす">−</button>おとな${per.mochi}個・子ども半分<button type="button" data-per="mochi.1" aria-label="おもちを1個ふやす">＋</button></span>`],
      [`みかん（${s.days}日）`, `${s.mikan}個`, `<span class="ks-per"><button type="button" data-per="mikan.-1" aria-label="みかんを1個へらす">−</button>1人1日${per.mikan}個<button type="button" data-per="mikan.1" aria-label="みかんを1個ふやす">＋</button></span>`],
      ['はし・茶わん', `${s.eaters}人ぶん`, ''],
    ];
    if (s.eaters >= 2 && s.eaters <= 20) rows.push(['ケーキを切るなら', `${s.eaters}つに`, `<a href="/tools/cake/?s=r18&amp;n=${s.eaters}">同じ大きさに切る印</a>`]);
    let money = '<a href="/tools/otoshidama/">お年玉の合計とお札の枚数を出す</a>';
    let total = '−';
    try {
      const raw = localStorage.getItem(OTOSHIDAMA);
      if (raw) {
        const o = readState(JSON.parse(raw));
        const y = newYear(o);
        total = yen(y.total);
        money = `${MONEY.filter((m) => y.counts[m]).map((m) => `${moneyName(m)}${y.counts[m]}枚`).join('・')}　<a href="/tools/otoshidama/">直す</a>`;
      }
    } catch {
      /* nothing kept */
    }
    rows.push(['お年玉', total, money]);
    $('adult').innerHTML = `<dl>${rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd><b class="num">${b}</b>${c ? `<span>${c}</span>` : ''}</dd></div>`).join('')}</dl>`;
  };

  /* ---------- three ways to stand here ---------- */
  const show = (next: typeof mode) => {
    mode = next;
    root.dataset.mode = mode;
    $('start').hidden = mode !== 'sample';
    $('read').hidden = mode !== 'read';
    $('edit').hidden = $('send-box').hidden = $('under').hidden = mode !== 'edit';
    $('other').hidden = mode !== 'read';
    if (mode === 'read') {
      $('names').innerHTML = state.people.map((p, i) => `<button type="button" data-me="${i}" aria-pressed="false">${esc(nameOf(p, i))}</button>`).join('');
      $('mine').innerHTML = '';
    }
  };
  const changed = (whole = true) => {
    draw();
    save();
    if (whole) write();
    else adult();
  };

  /* ---------- reading what was pressed ---------- */
  const place = (kind: Kind): number => {
    for (let i = 0; i < state.rooms.length; i++) {
      const next = { ...state, people: [...state.people, { name: '', kind, home: false, room: i, duty: null }] };
      if (fitOf(next, i) === 'ok') return i;
    }
    return state.rooms.length - 1;
  };
  const press = (what: string) => {
    const [verb, a = '', b = ''] = what.split('.');
    const i = Number(a);
    const s = state;
    if (verb === 'paper') s.paper = i;
    else if (verb === '+person') {
      const kind = a[0] as Kind;
      const p = { name: b, kind, home: a.endsWith('h'), room: place(kind), duty: null };
      const drawn = drawDuties([...s.people.map((q) => ({ ...q, duty: q.duty === null ? null : q.duty })), p]).at(-1)!;
      const used = new Set(s.people.map((q) => q.duty));
      const free = DUTIES.findIndex((d, k) => d.who.includes(kind) && !used.has(k));
      s.people.push({ ...p, duty: kind === 'b' ? 1 : free >= 0 ? free : drawn.duty });
    } else if (verb === '-person') s.people.splice(i, 1);
    else if (verb === '+plan') s.plan.push(a ? { day: PLANS[i]!.day, at: PLANS[i]!.at, what: i } : { day: s.from, at: 12 * 60, what: ' ' });
    else if (verb === '-plan') s.plan.splice(i, 1);
    else if (verb === '+room') s.rooms.push({ name: '', jo: 6 });
    else if (verb === '-room') {
      s.rooms.splice(i, 1);
      for (const p of s.people) if (p.room >= i) p.room = p.room === i ? 0 : p.room - 1;
    } else if (verb === 'spread') state = spread(s);
    else if (verb === 'draw') s.people = drawDuties(s.people);
    else if (verb === 'bring' || verb === 'rules') s[verb] = s[verb].includes(i) ? s[verb].filter((w) => w !== i) : [...s[verb], i].sort((x, y) => (own(x) ? 99 : (x as number)) - (own(y) ? 99 : (y as number)));
    else if (verb === '+bring' || verb === '+rules') s[verb.slice(1) as 'bring' | 'rules'].push(' ');
    else if (verb === '-bring' || verb === '-rules') s[verb.slice(1) as 'bring' | 'rules'].splice(i, 1);
    changed();
    if (/^\+(person|plan|room|bring|rules)$/.test(verb!) && !b) {
      const fields = pane.querySelectorAll<HTMLInputElement>('.ks-rows input[type="text"]');
      const field = [...fields].findLast((f) => !f.value.trim());
      if (field) {
        field.value = '';
        field.focus();
      }
    }
  };
  const typed = (field: HTMLInputElement | HTMLSelectElement) => {
    const [what, n = '0'] = field.dataset.in!.split('.');
    const i = Number(n);
    const v = field.value;
    const s = state;
    // A blank word of one's own is kept as a space, so that its row stays while it is written.
    const mine = v || ' ';
    let whole = field instanceof HTMLSelectElement;
    if (what === 'house') s.house = v;
    else if (what === 'last') s.last = v;
    else if (what === 'from') {
      // The days move along with the first one.
      const by = Number(v) - s.from;
      s.from = Number(v);
      s.to = Math.max(s.from, Math.min(DAYS.length - 1, s.to));
      if (by > 0) for (const l of s.plan) l.day = Math.max(l.day, s.from);
    } else if (what === 'to') s.to = Number(v);
    else if (what === 'name') s.people[i]!.name = v;
    else if (what === 'kind') Object.assign(s.people[i]!, { kind: v[0], home: v.endsWith('h') });
    else if (what === 'pday') s.plan[i]!.day = Number(v);
    else if (what === 'pat') {
      const [h, m] = v.split(':').map(Number);
      s.plan[i]!.at = v ? h! * 60 + m! : -1;
    } else if (what === 'pwhat') s.plan[i]!.what = mine;
    else if (what === 'rname') s.rooms[i]!.name = v;
    else if (what === 'rjo') s.rooms[i]!.jo = Number(v) as Jo | 0;
    else if (what === 'proom') s.people[i]!.room = Number(v);
    else if (what === 'duty') s.people[i]!.duty = v === '' ? null : v === 'own' ? ' ' : Number(v);
    else if (what === 'dutyown') s.people[i]!.duty = mine;
    else if (what === 'bring' || what === 'rules') s[what][i] = mine;
    if (what === 'pday') whole = false;
    changed(whole);
  };

  /* ---------- pictures and paper ---------- */
  const paint = (c: CanvasRenderingContext2D, marks: readonly Mark[]) => {
    c.lineCap = c.lineJoin = 'round';
    for (const k of marks) {
      if (k.k === 'p') {
        c.save();
        if (k.m) c.transform(...k.m);
        const path = new Path2D(k.d);
        if (k.f) {
          c.fillStyle = k.f;
          c.fill(path);
        }
        if (k.s) {
          c.strokeStyle = k.s;
          c.lineWidth = k.w ?? 2;
          c.stroke(path);
        }
        c.restore();
      } else {
        c.font = `${k.head ? 400 : 600} ${k.s}px ${k.head ? '"Shiori Head"' : '"Shiori"'}, "Hiragino Sans", "Noto Sans JP", sans-serif`;
        c.textAlign = k.a === 'm' ? 'center' : k.a === 'e' ? 'right' : 'left';
        c.fillStyle = k.f ?? INK;
        c.fillText(k.v, k.x, k.y, k.most);
      }
    }
  };
  const letters = async (s: State) => {
    const all = Array.from({ length: 8 }, (_, i) => drawPage(s, i)).flat().flatMap((k) => (k.k === 't' ? [k] : []));
    const of = (head: boolean) => [...new Set(all.filter((k) => !!k.head === head).map((k) => k.v).join(''))].join('');
    await Promise.allSettled([document.fonts.load('20px "Shiori Head"', of(true)), document.fonts.load('600 20px "Shiori"', of(false))]);
  };
  const board = (w: number, h: number) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    return { canvas, c };
  };
  /** All eight pages side by side, two across: to be looked at on a phone. */
  const picture = async () => {
    const s = cleaned();
    await letters(s);
    const z = 1.6;
    const gap = 14;
    const { canvas, c } = board((W * 2 + gap * 3) * z, (H * 4 + gap * 5) * z);
    c.fillStyle = '#35564a';
    c.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 8; i++) {
      c.setTransform(z, 0, 0, z, (gap + (i % 2) * (W + gap)) * z, (gap + Math.floor(i / 2) * (H + gap)) * z);
      c.save();
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      c.fillStyle = paperOf(s, i);
      c.fillRect(0, 0, W, H);
      paint(c, drawPage(s, i));
      c.restore();
    }
    return canvas;
  };
  /** The sheet that folds into the book: A4 lying down, 300 dots an inch, ink only. */
  const sheet = async () => {
    const s = cleaned();
    await letters(s);
    const { canvas, c } = board(3508, 2480);
    const z = 877 / W;
    // a little smaller than the page: printers leave out the edge
    const q = 0.94;
    for (const { page: n, col, turned } of SHEET) {
      const x = col * 877;
      const top = turned ? 0 : 1240;
      c.setTransform(1, 0, 0, 1, x + 438.5, top + 620);
      if (turned) c.rotate(Math.PI);
      c.scale(z * q, z * q);
      c.translate(-W / 2, -H / 2);
      c.save();
      c.beginPath();
      c.rect(-4, -4, W + 8, H + 8);
      c.clip();
      const white = drawPage(s, n).map((k): Mark => ({ ...k, ...(k.f && k.f !== INK ? { f: '#ffffff' } : {}), ...(k.k === 'p' && k.s && k.s !== INK ? { s: '#ffffff' } : {}) }) as Mark);
      paint(c, white);
      c.restore();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.strokeStyle = '#b9b9c6';
    c.lineWidth = 2;
    c.setLineDash([10, 16]);
    c.stroke(new Path2D('M877 0V2480M1754 0V2480M2631 0V2480M0 1240H877M2631 1240H3508'));
    c.setLineDash([]);
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.stroke(new Path2D('M877 1240H2631'));
    return canvas;
  };
  const blobOf = (canvas: HTMLCanvasElement) => new Promise<Blob>((done, no) => canvas.toBlob((b) => (b ? done(b) : no(new Error('no picture'))), 'image/jpeg', 0.92));
  const keep = async (blob: Blob, name: string, asShare: boolean) => {
    const file = new File([blob], name, { type: blob.type });
    if (asShare && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return '';
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return '';
      }
    }
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return `${name} を保存しました。`;
  };

  let warned = false;
  const send = async () => {
    const blank = state.people.filter((p) => !p.name.trim()).length;
    if ((blank || !state.people.length) && !warned) {
      warned = true;
      go(1);
      return blank ? `名前のない人が${blank}人います。このままでよければ、もう一度押してください。` : 'まだだれも書いてありません。このままでよければ、もう一度押してください。';
    }
    const s = cleaned();
    const url = `${location.origin}${location.pathname}#${encode(s)}`;
    const words = `${s.house.trim() || '実家'}のしおりです。${dayName(s.from)}から。リンクを開いて自分の名前を押すと、部屋と係が出ます。`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text: words, url });
        return '';
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return '';
      }
    }
    await navigator.clipboard.writeText(`${words}\n${url}`);
    return 'コピーしました。家族のトークに貼ってください。';
  };
  const print = async () => {
    const img = $<HTMLImageElement>('paper');
    img.src = (await sheet()).toDataURL('image/png');
    await img.decode().catch(() => {});
    if (signal.aborted) return '';
    document.documentElement.classList.add('ks-printing');
    window.addEventListener('afterprint', () => document.documentElement.classList.remove('ks-printing'), { once: true, signal });
    window.print();
    return '';
  };
  const pdf = async () => {
    const canvas = await sheet();
    const jpeg = new Uint8Array(await (await blobOf(canvas)).arrayBuffer());
    return keep(new Blob([jpegPdf([{ jpeg, width: canvas.width, height: canvas.height }], '実家のしおり') as BlobPart], { type: 'application/pdf' }), 'jikka-shiori.pdf', false);
  };
  const act = async (job: () => Promise<string>) => {
    const said = $('said');
    said.textContent = '';
    try {
      said.textContent = await job();
    } catch {
      said.textContent = 'うまくいきませんでした。もう一度押してください。';
    }
  };

  /* ---------- pressing ---------- */
  const make = (from: State) => {
    state = from;
    me = -1;
    if (location.hash) history.replaceState(history.state, '', location.pathname);
    show('edit');
  };
  root.addEventListener('click', (event) => {
    const b = (event.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    if (d.ksPage) go(Number(d.ksPage));
    else if (d.ksTurn) go(page + Number(d.ksTurn));
    else if (d.do) press(d.do);
    else if (d.per) {
      const [k, by] = d.per.split('.') as ['mochi' | 'mikan', string];
      per[k] = Math.max(1, Math.min(9, per[k] + Number(by)));
      adult();
      root.querySelector<HTMLElement>(`[data-per="${d.per}"]`)?.focus();
    } else if (d.me) {
      me = Number(d.me);
      for (const n of root.querySelectorAll<HTMLElement>('[data-me]')) n.setAttribute('aria-pressed', String(n === b));
      $('mine').innerHTML = `<h3>${esc(nameOf(state.people[me]!, me))}のしおり</h3><ul>${mineOf(state, me).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
      draw();
    } else if ('ksMake' in d) {
      make(emptyState());
      go(1);
    } else if ('ksCopy' in d) {
      if (saved() && !confirm('このブラウザに前に書いたしおりがあります。こちらに置きかえますか？')) return;
      make(structuredClone(state));
      save();
      go(0);
    } else if ('ksOn' in d) {
      go(page < 7 ? page + 1 : 0);
      root.querySelector('.ks-book')!.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    } else if ('ksSend' in d) void act(send);
    else if ('ksImage' in d) void act(async () => keep(await blobOf(await picture()), 'jikka-shiori.jpg', true));
    else if ('ksPdf' in d) void act(pdf);
    else if ('ksPrint' in d) void act(print);
  }, { signal });
  pane.addEventListener('input', (event) => {
    const f = event.target as HTMLInputElement;
    if (f.dataset.in && f.tagName === 'INPUT') typed(f);
  }, { signal });
  pane.addEventListener('change', (event) => {
    const f = event.target as HTMLSelectElement;
    if (f.dataset.in && f.tagName === 'SELECT') {
      typed(f);
      pane.querySelector<HTMLElement>(`[data-in="${f.dataset.in}"]`)?.focus({ preventScroll: true });
    }
  }, { signal });
  // Swiping sideways turns the page; up and down stays with the browser (touch-action: pan-y).
  let from: { x: number; y: number } | null = null;
  leaf.addEventListener('pointerdown', (e) => (from = { x: e.clientX, y: e.clientY }), { signal });
  leaf.addEventListener('pointerup', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    from = null;
    if (Math.abs(dx) > 40) go(page - Math.sign(dx));
    else if (Math.abs(dx) < 8 && mode !== 'edit') go(e.clientX - leaf.getBoundingClientRect().left < leaf.clientWidth * 0.3 ? page - 1 : page + 1);
  }, { signal });
  leaf.addEventListener('pointercancel', () => (from = null), { signal });

  const open = () => {
    const sent = decode(location.hash.slice(1));
    const mine = saved();
    if (sent) {
      state = sent;
      me = -1;
      show('read');
      go(0);
    } else if (mine) {
      state = mine;
      show('edit');
      go(0);
    } else {
      show('sample');
      go(0);
    }
  };
  window.addEventListener('hashchange', open, { signal });
  open();
}
