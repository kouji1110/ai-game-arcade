// 紙をかかげて、顔をかくしている人（ポスターの人）。事件も、証拠も、判決も、この紙に大きな筆の字で出す。
const INK = '#14100e';
const RED = '#e0301c';
const PAPER = '#fffaf0';

const HEAD = 'M186 240C160 90 206 34 298 32S430 86 412 240zM286 40C276 16 288 4 306 8 300 16 304 22 316 12 330 6 338 14 340 40z';
const EAR_L = 'M192 128c-30-34-74-20-70 24 4 40 40 76 76 62z';
const EAR_R = 'M408 122c26-38 72-28 72 16 0 40-32 80-70 68z';
const FOLD = 'M180 144c-18-14-38-6-34 16M420 138c14-16 36-10 34 12';
const ARMS = ['M112 200L28 366Q14 396 40 414L140 486z', 'M496 184L584 344Q600 374 576 394L500 462z'];
const LEGS = 'M262 700L176 776 96 744M360 690L446 810';
const FOOT = 'M112 716C84 700 66 684 58 700L30 768Q28 782 42 782L96 772z';
const FINGERS = [[-6, -16, 26, 56], [18, -22, 26, 66], [42, -22, 26, 64], [66, -16, 25, 52]];
const hand = (flip) => `<svg class="grip ${flip ? 'r' : 'l'}" viewBox="-9 -25 103 72" aria-hidden="true"><g fill="${INK}" stroke="${PAPER}" stroke-width="3"${flip ? ' transform="translate(85 0) scale(-1 1)"' : ''}>${FINGERS.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="13"/>`).join('')}</g></svg>`;

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
/** たて書きの中の数字は、たてに立てる */
const upright = (s) => esc(s).replace(/\d+/g, '<span class="tcy">$&</span>');

/** text は紙の字（\n で行をかえる）。seal は、すみの赤い判。look: 'muzai' は、紙ごしに顔が赤い */
export function bearer(text, { seal = '', look = '', run = false } = {}) {
  return `<div class="stage"><div class="bearer ${look} ${run ? 'run' : ''}" aria-hidden="true">
    <svg class="head" viewBox="116 4 368 236"><path d="${HEAD}" fill="${INK}"/><path d="${EAR_L}${EAR_R}" fill="${RED}"/><path d="${FOLD}" fill="none" stroke="#8f150a" stroke-width="7" stroke-linecap="round"/></svg>
    <svg class="arm l" viewBox="14 200 126 286" preserveAspectRatio="none"><path d="${ARMS[0]}" fill="${INK}"/></svg>
    <svg class="arm r" viewBox="484 184 108 278" preserveAspectRatio="none"><path d="${ARMS[1]}" fill="${INK}"/></svg>
    <svg class="legs" viewBox="28 684 440 116"><path d="${LEGS}" fill="none" stroke="${INK}" stroke-width="50" stroke-linejoin="round"/><path d="${FOOT}" fill="${INK}"/></svg>
    <div class="washi">${seal ? `<span class="seal">${upright(seal)}</span>` : ''}<div class="brush${text.length < 8 ? ' one' : ''}"><span>${text.split('\n').map(upright).join('<br />')}</span></div></div>
    ${hand(false)}${hand(true)}</div></div>`;
}

/** 紙いっぱいの大きさに、字を合わせる */
export function fit(root) {
  for (const b of root.querySelectorAll('.brush')) {
    const t = b.firstElementChild;
    const [w, h] = [b.clientWidth, b.clientHeight];
    if (!w || !h) continue;
    // 折れ方で入ったり入らなかったりするので、大きいほうから順にためす
    let size = Math.min(h, w * 1.1);
    for (; size > 12; size *= 0.95) {
      t.style.fontSize = `${Math.floor(size)}px`;
      if (t.scrollWidth <= w && t.offsetWidth <= w && t.scrollHeight <= h) break;
    }
  }
}

/** 送る絵の中の人。600×800 の絵を (x, y) に k 倍で。chars は紙の2字 */
export function paintRunner(g, x, y, k, chars, guilty) {
  const p = (d, color, width) => {
    g.lineJoin = 'round';
    g.lineCap = width === 7 ? 'round' : 'butt';
    if (width) { g.strokeStyle = color; g.lineWidth = width; g.stroke(new Path2D(d)); } else { g.fillStyle = color; g.fill(new Path2D(d)); }
  };
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  for (const d of [...ARMS, FOOT, HEAD]) p(d, INK);
  p(LEGS, INK, 50);
  p(EAR_L + EAR_R, RED);
  p(FOLD, '#8f150a', 7);
  g.save();
  g.translate(304, 446);
  g.rotate((-3 * Math.PI) / 180);
  g.fillStyle = PAPER;
  g.fillRect(-220, -274, 440, 548);
  if (!guilty) for (const cx of [-78, 82]) {
    const r = g.createRadialGradient(cx, -194, 12, cx, -194, 62);
    r.addColorStop(0, 'rgba(238,74,52,.62)');
    r.addColorStop(1, 'rgba(238,74,52,0)');
    g.fillStyle = r;
    g.fillRect(cx - 62, -256, 124, 124);
  }
  g.fillStyle = guilty ? '#c9281a' : INK;
  g.textAlign = 'center';
  g.font = "400 262px Fude, 'Hiragino Mincho ProN', serif";
  [...chars].forEach((ch, i) => { const m = g.measureText(ch); g.fillText(ch, 0, -132 + i * 266 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); });
  g.fillStyle = INK;
  g.strokeStyle = PAPER;
  g.lineWidth = 3;
  for (const [ox, f] of [[-228, 1], [220, -1]]) for (const [fx, fy, w, h] of FINGERS) {
    g.beginPath();
    g.roundRect(ox + (f > 0 ? fx : -fx - w), -280 + fy, w, h, 13);
    g.fill();
    g.stroke();
  }
  g.restore();
  g.restore();
}
