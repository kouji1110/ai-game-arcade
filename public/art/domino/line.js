/* 列の計算だけ（絵はない）。何枚めが、どの部屋のどこに立っていて、いつ倒れるか。tests/domino.test.ts が確かめる。 */
(() => {
  'use strict';
  const DAY = 86400, JST = 9 * 3600, RATE = 3, ROOM = 360, DAYS = 4, N = DAYS * DAY * RATE, ROOMS = N / ROOM;
  const WIDE = 32, GAP = 0.55, THICK = 0.17, BROAD = 0.52;

  const utc = (y, m, d) => Date.UTC(y, m - 1, d) / 1000 - JST;
  /** いまはどの列か。12月28日0時から元日0時まで倒れ、そのあとは、カメが元日の側から1枚ずつ立てなおす */
  function season(now) {
    const y = new Date((now + JST) * 1000).getUTCFullYear(), start = utc(y, 12, 28);
    const year = now >= start ? y + 1 : y, from = now >= start ? start : utc(y - 1, 12, 28), end = utc(year, 1, 1), next = utc(year, 12, 28);
    const falling = now < end, slow = (next - end) / N;
    return { year, from, end, next, falling, slow, head: (now - from) * RATE, stood: falling ? 0 : (now - end) / slow };
  }
  const timeOf = (i, s) => s.from + i / RATE;

  const rnd = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---- 時刻の畑: 28 x 11 の升目が倒れると、背中の色で字や絵が出る
  const FW = 28, FH = 11;
  const DIGIT = {
    0: ['.###.', '#####', '##.##', '##.##', '##.##', '##.##', '##.##', '#####', '.###.'],
    1: ['..##.', '.###.', '####.', '..##.', '..##.', '..##.', '..##.', '#####', '#####'],
    2: ['.###.', '#####', '##.##', '...##', '..###', '.###.', '###..', '#####', '#####'],
    3: ['####.', '#####', '...##', '..###', '.###.', '..###', '...##', '#####', '####.'],
    4: ['...##', '..###', '.####', '##.##', '##.##', '#####', '#####', '...##', '...##'],
    5: ['#####', '#####', '##...', '####.', '#####', '...##', '...##', '#####', '####.'],
    6: ['.###.', '####.', '##...', '####.', '#####', '##.##', '##.##', '#####', '.###.'],
    7: ['#####', '#####', '...##', '..###', '..##.', '.###.', '.##..', '.##..', '.##..'],
    8: ['.###.', '#####', '##.##', '#####', '.###.', '#####', '##.##', '#####', '.###.'],
    9: ['.###.', '#####', '##.##', '##.##', '#####', '.####', '...##', '.####', '.###.'],
    ':': ['..', '..', '##', '##', '..', '##', '##', '..', '..'],
  };
  /** 毎時0分の絵。1 = 濃い字の色、2 = 2つめの色 */
  const PICS = {
    neko: ['............................', '......##........##..........', '......###......###..........', '......############..........', '......############..........', '......##.######.##.....##...', '......############......##..', '......#####22#####......##..', '.......##########......###..', '......##################....', '............................'],
    fuji: ['.....................222....', '..........####......22222...', '.........######.....2222222.', '........########....22222...', '.......#.##.##.#.....222....', '......##########............', '.....############...........', '....##############..........', '...################.........', '..##################........', '............................'],
    kame: ['............................', '.........#######............', '.......###########..........', '......##2###2###2##..###....', '.....###############.####...', '.....##2###2###2####.#.##...', '....#####################...', '......################......', '.......###.....###..........', '.......###.....###..........', '............................'],
    mochi: ['.............22#............', '............2222............', '...........222222...........', '...........222222...........', '.........##########.........', '.......##############.......', '........############........', '.....##################.....', '....####################....', '.....##################.....', '............................'],
    sakana: ['............................', '..........######............', '.......############....##...', '.....####2###2######.###....', '....#.##############.###....', '...######2###2###########...', '....#################.###...', '.....################.###...', '.......############....##...', '..........######............', '............................'],
    tsuki: ['............................', '....#######.................', '..######..............2.....', '..#####........2............', '.#####......................', '.#####...............2......', '.#####........2.............', '..#####..............##.....', '..######.........######.....', '....#######................2', '............................'],
    yakan: ['.........######.............', '........#......#............', '.......#........#...........', '........###22###............', '......############....##....', '.....##############.###.....', '.....#################......', '.....###############........', '.....##############.........', '......############..........', '............................'],
    fukuro: ['.........##....##...........', '.........########...........', '........##########..........', '........#22####22#..........', '........#2.2##2.2#..........', '........#22#22#22#..........', '........####22####..........', '........##########..........', '.........########...........', '......................###...', '..########################..'],
  };
  const BY_HOUR = ['tsuki', 'fukuro', 'neko', 'fukuro', 'tsuki', 'sakana', 'fuji', 'yakan', 'kame', 'mochi', 'sakana', 'neko', 'yakan', 'neko', 'kame', 'mochi', 'fuji', 'yakan', 'sakana', 'kame', 'neko', 'mochi', 'tsuki', 'fukuro'];
  /** 部屋 k の畑の絵。k の部屋が終わる時刻を書く（10分ごと）。毎時0分は絵。最後は年 */
  function board(k, year) {
    const minute = ((k + 1) * 2) % 1440, h = Math.floor(minute / 60), m = minute % 60;
    if (k !== ROOMS - 1 && m === 0) return PICS[BY_HOUR[h]];
    const text = k === ROOMS - 1 ? String(year) : `${h}:${String(m).padStart(2, '0')}`;
    const rows = Array.from({ length: 9 }, (_, r) => [...text].map((c) => DIGIT[c][r]).join('.'));
    const left = Math.floor((FW - rows[0].length) / 2), line = (s) => ('.'.repeat(left) + s).padEnd(FW, '.');
    return ['.'.repeat(FW), ...rows.map(line), '.'.repeat(FW)];
  }

  // ---- 道の形。左の端のまん中から入って、右の端のまん中へ出る。a は広げぐあい（枚数がちょうどになるまで、さがす）
  const arc = (cx, cz, r, a0, a1, step = 0.35) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n, q = typeof r === 'function' ? r(i / n) : r; return [cx + Math.cos(t) * q, cz + Math.sin(t) * q]; }); };
  /** たてに行ったり来たり。まん中の手前に、物を置く場所をあける */
  const snake = (hole, tall = () => 1) => (a) => {
    const p = [[0, 0], [2, -0.3]], n = 11;
    for (let i = 0; i < n; i++) {
      const x = 3.4 + i * 2.4, inside = hole && i >= 3 && i <= 6, top = -9.4 * a * tall(Math.floor(i / 2)), low = i === 0 ? -1.4 : inside ? -1.2 : 9.4 * a * tall(Math.floor((i + 1) / 2) + 0.5), up = i % 2 === 0;
      for (const f of [0, 0.25, 0.5, 0.75, 1]) p.push([x, up ? low + (top - low) * f : top + (low - top) * f]);
    }
    const t = -9.4 * a * tall(5); p.push([29.8, t], [29.9, t * 0.72], [30, t * 0.36], [30.6, -0.6], [32, 0]);
    return p;
  };
  /** うずまきに入って、まん中で折りかえし、すきまを通って出てくる */
  const spiral = (inner) => (a) => {
    const turns = 2.6, R = inner + 8.6 * a, pitch = (R - inner) / turns, r = (t) => R - (pitch * (t - Math.PI)) / (Math.PI * 2), end = Math.PI * (1 + 2 * turns), p = [[0, 0], [1.4, 0]];
    for (let t = Math.PI; t <= end; t += 0.2) p.push([16 + Math.cos(t) * r(t), Math.sin(t) * r(t)]);
    const m = r(end) + pitch / 4, e = end + 0.16; p.push([16 + Math.cos(e) * m, Math.sin(e) * m]);
    for (let t = end - 0.1; t >= Math.PI * 2 + 0.1; t -= 0.2) p.push([16 + Math.cos(t) * (r(t) + pitch / 2), Math.sin(t) * (r(t) + pitch / 2)]);
    p.push([16 + R + 0.6, 0.1], [32, 0]);
    return p;
  };
  /** 横に行ったり来たり。右のまん中に、物を置く場所をあける */
  const rows = (a) => {
    const p = [[0, 0], [1.2, -1.4], [1.6, -5], [3, -8.6 * a - 0.6]], n = 7, top = -8.6 * a - 0.6, low = 8.6 * a + 0.6;
    for (let i = 0; i < n; i++) {
      const z = top + ((low - top) * i) / (n - 1), far = i >= 2 && i <= 4 ? 17.5 : 27.5, L = 4.4;
      for (const f of [0, 0.2, 0.4, 0.6, 0.8, 1]) p.push([i % 2 ? far + (L - far) * f : L + (far - L) * f, z]);
    }
    p.push([29.6, low - 1.2], [30.3, 4], [30.8, 1.2], [32, 0]);
    return p;
  };
  const SHAPE = { snakeS: snake(true), spiral: spiral(2.9), table: spiral(1.9), rows, wave: snake(false, (i) => 0.86 + 0.2 * Math.cos(i * 2.1)), plain: snake(false) };
  function smooth(p) {
    const out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.18)), k = 0.42;
      for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2]; out.push([0, 1].map((q) => h[0] * b[q] + h[1] * (c[q] - a[q]) * k + h[2] * c[q] + h[3] * (d[q] - b[q]) * k)); }
    }
    out.push(p[p.length - 1]);
    return out;
  }
  const lengthOf = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
  /** 同じ間かくで n 枚を立てる。はじめの1枚は、前の部屋の最後から半分あけた所 */
  function plant(p, n) {
    const L = lengthOf(p), s = L / n, xs = []; let at = 0, i = 1, want = s / 2;
    while (xs.length < n && i < p.length) {
      const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (at + d >= want) { const f = (want - at) / d; xs.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]); want += s; } else { at += d; i++; }
    }
    while (xs.length < n) xs.push(p[p.length - 1]);
    return { at: xs, step: s };
  }
  function shaped(name, n = ROOM) {
    const f = SHAPE[name]; let lo = 0.15, hi = 1.15;
    for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (lengthOf(smooth(f(m))) < n * GAP) lo = m; else hi = m; }
    return plant(smooth(f((lo + hi) / 2)), n);
  }

  // ---- 部屋
  const KINDS = [
    { id: 'neko', shape: 'snakeS' }, { id: 'chabudai', shape: 'table' }, { id: 'torii', shape: 'wave' }, { id: 'hon', shape: 'plain' }, { id: 'yuki', shape: 'snakeS' }, { id: 'kisha', shape: 'rows' },
    { id: 'mochi', shape: 'spiral' }, { id: 'futon', shape: 'plain' }, { id: 'daruma', shape: 'wave' }, { id: 'daidokoro', shape: 'rows' }, { id: 'mikan', shape: 'spiral' }, { id: 'oke', shape: 'snakeS' },
  ];
  const orders = [];
  /** 12の部屋の並び。ひとまわりごとに変わり、つづけて同じ部屋にはならない */
  const orderOf = (round) => {
    for (let q = orders.length; q <= round; q++) {
      const o = KINDS.map((_, i) => i), r = rnd(q + 41);
      for (let i = 11; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      if (q && o[0] === orders[q - 1][11]) [o[0], o[1]] = [o[1], o[0]];
      orders.push(o);
    }
    return orders[round];
  };
  const kindOf = (k) => {
    if (k === ROOMS - 1) return { id: 'kane', shape: 'field' };
    if (k % 5 === 4) return { id: 'tokei', shape: 'field' };
    const n = k - Math.floor(k / 5);
    return KINDS[orderOf(Math.floor(n / 12))[n % 12]];
  };

  // 年の暮れの部屋。列（形・何枚め・立つ所）はもとの部屋のまま、色と置き物だけを入れかえる。番号で決めて、ほかの部屋は変えない
  const SKINS = {
    soba: [955, 1080, 1207, 1292, 1682, 1800, 1921, 2011, 2398, 2521, 2642, 2732], // もとは mochi か mikan（うずまき）
    kotatsu: [1022, 1140, 1258, 1385, 1738, 1867, 1981, 2100, 2463, 2580, 2702, 2793], // もとは kisha か daidokoro（横に行ったり来たり）
  };
  const skinOf = (k) => Object.keys(SKINS).find((id) => SKINS[id].includes(k)) ?? null;

  const STEP = 0.55, FX = (WIDE - (FW - 1) * STEP) / 2, FZ = -3.2, FZS = 0.6, INTO = 22, SET = FW * FH;
  const cache = new Map();
  /** 部屋 k の360枚: x, z, 向き（ラジアン）、高さ。x は部屋の左の端から */
  function room(k, year) {
    const key = `${k}/${year}`; if (cache.has(key)) return cache.get(key);
    const kind = kindOf(k), r = rnd(k + 7), flip = kind.shape !== 'field' && !['torii'].includes(kind.id) && kind.shape !== 'snakeS' && r() < 0.5 ? -1 : 1;
    let at = [], step = GAP, cells = null;
    if (kind.shape === 'field') {
      const pic = board(k, year), way = plant(smooth([[0, 0], [2, 0.6], [4.4, 1], [6.6, -0.6], [7.4, -2.6], [FX - 0.5, FZ]]), INTO);
      const from = [FX + (FW - 1) * STEP + 0.3, FZ + (FH - 1) * FZS];
      // さいごの部屋だけは、鐘をつく木のうしろへまわりこむ
      const out = plant(smooth(kind.id === 'kane' ? [from, [27.6, 3.4], [30.2, 1.8], [31.3, -1.4], [31.3, -4], [30.4, -5.6], [29.7, -5.8]] : [from, [WIDE - 6.4, 3.6], [WIDE - 4.2, 3], [WIDE - 3.4, 0.4], [WIDE - 1.6, -0.3], [WIDE, 0]]), ROOM - INTO - SET);
      cells = new Array(ROOM).fill(null); at = way.at.slice();
      for (let z = 0; z < FH; z++) for (let i = 0; i < FW; i++) { const x = z % 2 ? FW - 1 - i : i; const to = z % 2 ? -1 : 1; cells[at.length] = pic[z][x + to] ?? '.'; at.push([FX + x * STEP - to * 0.14, FZ + z * FZS]); } // 倒れると、となりの升目の上に色が見える
      at.push(...out.at); step = STEP;
    } else { const s = shaped(kind.shape); at = s.at.map(([x, z]) => [x, z * flip]); step = s.step; }
    const list = at.map(([x, z], i) => {
      const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1];
      if (cells?.[i]) { const j = i - INTO, c = j % FW, row = Math.floor(j / FW), s = row % 2 ? -1 : 1; dx = s; dz = 0; if (c === FW - 1 && row < FH - 1) dz = 0.8; if (c === 0 && row > 0) { dx = s; dz = 0.8; } }
      if (i === 0 || (i === at.length - 1 && kind.id !== 'kane')) { dx = 1; dz = 0; }
      return { x, z, a: Math.atan2(dz, dx), y: 0, cell: cells?.[i] ?? null };
    });
    // 高さ: 本の階段、ちゃぶ台、ふとんの山
    const steps = []; // 下に積む物 [はじめ, 枚数, 高さ]
    const climb = (i0, i1, each, top) => { for (let i = i0; i < i1; i += each) { const g = Math.min(i - i0, i1 - each - i) / each + 1, y = Math.min(top, Math.max(1, Math.round(g)) * 0.34); for (let j = i; j < Math.min(i + each, i1); j++) list[j].y = y; steps.push([i, Math.min(each, i1 - i), y]); } };
    if (kind.id === 'hon') climb(42, 330, 6, 3.4);
    if (kind.id === 'chabudai') {
      const on = list.map((d) => Math.hypot(d.x - 16, d.z) < 4.75), i0 = on.indexOf(true), i1 = on.lastIndexOf(true);
      for (let i = i0; i <= i1; i++) list[i].y = 1.7;
      for (let s = 0; s < 4; s++) for (const [i, y] of [[i0 - 6 * (s + 1), 1.7 - 0.34 * (s + 1)], [i1 + 1 + 6 * s, 1.7 - 0.34 * (s + 1)]]) { for (let j = 0; j < 6; j++) list[i + j].y = y; steps.push([i, 6, y]); }
    }
    if (kind.id === 'futon') { for (const d of list) d.y = hill(d.x, d.z); list.forEach((d, i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(ROOM - 1, i + 1)]; d.slope = Math.max(-0.7, Math.min(0.7, Math.atan2(b.y - a.y, 2 * step))); }); }
    const out = { k, kind: kind.id, flip, list, step, steps, seed: r };
    if (cache.size > 24) cache.delete(cache.keys().next().value);
    cache.set(key, out); return out;
  }
  /** ふとんの中の人（左が頭） */
