/*
 * はじめての夜。決まりは先に読ませず、それが起きたときに、1行ずつ言う。1つにつき1回だけ。
 * o: todo まだ言っていないこと、save(todo)、clock() 秒、G { ING, needsOf, isReady, isPeak, isBroken }
 * 1行は { msg, card | cell | btn | seat | lamp }。どこを指すかも、いっしょに持つ。
 */
function firstNight(o) {
  const { ING, needsOf, isReady, isPeak, isBroken } = o.G;
  const el = document.getElementById('lead');
  let todo = o.todo.slice();
  let queue = [];
  let spoken = '';

  const left = (k) => todo.includes(k);
  function done(k) {
    if (!left(k)) return;
    todo = todo.filter((x) => x !== k);
    o.save(todo);
  }
  function tell(k, line, sec) {
    if (!left(k)) return;
    done(k);
    queue.push({ ...line, sec: sec || 5, t0: 0 });
  }
  const span = (turns) => (turns === 1 ? '30分' : turns % 2 ? (turns - 1) / 2 + '時間半' : turns / 2 + '時間');

  /** さいしょの1品を出すまで。鍋と札を見て、次の一手を決める（言うとおりにしなくても、そこから続く） */
  function serve(S, sel, key, cursor) {
    const seatOf = (k) => S.seats.findIndex((c) => c && !c.regular && needsOf(c).includes(k));
    const cells = S.pot.flatMap((p, i) => (p && !isBroken(p) && seatOf(p.k) >= 0 ? [i] : []));
    const eat = (msg, cell) => ({ msg: msg + (!key ? 'おして、お皿へ' : cursor === cell ? 'Enter で、お皿へ' : '矢印で合わせて、Enter'), cell });
    const wait = (msg) => ({ msg: msg + (key ? '（Space）' : ''), btn: true });
    const best = cells.find((i) => isPeak(S.pot[i]));
    if (best !== undefined) return eat('いちばん！　', best);
    const ready = cells.find((i) => isReady(S.pot[i]));
    if (ready !== undefined) {
      const p = S.pot[ready];
      const more = ING[p.k].peak - p.sim;
      // 待ってもらえるあいだに「いちばん」になるなら、あと少し待つほうをすすめる
      return more > 0 && S.seats[seatOf(p.k)].patience > more ? wait('煮えた。あと' + span(more) + 'で「いちばん」') : eat('煮えた。', ready);
    }
    if (cells.length) return wait('30分すすめると、煮える');
    if (sel >= 0) return { msg: key ? 'Enter で、鍋に入れる' : '鍋の、あいている所へ', cell: [4, 1, 7, 3, 5, 0, 2, 6, 8].find((i) => !S.pot[i]) };
    const card = S.hand.findIndex((k) => seatOf(k) >= 0);
    if (card >= 0) return { msg: '注文は「' + ING[S.hand[card]].name + '」。' + (key ? card + 1 + ' のキーで、えらぶ' : '札をおす'), card, slip: seatOf(S.hand[card]) };
    return wait('30分すすめて、札を待つ');
  }
  /** 1品めのあと: 先に煮ておける、と気づくまで */
  function ahead(S) {
    const free = S.pot.filter((p) => !p).length;
    if (free < 5 || !S.hand.length) return null;
    // 待っているお客の具を先に、その中では、煮えるのに長くかかるものを
    const asked = (k) => (S.seats.some((c) => c && !c.regular && needsOf(c).includes(k)) ? 100 : 0) + ING[k].peak;
    const card = S.hand.reduce((a, k, i) => (asked(k) > asked(S.hand[a]) ? i : a), 0);
    return { msg: ING[S.hand[card]].name + 'は、' + span(ING[S.hand[card]].min) + 'かかる。先に煮ておく', card };
  }

  return {
    /** はじめの客と札。ちくわは30分で煮えて、1時間で「いちばん」になる */
    open(S) {
      queue = [];
      o.save(todo);
      if (!left('serve')) return;
      const c = S.seats.find(Boolean);
      S.seats = [null, Object.assign(c, { order: ['chikuwa'], patience: 5, maxPat: 5 }), null];
      S.hand = ['daikon', 'chikuwa', 'tamago', 'konnyaku'];
    },
    placed() {
      if (!left('serve')) done('more');
    },
    served(peak) {
      done('serve');
      if (peak) tell('peak', { msg: '「いちばん」は、代金が倍' }, 3.5);
    },
    regular(seat) {
      tell('omakase', { msg: '「おまかせ」には、好きな具を2つ', seat }, 8);
    },
    /** 30分たった。ev は endTurn のできごと */
    turned(S, ev) {
      if (queue.length && queue[0].t0) queue.shift();
      if (ev.some((e) => e.t === 'leave' && !e.cust.regular)) tell('lantern', { msg: 'ちょうちんが3つ消えると、店じまい', lamp: S.lanterns }, 7);
      const hurry = S.seats.findIndex((c) => c && !c.regular && c.patience === 1);
      if (hurry >= 0) tell('wait', { msg: '赤い点が消えると、帰ってしまう', seat: hurry }, 7);
      if (left('serve')) return;
      const burnt = S.pot.findIndex(isBroken);
      if (burnt >= 0) tell('broken', { msg: '煮すぎた。おすと、すくえる', cell: burnt });
      const soon = S.pot.findIndex((p) => isReady(p) && p.sim < ING[p.k].peak);
      if (soon >= 0) tell('peak', { msg: '赤い丸が「いちばん」。代金が倍', cell: soon }, 7);
    },
    /** いま言うこと。なければ null */
    now(S, sel, key, cursor) {
      while (queue.length && queue[0].t0 && o.clock() - queue[0].t0 > queue[0].sec) queue.shift();
      if (queue.length) {
        queue[0].t0 = queue[0].t0 || o.clock();
        return queue[0];
      }
      if (left('serve')) return serve(S, sel, key, cursor);
      return left('more') ? ahead(S) : null;
    },
    /** 文を出す。box: { side, x, y, w }（CSS px）。side なら鍋の右、でなければ札のすぐ上 */
    show(line, box) {
      const msg = line ? line.msg : '';
      if (msg !== spoken) {
        spoken = msg;
        // 「いちばん」は、あと30分 が、行の終わりで分かれないように
        el.textContent = msg.replace(/」(?=.)/g, '」\u2060').replace('あと', 'あと\u2060');
      }
      if (!msg) return;
      el.classList.toggle('side', box.side);
      el.style.maxWidth = box.w + 'px';
      const half = el.offsetHeight / 2 + 8;
      el.style.left = box.x + 'px';
      el.style.top = (box.side ? Math.max(half, Math.min(innerHeight - half, box.y)) : box.y) + 'px';
    },
  };
}
