// 字や絵で作る: the screen. Two letters are cut, what the shadows do not need falls, and the rest is sent without saying the word.
import { blockOf, fromCode, glyph, toCode, twoOf } from './moji.js';
import { count, index } from './logic.js';
import { packPads, rowsOf, unpackPads } from './e.js';

const QUARTER = Math.PI / 2;
const KEY = '#kage-no-ji-wo-yonde-ne=';
const KEY_E = '#kage-no-e-wo-ateteme-ne=';
const WORDS = ['大吉', 'ゆき', '猫犬', '27', '福来', '雪月', '天才', '帰る', '馬羊', 'うそ', '仲間', '最高'];

export function createMoji({ $, view, play, calm, show, go, say, later, draw }) {
  /** pads: the two drawings, when it is not letters. */
  const m = { on: false, word: '', pads: null, few: null, full: null, solid: null, block: null, reading: false, read: false, falling: 0 };
  let round = 0;

  function cut(word) {
    const two = twoOf(word);
    if (!two.length) return false;
    const [a, b] = [glyph(two[0]), glyph(two[1] ?? two[0])];
    if (!a || !b) return false;
    const seed = [...two.join('')].reduce((n, c) => (n * 131 + c.codePointAt(0)) % 1000003, 7);
    Object.assign(m, blockOf(a, b, seed), { word: two.join(''), pads: null });
    return true;
  }
  function cutPads(pads) {
    const [a, b] = pads.map(rowsOf);
    if (!a || !b) return false;
    const seed = [...pads[0], ...pads[1]].reduce((n, v, i) => (v ? (n * 131 + i) % 1000003 : n), 7);
    Object.assign(m, blockOf(a, b, seed), { word: '', pads });
    return true;
  }
  const put = (solid) => {
    m.solid = solid;
    show(m);
  };
  const stop = () => {
    round++;
    m.falling = 0;
  };
  const bare = () => m.solid && count(m.solid) === count(m.few);

  function words() {
    const n = m.solid ? count(m.solid) : 0;
    $('mjMake').hidden = m.reading;
    $('mjRead').hidden = !m.reading;
    if (m.reading) {
      $('mjWord').textContent = m.pads ? (m.read ? '影が、そろいました' : '壁の影は、何の絵？') : m.read ? `「${m.word}」` : '壁の影は、何と読む？';
      $('mjReply').textContent = m.pads ? '絵で返事をする' : '2文字で返事を作る';
      $('mjHint').hidden = m.read;
      $('mjReply').hidden = !m.read;
      return;
    }
    for (const id of ['mjText', 'mjOther', 'mjPen']) $(id).hidden = !!m.pads;
    for (const id of ['mjAgain', 'mjLetters']) $(id).hidden = !m.pads;
    $('mjCount').textContent = `${n}個`;
    $('mjDrop').textContent = bare() ? '木をもどす' : 'いらない木を落とす';
    $('mjDrop').disabled = !!m.falling;
  }

  /** まず、ななめから。それから、字が読める向きへ回る。 */
  function present() {
    view.setBlock(m.block);
    view.pitch = 0.5;
    view.yaw = calm() ? 0 : -1.1;
    return 0;
  }
  function make(word, quiet = false) {
    stop();
    if (!cut(word)) return say('字を2つ入れてください', true);
    put(m.full);
    show(m, present());
    if (!quiet) play('turn');
    say('');
    words();
  }
  /** いらない木は、上の段から順に落ちる。影は、そのまま。 */
  function drop() {
    if (m.falling) return;
    if (bare()) {
      put(m.full);
      play('undo');
      say('');
      return words();
    }
    const mine = ++round;
    const { w, d, h } = m.block;
    const before = count(m.full);
    const layer = (z) => {
      if (mine !== round || !m.on) return;
      const next = new Uint8Array(m.solid);
      const gone = [];
      for (let y = 0; y < d; y++)
        for (let x = 0; x < w; x++) {
          const i = index(m.block, x, y, z);
          if (next[i] && !m.few[i]) {
            next[i] = 0;
            gone.push(i);
          }
        }
      if (gone.length && !calm()) view.drop(gone.filter((_, k) => k % Math.ceil(gone.length / 36) === 0));
      if (gone.length && z % 3 === 0) play('thud', 3);
      put(next);
      m.falling = z;
      $('mjCount').textContent = `${count(next)}個`;
      if (z > 0) return later(() => layer(z - 1), calm() ? 0 : 95);
      m.falling = 0;
      play('done');
      say(`${before}個が${count(next)}個に。影は、変わりません`);
      words();
    };
    m.falling = h;
    words();
    layer(h - 1);
  }

  const link = () => `${new URL('../../games/mae-neko-yoko-sakana/', location.href).href.replace(/[?#].*$/, '')}${m.pads ? KEY_E + packPads(...m.pads) : KEY + toCode(m.word)}`;
  async function send() {
    const text = `ばらばらの木を送ります。回すと、壁の影が${m.pads ? '絵' : '字'}になります。`;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url: link() }));
      await navigator.clipboard.writeText(`${text}\n${link()}`);
      say('リンクをコピーしました。相手には、答えは出ません');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      $('mjUrl').hidden = false;
      $('mjUrl').value = link();
      $('mjUrl').select();
      say('下のリンクをコピーして送ってください');
    }
  }

  m.open = (word = '') => {
    m.on = true;
    m.reading = m.read = false;
    $('name').textContent = '字で作る';
    const first = word || WORDS[0];
    $('mjText').value = word ? twoOf(word).join('') : '';
    go('moji');
    make(first, true);
    say(word ? '' : `好きな2文字を入れると、影が変わります`);
  };
  /** かいた2枚の絵で。 */
  m.openPads = (pads, name = '絵で作る') => {
    stop();
    if (!cutPads(pads)) return false;
    m.on = true;
    m.reading = m.read = false;
    $('mjUrl').hidden = true;
    $('name').textContent = name;
    go('moji');
    put(m.full);
    show(m, present());
    play('turn');
    say('');
    words();
    return true;
  };
  /** だれかから とどいた木。word は、読めるまで言わない。 */
  m.receive = (sent) => {
    m.on = true;
    m.reading = true;
    m.read = false;
    if (!(sent.pads ? cutPads(sent.pads) : cut(sent.word))) return m.open();
    $('name').textContent = 'とどいた木';
    go('moji');
    put(m.few);
    present();
    // どの字も読めない向きから。どちらへ回しても、読めるまでに裏返しの字を1回は通る
    view.yaw = 2.4;
    show(m, view.yaw);
    say('木をなぞって回してください');
    words();
  };
  /** 台が止まったときに呼ぶ。字は4つの向きで出るが、順番どおりで裏返しでないのは1つだけ。 */
  m.settled = (yaw) => {
    if (!m.on || !m.reading || m.read) return;
    const turn = yaw / QUARTER;
    if (Math.abs(turn - Math.round(turn)) > 0.02) return say('木をなぞって回してください');
    if (((Math.round(turn) % 4) + 4) % 4) return say(m.pads ? '絵が裏返しか、左右が逆です。もっと回して' : '裏返しか、左右が逆です。もっと回して');
    m.read = true;
    play('great');
    say('');
    words();
  };
  /** 指をはなした所の近くに、字の出る向きがあれば、そこへ。遠ければ、そのまま。 */
  m.snap = (yaw) => {
    const near = Math.round(yaw / QUARTER) * QUARTER;
    return Math.abs(yaw - near) < 0.42 ? near : yaw;
  };
  m.leave = () => {
    m.on = false;
    stop();
  };
  m.from = () => {
    const of = (h) => {
      if (h?.startsWith(KEY)) return { word: fromCode(h.slice(KEY.length)) };
      if (h?.startsWith(KEY_E)) return { pads: unpackPads(h.slice(KEY_E.length)) };
      return null;
    };
    const good = (got) => (got?.word || got?.pads ? got : null);
    try {
      return good(of(location.hash)) ?? good(of(parent.location.hash));
    } catch {
      return null;
    }
  };

  const text = $('mjText');
  const typed = () => {
    $('mjUrl').hidden = true;
    const two = twoOf(text.value);
    if (!two.length) return;
    const over = twoOf(text.value, 3).length > 2;
    if (over) text.value = two.join('');
    if (two.join('') !== m.word || bare()) make(two.join(''));
    if (over) say('使うのは、はじめの2文字です');
    else if (/\p{Script=Han}/u.test(m.word) && Math.max(...['front', 'side'].map((k) => count(m.block[k]))) > 185) say('画数の多い字は、影が少しつぶれます');
  };
  text.addEventListener('input', (e) => !e.isComposing && typed());
  text.addEventListener('compositionend', typed);
  text.addEventListener('keydown', (e) => e.key === 'Enter' && !e.isComposing && text.blur());
  $('mjOther').addEventListener('click', () => {
    const next = WORDS[(WORDS.indexOf(m.word) + 1) % WORDS.length];
    text.value = next;
    $('mjUrl').hidden = true;
    make(next);
  });
  $('mjDrop').addEventListener('click', drop);
  $('mjSend').addEventListener('click', send);
  $('mjReply').addEventListener('click', () => (m.pads ? draw() : m.open()));
  $('mjPen').addEventListener('click', () => draw());
  $('mjAgain').addEventListener('click', () => draw(m.pads));
  $('mjLetters').addEventListener('click', () => m.open());
  return m;
}
