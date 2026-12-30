/*
 * 夜の美術館のしくみ。画面なし。
 * 部屋の物に1回さわる（act）と、つぎつぎに何かが起きる。起きたことは1つずつ {id, s: そのときの部屋} で返る。
 * id は貼り紙の番号でもある: 起きたことが貼り紙で禁止されていれば、その貼り紙はやぶれる。
 */

/** 起きること → 貼り紙の文。ならびは館長の貼り紙帳の順。note は帳面にのる、館長のひとこと */
export const SIGNS = {
  press: { text: 'このボタンを押さないでください', note: '押すと、館内にベルが鳴る。' },
  wake: { text: 'ねこを起こさないでください', note: '大きな音がすると、起きる。' },
  tilt: { text: '絵をかたむけないでください', note: 'さわると、かたむく。' },
  drop: { text: '絵を落とさないでください', note: '2回さわるか、風がふくと落ちる。' },
  smash: { text: 'ツボを割らないでください', note: 'おどろいたねこが、とびのる。' },
  open: { text: '窓を開けないでください', note: '強い風が入る。' },
  cards: { text: 'トランプの塔をくずさないでください', note: '3日かかった。' },
  pet: { text: 'ねこをなでないでください', note: 'なでると、静かに起きる。' },
  invase: { text: 'ねこをツボに入れないでください', note: '静かに起きたねこは、せまい所へ行く。' },
  blow: { text: 'ろうそくを消さないでください', note: '暗くなると、よくないことが起きる。' },
  leave: { text: '絵の人を、外に出さないでください', note: '暗いと、出てくる。' },
  pressby: { text: '絵の人に、ボタンを押させないでください', note: 'ずっと、あれを見ていたらしい。' },
  petby: { text: '絵の人に、ねこをなでさせないでください', note: '200年、がまんしていたらしい。' },
  balloon: { text: 'ふうせんをはなさないでください', note: '天井のスプリンクラーに当たる。' },
  rain: { text: '部屋の中に、雨を降らせないでください', note: '火事ではない。' },
  wetcat: { text: 'ねこをぬらさないでください', note: 'ツボの中にいれば、ぬれない。' },
  melt: { text: '絵の人をぬらさないでください', note: '水彩なので、とける。' },
  catvase: { text: 'ねこの入ったツボを割らないでください', note: 'ねこは無事。機嫌は無事ではない。' },
};
export const IDS = Object.keys(SIGNS);

/** 部屋。items にある物だけが置いてある */
export function room(items) {
  const has = (k) => items.includes(k);
  return {
    button: has('button') ? 'ok' : '',
    cat: has('cat') ? 'sleep' : '', // sleep 寝ている・up 起きて床・vase ツボの中・stand こわれたツボの台の上
    vase: has('vase') ? 'ok' : '',
    pic: has('pic') ? 'ok' : '', // ok・tilt・down
    man: has('pic') ? 'in' : '', // 絵の人: in・out・melt
    win: has('win') ? 'shut' : '',
    fire: has('fire') ? 'on' : '',
    cards: has('cards') ? 'ok' : '',
    ball: has('ball') ? 'tied' : '',
    wet: '',
    catwet: '',
  };
}

