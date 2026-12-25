// ぬきっこの進行: だれの番か、何と言うか。ルールと あいての頭の中は duel.js、部屋の絵は view.js。
import { makeBlock, cellOf, count, holeSides, holes, pieces } from './logic.js';
import { STAGES } from './forms.js';
import { deal, lottery, pull, safe, think, backed, mates, turningPoint } from './duel.js';

/** 5×5の小さな絵の、どの2枚の組でも。1かたまりで、影が欠けず、はじめから ぬける木のある組だけ（「t」の組の多くは、どれをぬいても穴だった）。 */
const TINY = ['t', 'jugi', 'kobata', 'koie', 'yane', 'isu5'];
export const SMALL = TINY.flatMap((front) => TINY.filter((side) => side !== front).map((side) => ({ front, side }))).filter((p) => {
  const b = makeBlock(p.front, p.side);
  return !holes(b, b.hull).total && pieces(b, b.hull).length === 1 && safe(b, b.hull).length > 0;
});
export const LADDER = [
  { who: 'ko', name: 'ミオ', turns: 6, small: true, hint: true, hi: 'こわしたほうが、負けだよ', win: 'えー、もう1回！', lose: 'やった。もう1回やろ', slow: 900 },
  { who: 'jii', name: 'じいちゃん', turns: 8, small: true, hi: 'つながりの切れた木も、落ちるよ', win: 'ありゃ。つながっとったか', lose: '年の功だね', slow: 1300 },
  { who: 'daiku', name: '大工さん', turns: 8, small: true, hi: '木のことなら、まかせな', win: 'まいった。いい目をしてる', lose: '木は、よく見てから、ぬくもんだ', slow: 1000 },
  { who: 'bucho', name: '部長', turns: 8, small: true, hi: '……', win: '……（首を、ひっこめた）', lose: '……（うなずいた）', slow: 700 },
];
/** 影だけの4人。30×30。 */
const SHAPES = {
  ko: 'M7 30c0-7 3-10 8-10s8 3 8 10zM15 5a7.6 7.6 0 1 0 .1 0zM5.4 7a3.6 3.6 0 1 0 .1 0zM24.6 7a3.6 3.6 0 1 0 .1 0z',
  jii: 'M4 30c0-7 4-10 10-10s10 3 10 10z|M14 6a7.400 7.400 0 1 0 .1 0z|M5 9.500c0-10 17-10 18 0l3.500 1.500v1.500H5z|M26 17h2v13h-2z',
  daiku: 'M3 30c0-8 5-10 12-10s12 2 12 10zM15 3.500a8 8.600 0 1 0 .1 0zM5.500 8.500h19v3h-19zM23 9l6-3-1 4 1.500 3-6-2z',
  bucho: 'M3.500 22C3.500 12 8 7.500 13.500 7.500S23 12 23.500 20c.5-.2.500-1 .500-2.500 0-3.500 5.500-3.500 5.500.500 0 3.500-2 5.500-5.500 5.500V27h-4.500v-3H9v3H4.500v-3L.500 25z',
};
export const face = (who) => `<svg viewBox="0 0 30 30" aria-hidden="true">${(SHAPES[who] ?? SHAPES.ko).split('|').map((d) => `<path d="${d}"/>`).join('')}</svg>`;

