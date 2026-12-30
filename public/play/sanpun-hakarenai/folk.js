/* 「人ではかる」: 砂時計が見つかる前の、同じ夜。計算は hito.js */
import { act, begin, can, pass, solve, until } from './hito.js';
import { dish, person, room } from './draw.js';
import { sandFor, sfx } from './sound.js';

const HOME = [['jii', 7], ['imouto', 4], ['chichi', 12]];
const pot = (name, min, more = {}) => ({ name, min, kind: 'pot', put: '火にかける', take: '火を止める', ...more });
/** best は solve() の答え（tests/sanpun-hakarenai.test.ts が確かめる） */
export const NIGHT = [
  { who: 'itoko', folk: HOME.slice(0, 2), dishes: [pot('カップめん', 3, { kind: 'cup', put: 'お湯を入れる', take: 'ふたをあける' })], best: 7,
    say: '停電で時計が全部止まった。カップめん、3分ってどうやってはかるの。', ok: '3分だ！ じいちゃんの話が、はじめて役に立った。', bad: 'うん、まあ、めんはめんだよ。' },
  { who: 'haha', folk: HOME, dishes: [pot('ゆでたまご', 8)], best: 8,
    say: 'たまごを8分お願い。お父さんがこたつで寝てるから、神社まで歩かせていいわよ。', ok: 'いいかたさ。お父さん、もう帰ってきたの？', bad: 'これは、お父さんの分にするわ。' },
  { who: 'baa', folk: HOME, dishes: [pot('年越しそば', 6)], best: 10,
    say: 'そばは6分だよ。こっちは80年、だれかをあてにして時間をはかってきたんだ。', ok: '6分。あんたは人の使い方がうまい。', bad: '食べられるよ。長生きは、これでしたんだ。' },
  { who: 'itoko', folk: HOME, dishes: [pot('わかめ', 1)], best: 8,
    say: 'わかめは1分だけゆでて。1分の人なんて、いないよね。', ok: '1分の人、いた！', bad: 'これは、わかめだったものだ。' },
  { who: 'haha', folk: HOME, dishes: [pot('煮しめ', 9)], best: 16,
    say: '煮しめを9分あたためて。急がなくていいから。', ok: 'お父さん、今度は神社まで行けたのね。', bad: 'あら。じゃあ、ふたをして出しましょう。' },
  { who: 'neko', folk: HOME, dishes: [pot('ねこのさかな', 13)], best: 17,
    say: 'にゃ。（さかなを13分。わたしは待てる。人のほうが心配だ）', ok: 'にゃ。（ちょうどだ。ほめてつかわす）', bad: 'にゃ。（食べない。見なかったことにする）' },
  { who: 'baa', folk: HOME, dishes: [pot('うどん', 8), pot('おでん', 11)], best: 15,
    say: 'さいごだよ。うどんを8分、おでんを11分。ふたつ、いっしょに出しておくれ。', ok: 'ふたつともだ。あんた、もう時計はいらないね。', bad: 'どっちかは、よくできてる。どっちかは言わないよ。' },
];
const TALK = ['あれは、わしが若いころだ。', '会社の旅行で、温泉に行った。', 'バスが雪で動かなくなった。', '歩いたさ。八人で、三時間。', '宿はもう、まっくらだった。', 'それでも、みやげは買った。', '何を買ったんだったかな。'];
const END = [...TALK.slice(0, 6), '毎年、行く先々で同じ物を買った。', '砂時計だ。4分のも、7分のもある。', 'そこの戸だなに、ずっと入っとる。'];
const SONG = ['♪ ゆきが どんどん ふるよ', '♪ ねこが どんどん のびるよ', '♪ みかんは へるよ', '♪ なくなった！'];
const ROAD = ['くつひもを結んでいる', '門を出た', '角のポスト', '坂の下', '坂のとちゅう', '鳥居が見えた', '鳥居の前'];
const GRUMBLE = ['人の話は、さいごまで聞くもんだ。', 'まだ、いいところじゃないぞ。', 'おまえもか。', 'もう1回だけ話してやる。'];
const NAME = { jii: 'じいちゃんの話', imouto: '妹の歌', chichi: '父の神社まいり' };
const RULE = { jii: 'ずっと話す。止めると最初から', imouto: '1回だけ。止まらない', chichi: '往復で1回だけ。呼ぶと引き返す' };

