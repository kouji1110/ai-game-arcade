/*
 * 指（かマウス）の動きから、拍をひろう。下へ振って、止まったか、上へ返ったところが拍。
 * 大きさは下へ動いた長さ。画面のことは unit（いまの画面での1めもり、px）だけを知っている。
 */
export function strokes(unit) {
  let [top, low, peak, down, rose, last] = [null, 0, 0, false, true, null];
  const sizeOf = (px) => { const u = px / unit(); return u < 0.9 ? 0 : u < 2.1 ? 1 : u < 3.5 ? 2 : 3; };
  const fire = () => {
    down = false;
    rose = false;
    const px = low - top;
    top = low;
    return { size: sizeOf(px), px };
  };
  return {
    reset() { top = null; down = false; rose = true; last = null; },
    /** いま振りおろしている長さ（px）。絵が使う */
    depth: () => (down ? low - top : 0),
    sizeOf,
    /** いまの振りの、いちばん上（px） */
    top: () => top,
    /** 動いた。拍なら { size } を返す */
    move(t, y) {
      if (top === null || !last) { top = y; low = y; last = { t, y, v: 0 }; return null; }
      const dt = Math.max(1, t - last.t);
      const v = last.v * 0.4 + ((y - last.y) / dt) * 0.6;
      last = { t, y, v };
      if (!down) {
        if (y < top) top = y;
        if (!rose && low - y > 7) { rose = true; top = y; }
        if (rose && y - top > Math.max(12, unit() * 0.3)) { down = true; peak = v; low = y; }
        return null;
      }
      if (y > low) low = y;
      peak = Math.max(peak, v);
      return low - y > 3 || v < peak * 0.22 ? fire() : null;
    },
    /** 動かないまま時間がたった（指を止めた） */
    tick: (t) => (down && last && t - last.t > 48 ? fire() : null),
  };
}