/** room: { $, view, say, play, calm, show(state), after(ms, fn) } */
export function createMatch(room) {
  const { $, view, say, play } = room;
  const m = { on: false, over: false, mine: true, moves: 0, aim: null, solid: null, block: null, open: null, glow: null, dark: 0, foe: null, two: false };
  let luck = lottery(1);
  let round = 0;

  m.start = (foe, known = false) => {
    round++;
    const small = !foe || !!foe.small;
    const pairs = foe?.hint ? STAGES.slice(0, 4) : small ? SMALL : STAGES.slice(4);
    const seed = Math.floor(Math.random() * 1e9);
    luck = lottery(seed);
    m.work = pairs[Math.floor(luck() * pairs.length)];
    m.block = makeBlock(m.work.front, m.work.side);
    Object.assign(m, { on: true, over: false, mine: true, moves: 0, aim: null, open: null, glow: null, dark: 0, foe, two: !foe, hint: !!foe?.hint && !known, lights: foe?.hint ? [4, 4] : [3, 3], mates: null, fall: null, risk: null, gone: null, steps: [], turned: null });
    m.solid = deal(m.block, seed, foe?.turns ?? 8);
    $('pYou').innerHTML = `<b>${m.two ? '先の人' : 'あなた'}</b>`;
    $('pFoe').innerHTML = m.two ? '<b>後の人</b>' : `${face(foe.who)}<b>${foe.name}</b>`;
    show();
    say(m.two ? '1個ずつ、かわりばんこ。先の人から' : `${foe.name}「${foe.hi}」`);
  };
  m.stop = () => {
    round++;
    m.on = false;
    window.FirstHand?.hide();
  };

  /** 木を1つ えらぶ。ぬくのは、ボタンだけ（もう1度押したら ぬけた、では 1手で負ける）。 */
  m.choose = (f) => {
    if (m.over || m.busy || (!m.mine && !m.two)) return;
    window.FirstHand?.hide();
    if (m.aim?.cell === f.i) return say('「これをぬく」で、ぬける');
    m.aim = { cell: f.i, face: f };
    m.backed = null;
    m.mates = null;
    m.risk = null;
    m.gone = null;
    // いっしょに落ちる木は、だれにでも見える。影に穴があくかどうかは、自分で読むか、あかりで調べる
    const { fallen } = pull(m.block, m.solid, f.i);
    m.fall = fallen.length ? new Set(fallen) : null;
    play('pick');
    if (m.hint) light(f.i);
    else if (m.fall) say(`赤い${fallen.length}個も、いっしょに落ちる。影は、だいじょうぶ？`, true);
    else say('線の上に、かわりの木はある？ 前と横、両方いる');
    show();
  };
  /** 同じ影を作る木を光らせて、ぬくとどうなるかを言う。 */
  function light(i) {
    m.backed = backed(m.block, m.solid, i);
    m.mates = new Set(mates(m.block, m.solid, i));
    const k = m.backed;
    const r = k.front && k.side ? pull(m.block, m.solid, i) : null;
    m.risk = r?.open ?? null;
    const word = r?.open ? `赤い${r.fallen.length}個も落ちて、${holeSides(r.open)}の影に穴` : r?.fallen.length ? `赤い${r.fallen.length}個も落ちる。影は、だいじょうぶ` : r ? 'どちらの影にも、かわりの木がある' : `${!k.front && !k.side ? '前も横も' : !k.front ? '前の影は' : '横の影は'}、この木だけ。ぬくと穴`;
    say(word, !r || !!r.open);
  }
  /** あかり: 1回の勝負に3回だけ、えらんだ木を調べられる。 */
  const turnNo = () => (m.mine ? 0 : 1);
  m.lamp = () => {
    if (m.over || m.busy || m.backed) return;
    if (!m.aim) return say('先に、木を1つえらぶ');
    if (!m.lights[turnNo()]) return;
    m.lights[turnNo()]--;
    play('turn');
    light(m.aim.cell);
    show();
  };
  /** 上の段から1段ずつ、すかす。いちばん下まで来たら、もとにもどす */
  const tallest = () => m.solid.reduce((h, on, i) => (on ? Math.max(h, cellOf(m.block, i).z + 1) : h), 0);
  m.peel = () => {
    if (m.over || m.busy) return;
    const now = Math.min(view.cap, tallest());
    view.cap = now <= 1 ? Infinity : now - 1;
    play('turn');
    // 見えなくなった木は、えらんだままにしない
    if (m.aim && cellOf(m.block, m.aim.cell).z >= view.cap) (m.aim = m.fall = m.backed = m.mates = m.risk = null), say('木をえらぶと、前と横に線が出る');
    show();
  };
  m.take = () => {
    if (m.aim && !m.busy && !m.over) go(m.aim.cell);
  };

  function go(i) {
    view.cap = Infinity;
    const before = m.solid;
    if (m.mine) m.steps.push(before);
    const left = safe(m.block, before);
    const r = pull(m.block, before, i);
    m.moves++;
    m.aim = null;
    m.backed = null;
    m.mates = null;
    m.fall = null;
    m.risk = null;
    m.solid = r.solid;
    // 相手がぬいた所は、つぎに木をえらぶまで、ふちを残す
    m.gone = !m.two && !m.mine && m.foe.who !== 'bucho' ? new Set([i, ...r.fallen]) : null;
    view.burst(i, false);
    if (r.fallen.length) {
      view.drop(r.fallen);
      room.after(420, () => play('thud', r.fallen.length));
    }
    play('chip');
    if (r.open) return end(i, r, left);
    m.mine = !m.mine;
    show();
    const fell = r.fallen.length ? `つながった${r.fallen.length}個も落ちた。` : '';
    if (m.two) return say(`${fell}${m.mine ? '先の人' : '後の人'}の番`);
    if (m.mine) {
      const my = round;
      // 答えが出るのは、はじめての勝負の、はじめの番だけ
      const alone = m.hint;
      m.hint = false;
      if (alone) {
        show();
        room.after(1200, () => my === round && room.lookBack());
        return say(`つぎは、○×なし。まよったら、あかり（${m.lights[0]}回）`);
      }
      if (m.foe.who !== 'bucho') room.after(1200, () => my === round && room.lookBack());
      return say(`${m.foe.name}がぬいた。${fell}あなたの番`);
    }
    say(`${fell}${m.foe.name}がえらんでいる`);
    reply();
  }

  function reply() {
    const my = round;
    const then = (ms, fn) => room.after(ms, () => my === round && fn());
    m.busy = true;
    show();
    then(r0(), () => {
      const i = think(m.block, m.solid, m.foe.who, luck, m.moves < 2);
      if (m.foe.who === 'bucho') {
        // 部長は、だれも見ていないときにしか 動かない
        m.dark = 1;
        play('turn');
        show();
        then(room.calm() ? 300 : 620, () => {
          m.busy = false;
          const was = count(m.solid);
          go(i);
          view.chips = [];
          view.falling = [];
          m.dark = 0;
          if (!m.over) say(`あかりが消えたあいだに、${was - count(m.solid)}個なくなった`);
          show();
        });
        return;
      }
      room.lookAt(i, m.solid);
      m.aim = { cell: i };
      show();
      then(m.foe.slow, () => {
        m.busy = false;
        go(i);
      });
    });
  }
  const r0 = () => 450 + luck() * 500;

  function end(i, r, left) {
    m.over = true;
    m.open = r.open;
    m.busy = false;
    const where = `${holeSides(r.open)}の影`;
    const byMe = m.mine;
    // まだ ぬける木があったなら、それを光らせる
    const ways = left.filter((k) => r.solid[k]);
    m.glow = ways.length ? new Set(ways) : null;
    m.won = !byMe;
    const who = m.two ? (byMe ? '先の人' : '後の人') : byMe ? 'あなた' : m.foe.name;
    const why = r.fallen.length ? `ぬいた1個につながっていた${r.fallen.length}個が、いっしょに落ちた。` : 'かわりの木が、なかった。';
    m.why = `${who}がぬいて、${where}に穴があいた。${why}${ways.length ? `\nぬける木は、まだ${ways.length}個あった（黄色）。` : '\nもう、どれをぬいても穴だった。'}`;
    m.who = who;
    m.turned = byMe && !m.two && !ways.length ? turningPoint(m.block, m.steps) : null;
    if (m.turned?.ago) m.why += `\n${m.turned.ago}つ前の番に、勝てる手があった。`;
    else m.turned = null;
    play('hole');
    show();
    say(`${where}に穴！`, true);
    const my = round;
    room.after(r.fallen.length ? 1500 : 1100, () => my === round && room.over(m));
  }
  /** はじめの一手だけ、先をゆずれる。 */
  m.after = () => {
    if (m.moves || m.busy || m.two) return;
    window.FirstHand?.hide();
    m.mine = false;
    say(`${m.foe.name}がえらんでいる`);
    reply();
  };
  function show() {
    const mine = m.mine;
    $('pYou').classList.toggle('on', mine && !m.over);
    $('pFoe').classList.toggle('on', !mine && !m.over);
    $('pull').disabled = !m.aim || m.busy || m.over;
    $('yield').hidden = m.moves > 0 || m.two || m.busy;
    $('peel').disabled = m.busy || m.over;
    $('peel').textContent = Math.min(view.cap, tallest()) <= 1 ? '全部の段を見る' : view.cap < Infinity ? 'もう1段すかす' : '上の段をすかす';
    $('lamp').hidden = m.hint;
    $('lamp').disabled = m.busy || m.over || !m.lights[turnNo()] || !!m.backed;
    $('lampLeft').textContent = m.lights[turnNo()];
    $('left').textContent = count(m.solid);
    room.show(m);
  }
  m.safeAt = (i) => safe(m.block, m.solid).includes(i) && !pull(m.block, m.solid, i).fallen.length;
  return m;
}
