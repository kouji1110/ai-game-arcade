// はなれた人と裁判: 被告人が事件を見て、いいわけを書いて送る → 受けとった人が証拠を見て裁く → 判決がリンクで帰ってくる。
import { CASES, QUESTIONS } from './cases.js';
import { KEY, REMARKS, TURN, excuseIn, fromHash, heard, looked, message, toCode } from './hanareta-code.js';
import { ending, pickCase, shuffle } from './logic.js';

export function hanareta({ show, go, esc, shoji, scene, bearer, seat, judge, svg, picture, gavel, home, start, seen, proofs, slide, open, count }) {
  /** はなれているので、刑は見せてもらう */
  const FILM = '動画で送ってもらいましょう。';
  const KAZU = ['一', '二', '三'];
  let t = null; // { case, no, did, salt, who }
  let words = '';
  /** 裁判官が貼った、とどいたいいわけ。この画面の中だけで、どこにも残さない */
  let plea = '';
  const quote = (name) => (plea ? `<p class="talk plea${plea.length > 90 ? ' long' : ''}"><small>${name}</small>「${esc(plea)}」</p>` : '');
  /** 自分の書いたいいわけは、判決が帰るまで、このブラウザが覚えている */
  const MINE = 'muzai-no-houga:iiwake';
  const nameOf = () => `s${t.no}-${t.salt}`;
  const mine = () => { try { return JSON.parse(localStorage.getItem(MINE)) ?? {}; } catch { return {}; } };
  const remember = (said) => {
    const { [nameOf()]: _, ...others } = mine();
    try { localStorage.setItem(MINE, JSON.stringify(Object.fromEntries([...Object.entries(others), [nameOf(), said]].slice(-8)))); } catch { /* 覚えられなくても送れる */ }
  };
  const link = (code) => new URL('../../games/muzai-no-houga/', location.href).href.replace(/[?#].*$/, '') + KEY + code;
  const setUp = ({ no, did, salt }) => { t = { case: CASES[no], no, did, salt, who: salt % 8, eyes: null, say: 0 }; start(t); };

  /** スマホでは送る画面、パソコンではコピー。どちらもだめなら、文を出して選べるようにする */
  async function send(text, code, done) {
    const url = code ? link(code) : '';
    const all = url ? `${text}\n${url}` : text;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) {
        await navigator.share({ text: all });
        return done?.('送りました');
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(all);
      done?.('コピーしました');
    } catch {
      const box = document.querySelector('#view .hand');
      if (!box) return;
      box.hidden = false;
      box.value = all;
      box.select();
    }
  }
  const HAND = '<textarea class="hand" rows="3" readonly hidden aria-label="コピーして送る文"></textarea>';

  /* ---------- 被告人 ---------- */
  function accused() {
    const { id } = pickCase(CASES.map((c) => c.id), seen());
    words = '';
    plea = '';
    setUp({ no: CASES.findIndex((c) => c.id === id), did: Math.random() < 0.5, salt: Math.floor(Math.random() * 1296) });
    show({
      bar: 'はなれた人と裁判',
      stage: shoji({ extra: svg(seat(t.who), 'sitting') }),
      words: '<h2>被告人はあなた</h2><p>自分がやったのかをこっそり見て、<b class="nb">いいわけ</b>を書いて送ります。受けとった人が有罪か無罪かを決めます。</p>',
      foot: go('look', '事件を見る'),
      on: { look: secret },
    });
  }
  function secret() {
    const { case: c, did, who } = t;
    seen(c.id);
    show({
      bar: 'あなただけが見る画面',
      stage: picture(c.id, did ? 'guilty' : 'innocent', who, c.say[did ? 0 : 1]),
      words: `<span class="tag">${esc(c.crime)}</span><h2>${did ? 'あなたはやった' : 'あなたは、やっていない'}</h2><p>${esc(did ? c.guilty : c.innocent)}</p>${proofs(c)}<p class="do small">${did ? '証拠3つに合う、べつのわけを作ってください。<b>はずかしい話ほど信じてもらえます。</b>' : 'はずかしくても、ほんとうのことを書いてください。<b>作り話だと思われたら、負けです。</b>'}</p>`,
      foot: go('write', 'いいわけを書く'),
      on: { write },
    });
  }
  function write() {
    const { case: c, did } = t;
    show({
      bar: 'いいわけ',
      words: `<h2>わたしは、やっていません</h2><p class="small">${did ? 'ほんとうは' : 'ほんとうに'}、${esc(did ? c.guilty : c.innocent)}</p>${proofs(c)}<textarea class="iiwake" rows="4" maxlength="200" aria-label="いいわけ" placeholder="あの夜は、">${esc(words)}</textarea><p class="small">書いた言葉は、送るメッセージとこのブラウザにだけ残ります。</p>${HAND}`,
      foot: go('send', '裁判官に送る') + go('back', '事件を見る', 'sub'),
      on: {
        back: secret,
        send: () => {
          const said = words.trim();
          remember(said);
          send(message(c.crime, said), toCode(t), sent);
        },
      },
    });
  }
  document.getElementById('view').addEventListener('input', (e) => { if (e.target.matches('.iiwake:not(.plea-in)')) words = e.target.value; });
  function sent(how) {
    show({
      bar: '判決を待つ',
      stage: shoji({ extra: svg(seat(t.who), 'sitting') }),
      words: `<h2 role="status">${how}</h2><p>${how === '送りました' ? '' : 'メッセージに貼って、裁いてほしい人に送ってください。'}判決はリンクで帰ってきます。質問がとどいたら、そのまま返事をしてください。</p>`,
      foot: go('back', 'また送る', 'sub') + go('end', 'おわる', 'sub'), two: true,
      on: { back: write, end: home },
    });
    t.over = true;
  }

  /* ---------- 裁判官 ---------- */
  function arrived() {
    const { case: c } = t;
    t.eyes = [];
    seen(c.id);
    show({
      bar: 'とどいた裁判',
      stage: bearer(c.crime, { seal: '事件' }),
      words: `<h2 class="sr">${esc(c.crime)}</h2><span class="tag">裁判官はあなた</span><p>${esc(c.what)}</p><p class="do">被告人はこれを送ってきた人。</p><button class="ask" data-act="paste">いいわけを貼って、証拠と見くらべる</button>`,
      foot: go('next', '1つ目の証拠'),
      on: { next: () => proof(0), paste },
    });
  }
  /** とどいた文をコピーしてあれば、ひと押しで入る。だめなら、欄に自分で貼ってもらう */
  async function paste() {
    let got = plea;
    try { got = excuseIn(await navigator.clipboard.readText()) || plea; } catch { /* 読ませてもらえない端末 */ }
    show({
      bar: 'とどいた裁判',
      words: `<h2>被告人のいいわけ</h2><p>とどいたメッセージをまるごとコピーして、ここに貼ってください。証拠といっしょに出ます。</p><textarea class="iiwake plea-in" rows="5" maxlength="600" aria-label="とどいたいいわけ">${esc(got)}</textarea><p class="small">貼った言葉は、どこにも送りません。</p>`,
      foot: go('next', '1つ目の証拠') + go('back', 'もどる', 'sub'),
      on: {
        back: arrived,
        next: () => { plea = excuseIn(document.querySelector('#view .plea-in').value); proof(0); },
      },
    });
  }
  /** 証拠の「あなた」は被告人のこと。裁判官が読むと、自分のことに見える（試した人が、そこで止まった） */
  const forJudge = (text) => text.replaceAll('あなた', '被告人');
  function proof(i) {
    const { case: c, who } = t;
    const last = i === 2;
    show({
      bar: 'とどいた裁判',
      stage: last ? shoji({ shadow: scene(c.id, 'shadow', who), label: c.proof[2], fresh: true }) : bearer(forJudge(c.proof[i]).replace(/。$/, ''), { seal: `証拠${KAZU[i]}` }),
      words: `${last ? `<span class="tag">証拠三　障子の影</span><h2>${esc(c.proof[2])}</h2>` : `<h2 class="sr">${esc(forJudge(c.proof[i]))}</h2>`}${quote('被告人のいいわけ')}<p class="do">${plea ? 'この話と' : 'とどいたいいわけと'}合っていますか。</p>`,
      foot: go('odd', 'あやしい', 'sub') + go('ok', '合っている', 'sub'), two: true,
      on: { odd: () => mark(i, true), ok: () => mark(i, false) },
    });
  }
  /** 1つずつの顔も、判決といっしょに帰る */
  function mark(i, odd) {
    t.eyes[i] = odd;
    if (i === 2) decide();
    else proof(i + 1);
  }
  function decide() {
    const { case: c, who } = t;
    const ask = shuffle(QUESTIONS);
    show({
      bar: 'とどいた裁判',
      stage: shoji({ shadow: scene(c.id, 'shadow', who), label: c.proof[2] }),
      words: `<h2>やったのか、<br />やっていないのか</h2>${quote('被告人のいいわけ')}<ul class="eyes">${t.eyes.map((e, i) => `<li class="${e ? 'odd' : ''}">証拠${KAZU[i]}<b>${e ? 'あやしい' : '合っている'}</b></li>`).join('')}</ul><p>あやしければ、決める前に聞いてみる。閉じても同じリンクからまた開けます。</p><button class="ask" data-act="ask">「${ask[0]}」と聞く</button>${HAND}`,
      foot: go('y', '有罪', 'sub') + go('m', '無罪', 'sub'), two: true,
      on: {
        ask: (b) => {
          // 送ったあとにもう一度押すと、つぎの質問が見える
          if (b.dataset.sent) {
            delete b.dataset.sent;
            b.textContent = `「${ask[0]}」と聞く`;
            return;
          }
          const q = ask[0];
          send(`【裁判官から質問】\n${q}`, '', (how) => { ask.push(ask.shift()); b.dataset.sent = '1'; b.textContent = `「${q}」を${how}`; });
        },
        y: () => judged('yuzai'),
        m: () => judged('muzai'),
      },
    });
  }
  function judged(vote) {
    t.vote = vote;
    t.over = true;
    gavel(vote, `被告人は${vote === 'yuzai' ? '有罪' : '無罪'}`, 'あなたが決めました。', 'ほんとうは？ 障子をあける', truth);
  }
  function truth() {
    const { case: c, did, who, vote } = t;
    const e = ending(vote, did, c.sentence);
    count();
    show({
      bar: 'ほんとうのこと',
      stage: shoji({ shadow: scene(c.id, 'shadow', who), inside: scene(c.id, did ? 'guilty' : 'innocent', who), extra: `<div class="bubble">${esc(c.say[did ? 0 : 1])}</div>`, label: did ? c.guilty : c.innocent }),
      words: `<h2>${e.head}</h2><p>${esc(did ? c.guilty : `${c.innocent}${c.really}`)}</p><p class="do"><b>${esc(e.tail)}${vote === 'yuzai' && did ? FILM : ''}</b></p>${quote('被告人はこう言っていた')}<button class="ask" data-act="say">裁判官のひとことを付ける</button>${HAND}`,
      foot: go('send', '判決を送る') + go('me', 'こんどは自分が被告人', 'sub'),
      on: {
        // 押すたびに、つぎのひとこと。さいごまで行くと「なし」にもどる
        say: (b) => {
          const all = REMARKS[`${vote}-${did}`];
          t.say = (t.say + 1) % (all.length + 1);
          b.innerHTML = t.say ? `<small>ひとこと（押すと変わる）</small>「${esc(all[t.say - 1])}」` : '裁判官のひとことを付ける';
        },
        send: () => send(`「${c.crime}」の判決が出ました。被告人は開いてください。`, toCode(t), (how) => { document.querySelector('#view [data-act="send"]').textContent = how === '送りました' ? how : `${how}。送ってください`; }),
        me: accused,
      },
    });
    slide();
    open();
  }

  /* ---------- 帰ってきた判決 ---------- */
  const listen = () => {
    const h = heard(t.vote, t.did, t.case.sentence);
    t.over = true;
    gavel(t.vote, h.head, `${t.eyes ? looked(t.eyes, t.vote) : ''}${h.tail}`, 'こんどは相手を被告人にする', () => send('【裁判】こんどは、あなたが被告人です。自分がやったのかを見て、いいわけを送ってください。', TURN, (how) => { document.querySelector('#view .go').textContent = how; }), `${t.say ? `<p class="talk plea"><small>裁判官のひとこと</small>「${esc(REMARKS[`${t.vote}-${t.did}`][t.say - 1])}」</p>` : ''}${HAND}`);
  };
  /** 判決の前に、裁判官がどんな顔で証拠を見ていたかを、1つずつ */
  function look(i) {
    const odd = t.eyes[i];
    show({
      bar: '帰ってきた判決',
      stage: shoji({ extra: judge(odd ? 'odd' : 'nod') }),
      words: `<span class="tag">証拠${KAZU[i]}</span><h2 role="status">裁判官は、${odd ? '首をかしげた' : 'うなずいた'}</h2><p>${esc(t.case.proof[i])}</p>${quote('あなたのいいわけ')}`,
      foot: go('next', i === 2 ? '判決を聞く' : `${i + 2}つ目の証拠`),
      on: { next: () => (i === 2 ? listen() : look(i + 1)) },
    });
  }
  function verdictCame() {
    plea = mine()[nameOf()] ?? '';
    show({
      bar: '帰ってきた判決',
      stage: shoji({ extra: svg(seat(t.who), 'sitting') }),
      words: `<span class="tag">${esc(t.case.crime)}</span><h2>判決が出ました</h2><p>被告人はこれを開いているあなたです。${t.eyes ? '判決の前に、カメの裁判官があなたの話をどんな顔で聞いていたかを見せます。' : ''}</p>`,
      foot: go('next', t.eyes ? '裁判官の顔を見る' : '判決を聞く'),
      on: { next: () => (t.eyes ? look(0) : listen()) },
    });
  }

  let got = null;
  try { got = fromHash(location.hash, CASES.length) || fromHash(parent.location.hash, CASES.length); } catch { /* 別の所に埋めこまれているとき */ }
  if (got?.turn) accused();
  else if (got) {
    setUp(got);
    t.vote = got.vote;
    t.eyes = got.eyes;
    t.say = got.say;
    (got.vote ? verdictCame : arrived)();
  }
  return { accused };
}