function hill(x, z) { const u = (x - 17) / 10.5, v = z / 4.6, q = 1 - u * u - v * v; return q <= 0 ? 0 : 1.7 * Math.sqrt(q) + 0.03; }

  /** 部屋の主役が置いてある所（ねこ、やかんなど） */
  const HERO = { snakeS: [14.2, 4.7], rows: [24.2, 0], spiral: [16, 0], table: [16, 0] };
  const heroOf = (k) => { const h = HERO[kindOf(k).shape]; return h ? [h[0], h[1]] : null; };
  /** 番号で開いたときに見る1枚。主役にいちばん近い所 */
  const bestOf = (k) => { const h = heroOf(k); if (!h) return kindOf(k).shape === 'field' ? 335 : 170; let best = 0, near = 99; room(k, 0).list.forEach((d, i) => { const g = Math.hypot(d.x - h[0], d.z - h[1]); if (g < near && i > 60 && i < 300) { near = g; best = i; } }); return best; };

  /** 倒れる角度（立っているのが0）。sec = 前の1枚に当てられてから */
  function lean(sec, step) {
    const rest = Math.PI / 2 - Math.asin(Math.min(0.95, THICK / step)); if (sec <= 0) return 0;
    const u = sec / 0.62; if (u < 1) return rest * Math.pow(u, 2.2);
    const v = sec - 0.62; return rest - 0.1 * Math.exp(-v * 9) * Math.abs(Math.sin(v * 17));
  }
  globalThis.DOMINO = { DAY, RATE, ROOM, ROOMS, N, WIDE, GAP, THICK, BROAD, FW, FH, FX, FZ, STEP, INTO, SET, PICS, SKINS, skinOf, season, timeOf, rnd, board, kindOf, room, hill, lean, heroOf, bestOf };
})();
