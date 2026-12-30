/* みんなで見る6晩: 画面と進みかた。決まりは yoru.js、絵は yoru-draw.js、言葉は yoru-words.js */
import { wrap } from './draw.js';
import { noise, sfx } from './sound.js';
import { AIRINGS, CH, LEAVES, NIGHTS, WISHES, airing, alive, allMet, canOff, canSee, over, see, solve, start, turnOff } from './yoru.js';
import { AIR, CHANNEL, OPEN, PLEA, say, WISH } from './yoru-words.js';
import { face, morning, scene, soba, stillOf, tired } from './yoru-draw.js';

const KEY = 'terebi:yoru';
const NAME = { baa: 'おばあちゃん', haha: 'お母さん', chichi: 'お父さん', imouto: '妹' };
const $ = (id) => document.getElementById(id);

/** ui: 元のゲームと同じ画面を使う（card・hint・word・paint・calm・title・record・send） */
export function yoru(ui) {
  const play = $('play');
  const app = $('app');
  let was = {};
  try {
    was = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    /* 覚えられない所では、覚えない */
  }
  const int = (v, top) => Math.max(0, Math.min(top, Math.floor(Number(v)) || 0));
  const save = {
    night: int(was.night, NIGHTS.length),
    tries: NIGHTS.map((_, i) => int(was.tries?.[i], 999)),
    airs: AIRINGS.filter((a) => Array.isArray(was.airs) && was.airs.includes(a)),
    ends: ['soba', 'neru', 'tired'].filter((e) => Array.isArray(was.ends) && was.ends.includes(e)),
  };
  const keep = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
      /* 覚えない */
    }
  };
  let s = start(0);
  let moods = {};
  let busy = false;
  let timers = [];
  let live = 0;
  let skip = null;
  let plea = false;
  const quiet = () => {
    timers.forEach(clearTimeout);
    timers = [];
    clearInterval(live);
    skip = null;
  };
  const wait = (ms, f) => timers.push(setTimeout(f, ms));
  /** 押せば、待たずに先へ */
  const pause = (ms, f) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      skip = null;
      f();
    };
    skip = go;
    wait(ms, go);
  };
  const on = (yes) => (play.dataset.on = yes ? '1' : '0');
  /** 2こまの絵を、くりかえす */
  const moving = (draw) => {
    clearInterval(live);
    let k = 0;
    const put = () => ($('pic').innerHTML = wrap(draw(ui.calm ? 0 : k % 2)));
    put();
    live = setInterval(() => { k += 1; if (!ui.calm) put(); }, 550);
  };
  const night = () => NIGHTS[s.n];

  function remote() {
    const used = (c) => s.seen.includes(c);
    $('remote').innerHTML = night().ch.map((c) => {
      const open = !busy && canSee(s, c);
      const again = open && used(c);
      return `<button data-ch="${c}" class="${again ? 'is-again' : ''}${s.prev === c && !busy ? ' is-now' : ''}"${open ? '' : ' disabled'}><b>${CHANNEL[c]}</b><small>${again ? 'もう一回' : used(c) ? '見た' : save.airs.some((a) => a.split('>').at(-1) === c) ? `「${LEAVES[c]}」` : '？'}</small></button>`;
    }).join('') + (night().off ? `<button data-ch="off" class="is-off"${!busy && canOff(s) ? '' : ' disabled'}><b>消す</b><small>${!s.off ? 'もう使った' : s.prev ? 'あと1回' : '見たあとで'}</small></button>` : '');
    $('remote').dataset.n = String(night().ch.length + (night().off ? 1 : 0));
    $('redo').hidden = !s.log.length;
  }
  function family(fresh = [], coming = []) {
    // 体操がまだなら、見た番組をもう一回見られるので、あきらめない
    const again = night().again && (!s.seen.includes('taisou') || s.prev === 'taisou');
    $('family').innerHTML = night().wishes.map((w) => {
      const m = moods[w];
      const met = s.done.includes(w) && !coming.includes(w);
      return `<li class="${met ? 'is-met' : m ? 'is-no' : ''}${fresh.includes(w) ? ' is-new' : ''}">${face(WISHES[w].who, met ? (fresh.includes(w) ? 'met' : 'neta') : m ? 'no' : '')}<p><i>${NAME[WISHES[w].who]}${met ? (fresh.includes(w) ? '　かなった' : '　寝た') : m && again ? '　まだ待つ' : ''}</i>${m ?? WISH[w].ask}</p></li>`;
    }).join('');
    $('family').dataset.n = String(night().wishes.length);
  }
  const left = () => (s.prev ? `つぎの番組に「${LEAVES[s.prev]}」がのこります。` : '');

  function open(n) {
    quiet();
    s = start(n);
    moods = {};
    plea = false;
    busy = false;
    app.dataset.screen = 'play';
    play.dataset.mode = 'yoru';
    play.classList.remove('is-caught');
    $('over').hidden = true;
    $('after').className = '';
    $('pic').innerHTML = '';
    $('telop').textContent = '';
    on(false);
    ui.word('');
    $('where').textContent = `12月${night().day}日`;
    ui.hint(OPEN[n]);
    remote();
    family();
    $('remote').querySelector('button')?.focus({ preventScroll: true });
  }

  function channel(c) {
    if (busy || !canSee(s, c)) return;
    quiet();
    busy = true;
    const from = s.prev;
    const { air, met } = see(s, c);
    const known = save.airs.includes(air);
    if (!known) save.airs.push(air);
    keep();
    ui.record(save);
    remote();
    family([], met);
    on(false);
    sfx.off();
    ui.hint('');
    const arrive = () => {
      ui.word('');
      on(true);
      sfx.on();
      moving((k) => scene(air, k));
      $('telop').textContent = AIR[air][0];
      if (!known) ui.hint('画面を押すと、先へ進みます。');
      pause(known ? 600 : 2300, () => {
        $('telop').textContent = AIR[air][1];
        pause(known ? 500 : 1500, () => react(air, met));
      });
    };
    if (!from) return void wait(420, arrive);
    // まっくらな中を走って、つぎの番組へ。前の言葉がぬけない
    wait(200, () => {
      ui.word('ばたばた', true);
      noise['とんとん']();
    });
    wait(known ? 380 : 1000, () => ui.word(`「${LEAVES[from]}」`));
    wait(known ? 800 : 1900, arrive);
  }
  function react(air, met) {
    const c = air.split('>').at(-1);
    for (const w of night().wishes) {
      if (met.includes(w)) moods[w] = say(w, 'yes', air);
      else if (!s.done.includes(w) && WISHES[w].ok[0].split('>').at(-1) === c) moods[w] = say(w, 'no', air);
    }
    if (met.length) sfx.caught();
    family(met);
    busy = false;
    remote();
    if (allMet(s)) {
      busy = true;
      remote();
      ui.hint('みんなの願いが、かないました。');
      return void pause(3400, done);
    }
    if (over(s)) {
      ui.hint('今夜の番組は、ぜんぶ終わりました。');
      return void pause(2600, failed);
    }
    if (s.n === NIGHTS.length - 1 && !plea && s.log.length >= 2) {
      plea = true;
      pause(900, () => ($('telop').textContent = PLEA));
    }
    const first = s.n === 0 && s.log.length === 1;
    ui.hint(first ? `中の人は走ってつぎの番組へ行くので、言葉がぬけません。つぎに「${LEAVES[c]}」がのこります。` : left());
    $('remote').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }
  function off() {
    if (busy || !canOff(s)) return;
    quiet();
    busy = true;
    turnOff(s);
    remote();
    on(false);
    sfx.off();
    ui.hint('');
    wait(500, () => {
      ui.word('ふう');
      noise['ふう']();
    });
    wait(1700, () => {
      ui.word('');
      busy = false;
      remote();
      ui.hint('休んだので、前の言葉はぬけました。つぎは、ふつうの放送です。');
    });
  }
  /** だめだった晩。2回めからは、かなわなかった願いを1つだけ、言葉で教える */
  function failed() {
    save.tries[s.n] += 1;
    keep();
    const lost = night().wishes.filter((w) => !s.done.includes(w));
    const t = save.tries[s.n];
    const w = lost[(t - 2 + lost.length * 9) % lost.length];
    const way = WISHES[w].ok.find((a) => night().ch.includes(a.split('>')[0]));
    const [p, c] = way.split('>');
    const tip = t < 2 ? '見る順番を変えると、番組も変わります。' : c ? `${NAME[WISHES[w].who]}には、「${LEAVES[p]}」がのこった${CHANNEL[c]}を見せます。` : `${NAME[WISHES[w].who]}には、何ものこっていない${CHANNEL[p]}を見せます。`;
    const go = t >= 4 ? solve(start(s.n)) : null;
    ui.card(`<h2 id="cardTitle">${lost.length === 1 ? `${NAME[WISHES[lost[0]].who]}が、すねて寝ました` : `${lost.length}人が、すねて寝ました`}</h2><p>${tip}${go ? `<br>はじめは「${CHANNEL[go[0]]}」です。` : ''}</p>`, [
      ['この晩を、もう一度', () => open(s.n), true],
      ['はじめの画面へ', ui.title],
    ]);
  }
  function done() {
    quiet();
    if (s.n === NIGHTS.length - 1) return midnight();
    save.night = Math.max(save.night, s.n + 1);
    keep();
    ui.record(save);
    sfx.done();
    const news = NIGHTS[s.n + 1];
    ui.card(`<h2 id="cardTitle">今夜の番組表</h2><ol class="tv-log">${s.log.map((a) => `<li>${stillOf(a)}<b>${AIR[a][2]}</b></li>`).join('')}</ol><p>${news.again && !night().again ? 'あすからは、体操のすぐあとだけ、見た番組をもう一回見られます。' : news.off && !night().off ? 'あすからは、1晩に1回だけテレビを消せます。消すと、前の言葉がぬけます。' : ''}</p>`, [
      [`つぎの晩へ（12月${news.day}日）`, () => open(s.n + 1), true],
    ]);
  }

  /* ---- 大みそかの0時 ---- */
  function midnight() {
    busy = true;
    $('redo').hidden = true;
    on(true);
    $('where').textContent = '12月31日 23:59';
    moving(tired);
    $('telop').textContent = 'まもなく、新しい年です。';
    ui.hint('');
    $('family').innerHTML = '';
    $('remote').dataset.n = '1';
    const can = s.off > 0;
    $('remote').innerHTML = `${can ? '<button data-end="off" class="is-off"><b>消す</b></button>' : ''}<button data-end="stay"><b>このまま見る</b></button>`;
    $('remote').dataset.n = can ? '2' : '1';
    if (!can) ui.hint('「消す」は、今夜もう使いました。');
    $('remote').querySelector('button').focus({ preventScroll: true });
  }
  const bell = () => sfx.bell();
  function end(kind) {
    if (!save.ends.includes(kind)) save.ends.push(kind);
    save.night = NIGHTS.length;
    keep();
    ui.record(save);
  }
  function stay() {
    $('remote').innerHTML = '';
    quiet();
    moving(tired);
    $('telop').textContent = '五、四、三、二……';
    wait(2200, () => {
      bell();
      $('telop').textContent = '……おめでとう、ございます。';
    });
    wait(5200, () => ($('telop').textContent = 'つづいて、朝まで生放送です。'));
    wait(8600, () => {
      end('tired');
      result('朝まで、だれも休めませんでした', '「消す」を1回のこしておくと、0時のテレビを消せます。');
    });
  }
  function shut() {
    $('remote').innerHTML = '';
    quiet();
    on(false);
    sfx.off();
    $('where').textContent = '0:00';
    wait(900, () => { ui.word('ふう'); noise['ふう'](); });
    wait(2600, () => { ui.word('ごーん', true); bell(); });
    wait(5000, () => { ui.word('ずるずる'); noise['さらさら'](); });
    wait(7000, () => {
      ui.word('');
      $('remote').innerHTML = '<button data-end="peek"><b>つけてみる</b></button><button data-end="sleep"><b>このまま寝る</b></button>';
      $('remote').dataset.n = '2';
      ui.hint('まっくらな画面の中で、何か食べています。');
      $('remote').querySelector('button').focus({ preventScroll: true });
    });
  }
  function peek() {
    $('remote').innerHTML = '';
    ui.hint('');
    on(true);
    sfx.on();
    moving(soba);
    $('telop').textContent = '……。';
    wait(1500, () => ($('telop').textContent = 'あと、三分だけ。'));
    wait(4300, () => { on(false); sfx.off(); clearInterval(live); });
    wait(5200, () => sunrise('soba'));
  }
  function sunrise(kind) {
    $('remote').innerHTML = '';
    ui.hint('');
    ui.word('');
    wait(500, () => {
      $('where').textContent = '1月1日 7:00';
      on(true);
      sfx.on();
      moving(morning);
      $('telop').textContent = 'あけまして、おめでとうございます。';
    });
    wait(3300, () => ($('telop').textContent = kind === 'soba' ? 'ゆうべのことは、くわしく言いません。' : 'ゆうべは、だれも見ていないので、よく休めました。'));
    wait(6600, () => {
      end(kind);
      result('6晩、ぜんぶ見ました', kind === 'soba' ? '年こしそばは、三分でのびたそうです。' : 'つけなかったので、何を食べていたかは、分からないままです。');
    });
  }
  function result(big, small) {
    quiet();
    sfx.done();
    const fails = save.tries.reduce((a, b) => a + b, 0);
    ui.card(`<h2 id="cardTitle">${big}</h2><p>${small}</p><p>だめだった晩は、${fails}回。見つけた番組は、${AIRINGS.length}のうち${save.airs.length}。</p>`, [
      ['見つけた番組をながめる', () => album(ui.title), false],
      ['大みそかを、もう一度', () => open(NIGHTS.length - 1), true],
      ['はじめの画面へ', ui.title],
    ]);
    ui.send(`「テレビを切ると、休む人たち」\n家族4人の願いを、テレビの順番だけでかなえた6晩\n大みそかに見たのは「${s.log.map((a) => AIR[a][2]).join('」「')}」`, s.log);
  }

  function album(back) {
    const rows = CH.map((c) => `<h3>${CHANNEL[c]}</h3><div>${CH.map((p) => airing(p === c ? null : p, c)).map((a) => (save.airs.includes(a) ? `<button data-air="${a}" aria-label="${AIR[a][2]}">${stillOf(a)}</button>` : '<span>？</span>')).join('')}</div>`).join('');
    ui.card(`<h2 id="cardTitle">見つけた番組 ${save.airs.length}/${AIRINGS.length}</h2><p>左から、料理・天気・ニュース・体操・時代劇のすぐあと。同じ番組の所は、ふつうの放送です。</p><div class="album">${rows}</div>`, [['もどる', back, true]]);
    for (const b of $('card').querySelectorAll('[data-air]')) {
      b.addEventListener('click', () => ui.card(`<div class="look">${stillOf(b.dataset.air)}</div><h2 id="cardTitle">${AIR[b.dataset.air][2]}</h2><p>「${AIR[b.dataset.air][0]}」<br>「${AIR[b.dataset.air][1]}」</p>`, [['ほかの番組も見る', () => album(back), true]]));
    }
  }

  $('remote').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.ch === 'off') off();
    else if (b.dataset.ch) channel(b.dataset.ch);
    else ({ off: shut, stay, peek, sleep: () => sunrise('neru') })[b.dataset.end]();
  });
  $('redo').addEventListener('click', () => {
    save.tries[s.n] += alive(s) ? 0 : 1;
    keep();
    open(s.n);
  });
  $('tube').addEventListener('click', () => play.dataset.mode === 'yoru' && skip?.());
  return {
    save,
    /** 続きの晩。全部終わっていれば、大みそか */
    begin: () => open(Math.min(save.night, NIGHTS.length - 1)),
    open,
    album,
    leave: quiet,
    key: (k) => {
      const b = $('remote').querySelectorAll('button')[Number(k) - 1];
      if (b && !b.disabled) b.click();
    },
    skip: () => skip?.(),
    stuck: () => !alive(s),
  };
}