export function act(before, item) {
  const s = { ...before };
  const log = [];
  const say = (id) => log.push({ id, s: { ...s } });
  /** 大きな音 */
  function noise() {
    if (s.cat === 'vase') return;
    if (s.cat === 'sleep') {
      s.cat = 'up';
      say('wake');
    }
    if (s.cat && s.vase === 'ok') {
      s.cat = 'stand';
      smash();
    }
  }
  function smash() {
    const inside = s.cat === 'vase';
    s.vase = 'broken';
    if (inside) s.cat = 'stand';
    say('smash');
    if (inside) say('catvase');
    else noise();
  }
  function press(by) {
    if (by) say('pressby');
    say('press');
    // ツボの中では、ベルがひびく
    if (s.cat === 'vase') smash();
    else noise();
  }
  /** 静かに起きたねこは、ツボに入る */
  function stroke() {
    s.cat = 'up';
    say('wake');
    if (s.vase === 'ok') {
      s.cat = 'vase';
      say('invase');
    }
  }
  function drop() {
    s.pic = 'down';
    say('drop');
    noise();
  }
  function dark() {
    s.fire = 'off';
    say('blow');
    if (s.man !== 'in') return;
    s.man = 'out';
    say('leave');
    if (s.wet) return melt();
    if (s.button) press(true);
    else if (s.cat === 'sleep') {
      say('petby');
      stroke();
    }
  }
  function melt() {
    s.man = 'melt';
    say('melt');
  }
  switch (item) {
    case 'button':
      if (s.button) press(false);
      break;
    case 'cat':
      if (s.cat === 'sleep') {
        say('pet');
        stroke();
      } else if (s.cat === 'vase' || s.cat === 'stand') s.cat = 'up';
      break;
    case 'vase':
      if (s.vase === 'ok') smash();
      break;
    case 'pic':
      if (s.pic === 'ok') {
        s.pic = 'tilt';
        say('tilt');
      } else if (s.pic === 'tilt') drop();
      break;
    case 'win':
      if (s.win === 'open') s.win = 'shut';
      else if (s.win) {
        s.win = 'open';
        say('open');
        if (s.cards === 'ok') {
          s.cards = 'down';
          say('cards');
        }
        if (s.pic && s.pic !== 'down') drop();
        if (s.fire === 'on') dark();
      }
      break;
    case 'fire':
      if (s.fire === 'on') dark();
      else if (s.fire && !s.wet) {
        s.fire = 'on';
        if (s.man === 'out') s.man = 'in';
      }
      break;
    case 'cards':
      if (s.cards === 'ok') {
        s.cards = 'down';
        say('cards');
      }
      break;
    case 'man':
      if (s.man === 'out') s.man = 'in';
      break;
    case 'ball':
      if (s.ball === 'tied') {
        s.ball = 'gone';
        say('balloon');
        s.wet = 'wet';
        say('rain');
        if (s.cards === 'ok') {
          s.cards = 'down';
          say('cards');
        }
        if (s.cat && s.cat !== 'vase') {
          const slept = s.cat === 'sleep';
          s.catwet = 'wet';
          s.cat = slept ? 'up' : s.cat;
          say('wetcat');
          if (slept) say('wake');
        }
        if (s.man === 'out') melt();
        if (s.fire === 'on') dark();
      }
      break;
    default:
  }
  return { s, log };
}

/** さわれる物 */
export const THINGS = ['button', 'cat', 'vase', 'pic', 'win', 'fire', 'cards', 'ball', 'man'];
const present = (s, k) => (k === 'man' ? s.man === 'out' : !!s[k]);
/** まだの貼り紙を全部やぶる、いちばん少ないさわりかた。できなければ null。roped は、ロープがあってさわれない物 */
export function best(s0, left, limit = 6, roped = []) {
  if (!left.length) return [];
  const key = (s, l) => `${Object.values(s).join()}|${l.join()}`;
  let now = [{ s: s0, left, way: [] }];
  const seen = new Set([key(s0, left)]);
  for (let n = 0; n < limit; n += 1) {
    const next = [];
    for (const q of now)
      for (const k of THINGS) {
        if (!present(q.s, k) || roped.includes(k)) continue;
        const r = act(q.s, k);
        const rest = q.left.filter((id) => !r.log.some((e) => e.id === id));
        const way = [...q.way, k];
        if (!rest.length) return way;
        const name = key(r.s, rest);
        if (seen.has(name)) continue;
        seen.add(name);
        next.push({ s: r.s, left: rest, way });
      }
    now = next;
  }
  return null;
}
