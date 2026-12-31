/*
 * 自分の言葉でつっこむ: 話を聞いたあとで思いついた言葉を、舞台で言いなおす。
 * 面白いかどうかは、ゲームは決めない。送った相手が、客席を何人笑わせるかを決めて返す。
 */
import { HALL, NETA, heard, line } from './logic.js';
import { LONGEST, after, answer, backText, clean, dareText, fine, gap, pack, packPair, pairText, unpack, unpackPair, went } from './kotoba.js';
import { sfx } from './sound.js';

export function ownWords({ $, card, close, start, menu, seats, laugh, look, turtle, load, save, getLog }) {
  const all = load('own') ?? {}; // ネタの id → [行, 言葉]
  let tries = 0;
  const act = (k, b, words, more) => start(k, null, { b, words, r: answer(words, k, b), ...more });

  /** rival: 同じ行に友だちが先に言ったこと { words, n }。行は変えられない */
  function write(k, from, rival = null) {
    const neta = NETA[k];
    const whole = !rival && heard(getLog(), neta.id);
    let b = Math.min(Math.max(1, from), neta.beats.length);
    card(`<h2 id="cardTitle" tabindex="-1">自分の言葉でつっこむ</h2><div id="pick"><button class="btn" id="up" aria-label="前の行">‹</button><p id="which" aria-live="polite"></p><button class="btn" id="down" aria-label="次の行">›</button></div><input id="mine" type="text" maxlength="${LONGEST}" autocomplete="off" enterkeyhint="done" aria-label="つっこみの言葉、${LONGEST}字まで" placeholder="いま思いついた言葉（${LONGEST}字まで）" /><p id="no" role="status"></p><div class="row"><button class="btn main" id="try">舞台で言う</button><button class="btn" id="shut">とじる</button></div>`);
    const show = () => {
      $('which').textContent = line(neta, b - 1).text;
      $('up').disabled = b <= 1;
      $('down').disabled = b >= neta.beats.length;
    };
    $('up').hidden = $('down').hidden = !whole;
    $('up').onclick = () => (b -= 1, show());
    $('down').onclick = () => (b += 1, show());
    if (all[neta.id] && !rival) $('mine').value = all[neta.id][1];
    const go = () => {
      const words = clean($('mine').value);
      if (!fine(words)) {
        $('no').textContent = words ? 'この言葉は、舞台で言えません' : 'つっこみの言葉を書いてください';
        $('mine').focus();
        return;
      }
      all[neta.id] = [b, words];
      save('own', all);
      act(k, b, words, { done: () => (rival ? answerBack(k, b, words, rival) : mine(k, b, words)) });
    };
    $('mine').onfocus = () => $('mine').select(); // 言いなおすとき、前の言葉の後ろに続かないように
    $('mine').oninput = () => ($('no').textContent = '');
    $('try').onclick = go;
    $('mine').onkeydown = (e) => e.key === 'Enter' && !e.isComposing && go();
    $('shut').onclick = close;
    show();
  }

  /** 舞台の下半分に、結果のかわりに出す */
  function panel(small, head, words, say, foot) {
    const end = $('end');
    end.innerHTML = `<small></small><p id="word" class="is-own"></p><h2 tabindex="-1">${head}</h2><p id="how" role="status"></p><input id="url" readonly hidden aria-label="送るリンク" />${foot}`;
    end.querySelector('small').textContent = small;
    $('word').textContent = `「${words}」`;
    $('how').textContent = say;
    end.hidden = false;
    seats();
    end.querySelector('h2').focus({ preventScroll: true });
  }
  const foot = (a, c, d) => `<div class="foot"><button class="btn main" id="a">${a}</button><div class="two"><button class="btn" id="c">${c}</button><button class="btn" id="d">${d}</button></div></div>`;

  async function pass(text, code, key = 'jibun-de') {
    const url = `${new URL('../../games/tsukkomi/', location.href).href.replace(/[?#].*$/, '')}#${key}=${code}`;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) {
        await navigator.share({ text, url });
        return true;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('how').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
      return true;
    } catch (err) {
      if (err?.name === 'AbortError') return false;
      $('url').hidden = false;
      $('url').value = url;
      $('url').focus();
      $('url').select();
      $('how').textContent = '下のリンクをコピーして、送ってください。';
      return true;
    }
  }

  /** 自分で言ったあと。客席は、まだ笑わない */
  function mine(k, b, words) {
    panel(`「${NETA[k].title}」${b}行め`, '何人笑った？', words, `${went(words, tries++)}友だちに送ると、何人笑ったかを決めて返してくれます。`, foot('友だちに送る', '言いなおす', 'ほかのネタ'));
    look(HALL);
    turtle(true); // カメだけは、いつも笑う
    $('a').onclick = () => pass(dareText(k, b), pack(k, b, words));
    $('c').onclick = () => write(k, b);
    $('d').onclick = menu;
  }

  /** 2人のつっこみをならべる。カードを押すと、その人数が笑う。n が null の側は、まだ決まっていない */
  function pair(k, head, how, you, friend, buttons) {
    panel(`つっこみくらべ「${NETA[k].title}」`, head, '', how, buttons);
    const box = Object.assign(document.createElement('div'), { id: 'pair' });
    for (const [who, { words, n }] of [['あなた', you], ['友だち', friend]]) {
      const b = document.createElement('button');
      b.innerHTML = '<small></small><b></b><span></span>';
      b.children[0].textContent = who;
      b.children[1].textContent = `「${words}」`;
      b.children[2].textContent = n === null ? 'まだ' : `${n}人`;
      b.disabled = n === null;
      b.onclick = () => {
        laugh(0);
        requestAnimationFrame(() => laugh(n));
        if (n) sfx.claps(n);
        for (const x of box.children) x.setAttribute('aria-pressed', x === b);
      };
      b.setAttribute('aria-pressed', false);
      box.append(b);
    }
    $('word').replaceWith(box);
    look(HALL);
    const top = you.n === null || friend.n === null ? null : you.n >= friend.n ? box.children[0] : box.children[1];
    if (top) {
      laugh(Math.max(you.n, friend.n));
      top.setAttribute('aria-pressed', true);
    }
  }
  /** 人数を決めたあと、同じ行に自分もつっこんだ */
  function answerBack(k, b, words, rival) {
    pair(k, `友だちは${rival.n}人。あなたは？`, '何人笑うかは、友だちが決めます。', { words, n: null }, rival, foot('友だちに送る', '言いなおす', 'ほかのネタ'));
    $('a').onclick = () => pass(pairText(k, b, rival.n), packPair({ k, b, w1: rival.words, n1: rival.n, w2: words }), 'kurabe');
    $('c').onclick = () => write(k, b, rival);
    $('d').onclick = menu;
  }
  /** 返したほうのつっこみに、先に言った人が人数を決めた。got はリンクの中身 */
  function result(got, iWasFirst) {
    const [one, two] = [{ words: got.w1, n: got.n1 }, { words: got.w2, n: got.n2 }];
    const [you, friend] = iWasFirst ? [one, two] : [two, one];
    pair(got.k, gap(you.n, friend.n), 'カードを押すと、その人数が笑います。', you, friend, foot(iWasFirst ? '結果を送る' : 'べつの行で言う', 'はじめから聞く', 'ほかのネタ'));
    $('a').onclick = iWasFirst ? () => pass(pairText(got.k, got.b, got.n1, got.n2), packPair(got), 'kurabe') : () => write(got.k, got.b);
    $('c').onclick = () => start(got.k);
    $('d').onclick = menu;
  }

  /** とどいた側: 押しているあいだ、客席に笑いが広がる。kurabe: 自分のつっこみへの返しだった */
  function judge({ k, b, words }, kurabe = null) {
    let n = 0;
    let hold = 0;
    panel(`友だちのつっこみ「${NETA[k].title}」`, '<em id="many">0</em>人が笑った', words, kurabe ? `あなたの「${kurabe.w1}」は${kurabe.n1}人でした。` : '何人笑うかはあなたが決めます。', foot('押しているあいだ、笑う', '0人にもどす', kurabe ? '決まり' : '返事を送る'));
    look(HALL);
    const put = (v) => {
      n = Math.max(0, Math.min(HALL, v));
      $('many').textContent = n;
      laugh(n);
    };
    const stop = () => {
      if (hold && n) sfx.claps(n);
      clearInterval(hold);
      hold = 0;
    };
    const go = () => {
      if (hold) return;
      put(n + 1);
      hold = setInterval(() => ($('many')?.isConnected ? put(n + 1) : stop()), 75);
    };
    const a = $('a');
    a.classList.add('hold');
    a.onpointerdown = (e) => {
      if (e.button) return;
      a.setPointerCapture?.(e.pointerId);
      go();
    };
    a.onpointerup = a.onpointercancel = a.onlostpointercapture = a.onblur = stop;
    a.oncontextmenu = (e) => e.preventDefault();
    a.onkeydown = (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      go();
    };
    a.onkeyup = stop;
    // 読み上げの道具は、押した合図を click だけで送る
    let touched = 0;
    a.addEventListener('pointerdown', () => (touched = performance.now()));
    a.onclick = (e) => e.detail === 0 && performance.now() - touched > 800 && put(n + 5);
    $('c').onclick = () => put(0);
    $('d').onclick = async () => {
      stop();
      if (kurabe) return result({ ...kurabe, n2: n }, true);
      const how = after(n);
      if (!(await pass(backText(n), pack(k, b, words, n)))) return;
      if (!$('many')) return;
      const url = $('url').hidden ? '' : $('url').value;
      const told = $('how').textContent;
      panel(`友だちのつっこみ「${NETA[k].title}」`, `<em>${n}</em>人が笑った`, words, url || /コピー/.test(told) ? `${how}${told}` : how, foot('わたしならこう言う', 'はじめから聞く', 'ほかのネタ'));
      if (url) Object.assign($('url'), { hidden: false, value: url });
      $('a').onclick = () => write(k, b, { words, n });
      $('c').onclick = () => start(k);
      $('d').onclick = menu;
    };
  }

  /** 送った側: 友だちの決めた人数が笑う */
  function back({ k, b, words, n }) {
    panel(`友だちの客席「${NETA[k].title}」`, `<em>${n}</em>${n === HALL ? '人、全員が笑った' : '人が笑った'}`, words, after(n), foot('べつの言葉で言う', 'はじめから聞く', 'ほかのネタ'));
    laugh(n);
    $('a').onclick = () => write(k, b);
    $('c').onclick = () => start(k);
    $('d').onclick = menu;
  }

  /** とどいたリンク: { title, open } */
  function came() {
    let got = unpack(location.hash);
    let two = unpackPair(location.hash);
    try {
      got ??= unpack(parent.location.hash);
      two ??= unpackPair(parent.location.hash);
    } catch {
      /* よそのページの中 */
    }
    if (two) return { k: two.k, title: two.n2 === null ? '友だちの返しを聞く' : 'つっこみくらべの結果', open: () => act(two.k, two.b, two.w2, { auto: true, n: two.n2, done: () => (two.n2 === null ? judge({ ...two, words: two.w2 }, two) : result(two, false)) }) };
    if (!got) return null;
    const { k, b, words, n } = got;
    return { k, title: n === null ? '友だちのつっこみを聞く' : '友だちの返事を見る', open: () => act(k, b, words, { auto: true, n, done: () => (n === null ? judge(got) : back(got)) }) };
  }
  return { write, came };
}
