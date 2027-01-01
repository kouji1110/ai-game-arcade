/**
 * 前髪の計算。長さはすべて mm、(0, 0) は髪のはえぎわのまん中、y は下向き。画面のことは何も知らない。
 * ぬれた髪は len の長さでまっすぐ下がる。かわくと、束ごとの割合 s だけちぢんではね上がる。くじはない。
 */
export const HALF = 60;
/** はえぎわ */
export const rootY = (x) => 10 * (x / HALF) ** 2;
/** かわいた髪を切ると、はさみから逃げてこれだけずれる。小さくすると「先にかわかして、線をなぞる」だけで終わる */
const SLIP = 14;

export function open(stage) {
  const n = stage.n ?? 54;
  const locks = Array.from({ length: n }, (_, i) => {
    const x = -HALF + (2 * HALF * (i + 0.5)) / n;
    const hop = (stage.hops ?? []).reduce((a, h) => a + h.s * Math.exp(-(((x - h.x) / h.w) ** 2)), 0);
    const lean = (stage.hops ?? []).reduce((a, h) => a + (h.lean ?? 0) * Math.exp(-(((x - h.x) / h.w) ** 2)), 0);
    const s = (stage.s ?? 0) + hop;
    const hole = stage.hole && Math.abs(x - stage.hole.x) < stage.hole.w;
    const dry = hole ? stage.hole.y - rootY(x) : 88 + (stage.long ?? 0) + 5 * wob(i, 1) - rootY(x) * 0.6;
    return { x, s, lean, wave: stage.wave ?? 0, len: dry / (1 - s), cut: !!hole, no: i };
  });
  /** @type {(typeof locks[number] & { pin?: boolean })[]} */
  const all = locks;
  return { stage, locks: all, pin: /** @type {number | undefined} */ (undefined), wet: 0, dries: stage.dries ?? 0, snips: 0, cutMm: 0, t: 0 };
}
/** 束の番号から決まる、−1〜1 のばらつき */
export const wob = (i, k) => {
  const v = Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);
  return (v - Math.floor(v)) * 2 - 1;
};
/** いま見えている長さ。wet は 1（ぬれている）〜0（かわいた） */
export const shown = (l, wet) => l.len * (1 - l.s * (1 - wet));
/** 束の、はえぎわから d の所の横の位置 */
export const xAt = (l, d, wet) => l.x + (1 - wet) * (l.lean * (Math.max(0, d) / 60) ** 1.5 + l.wave * Math.sin(d * 0.13 + l.x * 0.05));
export const tipOf = (l, wet) => {
  const d = shown(l, wet);
  return { x: xAt(l, d, wet), y: rootY(l.x) + d };
};
/**
 * はさみが a から b へ動いた。通った所の束が切れる。
 * @returns {{ lock: any, from: number, to: number }[]} 切れて落ちた部分（はえぎわからの長さ）
 */
export function cut(g, a, b) {
  const fell = [];
  if (a.x === b.x) return fell;
  for (const l of g.locks) {
    if (l.pin) continue;
    const r = rootY(l.x);
    const f = (q) => q.x - xAt(l, q.y - r, g.wet);
    let p = a;
    let fp = f(a);
    for (let k = 1; k <= 6; k++) {
      const q = { x: a.x + ((b.x - a.x) * k) / 6, y: a.y + ((b.y - a.y) * k) / 6 };
      const fq = f(q);
      if (fp === 0 || fp * fq < 0) {
        const u = fp / (fp - fq || 1);
        let d = p.y + (q.y - p.y) * u - r;
        const now = shown(l, g.wet);
        if (g.wet < 0.5 && (l.s > 0.01 || l.wave)) d += SLIP * wob(l.no, 7 + g.snips);
        if (d < now && d > -12) {
          const to = Math.max(4, d);
          if (to < now) {
            fell.push({ lock: l, from: to, to: now });
            g.cutMm += now - to;
            l.len = to / (1 - l.s * (1 - g.wet));
            l.cut = true;
          }
        }
        break;
      }
      p = q;
      fp = fq;
    }
  }
  if (fell.length) g.snips += 1;
  return fell;
}
/** 顔の動き（mm）。くしゃみの人は、合図のあとで頭ごと下がる。子どもは、ゆれている */
export const SNEEZE = { every: 3.7, sign: 1.9, go: 2.85, end: 3.35 };
export function sway(stage, t) {
  if (stage.twist === 'kid') return { x: 13 * Math.sin(t * 1.15) + 5 * Math.sin(t * 2.7), y: 4 * Math.sin(t * 1.9), sign: false, go: false };
  if (stage.twist === 'wiggle') return { x: 5 * Math.sin(t * 0.9) + 1.5 * Math.sin(t * 2.3), y: 1.5 * Math.sin(t * 1.6), sign: false, go: false };
  if (stage.twist === 'lag') return { x: 5 * Math.sin(t * 0.7), y: 8 * Math.sin(t * 1.25), sign: false, go: false };
  if (stage.twist !== 'sneeze') return { x: 0, y: 0, sign: false, go: false };
  const u = t % SNEEZE.every;
  const go = u >= SNEEZE.go && u < SNEEZE.end;
  const k = go ? Math.sin(((u - SNEEZE.go) / (SNEEZE.end - SNEEZE.go)) * Math.PI) : 0;
  const sign = u >= SNEEZE.sign && u < SNEEZE.go;
  return { x: 0, y: k * 24 - (sign ? ((u - SNEEZE.sign) / (SNEEZE.go - SNEEZE.sign)) * 5 : 0), sign, go };
}
/** 画面を鏡にした回で、映るのがおくれる秒 */
export const LAG = 0.5;
/** 線（かわいたときに、毛先があってほしい高さ）。線のない席では undefined */
export const lineAt = (stage, x) => stage.line?.(x);

