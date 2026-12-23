/*
 * 「自動で進む」: 押さずに見ているだけで、1万年まで。
 * 1000年に1度のことは、くじで決まる。3つのできごとと「何もしない」の4つは、どれも同じだけ出る（よく見える島になるように、えらんだりはしない）。
 * カメラは、年表に新しい行がふえた所へ寄り、何もないあいだは、島をめぐって、いる子を順に見せる。
 */

/** くじ。読む時間、しるしが動く時間、決まってから待つ時間（秒）。 */
export const LOT = { slow: [2.6, 2.2, 1], fast: [0.9, 1.1, 0.6] };
/** くじの、いまのしるしの場所（まだなら -1）と、もう決まったか。n は数、win は当たり。 */
export function lotAt(t, n, win, pace, calm = false) {
  const [read, roll, rest] = LOT[pace];
  if (t < read) return { on: -1, over: false };
  const p = Math.min(1, (t - read) / roll);
  const hops = n * 2 + win;
  return { on: calm ? (p < 1 ? -1 : win) : Math.floor(hops * (1 - (1 - p) ** 2) + 1e-9) % n, over: t >= read + roll + rest };
}

/** 年表の行の、見せる順。同じ年にいくつもあれば、前のものから。 */
const RANK = ['event', 'arrive', 'end', 'last', 'land', 'kind', 'after', 'lost', 'find', 'start', 'none'];
const rank = (s) => (RANK.indexOf(s.type) + 1 || RANK.length) - 1;
/** 1つの場面の長さ（秒）。文を読みおわるくらい。 */
export const lengthOfShot = (text, fast) => {
  const s = Math.min(6.4, Math.max(3.6, 1.7 + String(text).length / 11));
  return fast ? s * 0.6 : s;
};

/**
 * カメラの番。cue(行) で見せたいことをわたし、step で、次の場面になったときだけ、その場面を返す。
 * 場面: { type, text, gen, id?（この子を追う）, home?（この場所を見わたす）, still?（まだ本当か。false なら見せない） }。type が one・wide のものは、何もないあいだの見まわり。
 */
export function createDirector(rnd = Math.random) {
  let [cues, now, t, n] = [[], null, 0, 0];
  const shown = new Map(); // 場所・種類を、さいごに見せたのは何番目か
  const old = (key) => shown.get(key) ?? -1;
  const oldest = (list, key) => {
    const least = Math.min(...list.map((q) => old(key(q))));
    const pool = list.filter((q) => old(key(q)) === least);
    return pool[Math.floor(rnd() * pool.length)];
  };
  /** 見まわり: しばらく見ていない場所の、まだ見せていない種類の子。4回に1回は、場所ぜんたい。 */
  function tour(folk) {
    if (!folk.length) return null;
    const home = oldest([...new Set(folk.map((q) => q.home))], (h) => h);
    const here = folk.filter((q) => q.home === home);
    if (n % 4 === 3) return { type: 'wide', home };
    const q = oldest(here, (c) => `k${c.kind}`);
    return { type: 'one', id: q.id, home, kind: q.kind };
  }
  function start(shot) {
    [now, t] = [shot, 0];
    n++;
    if (shot.home) shown.set(shot.home, n);
    if (shot.kind !== undefined) shown.set(`k${shot.kind}`, n);
    return shot;
  }
  return {
    cue: (shot) => void cues.push(shot),
    clear: () => ([cues, now, t] = [[], null, 0]),
    /** 追っていた子が、いなくなった。少しだけ見とどけて、次へ。 */
    gone: () => now && (now.len = Math.min(now.len, t + 1.5)),
    get now() {
      return now;
    },
    /** folk: いま生きている子。words(場面): 見まわりの場面に付ける文。 */
    step(dt, { gen, fast, folk, words }) {
      t += dt;
      // 古くなった行は、もう見せない（年表には残っている）
      cues = cues.filter((q) => q.gen >= gen - (fast ? 6 : 2) && q.still?.() !== false).sort((a, b) => rank(a) - rank(b) || b.gen - a.gen);
      const idle = now && (now.type === 'one' || now.type === 'wide');
      if (now && t < now.len && !(idle && cues.length && t > 1.8)) return null;
      let next = cues.shift();
      if (next?.id && !folk.some((q) => q.id === next.id)) {
        // その子が、もういないとき: 同じ場所の、同じ種類の子。それもいなければ、場所を見わたす
        next = { ...next, id: folk.find((q) => q.kind === next.kind && q.home === next.home)?.id };
      }
      if (!next) {
        const shot = tour(folk);
        if (!shot) return null;
        next = { ...shot, gen, ...words(shot) };
      }
      return start({ ...next, len: lengthOfShot(next.text, fast) });
    },
  };
}

/** 見ているあいだ、画面が暗くならないようにする。使えない端末では、何もしない。 */
export function createLight(nav = globalThis.navigator, clock = () => performance.now()) {
  let [want, lock, asking, after] = [false, null, false, 0];
  async function ask() {
    if (asking || lock || !nav?.wakeLock || clock() < after) return;
    asking = true;
    try {
      const got = await nav.wakeLock.request('screen');
      if (want) {
        lock = got;
        got.addEventListener?.('release', () => lock === got && (lock = null)); // ほかのタブへ行くと、ブラウザが切る
      } else got.release();
    } catch {
      after = clock() + 30000; // 電池が少ないときなど。しばらくしてから、もう一度
    }
    asking = false;
  }
  return (on) => {
    want = !!on;
    if (want) return void ask();
    const held = lock;
    lock = null;
    held?.release()?.catch?.(() => {});
  };
}
