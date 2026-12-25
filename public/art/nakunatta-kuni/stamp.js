/* 1枚の切手。目打ち、わく、国の名前と値段、上から押した数字、消印。
   KITTE.print(切手, 大きさ) → canvas。たて長は 480×576、よこ長は 576×480 に大きさをかけたもの */
(() => {
  'use strict';
  const { Plate, engrave, sheet } = globalThis.HORI;
  const PAPER = '#f4ead4', BLACK = '#1b1a1c';
  const MIN = 'KuniMin, "Hiragino Mincho ProN", serif', FAT = 'KuniFat, "Hiragino Sans", sans-serif', PEN = 'KuniPen, "Hiragino Sans", sans-serif';
  const sizeOf = (st) => (st.shape === 'l' ? [576, 480] : [480, 576]);

  /** 目打ちの形 */
  function cut(c, W, H) {
    const P = 24, r = 7.4; c.beginPath(); c.moveTo(0, 0);
    for (let x = P / 2; x < W; x += P) c.arc(x, 0, r, Math.PI, 0, true);
    c.lineTo(W, 0); for (let y = P / 2; y < H; y += P) c.arc(W, y, r, -Math.PI / 2, Math.PI / 2, true);
    c.lineTo(W, H); for (let x = W - P / 2; x > 0; x -= P) c.arc(x, H, r, 0, Math.PI, true);
    c.lineTo(0, H); for (let y = H - P / 2; y > 0; y -= P) c.arc(0, y, r, Math.PI / 2, -Math.PI / 2, true);
    c.closePath();
  }
  function word(c, text, x, y, size, wide, font, color, align = 'center') {
    c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.font = `${font === MIN ? 700 : 400} ${size}px ${font}`;
    const w = c.measureText(text).width, k = Math.min(1, wide / w);
    c.save(); c.translate(x, y); c.scale(k, 1); c.fillText(text, 0, 0); c.restore();
    return w * k;
  }
  const frameOf = (st) => (st.hand || st.pic.kind === 'child' ? 'none' : (st.made ?? st.year) < 1922 ? 'old' : (st.made ?? st.year) < 1948 ? 'mid' : 'new');

  /** まん中の絵を、1色の線にして置く。upside なら、さかさまに */
  function vignette(c, st, x, y, w, h, k, ink) {
    const p = new Plate(w, h, k); globalThis.KESHIKI.draw(p, st.pic);
    let pic;
    if (st.pic.kind === 'child' || st.hand) { // ほらずに、そのまま刷る
      pic = sheet(p.tone.width, p.tone.height); const g = pic.getContext('2d'), d = p.t.getImageData(0, 0, pic.width, pic.height), n = parseInt(ink.slice(1), 16);
      for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i]; d.data[i] = n >> 16; d.data[i + 1] = (n >> 8) & 255; d.data[i + 2] = n & 255; d.data[i + 3] = 255 - v; }
      g.putImageData(d, 0, 0);
    } else pic = engrave(p, ink, 4.1);
    c.save(); c.translate(x + w / 2, y + h / 2); if (st.upside) c.rotate(Math.PI); c.drawImage(pic, -w / 2, -h / 2, w, h); c.restore();
  }
  function print(st, k = 1) {
    const [W, H] = sizeOf(st), out = sheet(Math.round(W * k), Math.round(H * k)), c = out.getContext('2d');
    c.scale(k, k); c.save(); cut(c, W, H); c.clip(); c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
    const ink = st.ink, second = st.ink2 ?? ink, kind = frameOf(st), M = 26, value = `${st.value}`;
    const price = (x, y, size, wide, color, align) => word(c, `${value}${st.unit}`, x, y, size, wide, MIN, color, align);
    if (kind === 'old') {
      // 線でうめた太いわくと、角の値段
      const p = new Plate(W - M * 2, H - M * 2, k), w = p.w, h = p.h, B = 50, top = 66, foot = 74;
      p.fill(new Path2D(`M0 0H${w}V${h}H0Z`), 0.5, 45);
      const g = engrave(p, ink, 4.1); c.drawImage(g, M, M, w, h);
      c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(M, M, w, h); c.lineWidth = 1.2; c.strokeRect(M + 6, M + 6, w - 12, h - 12);
      const x = M + B - 12, y = M + top, iw = w - (B - 12) * 2, ih = h - top - foot, shape = new Path2D();
      if (st.shape === 'p') shape.ellipse(x + iw / 2, y + ih / 2, iw / 2, ih / 2, 0, 0, 7); else shape.roundRect(x, y, iw, ih, 26);
      c.save(); c.fillStyle = PAPER; c.fill(shape); c.clip(shape); vignette(c, st, x, y, iw, ih, k, second); c.restore();
      c.lineWidth = 6; c.stroke(shape); c.lineWidth = 1.6; c.strokeStyle = PAPER; c.stroke(shape); c.strokeStyle = ink;
      c.fillStyle = ink; c.beginPath(); c.roundRect(M + 12, M + 11, w - 24, 47, 8); c.fill(); word(c, st.name, W / 2, M + 35.5, 36, w - 60, MIN, PAPER);
      for (const s of [0, 1]) { const q = M + 12 + s * (w - 24 - 122); c.fillStyle = PAPER; c.beginPath(); c.roundRect(q, H - M - 68, 122, 57, 9); c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke(); word(c, value, q + 61, H - M - 38, 44, 106, MIN, ink); }
      c.fillStyle = ink; c.beginPath(); c.roundRect(M + 142, H - M - 58, w - 284, 41, 7); c.fill(); word(c, st.unit, W / 2, H - M - 37, 29, w - 300, MIN, PAPER);
    } else if (kind === 'mid') {
      const w = W - M * 2, top = 62, foot = 62; c.strokeStyle = ink; c.fillStyle = ink;
      c.fillRect(M, M, w, top); c.fillRect(M, H - M - foot, w, foot); word(c, st.name, W / 2, M + top / 2 + 2, 41, w - 34, MIN, PAPER);
      const y = M + top + 7, h = H - M * 2 - top - foot - 14; vignette(c, st, M + 7, y, w - 14, h, k, second); c.lineWidth = 3; c.strokeRect(M + 1.5, M + 1.5, w - 3, H - M * 2 - 3); c.lineWidth = 1.4; c.strokeRect(M + 7, y, w - 14, h);
      word(c, '郵便', M + 20, H - M - foot / 2 + 1, 29, 80, MIN, PAPER, 'left'); price(W - M - 18, H - M - foot / 2 + 1, 44, w - 130, PAPER, 'right');
    } else if (kind === 'new') {
      const w = W - M * 2, foot = 74, h = H - M * 2 - foot; vignette(c, st, M, M, w, h, k, second); c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(M, M, w, h);
      const nw = Math.min(w * 0.62, 280); word(c, st.name, M + 2, H - M - foot / 2 + 8, 35, nw, MIN, ink, 'left'); price(W - M - 2, H - M - foot / 2 + 7, 47, w - nw - 14, ink, 'right');
    } else {
      const w = W - M * 2, top = 58; vignette(c, st, M, M + top, w, H - M * 2 - top, k, ink); const f = st.hand ? FAT : PEN;
      word(c, st.name, M + 4, M + 25, 36, w * 0.6, f, ink, 'left'); price(W - M - 4, M + 25, 38, w * 0.36, ink, 'right');
      if (st.hand) { c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.moveTo(M - 3, M + top); c.lineTo(W - M + 2, M + top - 3); c.lineTo(W - M - 1, H - M + 2); c.lineTo(M, H - M - 2); c.closePath(); c.stroke(); }
    }
    if (st.mourning) { c.strokeStyle = BLACK; c.lineWidth = 15; c.strokeRect(M - 7, M - 7, W - M * 2 + 14, H - M * 2 + 14); }

    // 上から押したもの
    const red = /^#(a3|b4|8a)/.test(ink) ? BLACK : '#b3161b';
    st.over.forEach((o, i) => {
      if (o.kind === 'value') {
        const y = i ? H * 0.2 : H * 0.63, color = i ? red : BLACK, text = `${o.value}`; c.save(); c.translate(W / 2 + (i ? -14 : 10), y); c.rotate(i ? 0.045 : -0.03);
        c.lineJoin = 'round'; c.font = `400 ${i ? 74 : 92}px ${FAT}`; word(c, text, 0, 0, i ? 78 : 96, W - 90, FAT, color); c.restore();
        // もとの値段を、3本の線で消す
        c.fillStyle = color; if (!i) for (let j = 0; j < 3; j++) c.fillRect(W * 0.13, H - M - 63 + j * 17, W * 0.74, 9.5);
        else c.fillRect(W * 0.13, H * 0.63 - 5, W * 0.74, 13);
      } else if (o.kind === 'cover') { c.save(); c.translate(W * 0.47, H * 0.42); c.rotate(-0.035); c.fillStyle = BLACK; c.fillRect(-W * 0.24, -H * 0.17, W * 0.48, H * 0.34); c.restore(); word(c, o.text, W / 2, H * 0.72, 88, W - 100, FAT, red); }
      else { c.save(); c.translate(W / 2, H * 0.55); c.rotate(-0.17); word(c, o.text, 0, 0, 92, W - 70, FAT, red); c.restore(); }
    });

    // 消印。切手の角にかかる
    if (st.mark) {
      const [a, b, t] = st.mark.spot, R = 92, x = a < 0.5 ? W * 0.13 : W * 0.87, y = H * (b < 0.5 ? 0.13 : 0.86); c.save(); c.translate(x, y); c.rotate((t - 0.5) * 0.7); c.globalAlpha = 0.82; c.strokeStyle = c.fillStyle = BLACK;
      c.lineWidth = 4; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * 0.66, 0, 7); c.stroke();
      const s = a < 0.5 ? 1 : -1; c.lineWidth = 4; for (let i = -2; i < 3; i++) { c.beginPath(); for (let u = 0; u < 260; u += 6) { const q = s * (R + 6 + u), v = i * 21 + Math.sin(u / 20) * 5; u ? c.lineTo(q, v) : c.moveTo(q, v); } c.stroke(); }
      const [m, d] = st.mark.md; word(c, `${st.year}`, 0, -15, 34, R * 1.1, MIN, BLACK); word(c, `${m}.${d}`, 0, 19, 32, R * 1.1, MIN, BLACK);
      const T = st.mark.town; [...T].forEach((ch, i) => { const g = (i - (T.length - 1) / 2) * 0.36; c.save(); c.rotate(g); word(c, ch, 0, -R * 0.83, 23, 40, MIN, BLACK); c.restore(); });
      c.restore();
    }
    c.restore();
    if (st.half) { // ななめに切って、使った残り
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(W + 5, -5); c.lineTo(W * 0.66, H * 0.36); c.lineTo(W * 0.3, H * 0.66); c.lineTo(-5, H + 5); c.lineTo(W + 9, H + 9); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
    }
    return out;
  }
  globalThis.KITTE = { print, sizeOf };
})();
