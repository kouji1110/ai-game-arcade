/*
 * 重箱づめ: 列がそろったときに、どの札が何でそろったのかを、札の上で見せる。
 * それと、はじめての人の手びき（さいごの3枚だけを詰める小さな1回）。
 * index.html の変数（board・curCard・t・ctx など）をそのまま使う。
 */
'use strict';

/** 役に数えた札。cells は光らせる順、by は 'n'（数）・'s'（色）・'ns'（両方）、why はひとこと。 */
function jubakoCounted(cards, res, num, suits) {
  const all = [0, 1, 2, 3];
  const n = (i) => cards[i].n;
  const byNum = all.slice().sort((a, b) => n(a) - n(b));
  const same = byNum.filter((i) => cards.filter((c) => c.n === n(i)).length > 1);
  const run = byNum.map((i) => num[n(i)]).join('');
  const suit = suits[cards[0].s].kanji;
  switch (res.name) {
    case '同じ色':
      return { cells: all, by: 's', why: `${suit}が4枚` };
    case '彩りの順':
      return { cells: byNum, by: 'ns', why: `${suit}で${run}` };
    case '順':
      return { cells: byNum, by: 'n', why: run };
    case 'そろわず':
      return { cells: [], by: 's', why: '' };
    case '二つぞろい×2':
      return { cells: same, by: 'n', why: `${num[n(same[0])]}と${num[n(same[2])]}が2枚ずつ` };
    default:
      return { cells: same, by: 'n', why: `${num[n(same[0])]}が${same.length}枚` };
  }
}
/** 列の上に出す札の文。はじめて見る役のときだけ使う。 */
function jubakoSay(cards, res, num, suits) {
  const { why } = jubakoCounted(cards, res, num, suits);
  const out = [];
  if (res.pts) out.push(`${why}＝${res.name} ${res.pts}点`);
  if (res.bonus) out.push('4枚とも色ちがいで +10点');
  return out.length ? out : ['そろわず 0点'];
}

// ---------- 覚えておくこと（はじめての人だけ） ----------
const jubakoLearn = {
  key: 'jubako-zume:learn',
  left: null,
  read() {
    if (!this.left) this.left = (lsGet(this.key) || '').split(',').filter(Boolean);
    return this.left;
  },
  start() {
    this.left = ['plate', '四色', ...HANDS.map((h) => h.name)];
    lsSet(this.key, this.left.join(','));
  },
  has(what) {
    return this.read().includes(what);
  },
  done(what) {
    if (!this.has(what)) return;
    this.left = this.left.filter((x) => x !== what);
    lsSet(this.key, this.left.join(','));
  },
};

// ---------- さいごの3枚だけの1回 ----------
const JUBAKO_FIRST = {
  // 右のたて1列の、上の3つだけが空いている。1行目は紅ばかり、2行目は三四六、3行目は五が2枚
  board: [
    [2, 0], [7, 0], [4, 0], null,
    [3, 1], [4, 2], [6, 0], null,
    [5, 0], [8, 1], [5, 2], null,
    [3, 3], [1, 1], [8, 3], [2, 2],
  ],
  deck: [[9, 0], [5, 3], [5, 1]],
};
const jubakoCard = (c) => c && { n: c[0], s: c[1] };
const jubakoLead = { then: null, idle: 0, rest: [], plate: 0, line: -9 };

function startJubakoFirst(then) {
  startGame('first', JUBAKO_FIRST.deck.map(jubakoCard));
  jubakoLead.then = then;
  jubakoLead.idle = t;
  jubakoLead.rest = [];
  board = JUBAKO_FIRST.board.map(jubakoCard);
  placedN = 13;
  cursor = 3;
}
/** 小さな1回で、はじめからうまっている列。点は、さいごにまとめて数える。 */
const jubakoHidden = (li) => mode === 'first' && !lineRes[li] && LINES[li].every((i) => board[i]);

// ---------- 札の上の印と、列の札 ----------
let jubakoRibbons = []; // { text, x, y, t0 }

