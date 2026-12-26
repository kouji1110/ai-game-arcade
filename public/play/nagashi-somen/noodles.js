// 流しそうめん: 白い線の絵。盤では、線の数がそのまま本数。結果では、線が太って数の字になる（ポスターと同じ描き方）。
const smooth = (u) => {
  u = Math.max(0, Math.min(1, u));
  return u * u * (3 - 2 * u);
};
const f1 = (n) => n.toFixed(1);

/** 1本の太さと間かく。本数が多い問題ほど細く、流し口でも幅 60 ほどに収まる */
export function thread(n) {
  const pitch = Math.max(1.75, Math.min(5, 58 / n));
  return { pitch, width: pitch * 0.62 };
}

/**
 * 盤の1本1本をたどる。edges は { id（親）, side, a, b }（a・b は上と下の点）、f は flow() の結果。
 * もらった束の中の順番を保つので、1本の線は流し口からお椀までつながる。
 * 戻りは edges と同じ順の { white, pink }（SVG の d。流れていなければ空）と、桃色の1本が入ったお椀 at。
 * path（logic.js の pinkPath）を渡すと、桃色の1本は、束の中の位置ではなく、その道を通る。
 */
export function threads(p, f, edges, pitch, path) {
  // 下のノードから見て、左から来る流れを先に並べる
  const first = new Map();
  p.nodes.forEach((nd) => {
    let at = 0;
    edges.filter((e) => p.nodes[e.id][e.side ? 'r' : 'l'] === nd.id).sort((x, y) => x.a.x - y.a.x || x.id - y.id).forEach((e) => {
      first.set(e, at);
      at += f.out[e.id][e.side];
    });
  });
  // 桃色の1本: 束の何番めにいるかを、上から順に
  let node = 0;
  let k = Math.floor(p.n * 0.7);
  const pinkIn = new Map();
  // 分かれ目で向きがかわる1本は、束の中で場所を入れかえてから分かれる（moved: ノード → [もとの位置, 出る位置]）
  const moved = new Map();
  let step = 0;
  while (p.nodes[node].kind !== 'b') {
    const [l, r] = f.out[node];
    let side = k < l ? 0 : 1;
    if (path) {
      side = path[step + 1] === p.nodes[node].l ? 0 : 1;
      step++;
      if (l && r) {
        const to = side ? l : l - 1;
        moved.set(node, [k, to]);
        k = to;
      }
    }
    if (side) k -= l;
    const e = edges.find((x) => x.id === node && x.side === side);
    pinkIn.set(e, k);
    k += first.get(e);
    node = p.nodes[node][side ? 'r' : 'l'];
  }
  const out = edges.map((e) => {
    const n = f.out[e.id][e.side];
    const child = p.nodes[e.id][e.side ? 'r' : 'l'];
    const from = (e.side ? f.out[e.id][0] : 0) - (f.inflow[e.id] - 1) / 2;
    const swap = moved.get(child);
    // 束の中の i 本目が、下のノードで何番めの場所へ行くか
    const slot = (i) => {
      const g = first.get(e) + i;
      if (!swap) return g;
      const [a, b] = swap;
      if (g === a) return b;
      const without = g > a ? g - 1 : g;
      return without >= b ? without + 1 : without;
    };
    const ym = (e.a.y + e.b.y) / 2;
    const steps = 14;
    const curve = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const s = 1 - t;
      const [c1, c2, c3, c4] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      const x = (c1 + c2) * e.a.x + (c3 + c4) * e.b.x;
      const y = c1 * e.a.y + (c2 + c3) * ym + c4 * e.b.y;
      const dx = 3 * (2 * s * t) * (e.b.x - e.a.x);
      const dy = 3 * s * s * (ym - e.a.y) + 3 * t * t * (e.b.y - ym);
      const d = Math.hypot(dx, dy) || 1;
      curve.push([x, y, dy / d, -dx / d, smooth(t)]);
    }
    let white = '';
    let pink = '';
    for (let i = 0; i < n; i++) {
      let d = '';
      const to = slot(i) - (f.inflow[child] - 1) / 2;
      for (const [x, y, nx, ny, u] of curve) {
        const o = (from + i) * pitch * (1 - u) + to * pitch * u;
        d += (d ? 'L' : 'M') + f1(x + nx * o) + ' ' + f1(y + ny * o);
      }
      if (pinkIn.get(e) === i) pink = d;
      else white += d;
    }
    return { white, pink };
  });
  return { out, at: node };
}

/**
 * 白い線が何十本も流れ、words の字の所だけ太る。words = [{ t, x, y, size, max }]（字の中心と、広くてもよい幅）。
 * bottom まで流れ、桃色の1本は (bowl) へ。
 */