export function folk({ app, card, shut, title, kept, keep, tell, sand, still }) {
  const $ = (id) => document.getElementById(id);
  let at = 0; // NIGHT の何番め。-1 なら、分をえらんだ1品
  let lv = NIGHT[0];
  const names = (l) => l.dishes.map((d) => d.name).join('と');
  const mins = (l) => l.dishes.map((d) => `${d.min}分`).join('と');
  const off = () => s.at.map((a, i) => (a ?? 0) - lv.dishes[i].min).reduce((x, y) => (Math.abs(y) > Math.abs(x) ? y : x)); // いちばん大きいずれ
  let s = begin(lv);
  let bars = [];
  let busy = false;
  let over = false;
  let rows = [];
  let snub = '';
  const mine = () => (kept.folk ??= { got: {}, any: {}, stop: 0, call: 0, shrine: 0 });

  /** 1分に1つの目もり。part = 待っているあいだの、いま何分まで来たか */
  function track(x, part = 0) {
    const gone = x.left ? x.gone + Math.min(part, x.left) : 0;
    if (x.kind !== 'chichi') {
      const w = 200 / x.T;
      return Array.from({ length: x.T }, (_, k) => `<rect x="${k * w + 2}" y="4" width="${w - 4}" height="14" rx="4" fill="#2b1c22"/><rect x="${k * w + 2}" y="4" width="${(w - 4) * Math.max(0, Math.min(1, gone - k))}" height="14" rx="4" fill="${x.kind === 'jii' ? '#ffd057' : '#ff9fc0'}"/>`).join('');
    }
    const half = x.T / 2;
    const away = !x.left ? 0 : x.back ? x.left - Math.min(part, x.left) : gone <= half ? gone : x.T - gone;
    const X = (k) => 14 + (k / half) * 160;
    const home = x.back || gone > half;
    return `<path d="M14 11H174" stroke="#2b1c22" stroke-width="6" stroke-linecap="round"/>${Array.from({ length: half + 1 }, (_, k) => `<circle cx="${X(k)}" cy="11" r="4.5" fill="#8d6a4e"/>`).join('')}<path d="M178 3h22M181 8h16M184 3v17M194 3v17" stroke="#e2503a" stroke-width="3" fill="none"/><g transform="translate(${X(away)} 11)"><circle r="8.5" fill="#8fd0ff" stroke="#1b1622" stroke-width="2"/>${x.left ? `<path d="${home ? 'M3-4L-3 0L3 4' : 'M-3-4L3 0L-3 4'}" fill="none" stroke="#1b1622" stroke-width="2.4"/>` : ''}</g>`;
  }
  function line(x, part = 0) {
    const k = Math.floor(Math.min(x.gone + part, x.gone + x.left - 0.001));
    if (x.kind === 'jii') return !part && snub ? snub : TALK[k];
    if (x.kind === 'imouto') return x.left ? SONG[k] : x.used ? 'のどが、もうだめ。' : 'うたっていいの？';
    if (!x.left) return x.used ? 'もう、こたつから出ないぞ。' : 'ぐう。';
    if (x.back) return 'なんだ、呼んだか。';
    const half = x.T / 2;
    return k < half ? ROAD[k] : k === half ? 'おまいりした。帰るぞ' : '帰り道';
  }
  const deed = (x) => {
    const how = can(x);
    if (x.kind === 'jii') return how ? '止める' : '話しだした';
    if (x.kind === 'imouto') return how ? 'うたって' : x.left ? '歌っている' : 'もう歌った';
    return how === 'go' ? '行ってきて' : how ? 'おーい！' : x.left ? '帰るところ' : 'もう行った';
  };
  function build() {
    rows = s.p.map((x, i) => {
      const b = document.createElement('button');
      b.className = 'folk';
      b.dataset.kind = x.kind;
      b.innerHTML = `<svg class="face" viewBox="56 36 128 128" aria-hidden="true">${person(x.kind)}</svg><b>${NAME[x.kind]}<em>${x.T}分</em></b><small>${RULE[x.kind]}</small><svg class="track" viewBox="0 0 204 22" preserveAspectRatio="xMinYMid meet" aria-hidden="true"></svg><q></q><i></i>`;
      b.addEventListener('click', () => touch(i));
      return { b, track: b.querySelector('.track'), q: b.querySelector('q'), i: b.querySelector('i') };
    });
    $('folkRows').replaceChildren(...rows.map((r) => r.b));
    $('folkDishes').replaceChildren(...lv.dishes.map((d, i) => {
      const b = document.createElement('button');
      b.className = 'dish';
      b.innerHTML = `<svg viewBox="-54 -66 108 108" aria-hidden="true"></svg><b>${d.name}<em>${d.min}分</em></b><span></span>`;
      b.addEventListener('click', () => cook(i));
      return b;
    }));
    $('folkHand').classList.toggle('is-two', lv.dishes.length > 1);
    draw();
  }
  function sands(part = 0) {
    s.p.forEach((x, i) => {
      rows[i].track.innerHTML = track(x, part);
      const t = line(x, part);
      if (rows[i].q.textContent !== t) rows[i].q.textContent = t;
    });
  }
  function draw(mood = '') {
    $('folkRoom').innerHTML = room(lv.who, mood);
    sands();
    s.p.forEach((x, i) => {
      rows[i].i.textContent = deed(x);
      rows[i].b.classList.toggle('is-off', !can(x));
      rows[i].b.setAttribute('aria-label', `${NAME[x.kind]}、${x.T}分。${RULE[x.kind]}。${line(x)}。${deed(x)}`);
    });
    lv.dishes.forEach((d, i) => {
      const [on, b] = [s.at[i] !== null, $('folkDishes').children[i]];
      b.classList.toggle('is-on', on);
      b.querySelector('svg').innerHTML = dish(d.kind, on, mood === 'ok');
      b.querySelector('span').textContent = !on ? d.put : lv.dishes.length > 1 ? 'いっしょに出す' : d.take;
    });
    $('folkWait').disabled = $('folkHint').disabled = busy || over;
    $('folkAgain').disabled = busy;
    $('folk').classList.toggle('is-busy', busy);
    $('folkWhere').textContent = at < 0 ? `${mins(lv)}をはかる` : `${at + 1}品め／${NIGHT.length}`;
  }
  function say(text, head = '', bad = false) {
    const p = $('folkSay');
    p.classList.toggle('is-bad', bad);
    p.textContent = text;
    if (head) p.prepend(Object.assign(document.createElement('b'), { textContent: head }));
  }
  const calm = () => $('folk').querySelectorAll('.is-hint').forEach((e) => e.classList.remove('is-hint'));
  function open(i, made = null) {
    at = made ? -1 : i;
    lv = made ?? NIGHT[i];
    app.dataset.screen = 'folk';
    $('folkRoom').setAttribute('viewBox', '0 0 400 268');
    $('room').innerHTML = ''; // 同じ id の絵を、2つ置かない
    shut();
    start();
  }
  function start() {
    s = begin(lv);
    bars = [];
    busy = over = false;
    snub = '';
    calm();
    build();
    say(lv.say);
  }
  function touch(i) {
    if (busy || over) return;
    const x = s.p[i];
    const how = can(x);
    if (!how) return say(x.kind === 'jii' ? 'じいちゃんは、いま話しはじめたところです。' : x.left ? (x.kind === 'imouto' ? '妹は、うたい終わるまで止まりません。' : '父は、もう帰るところです。') : `${x.kind === 'imouto' ? '歌' : '神社まいり'}は、1品に1回だけです。`);
    calm();
    if (at >= 0 && how !== 'go') mine()[how] += 1;
    if (how !== 'go') bars.push([i, s.time - x.gone, s.time, how === 'stop']);
    if (how === 'stop') snub = GRUMBLE[mine().stop % GRUMBLE.length];
    s = act(s, i);
    (how === 'stop' ? sfx.no : sfx.put)();
    say({ stop: 'じいちゃんは、すぐ最初から話しだしました。', call: '父が引き返します。帰りも、行ったのと同じだけかかります。', go: x.kind === 'chichi' ? '父が出かけました。帰ってくるまで、知らせはありません。' : '妹が歌いだしました。' }[how]);
    draw();
  }
  function cook(i) {
    if (busy || over) return;
    calm();
    const set = (a) => (s = { ...s, at: s.at.map((b, k) => (k === i ? a : b)) });
    if (s.at[i] === null) {
      set(0);
      sfx.put();
      return draw();
    }
    if (!s.at[i]) {
      set(null); // まだ1分もたっていない: 入れるのをやめただけ
      return draw();
    }
    if (s.at.includes(null)) return say('もう1つを、まだ火にかけていません。');
    end(off());
  }
  function wait() {
    if (busy || over) return;
    calm();
    snub = '';
    busy = true;
    const m = until(s);
    draw();
    say(lv.say);
    const [t0, long] = [performance.now(), still ? 200 : 400 + m * 420];
    sandFor(long / 1000);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / long);
      sands(m * k);
      if (k < 1) return requestAnimationFrame(step);
      const was = s;
      s = pass(s, m);
      s.ends.forEach((i) => {
        const x = was.p[i];
        bars.push([i, s.time - (x.back ? (x.gone + x.left) / 2 : x.T), s.time]);
        if (at >= 0 && x.kind === 'chichi' && !x.back) mine().shrine += 1;
      });
      busy = false;
      sfx.end();
      draw();
      const who = s.ends.map((i) => ({ jii: 'じいちゃんの話が、ひとまわりしました', imouto: '歌が終わりました', chichi: '父が帰ってきました' })[s.p[i].kind]);
      say(`${who.join('。')}。`);
      if (s.at.some((a, k) => a > lv.dishes[k].min)) end(off());
    };
    requestAnimationFrame(step);
  }
  function hint() {
    if (busy || over) return;
    calm();
    const r = solve(lv, s);
    if (!r) {
      $('folkAgain').classList.add('is-hint');
      return say(`ここからだと、${mins(lv)}ちょうどにはなりません。「はじめから」でやり直せます。`);
    }
    const [a] = r.path;
    if (a === 'wait') return $('folkWait').classList.add('is-hint'), say('ここは、このまま待ちます。');
    if (a === 'out') return $('folkDishes').firstChild.classList.add('is-hint'), say('いま、出します。');
    if (typeof a === 'string') return $('folkDishes').children[a.slice(4)].classList.add('is-hint'), say(`いま、${lv.dishes[a.slice(4)].name}を「${lv.dishes[a.slice(4)].put}」です。`);
    rows[a].b.classList.add('is-hint');
    say(`いま、${NAME[s.p[a].kind]}の「${deed(s.p[a])}」を押します。`);
  }

  /** だれが何分していたかの図 */
  function chart() {
    const [L, W, H, end] = [94, 420, 30, Math.max(1, s.time)];
    const X = (t) => L + (t / end) * (W - L - 12);
    const all = [...bars, ...s.p.flatMap((x, i) => (x.left && x.gone ? [[i, s.time - (x.back ? (x.gone - x.left) / 2 : x.gone), s.time, true]] : []))];
    const color = { jii: '#ffd057', imouto: '#ff9fc0', chichi: '#8fd0ff' };
    const text = (x, y, t, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" ${c}>${t}</text>`;
    const bar = (r, a, b, fill, more = '') => (b > a ? `<rect x="${X(a) + 1}" y="${r * H + 8}" width="${X(b) - X(a) - 2}" height="24" rx="5" fill="${fill}" stroke="#1b1622" stroke-width="1.5"/>${text((X(a) + X(b)) / 2, r * H + 25, b - a, 'middle', more)}` : '');
    const n = s.p.length;
    const marks = [...new Set([0, ...lv.dishes.map((_, k) => s.time - (s.at[k] ?? 0)), s.time, ...all.flatMap(([, a, b]) => [a, b])])];
    return `<svg class="chart" viewBox="0 0 ${W} ${(n + lv.dishes.length) * H + 32}" role="img" aria-label="だれが何分していたかの図">${s.p.map((x, i) => text(8, i * H + 25, { jii: 'じいちゃん', imouto: '妹', chichi: '父' }[x.kind], 'start') + all.filter((q) => q[0] === i).map(([, a, b]) => bar(i, a, b, color[x.kind])).join('')).join('')}${lv.dishes.map((d, k) => text(8, (n + k) * H + 25, d.name.slice(0, 6), 'start') + bar(n + k, s.time - (s.at[k] ?? 0), s.time, '#e2503a', 'style="fill:#fff"')).join('')}${marks.map((t) => `<path d="M${X(t)} 4V${(n + lv.dishes.length) * H + 10}" stroke="#1b1622" stroke-opacity=".35" stroke-dasharray="2 4"/>${text(X(t), (n + lv.dishes.length) * H + 26, t)}`).join('')}</svg>`;
  }
  const miss = (off) => `${Math.abs(off)}分${off < 0 ? '早い' : '遅い'}`;
  function end(off) {
    const two = lv.dishes.length > 1;
    over = true;
    (off ? sfx.no : sfx.yes)();
    draw(off ? 'no' : 'ok');
    const best = s.time <= lv.best;
    const g = mine();
    if (off) say(off < 0 ? '出してみたら、まだでした。' : 'だれも気づかないうちに、過ぎていました。', `${miss(off)}！`, true);
    else {
      say(lv.ok);
      if (at < 0) g.any[lv.dishes[0].min] = Math.min(g.any[lv.dishes[0].min] ?? 99, s.time);
      else g.got[at] = 0;
      keep();
      tell(`${lv.dishes.map((d) => `${d.name}の${d.min}分`).join('と')}を、${s.p.map((x) => ({ jii: 'じいちゃんの長い話（7分）', imouto: '妹の歌（4分）', chichi: '父の神社まいり（12分）' })[x.kind]).join('と')}ではかりました。どうやったと思う？`);
    }
    const last = at === NIGHT.length - 1;
    const forth = () => (at < 0 ? board() : last ? finale() : open(at + 1));
    setTimeout(() => {
      if (app.dataset.screen !== 'folk') return;
      if (off) {
        return card(`<h2 id="cardTitle">${miss(off)}。</h2>${chart()}<p>${lv.dishes.map((d, k) => `${two ? `${d.name}は、` : ''}${d.min}分のつもりが、${s.at[k] ?? 0}分でした。`).join('<br />')}</p><div class="row">${at < 0 ? '<button data-do="list">分をえらぶ</button>' : '<button data-do="serve">このまま出す</button>'}<button class="main" data-do="again">もう一度</button></div>`, {
          again: () => (shut(), start()),
          list: board,
          serve: () => {
            if (g.got[at] !== 0) g.got[at] = off;
            keep();
            card(`<h2 id="cardTitle">${names(lv)}、${miss(off)}</h2><p>${lv.bad}</p><div class="row"><button class="main" data-do="next">${last ? 'つぎへ' : '次の人'}</button></div>`, { next: forth });
          },
        });
      }
      card(`<h2 id="cardTitle">ちょうど${two ? '、ふたつとも' : mins(lv)}！</h2><p>${lv.ok}</p>${chart()}<p>${best ? `${s.time}分でできました。いちばん早いやり方です。` : `${s.time}分でできました。${lv.best}分でできるやり方もあります。`}</p><div class="row">${best ? '' : '<button data-do="again">早いやり方をさがす</button>'}${at < 0 ? '' : '<button data-do="list">えらぶ</button>'}<button class="main" data-do="next">${at < 0 ? '分をえらぶ' : last ? 'つぎへ' : '次の人'}</button></div>`, { again: () => (shut(), start()), list, next: forth });
    }, still ? 200 : 900);
  }

  /** だれも頼まなくなったあと。さいごまで聞くと、じいちゃんは思い出す */
  function finale() {
    card('<h2 id="cardTitle">もう、だれも頼みません。</h2><p>台所がしずかになりました。じいちゃんだけが、まだ話しています。</p><div class="row"><button class="main" data-do="hear">さいごまで聞く</button></div>', {
      hear: () => {
        shut();
        app.dataset.screen = 'folk';
        $('folk').classList.add('is-end');
        $('folkRoom').setAttribute('viewBox', '110 -40 260 360'); // 顔を大きく。言葉は机の上に出る
        $('folkRoom').innerHTML = room('jii', '');
        let k = -1;
        let t = 0;
        const next = () => {
          clearTimeout(t);
          k += 1;
          if (app.dataset.screen !== 'folk' || !$('folk').classList.contains('is-end')) return;
          if (k >= END.length) {
            $('folk').onclick = null;
            $('folk').classList.remove('is-end');
            mine().end = true;
            keep();
            return found();
          }
          if (k === END.length - 2) $('folkRoom').innerHTML = room('jii', 'ok'), sfx.yes();
          say(END[k]);
          t = setTimeout(next, 2600);
        };
        $('folk').onclick = (e) => e.target.closest('#folkHome') || next();
        next();
      },
    });
  }
  function found() {
    const g = mine();
    const good = NIGHT.filter((_, i) => g.got[i] === 0).length;
    tell(`停電の夜、家族の話と歌と散歩だけで、${NIGHT.length}品のうち${good}品をちょうどに作りました。じいちゃんの話は${g.stop}回止めました。砂時計の場所を話そうとしていたのに。`);
    card(`<h2 id="cardTitle">先に言って！</h2><p>${g.stop ? `じいちゃんは「言おうとした」と言っています。今夜、${g.stop}回止められました。` : 'じいちゃんは「だれも聞いとらんかった」と言っています。'}父は${g.call}回呼びもどされて、神社に着いたのは${g.shrine}回です。</p><ul class="table">${NIGHT.map((l, i) => `<li><b>${names(l)}</b>${g.got[i] === 0 ? `${mins(l)}ちょうど` : g.got[i] ? miss(g.got[i]) : 'まだ'}</li>`).join('')}</ul><div class="row"><button data-do="board">1分から16分まで</button><button class="main" data-do="sand">砂時計ではかる</button></div>`, { board, sand });
  }
  const free = (min) => {
    const base = { folk: HOME, who: ['itoko', 'haha', 'baa'][min % 3], dishes: [pot('なべ', min)], bad: '' };
    return { ...base, best: solve(base).time, say: `${names(base)}を${min}分でたのむね。`, ok: 'ちょうどだ。' };
  };
  function board() {
    const g = mine();
    card(`<h2 id="cardTitle">1分から16分まで</h2><p>この3人で、どの分もはかれます。</p><div class="pad is-folk">${Array.from({ length: 16 }, (_, i) => `<button data-do="go" data-n="${i + 1}" class="${g.any[i + 1] ? 'is-done' : ''}">${i + 1}<small>${g.any[i + 1] ? 'できた' : '　'}</small></button>`).join('')}</div><div class="row"><button data-do="list">たのみをえらぶ</button><button data-do="home">とじる</button></div>`, { go: (b) => open(-1, free(Number(b.dataset.n))), list, home: title });
  }
  function list() {
    const g = mine();
    const n = NIGHT.findIndex((_, i) => g.got[i] === undefined);
    card(`<h2 id="cardTitle">だれのたのみ？</h2><div class="pick">${NIGHT.map((l, i) => `<button data-do="go" data-n="${i}" class="${g.got[i] === 0 ? 'is-done' : ''}"><b>${i + 1} ${l.dishes.map((d) => `${d.name} ${d.min}分`).join('・')}</b>${g.got[i] === 0 ? 'ちょうど' : g.got[i] ? miss(g.got[i]) : i === n ? '次はここ' : '　'}</button>`).join('')}</div><div class="row">${g.end ? '<button data-do="board">1分から16分まで</button>' : ''}<button data-do="home">とじる</button></div>`, { go: (b) => open(Number(b.dataset.n)), board, home: title });
  }
  $('folkHome').addEventListener('click', () => ($('folk').classList.remove('is-end'), title()));
  $('folkWait').addEventListener('click', wait);
  $('folkHint').addEventListener('click', hint);
  $('folkAgain').addEventListener('click', () => busy || start());
  return {
    go: () => {
      const n = NIGHT.findIndex((_, i) => mine().got[i] === undefined);
      n >= 0 ? open(n) : mine().end ? list() : finale();
    },
    key: (k) => {
      const n = Number(k) - 1;
      if (rows[n] && k !== ' ') touch(n);
      else if ('as'.includes(k) && lv.dishes['as'.indexOf(k)]) cook('as'.indexOf(k));
      else if (k === ' ') wait();
      else if (k === 'r') busy || start();
      else if (k === 'h') hint();
      else if (k === 'escape') title();
      else return false;
      return true;
    },
  };
}