/** 列 li がそろった。印をつけ、はじめての役なら、わけを列の上に出す。 */
function jubakoLight(li, res) {
  const cards = LINES[li].map((i) => board[i]);
  lineRes[li].counted = jubakoCounted(cards, res, NUM, SUITS);
  const names = [res.pts ? res.name : '', res.bonus ? '四色' : ''].filter(Boolean);
  const fresh = names.filter((x) => jubakoLearn.has(x));
  if (mode !== 'first') fresh.forEach((x) => jubakoLearn.done(x));
  if (mode === 'first' ? jubakoLead.rest.includes(li) : !fresh.length) return;
  const row = li < 4;
  const x = row ? GX + PITCH * 2 : GX + (li - 4) * PITCH + CELL / 2;
  const y = GY + (row ? li : 3) * PITCH + CELL * (row ? 0.78 : 0.3);
  const says = jubakoSay(cards, res, NUM, SUITS);
  lineRes[li].long = true;
  says.forEach((text, k) => jubakoRibbons.push({ text, x, y: y + k * (tall ? 38 : 50), t0: t + k * 0.7, off: t + 2.7 }));
  jubakoTell(says.join('。'));
}
/** 数えた札の、数や色の字を囲む。 */
function drawJubakoMarks() {
  lineRes.forEach((lr, li) => {
    if (!lr || !lr.counted) return;
    const age = t - lr.t0;
    const long = lr.long ? 2.7 : 1.5;
    if (age > long) return;
    const { cells, by } = lr.counted;
    cells.forEach((k, order) => {
      const p = (age - order * (by === 'n' ? 0.13 : 0.06)) / 0.3;
      if (p <= 0) return;
      const cell = LINES[li][k];
      const card = board[cell];
      const { x, y } = cellXY(cell);
      const s = CELL - 4;
      const sc = easeBack(p) * Math.min(1, Math.max(0, (long - age) / 0.2));
      // 数で数えたカードは、数の字を白い板に大きく。色で数えたカードは、色の名を大きく
      ctx.save();
      ctx.translate(x + 2 + s / 2, y + 2 + s / 2);
      ctx.scale(sc, sc);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = tall ? 4 : 5;
      if (by.includes('n')) {
        const b = s * 0.52;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s / 2, -s / 2, b, b);
        kai(NUM[card.n], -s / 2 + b / 2, -s / 2 + b * 0.84, b * 0.92, '#b3151b', 'center');
      } else {
        rr(-s / 2 + 2, -s / 2 + 2, s - 4, s - 4, s * 0.06);
        ctx.stroke();
      }
      if (by.includes('s')) {
        const b = s * 0.42;
        const [cx, cy] = [s / 2 - b / 2 - 2, -s / 2 + b / 2 + 2];
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - b / 2, cy - b / 2, b, b);
        kai(SUITS[card.s].kanji, cx, cy + b * 0.29, b * 0.82, ['#b3151b', '#7a4512', '#140d0c', '#16482b'][card.s], 'center');
      }
      ctx.restore();
    });
  });
}
function jubakoPill(text, x, y, size, back, fore, sc) {
  ctx.font = `800 ${size}px ${SANS}`;
  const w = Math.min(ctx.measureText(text).width + size * 1.5, W - 12);
  const cx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
  ctx.save();
  ctx.translate(cx, y);
  if (sc != null) ctx.scale(sc, sc);
  ctx.fillStyle = back;
  rr(-w / 2, -size, w, size * 2, 4);
  ctx.fill();
  txt(text, 0, size * 0.36, size, fore, 'center', 'bold', w - size);
  ctx.restore();
}
function drawJubakoRibbons() {
  jubakoRibbons = jubakoRibbons.filter((r) => t < r.off);
  for (const r of jubakoRibbons) {
    if (t < r.t0) continue; // 2行めは少しあとから
    const sc = easeBack((t - r.t0) / 0.35) * Math.min(1, (r.off - t) / 0.15);
    jubakoPill(r.text, r.x, r.y, tall ? 18 : 24, C.ink, C.onInk, sc);
  }
}