/** 髪どめ: 短くなりすぎた1か所を、横へながしてとめる。1回に1つ。とめた所は、切れず、量らない */
export const PIN = 13;
/** とめるなら、ここ（mm）。まわりより短い所がなければ null */
export function pinSpot(g) {
  if (!g.stage.s || !g.stage.line || g.stage.reach || g.pin !== undefined) return null;
  const err = g.locks.map((l) => rootY(l.x) + shown(l, 0) - lineAt(g.stage, l.x));
  const mid = [...err].sort((a, b) => a - b)[Math.floor(err.length / 2)];
  let best = null;
  for (let x = -44; x <= 44; x += 2) {
    const q = err.filter((_, i) => Math.abs(g.locks[i].x - x) < PIN);
    const mean = q.reduce((a, b) => a + b, 0) / q.length;
    // ばらばらなだけの所は、とめない
    if (q.filter((e) => e < mid - 3).length < q.length * 0.7) continue;
    if (!best || mean < best.mean) best = { x, mean };
  }
  return best && best.mean < -4.5 && best.mean < mid - 3.5 ? best.x : null;
}
export function pin(g, x) {
  if (x === null || x === undefined) return;
  g.pin = x;
  for (const l of g.locks) l.pin = Math.abs(l.x - x) < PIN;
}

const clamp60 = (x) => Math.max(-HALF, Math.min(HALF, x));
/** できあがり。err は線とのずれ（＋は長すぎ、−は切りすぎ） */
export function judge(g) {
  const tips = g.locks.map((l) => rootY(l.x) + shown(l, 0));
  const flat = [...tips].sort((a, b) => a - b)[Math.floor(tips.length / 2)];
  const { reach } = g.stage;
  const at = g.locks.map((l, i) => i).filter((i) => !g.locks[i].pin);
  const err = at.map((i) => {
    const l = g.locks[i];
    if (!reach) return tips[i] - (lineAt(g.stage, l.x) ?? flat);
    // 段のすぐ横の束は、となりの段に合っていればよい
    const near = [-1, -0.5, 0, 0.5, 1].map((k) => lineAt(g.stage, clamp60(l.x + k * reach)));
    return tips[i] - Math.max(Math.min(...near), Math.min(Math.max(...near), tips[i]));
  });
  const mean = err.reduce((a, b) => a + b, 0) / err.length;
  const off = err.reduce((a, b) => a + Math.abs(b), 0) / err.length;
  // かたむき: 端から端までで何 mm ちがうか
  const xx = at.reduce((a, i) => a + g.locks[i].x ** 2, 0);
  const tilt = (at.reduce((a, i, k) => a + g.locks[i].x * err[k], 0) / xx) * 2 * HALF;
  const rest = err.map((e, i) => e - mean - (tilt * g.locks[at[i]].x) / (2 * HALF));
  const rough = Math.sqrt(rest.reduce((a, b) => a + b * b, 0) / rest.length);
  const mid = [...rest].sort((a, b) => a - b)[Math.floor(rest.length / 2)];
  const run = (ok) => {
    let best = 0;
    let n = 0;
    for (const e of rest) best = Math.max(best, (n = ok(e) ? n + 1 : 0));
    return best;
  };
  const deep = run((e) => e < mid - 9);
  const left = run((e) => e > mid + 13);
  const shape =
    mean > 14 ? 'long'
    : mean < -15 ? 'bald'
    : deep >= 2 && deep <= err.length * 0.4 ? 'window'
    : left >= 1 && left <= err.length * 0.25 ? 'left'
    : Math.abs(tilt) > 13 ? 'slant'
    : rough > 4.6 ? 'saw'
    : mean < -4.5 ? 'short'
    : mean > 5 ? 'more'
    : 'good';
  // とめた写真は、いちばん上の「美容院みたい」にはならない
  const grade = off <= 3 && g.pin === undefined ? 3 : off <= 5.5 ? 2 : off <= 9.5 ? 1 : 0;
  return { off, mean, tilt, rough, shape, grade, tips };
}
