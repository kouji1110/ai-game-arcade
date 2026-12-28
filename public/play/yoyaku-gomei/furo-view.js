/* ひと風呂の画面。全員のせりふが1つの画面にならび、せりふを押してえらぶ */
import { BATHS } from './furo.js';
import { answers, clash } from './furo-logic.js';
import { okamiChip } from './draw.js';

const NAMES = ['あなた', 'ゲン', 'マチ', 'ヒロ', 'フミ', 'ナオ', 'ゴロ'];
const san = (i) => (i ? `${NAMES[i]}さん` : 'あなた');
const RULE = { any: '人は本当のことだけを言います。<b>たぬきはうそも本当も言います。</b>', lie: '人は本当のことだけを言います。<b>たぬきは、うそしか言えません。</b>', drunk: '<b>今夜は人もたぬきも、本当のことしか言えません。</b>' };
/** done: 解いた数、first: 1回で当てた数 */
export function furoNote(rec) {
  const got = BATHS.filter((q) => rec[q.id] > 0);
  return { done: got.length, first: got.filter((q) => rec[q.id] === 1).length, note: got.length ? `${got.length}／${BATHS.length}問` : '1問1分・たぬきを1匹' };
}

export function openFuro(x) {
  const { D, view, read, write, sheet, go, calm } = x;
  /** 行の終わりで「た／ぬき」「う／そ」と割れないように */
  const nb = (t) => t.replace(/たぬき|うそ/g, '<span class="nb">$&</span>');
  const rec = () => read('furo', {});
  const open = (k) => k === 0 || rec()[BATHS[k - 1].id] > 0 || rec()[BATHS[k].id] > 0;
  let k = Math.max(0, BATHS.findIndex((q) => !(rec()[q.id] > 0)));
  if (furoNote(rec()).done === BATHS.length) return list();
  play(k);

  function bar() { return `<header class="bar"><button data-act="quit">やめる</button><b>ひと風呂 ${k + 1}／${BATHS.length}</b><button data-act="list">一覧</button></header>`; }
  function list() {
    const r = rec();
    const n = furoNote(r);
    sheet(`<h2 id="cardTitle">ひと風呂</h2><p>${n.done === BATHS.length ? `ぜんぶ解きました。1回で当てたのは${n.first}問です。` : '湯気のしるしは、1回で当てた問題です。'}</p><div class="baths">${BATHS.map((q, i) => `<button data-q="${i}" ${open(i) ? '' : 'disabled'} class="${r[q.id] > 0 ? 'done' : ''}" aria-label="${i + 1}問め${r[q.id] === 1 ? '、1回で当てた' : r[q.id] > 0 ? '、解いた' : ''}">${r[q.id] === 1 ? '<svg viewBox="0 0 40 22" aria-hidden="true"><path d="M10 20q-6-5 0-10t0-9M20 20q-6-5 0-10t0-9M30 20q-6-5 0-10t0-9"/></svg>' : ''}<b>${i + 1}</b></button>`).join('')}</div>`, [['とじる', view.classList.contains('furo') && view.innerHTML ? null : x.home]], (b) => { if (b.dataset.q) { document.querySelector('#card [data-b]').click(); play(Number(b.dataset.q)); } });
  }
  function play(at, picked = [], miss = null, tries = 0) {
    k = at;
    const q = BATHS[k];
    const chosen = new Set(picked);
    const need = q.n || 0;
    const row = (i) => {
      const s = q.says.find(([w]) => w === i);
      return `<button class="say ${miss && miss.s === i ? 'odd' : ''}" data-act="pick" data-i="${i}" aria-pressed="${chosen.has(i)}">${D.chip(i)}<span><b>${i ? NAMES[i] : '幹事（あなた）'}</b>${s ? `「${nb(s[1])}」` : '<i>だまって聞いています。</i>'}</span></button>`;
    };
    // うえは人が話した順。あなたは、いつもいちばん下
    const order = [...q.says.map(([w]) => w), ...q.who.filter((w) => !q.says.some(([s]) => s === w))];
    const ask = need ? `たぬきを${need}匹えらぶ` : 'たぬきをぜんぶえらぶ';
    x.paint(`${bar()}<div class="host">${okamiChip()}<p>「${nb(q.host)}」</p></div>${miss ? `<p class="miss" role="status">${nb(miss.text)}</p>` : `<p class="rule">${nb(RULE[q.way])}</p>`}<div class="table n${order.length}">${order.map(row).join('')}</div><div class="foot">${go('ok', ask, '', 'disabled')}</div>`, {
      list,
      pick(b) {
        const i = Number(b.dataset.i);
        if (chosen.has(i)) chosen.delete(i);
        else { if (need && chosen.size >= need) chosen.delete([...chosen][0]); chosen.add(i); }
        x.sounds.tap();
        sync();
      },
      ok() { bathe(q, [...chosen].toSorted((a, b) => a - b), tries + 1); },
    });
    const sync = () => {
      for (const o of view.querySelectorAll('.say')) o.setAttribute('aria-pressed', String(chosen.has(Number(o.dataset.i))));
      const ready = need ? chosen.size === need : chosen.size > 0;
      const b = view.querySelector('.foot .go');
      b.disabled = !ready;
      b.textContent = ready ? `${chosen.size > 1 ? `${chosen.size}人` : san([...chosen][0])}をお風呂に入れる` : ask;
    };
    if (chosen.size) sync();
  }
  /** えらんだ組では合わないわけ。だれの話が、なぜおかしいか */
  function whyNot(q, foes) {
    const c = clash(q, foes);
    const who = foes.map(san).join('と');
    const text = c.foe
      ? `${who}がたぬきだとすると、${san(c.s)}の話は${q.way === 'lie' ? '本当になります。うそしか言えないたぬきなのに' : 'うそになります。うそのつけないたぬきなのに'}。`
      : `${who}がたぬきだとすると、人の${san(c.s)}がうそをついたことになります。`;
    return { s: c.s, text };
  }
  function bathe(q, foes, tries) {
    const right = String(answers(q)[0]) === String(foes);
    const first = right ? foes[0] : foes.find((i) => !answers(q)[0].includes(i)) ?? foes[0];
    const shown = right ? q.bye[0] : first;
    x.paint(`${bar()}<div class="stage">${D.bath(shown, right)}</div><div class="words"><h2>${right && foes.length > 1 ? `${foes.length}人` : san(shown)}がお湯に入りました。</h2></div><div class="foot"></div>`, { list }, k > 3 ? 'wet quick' : 'wet');
    x.sounds.splash();
    x.later(calm ? 300 : k > 3 ? 1000 : 2300, () => {
      if (!right) {
        const m = whyNot(q, foes);
        view.querySelector('.words').innerHTML = `<h2 role="status">${q.n === 1 ? 'しっぽは、うきません。' : 'しっぽがそろいません。'}</h2><p>${nb(m.text)}</p>`;
        return foot(go('ok', '考えなおす'), () => play(k, [], m, tries));
      }
      x.sounds.pon();
      const r = rec();
      const old = r[q.id];
      if (!(old > 0)) write('furo', { ...r, [q.id]: tries });
      const done = furoNote(rec()).done;
      const end = done === BATHS.length && !(old > 0);
      const [w, word] = q.bye;
      view.querySelector('.words').innerHTML = `<h2 role="status">${foes.length > 1 ? `しっぽが${foes.length}本うきました。` : w ? 'しっぽがうきました。' : 'あなたのしっぽが、<br />うきました。'}</h2>${foes.length > 1 ? `<p>${foes.map(san).join('と')}が、たぬきでした。</p>` : ''}<p class="line">${w ? `${NAMES[w]}「${word}」` : word}</p><p class="mind">${nb(q.why)}</p>${end ? `<p>${BATHS.length}問のうち、1回で当てたのは${furoNote(rec()).first}問でした。</p>` : ''}`;
      const last = k === BATHS.length - 1;
      foot((k === 2 || k === BATHS.length - 1 ? go('feast', '7人の宴会へ', 'dim') : '') + go('ok', last ? '一覧へ' : 'つぎへ'), () => (last ? list() : play(k + 1)));
    });
    function foot(html, ok) {
      const f = view.querySelector('.foot');
      f.innerHTML = html;
      x.on({ list, ok, feast: x.banquet });
      f.querySelector('.go:last-child').focus({ preventScroll: true });
    }
  }
}
