/*
 * はじめての人への1行と、指。きまりは先に読ませず、さいしょの1通を返しながら、要るときに1つずつ言う。
 * o: todo まだ言っていないこと、save(todo)、NEXT・START 予測変換の辞書、leaks 前の持ち主の言葉、
 *    view() いまの { on 打てるか, round, R, words, page ほかの候補もひらいているか, list 候補 }、say(文) 読み上げ
 */
function firstReply(o) {
  const chat = document.getElementById('chat');
  const lead = document.getElementById('lead');
  const hand = document.getElementById('yubi');
  let todo = o.todo.slice();
  let idle = 0;
  let last = '';
  const left = (k) => todo.includes(k);
  function done(k) {
    if (!left(k)) return;
    todo = todo.filter((x) => x !== k);
    o.save(todo);
  }
  const fits = (R, t) => R.req.every((g) => g.some((s) => t.includes(s))) && !R.contra.some((s) => t.includes(s));
  const leaky = (R, t) => o.leaks.some((k) => t.includes(k) && !(R.ok || []).includes(k));

  /** いまの文から、伝わる文までの、いちばん短い続き（前の持ち主の言葉は通らない） */
  function way(R, words) {
    const head = words.join('');
    let edge = [{ t: head, path: [] }];
    for (let n = 0; n < 5; n++) {
      const grown = [];
      for (const e of edge) {
        const prev = e.path[e.path.length - 1] || words[words.length - 1];
        for (const w of (prev && o.NEXT[prev]) || o.START) {
          const t = e.t + w;
          if (leaky(R, t.slice(head.length))) continue;
          const path = e.path.concat(w);
          if (fits(R, t)) return path;
          grown.push({ t, path });
        }
      }
      edge = grown;
    }
    return [];
  }

  /** いま言うこと { msg, sr, at 指す物 }。なければ null */
  function line(v, waited) {
    if (!v.on || !v.R.req) return null;
    const t = v.words.join('');
    const first = left('word');
    if (left('del') && v.words.length && leaky(v.R, t)) return { k: 'del', msg: '前の持ち主の言葉は、消せる', sr: '前の持ち主の言葉が入りました。「1つ消す」ボタンで消せます。', at: '#del' };
    if (first && v.words.length && fits(v.R, t)) return { msg: 'これで伝わる', sr: 'これで伝わります。送信ボタンで送ります。', at: '#send' };
    const next = way(v.R, v.words)[0];
    const here = (v.page ? v.list : v.list.slice(0, 3)).indexOf(next);
    if (left('more') && next && here < 0 && (!v.words.length || waited)) return { k: 'more', msg: 'ほかの言葉は、ここ', sr: '「ほかの候補を見る」ボタンで、続きの候補が出ます。', at: '#more' };
    if (!first) return null;
    const chip = here < 0 ? '' : '.chip[data-i="' + here + '"]';
    if (!v.words.length) return { msg: '上の言葉をおすと、入る', sr: '候補を選ぶと、言葉が入ります。番号のキーでも選べます。まずは、' + (here + 1) + '番の「' + next + '」。', at: chip };
    if (waited && chip) return { msg: 'つぎは「' + next + '」', sr: 'つぎは、' + (here + 1) + '番の「' + next + '」。', at: chip };
    return { msg: 'つづきは、前の持ち主のくせ', sr: '続きの候補は、前の持ち主がよく打っていた言葉です。', at: '' };
  }

  function show(waited) {
    const l = todo.length ? line(o.view(), waited) : null;
    lead.hidden = !l || !!o.view().page; // ひらいた候補の上には、重ねない
    hand.toggleAttribute('hidden', !l || !l.at);
    chat.classList.toggle('teach', !!l);
    if (!l) return void (last = '');
    lead.textContent = l.msg;
    if (l.at) {
      const b = document.querySelector(l.at);
      let [x, y] = [0, 0];
      for (let e = b; e && e !== chat; e = e.offsetParent) [x, y] = [x + e.offsetLeft, y + e.offsetTop];
      hand.style.left = x + b.offsetWidth * (l.at[0] === '.' ? 0.62 : 0.5) - 12 + 'px';
      hand.style.top = y + b.offsetHeight * 0.52 + 'px';
    }
    if (l.msg !== last) o.say(l.sr);
    last = l.msg;
    // キーボードで打っている人は、そのまま Enter で送れるように
    const bar = document.getElementById('bar');
    if (l.at === '#send' && bar.contains(document.activeElement)) document.querySelector(l.at).focus({ preventScroll: true });
  }

  return {
    left,
    done,
    /** さいしょに焦点を置くボタン。教えていなければ null */
    target() {
      const l = todo.length ? line(o.view(), false) : null;
      return l && l.at ? document.querySelector(l.at) : null;
    },
    begin: () => todo.length && o.save(todo),
    /** 画面を書きかえるたびに呼ぶ。手が止まっていたら、4秒後に、つぎの言葉を指す */
    update() {
      clearTimeout(idle);
      show(false);
      if (todo.length) idle = setTimeout(() => show(true), 4000);
    },
    more: () => done('more'),
    del: () => done('del'),
    sent() {
      done('word');
      show(false);
    },
  };
}
