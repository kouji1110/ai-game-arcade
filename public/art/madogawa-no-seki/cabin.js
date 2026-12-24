/** What does not move: the wall of the cabin, the window in it, the wing outside, and the card on the table. */
(() => {
  'use strict';
  const W = 900, H = 1200;
  const PANE = { x: 118, y: 52, w: 664, h: 838, r: 292 };
  const CARD = { x: 62, y: 958, w: 776, h: 206 };

  const hole = (c, o = 0, r = 0) => { c.beginPath(); c.roundRect(PANE.x - o, PANE.y - o, PANE.w + o * 2, PANE.h + o * 2, PANE.r + o + r); };

  /** The wing, seen from behind it: forward is to the right, so the lamp on its tip is the red one. */
  function wing(c, r) {
    if (r() < 0.25) return null; // a row before the wing
    const y = 742 + r() * 60, tip = [596 - r() * 34, y - 262];
    c.save(); hole(c); c.clip();
    const g = c.createLinearGradient(560, y - 260, 800, y + 160); g.addColorStop(0, '#2b3446'); g.addColorStop(0.5, '#1c2433'); g.addColorStop(1, '#10151f');
    c.fillStyle = g; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(tip[0] + 34, tip[1] - 6); c.lineTo(800, y - 88); c.lineTo(800, y + 70); c.quadraticCurveTo(712, y - 62, tip[0] - 4, tip[1] + 10); c.closePath(); c.fill();
    // the edge that looks at the moon, the flaps, the seams
    c.strokeStyle = '#6c7c98'; c.lineWidth = 2; c.beginPath(); c.moveTo(tip[0] + 34, tip[1] - 6); c.lineTo(800, y - 88); c.stroke();
    c.strokeStyle = 'rgba(4,7,12,.75)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(tip[0] + 14, tip[1] + 12); c.quadraticCurveTo(706, y - 92, 800, y + 14); c.stroke();
    c.lineWidth = 1.4; c.beginPath(); for (const f of [0.3, 0.55, 0.8]) { const px = tip[0] + (800 - tip[0]) * f, py = tip[1] + (y - 88 - tip[1]) * f; c.moveTo(px + 4, py + 6); c.lineTo(px - 10, py + 26 + f * 74); } c.stroke();
    // the tip turned up
    c.fillStyle = '#39445a'; c.beginPath(); c.moveTo(tip[0] - 4, tip[1] + 10); c.quadraticCurveTo(tip[0] - 16, tip[1] - 14, tip[0] - 20, tip[1] - 56); c.lineTo(tip[0] - 6, tip[1] - 58); c.quadraticCurveTo(tip[0] + 6, tip[1] - 16, tip[0] + 34, tip[1] - 6); c.closePath(); c.fill();
    c.restore();
    return tip;
  }

  function wall(c, r) {
    c.save();
    c.beginPath(); c.rect(0, 0, W, H); c.roundRect(PANE.x, PANE.y, PANE.w, PANE.h, PANE.r); c.clip('evenodd');
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#23222a'); g.addColorStop(0.55, '#2c2a31'); g.addColorStop(1, '#3a3230');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // the moulded recess: lit from the table below, dark above
    for (const [o, a, b] of [[62, '#1c1b22', '#4c423d'], [50, '#2b2930', '#6a5c52'], [26, '#17171d', '#3b3432'], [10, '#33323b', '#8a7a6b']]) { const s = c.createLinearGradient(0, PANE.y, 0, PANE.y + PANE.h + 60); s.addColorStop(0, a); s.addColorStop(0.55, a); s.addColorStop(1, b); c.fillStyle = s; hole(c, o); c.fill(); }
    // where two panels of the wall meet
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; for (const x of [22, 878]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 930); c.stroke(); }
    c.restore();
    // the shade, left a hand's breadth down
    const low = PANE.y + 34 + r() * 40;
    c.save(); hole(c); c.clip(); c.fillStyle = '#3a3841'; c.fillRect(0, 0, W, low); c.fillStyle = '#56525a'; c.fillRect(0, low - 13, W, 13); c.fillStyle = '#1b1a21'; c.fillRect(0, low, W, 3); c.fillStyle = '#7b7577'; c.fillRect(W / 2 - 46, low - 9, 92, 4); c.restore();
    // the table
    const t = c.createLinearGradient(0, 925, 0, H); t.addColorStop(0, '#6b5d52'); t.addColorStop(0.05, '#4a413c'); t.addColorStop(1, '#2d2828');
    c.fillStyle = t; c.beginPath(); c.roundRect(-20, 928, W + 40, 320, 26); c.fill();
  }

  /** The inner pane has a small hole for its breath, and frost grows round it. */
  function frost(c, r) {
    const x = W / 2 + 6, y = PANE.y + PANE.h - 74;
    c.save(); hole(c); c.clip(); c.lineCap = 'round';
    for (let i = 0; i < 64; i++) {
      const a = r() * 6.283, l = 6 + r() ** 2 * 44;
      let px = x + Math.cos(a) * 7, py = y + Math.sin(a) * 7;
      c.strokeStyle = `rgba(214,228,246,${0.05 + r() * 0.1})`; c.lineWidth = 0.8 + r();
      c.beginPath(); c.moveTo(px, py);
      for (let k = 1; k <= 5; k++) { const b = a + (r() - 0.5) * 0.5; px += (Math.cos(b) * l) / 5; py += (Math.sin(b) * l) / 5; c.lineTo(px, py); if (r() < 0.6) { const s = b + (r() < 0.5 ? 1 : -1); c.lineTo(px + Math.cos(s) * 7, py + Math.sin(s) * 7); c.moveTo(px, py); } }
      c.stroke();
    }
    c.fillStyle = '#0a0d14'; c.beginPath(); c.arc(x, y, 4.2, 0, 7); c.fill(); c.strokeStyle = 'rgba(220,230,245,.55)'; c.lineWidth = 1.2; c.stroke();
    // two old scratches
    c.strokeStyle = 'rgba(220,230,245,.07)'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const sx = 180 + r() * 500, sy = 260 + r() * 480; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + 40, sy + r() * 30, sx + 70 + r() * 80, sy - 20 + r() * 60); c.stroke(); }
    c.restore();
  }

  // ---------- the card ----------
  const SANS = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",sans-serif';
  const words = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
  /** Lines that end between words, and never begin with a mark or a particle. */
  function lines(c, text, wide) {
    const bits = []; for (const s of words ? [...words.segment(text)].map((w) => w.segment) : [...text]) { if (bits.length && (/^[、。」』？！ーっゃゅょぁぃぅぇぉン]/.test(s) || /^(は|が|を|に|で|と|も|の|へ|や|て|た|だ|から|まで|より|ない|ので|ている|です|ます)$/.test(s) || /[「『]$/.test(bits.at(-1)))) bits[bits.length - 1] += s; else bits.push(s); }
    const out = ['']; for (const b of bits) { if (out.at(-1) && c.measureText(out.at(-1) + b).width > wide) out.push(b); else out[out.length - 1] += b; }
    return out;
  }
  function card(c, { where, text, time, seat, no, light, again }) {
    const { x, y, w, h } = CARD, stub = x + w - 158;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(x + 5, y + 8, w, h, 14); c.fill();
    const g = c.createRadialGradient(x + w * 0.42, y + 40, 40, x + w * 0.42, y + 60, 620); g.addColorStop(0, light ? '#fffdf6' : '#f3ecdd'); g.addColorStop(1, light ? '#efe4cd' : '#cdc2b0');
    c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill();
    c.fillStyle = '#b3402f'; c.beginPath(); c.roundRect(x, y, 14, h, [14, 0, 0, 14]); c.fill();
    c.strokeStyle = 'rgba(60,50,40,.45)'; c.lineWidth = 2.4; c.setLineDash([3, 8]); c.lineCap = 'round'; c.beginPath(); c.moveTo(stub, y + 12); c.lineTo(stub, y + h - 12); c.stroke(); c.setLineDash([]);
    c.textBaseline = 'alphabetic'; c.fillStyle = '#26211d';
    const left = x + 40, wide = stub - left - 14;
    let top = y + 62;
    if (where) { c.font = `800 27px ${SANS}`; c.fillStyle = '#a03626'; c.fillText(where, left, y + 45); c.fillStyle = '#26211d'; top = y + 91; }
    let px = 33, set; do { c.font = `600 ${px}px ${SANS}`; set = lines(c, text, wide); px -= 1; } while (set.length > 3 && px > 25);
    set.forEach((l, i) => c.fillText(l, left, top + i * 43));
    if (again) { c.font = `800 24px ${SANS}`; const m = c.measureText(again).width; c.fillStyle = '#26211d'; c.beginPath(); c.roundRect(stub - 20 - m - 32, y + 14, m + 32, 42, 21); c.fill(); c.fillStyle = '#ffe27a'; c.fillText(again, stub - 20 - m - 16, y + 43); }
    c.fillStyle = '#26211d'; c.textAlign = 'center'; const mid = stub + 79;
    c.font = `800 44px ${SANS}`; c.fillText(time, mid, y + 70, 136);
    c.font = `600 21px ${SANS}`; c.fillStyle = '#6a5f54'; c.fillText('座席', mid, y + 114);
    c.font = `800 34px ${SANS}`; c.fillStyle = '#26211d'; c.fillText(seat, mid, y + 152); c.font = `600 20px ${SANS}`; c.fillStyle = '#6a5f54'; c.fillText(`No.${no}`, mid, y + 184);
    c.restore();
  }
  window.CABIN = { W, H, PANE, CARD, hole, wing, wall, frost, card, lines };
})();