export function pour(c, W, H, words, bottom, bowl, z) {
  const m = Object.assign(document.createElement('canvas'), { width: Math.ceil(W), height: Math.ceil(H) }).getContext('2d', { willReadFrequently: true });
  m.textAlign = 'center';
  for (const w of words) {
    const font = (size) => (m.font = '800 ' + size + "px Some, 'Hiragino Mincho ProN', serif");
    font(w.size);
    // 幅からはみ出すときは、小さく
    const wide = m.measureText(w.t).width;
    if (wide > w.max) font((w.size * w.max) / wide);
    const b = m.measureText(w.t);
    m.fillText(w.t, w.x, w.y + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
  }
  const a = m.getImageData(0, 0, m.canvas.width, m.canvas.height);
  const ink = (x, y) => (x < 0 || y < 0 || x >= a.width || y >= a.height ? 0 : a.data[((y | 0) * a.width + (x | 0)) * 4 + 3] / 255);
  const soft = (x, y, r) => (ink(x, y - r) + ink(x, y) + ink(x, y + r)) / 3;
  const gap = 6.6 * z;
  const wave = (x0, y) => x0 + 11 * z * Math.sin(y / (100 * z) + x0 / (210 * z));
  c.fillStyle = '#2f9160';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff';
  for (let x0 = -gap * 3; x0 < W + gap * 3; x0 += gap) {
    const [l, r] = [[], []];
    for (let y = -4; y <= bottom + 4; y += 2) {
      const x = wave(x0, y);
      const w = (1.5 + soft(x, y, 2) * 4.6) * z * 0.5;
      l.push([x - w, y]);
      r.push([x + w, y]);
    }
    c.beginPath();
    l.forEach((q) => c.lineTo(...q));
    r.reverse().forEach((q) => c.lineTo(...q));
    c.fill();
  }
  // 桃色の1本
  const px = W - 16 * z;
  c.strokeStyle = '#2f9160';
  c.lineWidth = 9 * z;
  for (const pass of [0, 1]) {
    c.beginPath();
    for (let y = -5; y <= bowl.y; y += 4) {
      const k = smooth((y - bowl.y * 0.4) / (bowl.y * 0.6));
      c.lineTo(wave(px, y) * (1 - k) + bowl.x * k, y);
    }
    c.stroke();
    if (pass) break;
    c.strokeStyle = '#ff6f86';
    c.lineWidth = 5 * z;
  }
}

/** お椀（ポスターの形）。x は中心、y はふち */
export function bowlShape(c, x, y, w, h) {
  const r = w / 2;
  c.fillStyle = '#0d2c20';
  c.beginPath();
  c.moveTo(x - r, y);
  c.lineTo(x + r, y);
  c.bezierCurveTo(x + r * 0.98, y + h * 0.62, x + r * 0.62, y + h * 0.86, x + r * 0.44, y + h * 0.9);
  c.lineTo(x + r * 0.42, y + h);
  c.lineTo(x - r * 0.42, y + h);
  c.lineTo(x - r * 0.44, y + h * 0.9);
  c.bezierCurveTo(x - r * 0.62, y + h * 0.86, x - r * 0.98, y + h * 0.62, x - r, y);
  c.fill();
  c.fillStyle = '#2f9160';
  c.fillRect(x - r * 0.98, y + h * 0.085, w * 0.98, Math.max(2, h * 0.03));
}

/** 送る絵（1280×800）。big は大きな字、small はお椀の字（1〜2行）。描けなくても、文だけは送る */
export function picture(big, small) {
  try {
    const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const c = cv.getContext('2d');
    const bowl = { x: 1010, y: 560 };
    pour(c, 1280, 800, [{ t: big, x: 590, y: 320, size: 430, max: 960 }], 810, bowl, 1.75);
    bowlShape(c, bowl.x, bowl.y, 460, 230);
    c.fillStyle = '#ffb3bd';
    c.textAlign = 'center';
    small.forEach((s, i) => {
      c.font = '900 ' + (small.length > 1 ? 42 : 50) + "px Maru, 'Hiragino Maru Gothic ProN', sans-serif";
      c.fillText(s, bowl.x, bowl.y + (small.length > 1 ? 88 + i * 58 : 118));
    });
    return cv.toDataURL('image/jpeg', 0.9);
  } catch (e) {
    return undefined;
  }
}

/** 結果の画面の canvas に、上から流れおちてくるように描く。words は大きさ (W, bottom) から作る */
export function fall(canvas, edge, words) {
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = Math.min(2.5, window.devicePixelRatio || 1);
  const t0 = performance.now() + 150;
  let key = '';
  let sheet = null;
  const frame = (now) => {
    if (!canvas.isConnected) return;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    const o = canvas.getBoundingClientRect();
    const q = edge.getBoundingClientRect();
    // 低い横長では、お椀の横まで流れおちる
    const low = H < 460 && W > H;
    const bottom = low ? H : q.top - o.top;
    const next = [W, H, bottom, document.fonts && document.fonts.status].join();
    if (W > 0 && H > 0 && next !== key) {
      key = next;
      sheet = Object.assign(document.createElement('canvas'), { width: Math.round(W * r), height: Math.round(H * r) });
      const c = sheet.getContext('2d');
      c.scale(r, r);
      pour(c, W, H, words(W, bottom), bottom + 6, { x: q.left - o.left + q.width / 2, y: q.top - o.top + 6 }, Math.max(1, Math.min(low ? 1 : 1.5, W / 520)));
      Object.assign(canvas, { width: sheet.width, height: sheet.height });
    }
    const u = calm ? 1 : Math.max(0, Math.min(1, (now - t0) / 900));
    const c = canvas.getContext('2d');
    c.fillStyle = '#2f9160';
    c.fillRect(0, 0, canvas.width, canvas.height);
    const h = Math.round(canvas.height * u * u);
    if (sheet && h > 0) c.drawImage(sheet, 0, 0, canvas.width, h, 0, 0, canvas.width, h);
    if (u < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const redraw = () => (canvas.isConnected ? requestAnimationFrame(frame) : window.removeEventListener('resize', redraw));
  window.addEventListener('resize', redraw);
  if (document.fonts) document.fonts.ready.then(redraw);
}
