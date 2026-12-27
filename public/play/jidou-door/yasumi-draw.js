'use strict';
/* 休みの日の自動ドアの絵。ポスターと同じ、平らな色と太い黒。
 * 画面の横は x、下へ行くほど手前。1 は、いちばん小さいスマホの 1px。 */
const INK = '#14181f';
const TALL_DOOR = 156;

function rect(g, x, y, w, h, r, fill) {
  g.beginPath();
  if (r && g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
  g.fillStyle = fill;
  g.fill();
}
function oval(g, x, y, rx, ry, fill) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
function path(g, d, fill, line, w) {
  const p = new Path2D(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.stroke(p);
  }
}

/* 人。足もとが (0, 0)。顔は、横を向いたときの鼻だけ。うしろ姿は、かみの毛 */
function drawFolk(g, f) {
  const [coat, hair, legs] = LOOKS[f.look % LOOKS.length];
  const kid = f.kind === 'kid';
  const gran = f.kind === 'gran';
  const k = kid ? 0.72 : gran ? 0.88 : 1;
  const skin = '#f2c79c';
  const step = Math.sin(f.walk * 0.16) * 6;
  const moving = Math.hypot(f.vx, f.vy) > 3;
  g.save();
  oval(g, 0, 0, 22 * k, 6 * k, 'rgba(20,24,31,.22)');
  if (f.bonk > 0) g.translate(Math.sin(f.bonk * 60) * 2, 0);
  g.scale(k, k);
  if (Math.abs(f.dir) === 2) g.scale(Math.sign(f.dir), 1);
  const side = Math.abs(f.dir) === 2;
  const s = moving ? step : 0;
  // 足
  if (side) {
    path(g, `M-3 -34L${-3 - s} -3M3 -34L${3 + s} -3`, '', legs, 11);
  } else {
    rect(g, -13, -36, 11, 36 - Math.max(0, s), 3, legs);
    rect(g, 2, -36, 11, 36 - Math.max(0, -s), 3, legs);
  }
  // 上半身。おじぎのときは、腰から前へ折れる
  const bend = f.bow > 0 ? Math.sin(Math.min(1, (0.7 - f.bow) / 0.2, f.bow / 0.2) * Math.PI / 2) : 0;
  g.translate(0, -34);
  g.scale(1, 1 - bend * 0.52);
  if (gran && side) g.rotate(0.14);
  const w = side ? 13 : 20;
  path(g, `M${-w} 0L${-w + 2} -44Q${-w + 3} -56 0 -56Q${w - 3} -56 ${w - 2} -44L${w} 0Z`, coat);
  const arm = side ? s * 0.8 : 0;
  path(g, side ? `M0 -44L${arm} -14` : `M-17 -44L-21 -13M17 -44L21 -13`, '', coat, side ? 9 : 9);
  oval(g, side ? arm : -21, -10, 4.6, 4.6, skin);
  if (!side) oval(g, 21, -10, 4.6, 4.6, skin);
  if (side) path(g, `M0 -42L${arm} -17`, '', 'rgba(20,24,31,.28)', 2);
  // 頭
  const y = -70;
  if (bend > 0.3) oval(g, 0, y + 6, 16, 13, hair);
  else if (f.dir === -1) {
    oval(g, 0, y, 16, 17, hair);
    if (gran) oval(g, 0, y - 15, 8, 7, hair);
    rect(g, -6, y + 12, 12, 7, 2, skin);
  } else if (side) {
    oval(g, 1, y, 15, 17, skin);
    path(g, `M14 ${y - 3}l7 6l-7 3z`, skin);
    path(g, `M7 ${y - 16}Q-17 ${y - 22} -16 ${y + 2}Q-15 ${y + 13} -6 ${y + 13}Q-1 ${y + 2} -1 ${y - 5}Q8 ${y - 6} 14 ${y - 9}Q12 ${y - 15} 7 ${y - 16}Z`, hair);
    oval(g, 9, y - 1, 1.7, 2.2, INK);
    if (gran) oval(g, -13, y - 12, 8, 8, hair);
  } else {
    oval(g, 0, y, 15.5, 17, skin);
    path(g, `M-16 ${y}Q-18 ${y - 20} 0 ${y - 20}Q18 ${y - 20} 16 ${y}Q10 ${y - 8} 2 ${y - 9}Q-8 ${y - 8} -16 ${y}Z`, hair);
    oval(g, -5.5, y + 1, 1.8, 2.3, INK);
    oval(g, 5.5, y + 1, 1.8, 2.3, INK);
    path(g, `M0 ${y + 3}l-2 4h3`, '', '#b97f52', 1.8);
    if (gran) oval(g, 0, y - 20, 8, 7, hair);
  }
  if (kid && f.dir !== -1 && bend < 0.3) path(g, `M-17 ${y - 7}Q-14 ${y - 23} 1 ${y - 22}Q16 ${y - 22} 17 ${y - 8}${side ? 'L27 ' + (y - 6) : ''}Z`, coat);
  g.restore();
}

function drawHato(g, f, small) {
  const hop = Math.abs(Math.sin(f.walk * 0.22)) * 3;
  g.save();
  if (!small) oval(g, 0, 0, 15, 4, 'rgba(20,24,31,.22)');
  g.scale((f.dir < 0 ? 1 : -1) * 0.5, 0.5);
  g.translate(0, -hop - (f.fly ? 90 : 0));
  path(g, 'M-14 -20V0M4 -20V0', '', '#e4574a', 5);
  path(g, 'M-46 -88L-60 -84L-45 -78Z', '#e4574a');
  path(g, 'M-46 -84C-46 -104 -16 -104 -12 -80C4 -70 22 -64 58 -64L30 -40C16 -18 -8 -14 -24 -22C-44 -32 -47 -58 -46 -84Z', '#6c7585');
  path(g, 'M-46 -70C-34 -62 -18 -66 -14 -74C-8 -48 -28 -40 -38 -44C-44 -52 -46 -60 -46 -70Z', '#3f8f80');
  path(g, f.fly ? 'M-10 -60C0 -110 40 -120 60 -124C48 -90 30 -56 4 -48Z' : 'M-12 -52C6 -58 26 -50 34 -44C22 -26 -2 -22 -14 -34Z', '#4c5465');
  oval(g, -32, -86, 5, 5, '#fff');
  oval(g, -33, -86, 2.6, 2.6, INK);
  g.restore();
}

/* わたし。足のはえた、小さな自動ドア */
function drawMe(g, m, opts = {}) {
  const k = opts.k ?? 1;
  const step = Math.sin(m.walk * 0.17) * 5;
  const walking = Math.hypot(m.vx, m.vy) > 6;
  const hit = m.hit > 0 ? Math.sin((m.hit / 0.45) * Math.PI) : 0;
  g.save();
  oval(g, 0, 0, 28 * k, 7 * k, 'rgba(20,24,31,.24)');
  g.scale(k, k);
  const s = walking ? step : 0;
  // 黄色い長ぐつ
  for (const d of [-1, 1]) {
    const up = Math.max(0, s * d);
    rect(g, d * 12 - 5, -20 - up, 10, 14, 0, INK);
    path(g, `M${d * 12 - 7} ${-13 - up}h14v7q5 1 5 6h-19z`, '#ffd21f', INK, 2.5);
  }
  g.translate(0, -16);
  g.scale(1 + hit * 0.14, 1 - hit * 0.12);
  if (hit) g.rotate(-0.09 * hit);
  const H = 84;
  // 中。開くと、黄色い明かり
  rect(g, -26, -H, 52, H, 4, INK);
  rect(g, -21, -H + 13, 42, H - 17, 0, '#ffe36a');
  if (m.hato) {
    g.save();
    g.translate(-1, -4);
    g.scale(0.76, 0.76);
    drawHato(g, { dir: -1, walk: m.walk * 0.4 }, true);
    g.restore();
  }
  // 2枚のガラス
  const o = m.open * 21;
  for (const d of [-1, 1]) {
    const x = d < 0 ? -21 - o : o;
    g.globalAlpha = m.hato || m.open > 0.05 ? 0.78 : 1;
    rect(g, x, -H + 13, 21, H - 17, 0, '#bfe3ea');
    g.globalAlpha = 1;
    path(g, `M${x + 4} ${-22}L${x + 13} ${-H + 17}h5L${x + 9} -22z`, 'rgba(255,255,255,.62)');
    path(g, `M${x} ${-H + 13}h21v${H - 17}h-21z`, '', INK, 2.6);
  }
  // センサーの赤い明かり
  oval(g, 0, -H + 6.5, 4, 4, m.open > 0.4 ? '#7be07b' : '#ff4b33');
  g.restore();
  if (m.hit > 0) {
    for (const [a, r] of [[-2.4, 58], [-1.95, 66], [-1.2, 66], [-0.75, 58]]) {
      const x = Math.cos(a) * r * k;
      const y = -70 * k + Math.sin(a) * r * 0.6 * k;
      path(g, `M${x} ${y}l${Math.cos(a) * 13 * k} ${Math.sin(a) * 13 * k}`, '', '#ff4b33', 4.5 * k);
    }
  }
}

/* 店の中の棚 */
function shelves(g, x, y, w, h, col) {
  for (let r = 0; r < 3; r++) {
    const top = y + (h * (r + 0.24)) / 3;
    const base = y + (h * (r + 0.92)) / 3;
    for (let i = 0, at = x + 6; at < x + w - 12; i++) {
      const bw = 9 + ((i * 7 + r * 5) % 9);
      const bh = (base - top) * (0.55 + ((i * 5 + r * 3) % 5) / 11);
      rect(g, at, base - bh, Math.min(bw, x + w - 6 - at), bh, 1, (i + r) % 3 ? col : 'rgba(20,24,31,.55)');
      at += bw + 3;
    }
    rect(g, x, base, w, 3, 0, 'rgba(20,24,31,.7)');
  }
}

/* 丸い時計。(x, y) がまん中。t は針のすすみ */
function clock(g, x, y, r, t) {
  oval(g, x, y, r, r, '#4a2f14');
  oval(g, x, y, r - 3.5, r - 3.5, '#fff8e8');
  for (const [a, len, w] of [[t * 0.5, r * 0.62, 2.6], [t * 0.04 - 1.2, r * 0.42, 3.4]]) path(g, `M${x} ${y}l${Math.sin(a) * len} ${-Math.cos(a) * len}`, '', INK, w);
}

/* 店ごとの、窓の中と壁の物 */
const WINDOWS = {
  mart: (g, x, y, w, h, c) => shelves(g, x, y, w, h, c.shelf),
  uchi: (g, x, y, w, h, c) => shelves(g, x, y, w, h, c.shelf),
  pan(g, x, y, w, h) {
    for (let r = 0; r < 2; r++) {
      const b = y + h * (0.46 + r * 0.44);
      for (let i = 0; i * 34 + 22 < w; i++) {
        const cx = x + 20 + i * 34;
        if ((i + r) % 2) path(g, `M${cx - 13} ${b}q-3 -17 13 -17t13 17z`, '#c9782f', '#7a2f18', 2);
        else path(g, `M${cx - 12} ${b}v-17q0 -6 6 -6h12q6 0 6 6v17z`, '#e2a04c', '#7a2f18', 2);
      }
      rect(g, x, b, w, 4, 0, '#7a2f18');
    }
  },
  hon(g, x, y, w, h) {
    const cols = ['#8d3b34', '#d9a441', '#33437e', '#2c5547', '#e9e2cc'];
    for (let r = 0; r < 3; r++) {
      const b = y + (h * (r + 0.94)) / 3;
      for (let i = 0, at = x + 4; at < x + w - 9; i++) {
        const bw = 6 + ((i * 3 + r) % 4);
        rect(g, at, b - h * (0.2 + ((i * 7 + r * 2) % 4) * 0.02), bw, h * (0.2 + ((i * 7 + r * 2) % 4) * 0.02), 0, cols[(i * 3 + r) % 5]);
        at += bw + 1.5;
      }
      rect(g, x, b, w, 4, 0, '#1d3a30');
    }
  },
  hato(g, x, y, w, h) {
    for (let i = 0; i * 30 + 16 < w; i++) {
      const cx = x + 17 + i * 30;
      path(g, `M${cx - 9} ${y + h * 0.36}h18l-9 26z`, '#e2a04c', INK, 2);
      oval(g, cx, y + h * 0.3, 10, 10, ['#f7b7c5', '#fff7e2', '#8fd0b5'][i % 3]);
    }
    rect(g, x, y + h * 0.66, w, h * 0.34, 0, '#fff');
    for (let i = 0; i * 24 < w; i += 2) rect(g, x + i * 24, y + h * 0.66, Math.min(24, w - i * 24), h * 0.34, 0, '#d8574a');
  },
  yado(g, x, y, w, h) {
    for (let i = 0; i * 26 < w; i++) rect(g, x + i * 26, y, 2.5, h, 0, '#5a1f2e');
    for (let i = 0; i < 5; i++) rect(g, x, y + (h * i) / 5, w, 2.5, 0, '#5a1f2e');
    path(g, `M${x + w / 2} ${y + h * 0.72}m-30 0a30 16 0 0 0 60 0z`, '#c9392c');
    path(g, `M${x + w / 2 - 14} ${y + h * 0.62}q-7 -10 0 -19t0 -19M${x + w / 2} ${y + h * 0.62}q-7 -10 0 -19t0 -19M${x + w / 2 + 14} ${y + h * 0.62}q-7 -10 0 -19t0 -19`, '', '#c9392c', 5);
  },
  yubin(g, x, y, w, h) {
    rect(g, x, y + h * 0.6, w, h * 0.4, 0, '#46525c');
    for (let i = 0; i * 46 + 24 < w; i++) {
      const cx = x + 26 + i * 46;
      rect(g, cx - 16, y + h * 0.3, 32, 21, 1, '#fff');
      path(g, `M${cx - 16} ${y + h * 0.3}l16 12l16 -12`, '', '#c9392c', 2.5);
    }
  },
  tokei(g, x, y, w, h) {
    // 柱時計と、丸い時計。どれも時間がばらばら
    for (let i = 0; i * 50 + 34 < w; i++) {
      const cx = x + 28 + i * 50;
      if (i % 2) {
        clock(g, cx, y + h * 0.24, 17, i * 9);
        clock(g, cx, y + h * 0.66, 21, i * 23);
      } else {
        rect(g, cx - 17, y + h * 0.12, 34, h * 0.78, 5, '#7a4a20');
        clock(g, cx, y + h * 0.3, 15, i * 17 + 4);
        rect(g, cx - 10, y + h * 0.5, 20, h * 0.32, 2, '#ffe9b8');
        path(g, `M${cx} ${y + h * 0.5}l4 ${h * 0.2}`, '', INK, 2);
        oval(g, cx + 4, y + h * 0.72, 6, 6, '#e0a526');
      }
    }
  },
  eki(g, x, y, w, h) {
    rect(g, x, y, w, h, 0, '#c9d2ee');
    path(g, `M${x} ${y + h}L${x + w} ${y + h * 0.3}V${y + h}Z`, '#7f8bb8');
    for (let i = 0; i < 8; i++) path(g, `M${x + (w * i) / 8} ${y + h - h * 0.7 * (i / 8)}h${w / 8}`, '', '#33437e', 3);
  },
};

/** 店の正面。g は、ドアのまん中・地面の線を (0, 0) にして渡す。L・R は画面の左右の端、up は画面の上までの高さ */
function drawShop(g, S, L, R, up, font) {
  const c = SHOPS[S.id];
  const sill = -24;
  const top = -TALL_DOOR;
  const wallTop = Math.max(-up, -TALL_DOOR - 92);
  rect(g, L, -up, R - L, up, 0, c.sky);
  if (c.night) for (let i = 0; i < 40; i++) rect(g, L + ((Math.sin(i * 12.9) * 43758.5) % 1 + 1) % 1 * (R - L), -up + ((Math.sin(i * 78.2) * 24634.6) % 1 + 1) % 1 * Math.max(1, up + wallTop), 2 + (i % 2), 2 + (i % 2), 0, '#fff1c2');
  else for (let i = 0; i < 9; i++) rect(g, L + i * ((R - L) / 9), wallTop - 26 - ((i * 37) % 60), (R - L) / 9 + 1, 200, 0, 'rgba(20,24,31,.09)');
  rect(g, L, wallTop, R - L, -wallTop, 0, c.wall);
  if (S.id === 'tokei') {
    // 板ばりの壁と、屋根の上の大時計
    for (let x = Math.floor(L / 24) * 24; x < R; x += 24) rect(g, x, wallTop, 3, -wallTop, 0, 'rgba(74,47,20,.28)');
    rect(g, L, wallTop, R - L, 7, 0, '#4a2f14');
    path(g, `M-74 ${wallTop + 6}L0 ${wallTop - 40}L74 ${wallTop + 6}Z`, '#8a4a22', '#4a2f14', 5);
    clock(g, 0, wallTop - 10, 20, S.t);
  }
  // 看板
  const name = DOORS[S.n].name;
  const bw = Math.min(330, R - L - 24);
  rect(g, -bw / 2, wallTop + 13, bw, 58, 4, c.sign);
  g.fillStyle = c.ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = 34;
  g.font = `400 ${size}px ${font}`;
  while (g.measureText(name).width > bw - 26 && size > 16) g.font = `400 ${--size}px ${font}`;
  g.fillText(name, 0, wallTop + 43);
  g.textBaseline = 'alphabetic';
  // 窓。広い画面では、同じ幅の窓がならぶ
  for (const d of [-1, 1]) {
    const end = d < 0 ? -L : R;
    for (let x = HALF + 26; x < end - 24; x += 172) {
      const w = Math.min(154, end - x + 10);
      const at = d < 0 ? -x - w : x;
      rect(g, at, top + 16, w, sill - top - 16, 0, c.in);
      g.save();
      g.beginPath();
      g.rect(at, top + 16, w, sill - top - 16);
      g.clip();
      WINDOWS[S.id](g, d < 0 ? -x - 154 : x, top + 24, 154, sill - top - 24, c);
      g.restore();
      path(g, `M${at} ${top + 16}h${w}v${sill - top - 16}h${-w}z`, '', INK, 4);
    }
  }
  if (S.id === 'yubin') {
    rect(g, -HALF - 24, -72, 19, 44, 6, '#fff');
    rect(g, -HALF - 21, -64, 13, 4, 0, INK);
  }
  // 出入り口の中
  rect(g, -HALF, top, HALF * 2, TALL_DOOR, 0, c.in);
  rect(g, -HALF, -44, HALF * 2, 44, 0, c.night ? '#e8c96a' : 'rgba(20,24,31,.13)');
}
/** 中の人を描いたあとの、ドアのガラスとわく */
function drawDoor(g, S, font) {
  const top = -TALL_DOOR;
  const d = S.door;
  const nod = d.nod > 0 ? Math.sin((d.nod / 0.5) * Math.PI) * 0.16 : 0;
  const manual = S.id === 'yubin';
  const gata = manual && d.push > 0 && d.open < 0.1 ? Math.sin(S.t * 60) * 1.6 : 0;
  const o = Math.min(1, d.open + nod) * (HALF - 7);
  g.save();
  g.beginPath();
  g.rect(-HALF, top, HALF * 2, TALL_DOOR);
  g.clip();
  for (const s of [-1, 1]) {
    const x = (s < 0 ? -HALF - o : o) + gata;
    g.globalAlpha = 0.72;
    rect(g, x, top, HALF, TALL_DOOR, 0, '#bfe3ea');
    g.globalAlpha = 1;
    path(g, `M${x + 6} -40L${x + 26} ${top + 10}h9L${x + 15} -40z`, 'rgba(255,255,255,.6)');
    path(g, `M${x + 2.5} ${top + 2.5}h${HALF - 5}v${TALL_DOOR - 5}h${5 - HALF}z`, '', INK, 5);
    if (manual) rect(g, x + (s < 0 ? HALF - 14 : 8), -84, 6, 30, 3, INK);
    if (manual && s > 0) {
      rect(g, x + 4.5, -147, 37, 50, 1, '#fff');
      g.fillStyle = '#c9392c';
      g.font = '800 11.5px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('手で', x + 23, -132);
      g.fillText('あけて', x + 23, -118, 34);
      g.fillText('ください', x + 23, -104, 34);
    }
  }
  g.restore();
  // わくと、センサー
  path(g, `M${-HALF - 5} 0V${top - 5}H${HALF + 5}V0`, '', INK, 11);
  if (!manual) {
    rect(g, -24, top - 15, 48, 17, 5, INK);
    if (d.asleep) {
      path(g, `M-6 ${top - 7}q6 6 12 0`, '', '#fff1c2', 2.6);
      g.fillStyle = INK;
      const z = (S.t * 0.6) % 1;
      g.fillStyle = '#ffd21f';
      g.textAlign = 'left';
      for (const [i, q] of [[0, z], [1, (z + 0.5) % 1]]) {
        g.globalAlpha = 1 - q;
        g.font = `400 ${14 + q * 13}px ${font}`;
        g.fillText('Z', 32 + q * 26 + i * 4, top + 8 - q * 32);
      }
      g.globalAlpha = 1;
    } else if (S.id === 'yado') for (const i of [0, 1, 2]) oval(g, (i - 1) * 14, top - 6.5, 4.5, 4.5, i < d.lamps ? '#7be07b' : '#ff4b33');
    else oval(g, 0, top - 6.5, 5, 5, d.open > 0.3 ? '#7be07b' : '#ff4b33');
  }
}

/* ベンチの人。いつもいて、たずねると教えてくれる */
function drawBench(g, t) {
  rect(g, -30, -30, 60, 8, 2, '#8a4a22');
  rect(g, -26, -24, 6, 24, 0, INK);
  rect(g, 20, -24, 6, 24, 0, INK);
  g.save();
  path(g, 'M-15 -28L-17 -4M4 -28L2 -4', '', '#4b4458', 11);
  path(g, 'M-20 -26L-17 -66Q-15 -76 -3 -76Q9 -76 11 -66L14 -26Z', '#1f9e89');
  oval(g, -4, -89, 14, 15, '#f2c79c');
  path(g, 'M-19 -86Q-23 -108 -3 -107Q14 -106 11 -86Q6 -95 -4 -95Q-14 -94 -19 -86Z', '#f1efe9');
  oval(g, 2, -109, 8, 7, '#f1efe9');
  oval(g, -11, -88, 1.7, 2.2, INK);
  oval(g, -1, -88, 1.7, 2.2, INK);
  path(g, 'M-10 -79q4 3 8 0', '', '#8f4a35', 2);
  // みかん
  path(g, `M-14 -62L${-24} ${-48 + Math.sin(t * 1.4) * 2}`, '', '#1f9e89', 9);
  oval(g, -27, -50 + Math.sin(t * 1.4) * 2, 6.5, 6, '#f08a24');
  g.restore();
}
