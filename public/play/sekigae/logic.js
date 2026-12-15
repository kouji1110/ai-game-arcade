// 席替え: 問題づくり・解の数え方・ヒントの判定。画面とは別のファイル（Node でも読める）。
// 席は「前から r 番目・窓から c 番目」。番号は r * C + c（r = 0 がいちばん前、c = 0 が窓ぎわ）。
// 同じ種なら、どの端末でも同じ問題になるように、整数の計算と割り算だけを使う（Math.log などは使わない）。
(function (root) {
  'use strict';

  // ---------- 乱数 ----------
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash32(n) {
    n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
    n ^= n >>> 13;
    n = Math.imul(n, 0xc2b2ae35);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function shuffled(list, rnd) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  // ---------- 生徒 ----------
  const NAMES = [
    'アオイ', 'リク', 'ミオ', 'ケン', 'ユイ', 'ソラ', 'ハル', 'ナツ', 'レン', 'サキ', 'トモ', 'マイ',
    'カナ', 'ダイ', 'シン', 'ヒナ', 'コウ', 'タク', 'メイ', 'エリ', 'ゴウ', 'チカ', 'フミ', 'モモ',
    'ヨウ', 'ワカ', 'イオ', 'ウタ', 'オト', 'キヨ', 'セナ', 'テツ', 'ニコ', 'ルイ', 'ノア', 'ジュン',
  ];
  // 色は 12、形は 6。色だけに頼らないよう、形と名前でも見分けられる。eye は目の色（0 = 黒、1 = 白）
  const COLORS = [
    { id: 'red', hex: '#ef3b36', eye: 1 },
    { id: 'orange', hex: '#ff8a1f', eye: 0 },
    { id: 'green', hex: '#17a34a', eye: 1 },
    { id: 'lime', hex: '#8fce1b', eye: 0 },
    { id: 'teal', hex: '#0fb5ae', eye: 0 },
    { id: 'sky', hex: '#33b1ff', eye: 0 },
    { id: 'blue', hex: '#2f5bff', eye: 1 },
    { id: 'purple', hex: '#8b4dff', eye: 1 },
    { id: 'pink', hex: '#ff5fa2', eye: 0 },
    { id: 'brown', hex: '#a0623a', eye: 1 },
    { id: 'slate', hex: '#69708a', eye: 1 },
    { id: 'magenta', hex: '#c2289b', eye: 1 },
  ];
  const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'hexagon', 'dome'];

  /** 12 人のクラス。前から 6 人・9 人・12 人を、その大きさの問題で使う。 */
  function makeRoster(seed) {
    const rnd = mulberry32(hash32(seed ^ 0x51ed270b));
    const names = [];
    const firsts = {};
    const order = shuffled(NAMES, rnd);
    for (let i = 0; i < order.length && names.length < 12; i++) {
      const f = order[i].charAt(0);
      if (firsts[f]) continue;
      firsts[f] = true;
      names.push(order[i]);
    }
    const colors = shuffled(COLORS, rnd);
    const shapes = shuffled(SHAPES, rnd).concat(shuffled(SHAPES, rnd));
    // メガネは 6 人の中に 1 人、9 人までに 2 人、12 人までに 3 人
    const g = [Math.floor(rnd() * 6), 6 + Math.floor(rnd() * 3), 9 + Math.floor(rnd() * 3)];
    const roster = [];
    for (let i = 0; i < 12; i++) {
      roster.push({ name: names[i], color: colors[i].hex, eye: colors[i].eye, shape: shapes[i], glasses: g.indexOf(i) >= 0 });
    }
    return roster;
  }

  // ---------- ヒントの種類 ----------
  // n = 関わる生徒の数。u(r, c, R, C) = 1 人のとき、その席でよいか。
  // b(ra, ca, rb, cb, R, C) = 2 人のとき。t(...) = 3 人のとき。text = 文の部品（数字は生徒の順番）。
  const U = {
    win: { u: (r, c) => c === 0, text: [0, 'は窓ぎわ'] },
    cor: { u: (r, c, R, C) => c === C - 1, text: [0, 'は廊下がわ'] },
    front: { u: (r) => r === 0, text: [0, 'はいちばん前'] },
    back: { u: (r, c, R) => r === R - 1, text: [0, 'はいちばん後ろ'] },
    cwf: { u: (r, c) => r === 0 && c === 0, text: [0, 'は窓ぎわの前のかど'] },
    ccf: { u: (r, c, R, C) => r === 0 && c === C - 1, text: [0, 'は廊下がわの前のかど'] },
    cwb: { u: (r, c, R) => r === R - 1 && c === 0, text: [0, 'は窓ぎわの後ろのかど'] },
    ccb: { u: (r, c, R, C) => r === R - 1 && c === C - 1, text: [0, 'は廊下がわの後ろのかど'] },
    notwin: { u: (r, c) => c !== 0, text: [0, 'は窓ぎわにしない'] },
    notcor: { u: (r, c, R, C) => c !== C - 1, text: [0, 'は廊下がわにしない'] },
    notfront: { u: (r) => r !== 0, text: [0, 'はいちばん前にしない'] },
    notback: { u: (r, c, R) => r !== R - 1, text: [0, 'はいちばん後ろにしない'] },
    mid: { u: (r, c, R, C) => c !== 0 && c !== C - 1, text: [0, 'は窓ぎわでも廊下がわでもない'], need: (R, C) => C >= 3 },
    edge: { u: (r, c, R, C) => c === 0 || c === C - 1, text: [0, 'は窓ぎわか廊下がわ'], need: (R, C) => C >= 3 },
    fb: { u: (r, c, R) => r === 0 || r === R - 1, text: [0, 'はいちばん前かいちばん後ろ'], need: (R) => R >= 3 },
    front2: { u: (r) => r <= 1, text: ['メガネの', 0, 'は前から2番目まで'], need: (R) => R >= 3, glasses: true },
    anycorner: {
      u: (r, c, R, C) => (r === 0 || r === R - 1) && (c === 0 || c === C - 1),
      text: [0, 'はかどの席'],
      need: (R) => R >= 3,
    },
  };
  const isNext = (ra, ca, rb, cb) => ra === rb && (ca - cb === 1 || cb - ca === 1);
  const B = {
    next: { sym: true, b: isNext, text: [0, 'は', 1, 'のとなり'] },
    notnext: { sym: true, b: (ra, ca, rb, cb) => !isNext(ra, ca, rb, cb), text: [0, 'と', 1, 'はとなりにしない'] },
    behind: { b: (ra, ca, rb, cb) => ca === cb && ra === rb + 1, text: [0, 'は', 1, 'のすぐ後ろ'], alt: [1, 'は', 0, 'のすぐ前'] },
    ahead: { b: (ra, ca, rb) => ra < rb, text: [0, 'は', 1, 'より前の列'], alt: [1, 'は', 0, 'より後ろの列'] },
    samerow: { sym: true, b: (ra, ca, rb) => ra === rb, text: [0, 'と', 1, 'は同じ横の列'] },
    samecol: { sym: true, b: (ra, ca, rb, cb) => ca === cb, text: [0, 'と', 1, 'は同じ縦の列'] },
    notsamerow: { sym: true, b: (ra, ca, rb) => ra !== rb, text: [0, 'と', 1, 'は同じ横の列にしない'] },
    notsamecol: { sym: true, b: (ra, ca, rb, cb) => ca !== cb, text: [0, 'と', 1, 'は同じ縦の列にしない'] },
    leftof: { b: (ra, ca, rb, cb) => ca < cb, text: [0, 'は', 1, 'より窓がわ'], alt: [1, 'は', 0, 'より廊下がわ'] },
    wnext: {
      b: (ra, ca, rb, cb) => ra === rb && ca + 1 === cb,
      text: [0, 'は', 1, 'の窓がわのとなり'],
      alt: [1, 'は', 0, 'の廊下がわのとなり'],
    },
    fbnext: { sym: true, b: (ra, ca, rb, cb) => ca === cb && (ra - rb === 1 || rb - ra === 1), text: [0, 'と', 1, 'は前後にならぶ'] },
    diag: {
      sym: true,
      b: (ra, ca, rb, cb) => (ra - rb === 1 || rb - ra === 1) && (ca - cb === 1 || cb - ca === 1),
      text: [0, 'と', 1, 'はななめどうし'],
    },
    apart: {
      sym: true,
      b: (ra, ca, rb, cb) => Math.abs(ra - rb) >= 2 || Math.abs(ca - cb) >= 2,
      text: [0, 'と', 1, 'は離す（ななめもだめ）'],
    },
    // 「どちらか」: 判定は「少なくともどちらか」。作るときは、ちょうど 1 人だけが当てはまる場合だけ出す
    ewin: { sym: true, either: 'win', text: [0, 'か', 1, '、どちらかが窓ぎわ'] },
    ecor: { sym: true, either: 'cor', text: [0, 'か', 1, '、どちらかが廊下がわ'] },
    efront: { sym: true, either: 'front', text: [0, 'か', 1, '、どちらかがいちばん前'] },
    eback: { sym: true, either: 'back', text: [0, 'か', 1, '、どちらかがいちばん後ろ'] },
  };
  Object.keys(B).forEach((k) => {
    const e = B[k].either;
    if (!e) return;
    const u = U[e].u;
    B[k].b = (ra, ca, rb, cb, R, C) => u(ra, ca, R, C) || u(rb, cb, R, C);
    B[k].xor = (ra, ca, rb, cb, R, C) => u(ra, ca, R, C) !== u(rb, cb, R, C);
  });
  const T = {
    between: {
      t: (ra, ca, rb, cb, rc, cc) => ra === rb && ra === rc && ((cb + 1 === ca && ca + 1 === cc) || (cc + 1 === ca && ca + 1 === cb)),
      text: [0, 'は', 1, 'と', 2, 'のあいだ'],
      need: (R, C) => C >= 3,
    },
    nexteither: {
      t: (ra, ca, rb, cb, rc, cc) => isNext(ra, ca, rb, cb) || isNext(ra, ca, rc, cc),
      xor: (ra, ca, rb, cb, rc, cc) => isNext(ra, ca, rb, cb) !== isNext(ra, ca, rc, cc),
      text: [0, 'は', 1, 'か', 2, 'のとなり'],
    },
  };
  function arity(t) {
    return U[t] ? 1 : B[t] ? 2 : 3;
  }
  function students(clue) {
    const n = arity(clue.t);
    return n === 1 ? [clue.a] : n === 2 ? [clue.a, clue.b] : [clue.a, clue.b, clue.c];
  }
  /** 文の部品。文字列か { s: 生徒の番号 }。 */
  function clueParts(clue) {
    const def = U[clue.t] || B[clue.t] || T[clue.t];
    const tpl = clue.v && def.alt ? def.alt : def.text;
    const who = [clue.a, clue.b, clue.c];
    return tpl.map((p) => (typeof p === 'number' ? { s: who[p] } : p));
  }
  function clueText(clue, roster) {
    return clueParts(clue)
      .map((p) => (typeof p === 'string' ? p : roster[p.s].name))
      .join('');
  }
  /** いまの並べ方（pos[生徒] = 席、座っていなければ -1）にヒントが合うか。全員が座っていないヒントは true。 */
  function clueHolds(clue, pos, R, C) {
    const a = pos[clue.a];
    if (a < 0) return true;
    const ra = (a / C) | 0;
    const ca = a % C;
    if (U[clue.t]) return U[clue.t].u(ra, ca, R, C);
    const b = pos[clue.b];
    if (b < 0) return true;
    const rb = (b / C) | 0;
    const cb = b % C;
    if (B[clue.t]) return B[clue.t].b(ra, ca, rb, cb, R, C);
    const c = pos[clue.c];
    if (c < 0) return true;
    return T[clue.t].t(ra, ca, rb, cb, (c / C) | 0, c % C, R, C);
  }
  /** 合っていないヒントの番号の一覧。 */
  function violations(puzzle, pos) {
    const out = [];
    puzzle.clues.forEach((cl, i) => {
      if (!clueHolds(cl, pos, puzzle.R, puzzle.C)) out.push(i);
    });
    return out;
  }
  /** 1 人だけのヒントで、その人が座れる席（ビットの集まり）。それ以外のヒントは 0。 */
  function seatMask(clue, R, C) {
    const def = U[clue.t];
    if (!def) return 0;
    let m = 0;
    for (let s = 0; s < R * C; s++) if (def.u((s / C) | 0, s % C, R, C)) m |= 1 << s;
    return m;
  }

  // ---------- 解く仕組み ----------
  // dom[生徒] = 座れる席のビットの集まり。ヒントを 1 つずつ当てて、座れない席を消していく。
  // 種類と教室の大きさが同じなら、表は同じ。1度作ったら使い回す（問題づくりで何百回も使う）
  const tables = {};
  function tableFor(t, R, C) {
    const key = t + ':' + R + ':' + C;
    if (tables[key]) return tables[key];
    const N = R * C;
    let out;
    if (U[t]) {
      out = { m: seatMask({ t }, R, C) };
    } else if (B[t]) {
      const f = B[t].b;
      const rel = new Int32Array(N);
      const inv = new Int32Array(N);
      for (let x = 0; x < N; x++) {
        for (let y = 0; y < N; y++) {
          if (x === y) continue;
          if (f((x / C) | 0, x % C, (y / C) | 0, y % C, R, C)) {
            rel[x] |= 1 << y;
            inv[y] |= 1 << x;
          }
        }
      }
      out = { rel, inv };
    } else {
      const f = T[t].t;
      // ok[x * N + y] = a が x、b が y のとき、c が座れる席
      const ok = new Int32Array(N * N);
      for (let x = 0; x < N; x++) {
        for (let y = 0; y < N; y++) {
          if (x === y) continue;
          for (let z = 0; z < N; z++) {
            if (z === x || z === y) continue;
            if (f((x / C) | 0, x % C, (y / C) | 0, y % C, (z / C) | 0, z % C, R, C)) ok[x * N + y] |= 1 << z;
          }
        }
      }
      out = { ok };
    }
    tables[key] = out;
    return out;
  }
  function compile(clues, R, C) {
    return clues.map((cl) => {
      const tb = tableFor(cl.t, R, C);
      if (U[cl.t]) return { n: 1, a: cl.a, m: tb.m };
      if (B[cl.t]) return { n: 2, a: cl.a, b: cl.b, rel: tb.rel, inv: tb.inv };
      return { n: 3, a: cl.a, b: cl.b, c: cl.c, ok: tb.ok };
    });
  }
  function bits(m) {
    let n = 0;
    while (m) {
      m &= m - 1;
      n++;
    }
    return n;
  }
  /** ヒント 1 つを当てる。src を読んで dst をせばめる（同じ配列でもよい）。変わったら true。 */
  function applyClue(k, src, dst, N) {
    let changed = false;
    if (k.n === 1) {
      const d = dst[k.a] & k.m;
      if (d !== dst[k.a]) {
        dst[k.a] = d;
        changed = true;
      }
      return changed;
    }
    if (k.n === 2) {
      const da = src[k.a];
      const db = src[k.b];
      let na = 0;
      let nb = 0;
      for (let x = 0; x < N; x++) {
        if ((da >> x) & 1 && k.rel[x] & db) na |= 1 << x;
        if ((db >> x) & 1 && k.inv[x] & da) nb |= 1 << x;
      }
      if ((dst[k.a] & na) !== dst[k.a]) {
        dst[k.a] &= na;
        changed = true;
      }
      if ((dst[k.b] & nb) !== dst[k.b]) {
        dst[k.b] &= nb;
        changed = true;
      }
      return changed;
    }
    const da = src[k.a];
    const db = src[k.b];
    const dc = src[k.c];
    let na = 0;
    let nb = 0;
    let nc = 0;
    for (let x = 0; x < N; x++) {
      if (!((da >> x) & 1)) continue;
      for (let y = 0; y < N; y++) {
        if (!((db >> y) & 1)) continue;
        const z = k.ok[x * N + y] & dc;
        if (z) {
          na |= 1 << x;
          nb |= 1 << y;
          nc |= z;
        }
      }
    }
    if ((dst[k.a] & na) !== dst[k.a]) {
      dst[k.a] &= na;
      changed = true;
    }
    if ((dst[k.b] & nb) !== dst[k.b]) {
      dst[k.b] &= nb;
      changed = true;
    }
    if ((dst[k.c] & nc) !== dst[k.c]) {
      dst[k.c] &= nc;
      changed = true;
    }
    return changed;
  }
  /** 「1 つの席に 1 人」を当てる: 席が決まった人の席をほかの人から消す。1 人しか座れない席は、その人に決める。 */
  function applyAllDiff(src, dst, N) {
    let changed = false;
    for (let s = 0; s < N; s++) {
      const d = src[s];
      if (d && !(d & (d - 1))) {
        for (let o = 0; o < N; o++) {
          if (o !== s && dst[o] & d) {
            dst[o] &= ~d;
            changed = true;
          }
        }
      }
    }
    for (let x = 0; x < N; x++) {
      const bit = 1 << x;
      let who = -1;
      let n = 0;
      for (let s = 0; s < N; s++) {
        if (src[s] & bit) {
          who = s;
          n++;
          if (n > 1) break;
        }
      }
      if (n === 1 && dst[who] !== (dst[who] & bit)) {
        dst[who] &= bit;
        changed = true;
      }
      if (n === 0) {
        dst[0] = 0; // だれも座れない席がある = 行きづまり
        return true;
      }
    }
    return changed;
  }
  function dead(dom, N) {
    for (let s = 0; s < N; s++) if (!dom[s]) return true;
    return false;
  }
  function solved(dom, N) {
    for (let s = 0; s < N; s++) if (dom[s] & (dom[s] - 1)) return false;
    return true;
  }
  /** 変わらなくなるまで当てる。行きづまったら false。 */
  function propagate(dom, comp, N) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < comp.length; i++) {
        if (applyClue(comp[i], dom, dom, N)) changed = true;
      }
      if (applyAllDiff(dom, dom, N)) changed = true;
      if (dead(dom, N)) return false;
    }
    return true;
  }
  /** 解の数（limit まで数えたらやめる）。 */
  function countSolutions(clues, R, C, limit) {
    const N = R * C;
    const comp = compile(clues, R, C);
    const full = N >= 31 ? -1 : (1 << N) - 1;
    const start = new Int32Array(N).fill(full);
    let count = 0;
    const max = limit || 2;
    (function dfs(dom) {
      if (!propagate(dom, comp, N)) return;
      let pick = -1;
      let best = 99;
      for (let s = 0; s < N; s++) {
        const n = bits(dom[s]);
        if (n > 1 && n < best) {
          best = n;
          pick = s;
        }
      }
      if (pick < 0) {
        count++;
        return;
      }
      for (let x = 0; x < N && count < max; x++) {
        if (!((dom[pick] >> x) & 1)) continue;
        const next = dom.slice();
        next[pick] = 1 << x;
        dfs(next);
      }
    })(start);
    return count;
  }

  /**
   * むずかしさをはかる。人が解くときと同じように、ヒントを当てて席をせばめていく。
   * waves = 全部のヒントをいっせいに当てた回数（推理がつながる長さの目安）
   * shaves = 「もしここに座らせたら行きづまる」を使った回数（0 なら、仮に置かなくても解ける）
   * placed1 = 最初の 2 回で席が決まった人数（すぐ分かる人の数）
   */
  function grade(clues, R, C, maxShaves) {
    const stop = maxShaves === undefined ? 99 : maxShaves;
    const N = R * C;
    const comp = compile(clues, R, C);
    const full = (1 << N) - 1;
    let dom = new Int32Array(N).fill(full);
    let waves = 0;
    let shaves = 0;
    let placed1 = 0;
    for (let guard = 0; guard < 400; guard++) {
      // いっせいに当てる
      let moved = true;
      while (moved) {
        const next = dom.slice();
        moved = false;
        for (let i = 0; i < comp.length; i++) if (applyClue(comp[i], dom, next, N)) moved = true;
        if (applyAllDiff(dom, next, N)) moved = true;
        if (moved) {
          dom = next;
          waves++;
          if (waves === 2) for (let s = 0; s < N; s++) if (dom[s] && !(dom[s] & (dom[s] - 1))) placed1++;
        }
        if (dead(dom, N)) return { ok: false, waves, shaves, placed1 };
      }
      if (solved(dom, N)) return { ok: true, waves, shaves, placed1 };
      // 仮に置いて、行きづまる席を 1 つ消す
      let found = false;
      const order = [];
      for (let s = 0; s < N; s++) if (dom[s] & (dom[s] - 1)) order.push(s);
      order.sort((p, q) => bits(dom[p]) - bits(dom[q]) || p - q);
      for (let oi = 0; oi < order.length && !found; oi++) {
        const s = order[oi];
        for (let x = 0; x < N; x++) {
          if (!((dom[s] >> x) & 1)) continue;
          const trial = dom.slice();
          trial[s] = 1 << x;
          if (!propagate(trial, comp, N)) {
            dom[s] &= ~(1 << x);
            shaves++;
            if (shaves > stop) return { ok: false, waves, shaves, placed1 };
            found = true;
            break;
          }
        }
      }
      if (!found) return { ok: false, waves, shaves, placed1 };
    }
    return { ok: false, waves, shaves, placed1 };
  }

  // ---------- 段階 ----------
  // w = ヒントの種類ごとの出やすさ。fit = できた問題がこの段階に合うか（0 が合格、数が大きいほど遠い）。
  const BASIC = { win: 5, cor: 5, front: 5, back: 5, next: 7, behind: 6 };
  const NEG = { notnext: 1, notwin: 1, notcor: 1, notfront: 1, notback: 1, notsamerow: 1, notsamecol: 1, apart: 1 };
  const EITHER = { ewin: 1, ecor: 1, efront: 1, eback: 1, nexteither: 1, edge: 1, fb: 1 };
  const TIERS = [
    null,
    // 1: 6 席。場所のヒントと「となり」「すぐ後ろ」だけ
    { R: 2, C: 3, w: Object.assign({ cwf: 1, ccf: 1, cwb: 1, ccb: 1 }, BASIC), corners: 1, min: 4, max: 5, waves: [2, 5], shaves: [0, 0], tries: 24 },
    // 2: 6 席。「となりにしない」「より前」「同じ列」が入る
    {
      R: 2, C: 3,
      w: Object.assign({}, BASIC, { win: 3, cor: 3, front: 3, back: 3, notnext: 5, ahead: 6, samerow: 5, samecol: 6, wnext: 4, mid: 2 }),
      corners: 0, min: 4, max: 6, waves: [3, 7], shaves: [0, 0], tries: 24, soft: { notnext: 1, ahead: 1, samerow: 1 },
    },
    // 3: 9 席
    {
      R: 3, C: 3,
      w: Object.assign({}, BASIC, { cwf: 1, ccf: 1, cwb: 1, ccb: 1, notnext: 3, ahead: 5, samerow: 5, samecol: 5, wnext: 5, front2: 6, mid: 3, between: 3 }),
      corners: 1, min: 6, max: 8, waves: [3, 7], shaves: [0, 0], tries: 24, soft: { front2: 1, notnext: 1 },
    },
    // 4: 9 席。「〜ではない」「どちらか」が入る
    {
      R: 3, C: 3,
      w: {
        win: 3, cor: 3, front: 3, back: 3, next: 6, behind: 6, notnext: 4, ahead: 5, samerow: 4, samecol: 4, wnext: 4, leftof: 4,
        front2: 5, mid: 3, between: 4, notwin: 3, notcor: 3, notfront: 3, notback: 3, edge: 3, fb: 3, fbnext: 4, diag: 4, anycorner: 3,
        ewin: 2, ecor: 2, efront: 2, eback: 2, nexteither: 3,
      },
      corners: 0, min: 6, max: 9, waves: [5, 12], shaves: [0, 1], tries: 28, soft: Object.assign({ front2: 1 }, NEG, EITHER),
    },
    // 5: 12 席。種類は 3 と同じくらい
    {
      R: 3, C: 4,
      w: Object.assign({}, BASIC, {
        cwf: 1, ccf: 1, cwb: 1, ccb: 1, notnext: 2, ahead: 4, samerow: 4, samecol: 5, wnext: 6, leftof: 3, front2: 6, mid: 3, between: 4, fbnext: 4,
      }),
      corners: 1, min: 8, max: 11, waves: [4, 9], shaves: [0, 0], tries: 28, soft: { front2: 1, notnext: 1 },
    },
    // 6: 12 席。「〜ではない」「どちらか」が入り、推理が長くなる
    {
      R: 3, C: 4,
      w: {
        win: 3, cor: 3, front: 3, back: 3, next: 6, behind: 6, notnext: 3, ahead: 4, samerow: 4, samecol: 4, wnext: 5, leftof: 4,
        front2: 5, mid: 3, between: 5, notwin: 2, notcor: 2, notfront: 2, notback: 2, edge: 3, fb: 3, fbnext: 5, diag: 5, anycorner: 3,
        apart: 2, ewin: 2, ecor: 2, efront: 2, eback: 2, nexteither: 3, notsamerow: 2, notsamecol: 2,
      },
      corners: 0, min: 8, max: 12, waves: [7, 14], shaves: [0, 1], tries: 32, soft: Object.assign({ front2: 1 }, NEG, EITHER),
    },
    // 7: 12 席。場所がすぐ決まるヒントは少なく、「もしここなら」を考える
    {
      R: 3, C: 4,
      w: {
        win: 2, cor: 2, front: 2, back: 2, next: 5, behind: 5, notnext: 4, ahead: 5, samerow: 4, samecol: 4, wnext: 4, leftof: 5,
        front2: 4, mid: 3, between: 4, notwin: 3, notcor: 3, notfront: 3, notback: 3, edge: 4, fb: 4, fbnext: 5, diag: 5, anycorner: 4,
        apart: 3, ewin: 3, ecor: 3, efront: 3, eback: 3, nexteither: 4, notsamerow: 3, notsamecol: 3,
      },
      corners: 0, min: 8, max: 13, waves: [8, 30], shaves: [1, 4], tries: 36, soft: Object.assign({ front2: 1 }, NEG, EITHER),
    },
  ];
  const MAX_TIER = TIERS.length - 1;

  /** 正解の並びに合うヒントの候補を、全部ならべる。 */
  function candidates(sol, tier, glasses, rnd) {
    const R = tier.R;
    const C = tier.C;
    const N = R * C;
    const row = (s) => (sol[s] / C) | 0;
    const col = (s) => sol[s] % C;
    const out = [];
    Object.keys(tier.w).forEach((t) => {
      const w = tier.w[t];
      const def = U[t] || B[t] || T[t];
      if (def.need && !def.need(R, C)) return;
      if (U[t]) {
        for (let a = 0; a < N; a++) {
          if (def.glasses && !glasses[a]) continue;
          if (def.u(row(a), col(a), R, C)) out.push({ t, a, w });
        }
      } else if (B[t]) {
        for (let a = 0; a < N; a++) {
          for (let b = 0; b < N; b++) {
            if (a === b || (def.sym && a > b)) continue;
            const f = def.xor || def.b;
            if (!f(row(a), col(a), row(b), col(b), R, C)) continue;
            const cl = { t, a, b, w };
            if (def.sym && rnd() < 0.5) {
              cl.a = b;
              cl.b = a;
            }
            if (def.alt && rnd() < 0.5) cl.v = 1;
            out.push(cl);
          }
        }
      } else {
        for (let a = 0; a < N; a++) {
          for (let b = 0; b < N; b++) {
            for (let c = b + 1; c < N; c++) {
              if (a === b || a === c) continue;
              const f = def.xor || def.t;
              if (!f(row(a), col(a), row(b), col(b), row(c), col(c), R, C)) continue;
              out.push(rnd() < 0.5 ? { t, a, b, c, w } : { t, a, b: c, c: b, w });
            }
          }
        }
      }
    });
    return out;
  }

  /** 1 回ぶんの問題づくり。できなければ null。 */
  function build(rnd, tier, glasses) {
    const R = tier.R;
    const C = tier.C;
    const N = R * C;
    const seats = [];
    for (let i = 0; i < N; i++) seats.push(i);
    const sol = shuffled(seats, rnd); // sol[生徒] = 席
    const cands = candidates(sol, tier, glasses, rnd);
    // 出やすさで並べる（割り算だけなので、どの端末でも同じ順になる）
    // 種類ごとの数でならす: 当てはまる組が多い種類（「より前の列」など）ばかりにならないように
    const per1 = {};
    cands.forEach((c) => {
      per1[c.t] = (per1[c.t] || 0) + 1;
    });
    cands.forEach((c, i) => {
      c.key = (rnd() * per1[c.t]) / c.w;
      c.i = i;
    });
    cands.sort((p, q) => p.key - q.key || p.i - q.i);
    const CORNERS = { cwf: 1, ccf: 1, cwb: 1, ccb: 1 };
    const per = new Array(N).fill(0);
    const unary = new Array(N).fill(0);
    let corners = 0;
    const picked = [];
    let unique = false;
    const cap = N <= 6 ? 3 : 4;
    for (let i = 0; i < cands.length; i++) {
      const cl = cands[i];
      const who = students(cl);
      if (who.some((s) => per[s] >= cap)) continue;
      if (CORNERS[cl.t]) {
        if (corners >= tier.corners || unary[cl.a]) continue;
      }
      if (U[cl.t] && unary[cl.a] >= 2) continue;
      picked.push(cl);
      who.forEach((s) => per[s]++);
      if (U[cl.t]) unary[cl.a]++;
      if (CORNERS[cl.t]) {
        corners++;
        unary[cl.a] = 9;
      }
      if (picked.length >= N - 2 && countSolutions(picked, R, C, 2) === 1) {
        unique = true;
        break;
      }
    }
    if (!unique) return null;
    // なくても解が 1 つのままのヒントを取りのぞく
    // 取りのぞく順: 段階ごとの「残したい種類」（soft）は後回しにして、できるだけ残す
    const soft = tier.soft || {};
    const order = shuffled(picked.map((_, i) => i), rnd);
    order.sort((p, q) => (soft[picked[p].t] ? 1 : 0) - (soft[picked[q].t] ? 1 : 0));
    const keep = picked.map(() => true);
    for (let i = 0; i < order.length; i++) {
      keep[order[i]] = false;
      const rest = picked.filter((_, j) => keep[j]);
      if (countSolutions(rest, R, C, 2) !== 1) keep[order[i]] = true;
    }
    const clues = shuffled(
      picked.filter((_, j) => keep[j]).map((c) => {
        const o = { t: c.t, a: c.a };
        if (c.b !== undefined) o.b = c.b;
        if (c.c !== undefined) o.c = c.c;
        if (c.v) o.v = 1;
        return o;
      }),
      rnd,
    );
    return { R, C, N, solution: sol, clues };
  }

  function fitOf(tier, p, g) {
    if (!g.ok) return 1e6;
    let d = 0;
    const n = p.clues.length;
    if (n < tier.min) d += (tier.min - n) * 3;
    if (n > tier.max) d += (n - tier.max) * 3;
    if (g.waves < tier.waves[0]) d += tier.waves[0] - g.waves;
    if (g.waves > tier.waves[1]) d += g.waves - tier.waves[1];
    if (g.shaves < tier.shaves[0]) d += (tier.shaves[0] - g.shaves) * 2;
    if (g.shaves > tier.shaves[1]) d += (g.shaves - tier.shaves[1]) * 4;
    // 席が 1 つに決まるヒントばかりにしない: すぐ決まる人は半分まで
    const half = Math.ceil(p.N / 2);
    if (g.placed1 > half) d += (g.placed1 - half) * 2;
    return d;
  }

  /**
   * 問題を作る。同じ seed・tier・glasses なら同じ問題。
   * 返すもの: { R, C, N, solution[生徒] = 席, clues[], tier, grade }。解はかならず 1 つ。
   */
  function generate(seed, tierId, glasses) {
    const id = Math.max(1, Math.min(MAX_TIER, tierId | 0));
    const tier = TIERS[id];
    const gl = glasses || [];
    let best = null;
    for (let k = 0; k < tier.tries; k++) {
      const rnd = mulberry32(hash32((seed >>> 0) ^ hash32(k * 7919 + id * 131 + 17)));
      const p = build(rnd, tier, gl);
      if (!p) continue;
      const g = grade(p.clues, p.R, p.C, tier.shaves[1] + 2);
      const fit = fitOf(tier, p, g);
      if (!best || fit < best.fit) best = { p, g, fit, k: k + 1 };
      if (fit === 0) break;
    }
    if (!best) {
      // ここには来ないはず。念のため、かならず 1 つに決まる問題を返す
      const rnd = mulberry32(hash32(seed >>> 0));
      const N = tier.R * tier.C;
      const seats = [];
      for (let i = 0; i < N; i++) seats.push(i);
      const sol = shuffled(seats, rnd);
      const clues = [];
      for (let a = 0; a < N; a++) {
        for (let b = 0; b < N; b++) {
          if (a === b) continue;
          if (((sol[a] / tier.C) | 0) < ((sol[b] / tier.C) | 0)) clues.push({ t: 'ahead', a, b });
          if (sol[a] % tier.C < sol[b] % tier.C) clues.push({ t: 'leftof', a, b });
        }
      }
      const keep = clues.map(() => true);
      for (let i = clues.length - 1; i >= 0; i--) {
        keep[i] = false;
        if (countSolutions(clues.filter((_, j) => keep[j]), tier.R, tier.C, 2) !== 1) keep[i] = true;
      }
      const p = { R: tier.R, C: tier.C, N, solution: sol, clues: clues.filter((_, j) => keep[j]) };
      best = { p, g: grade(p.clues, p.R, p.C), fit: 99 };
    }
    best.p.tier = id;
    best.p.grade = best.g;
    best.p.fit = best.fit;
    best.p.tries = best.k;
    return best.p;
  }

  /** はじめての人のための、れんしゅうの 1 問（4 席・いつも同じ）。 */
  function tutorial() {
    return {
      R: 2, C: 2, N: 4, tier: 0,
      solution: [0, 1, 3, 2],
      clues: [
        { t: 'cwf', a: 0 },
        { t: 'next', a: 1, b: 0 },
        { t: 'behind', a: 2, b: 1 },
      ],
      grade: { ok: true, waves: 3, shaves: 0, placed1: 2 },
    };
  }

  const api = {
    mulberry32, hash32, makeRoster, generate, tutorial, countSolutions, grade, clueHolds, violations, seatMask, students, clueParts, clueText,
    TIERS, MAX_TIER, NAMES, COLORS, SHAPES,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SekigaeLogic = api;
})(typeof self !== 'undefined' ? self : this);