// ---------- 手びき ----------
const jubakoCalm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function jubakoHand(x, y) {
  const u = jubakoCalm ? 0.5 : (t / 1.15) % 1;
  const down = u > 0.4 && u < 0.72;
  const k = tall ? 1.6 : 2.1;
  ctx.save();
  ctx.translate(x, y + (down ? 0 : 11));
  ctx.scale(k, k);
  ctx.strokeStyle = '#0f1014';
  if (down) {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, 7);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(-3.6, 0, 7.2, 18, 3.6);
  ctx.roundRect(-8.4, 11.5, 16.8, 14.5, 5.4);
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
function jubakoTell(text) {
  const el = document.getElementById('live');
  if (el.textContent !== text) el.textContent = text;
}
/** いまの札を、どの列に置くとよいか（いちばん点の高い空きマス）。 */
function jubakoBest() {
  let best = null;
  board.forEach((c, i) => {
    if (c) return;
    const look = LINES[i >> 2].map((k) => (k === i ? curCard : board[k]));
    const pts = look.every(Boolean) ? evalLine(look).total : 0;
    if (!best || pts > best.pts) best = { cell: i, pts };
  });
  return best.cell;
}
/** 手もとのすぐ上の、1行を出す所。 */
function jubakoBand() {
  if (!tall) return { x: 410, y: 756 };
  const bottom = COL_Y + TAG_H / 2;
  const y = Math.max(bottom + 22, (bottom + TRAY_Y - 4) / 2);
  return { x: W / 2, y: y + 18 < CUR.y ? y : H - 23 }; // すきまのない画面（タブレットなど）では、札の下に
}
function drawJubakoLead() {
  if (showHelp || state !== 'playing' || !curCard || (drag && drag.moved)) return;
  const line = (text) => {
    const { x, y } = jubakoBand();
    jubakoPill(text, x, y, tall ? 18 : 20, C.ink, C.onInk);
    jubakoLead.line = t;
    jubakoTell(text);
  };
  if (mode === 'first') {
    if (pending.length || jubakoRibbons.length) {
      jubakoLead.idle = t;
      return;
    }
    if (pick >= 0) {
      const p = cellXY(pick);
      jubakoHand(p.x + CELL * 0.62, p.y + CELL * 0.5);
      return line('もう一度さわると、置く');
    }
    const first = placedN === 13;
    const wait = t - jubakoLead.idle;
    const kanji = NUM[curCard.n];
    line(first ? (kbActive ? 'Enter で紅の列に置く' : '紅を紅の列に置く') : placedN === 14 ? `${kanji}はどの列に置く？` : `さいごの${kanji}は残りの1か所`);
    if (kbActive) return;
    if (first || wait > 4) {
      const p = cellXY(jubakoBest());
      jubakoHand(p.x + CELL * 0.5, p.y + CELL * 0.4);
    }
    return;
  }
  // 本番の4枚めで1回だけ: 取り皿
  if (placedN >= 3 && !holdCard && !swapped && !pending.length && !jubakoRibbons.length && pick < 0 && jubakoLearn.has('plate')) {
    if (!jubakoLead.plate) jubakoLead.plate = placedN;
    if (placedN > jubakoLead.plate + 1) return jubakoLearn.done('plate');
    jubakoHand(HOLD.cx + HOLD.r * 0.35, HOLD.cy + HOLD.r * 0.1);
    line('いらないカードは取り皿へ');
  }
}
/** 取り皿を初めて使ったとき。 */
function jubakoSwapped() {
  if (!jubakoLearn.has('plate')) return;
  jubakoLearn.done('plate');
  jubakoRibbons.push({ text: '1枚置くまで、1回だけ', ...jubakoBand(), t0: t, off: t + 2.6 });
  jubakoTell('取り皿と入れかえました。1枚置くまでに、1回だけです。');
}

// ---------- 小さな1回の終わり ----------
function drawJubakoTaught() {
  const next = { daily: '今日の重箱', free: 'ふだんの重箱' }[jubakoLead.then];
  const label = next ? `${next}へ` : 'タイトルへ';
  const total = Math.round(scoreShown);
  if (tall) {
    kai(`8つの列で${total}点`, W / 2, TRAY_Y + 42, 28, C.ink, 'center');
    txt('からの箱から始めて、130点ならまずまず', W / 2, TRAY_Y + 70, 16, C.ink, 'center', 'bold');
    btn('firstdone', 40, Math.min(TRAY_Y + 92, H - 78), 340, 60, label, { primary: true, size: 20 });
    return;
  }
  kai(`8つの列で${total}点`, 200, 832, 32, C.ink, 'center');
  txt('からの箱から始めて、130点ならまずまず', 200, 868, 18, C.ink, 'center', 'bold');
  btn('firstdone', 384, 800, 296, 76, label, { primary: true, size: 24 });
}
function jubakoFirstDone() {
  if (!jubakoLead.then) state = 'title';
  else {
    jubakoLearn.start();
    startGame(jubakoLead.then);
  }
}
