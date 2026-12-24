/*
 * 切り紙。ポスターと同じ色の紙を、はさみで切って置く。影もつやも使わない。
 * どの関数も、さいしょの g に、描く先の canvas をもらう。
 */
window.Kirie = (function () {
  'use strict';
  const C = { night: '#192a55', deep: '#111d3e', slot: '#22356a', ink: '#17131f', red: '#e5402a', dark: '#b92a16', glow: '#ffbe45', soup: '#de8c30', snow: '#fff1d6', plate: '#ead6b0', wood: '#9a5a26', blue: '#5b86d6', sky: '#8db0f2', moss: '#8d8f45', skin: '#f3c49a', ash: '#6d5344' };
  const GOTHIC = '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif';
  const CUT = 'Kiri, ' + GOTHIC;
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---- はさみ ----
  const kept = new Map();
  // ふぞろいなゆれ: でたらめな高さを、なめらかにつなぐ
  const bump = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  const noise = (u) => { const i = Math.floor(u), f = u - i, w = f * f * (3 - 2 * f); return bump(i) * (1 - w) + bump(i + 1) * w; };
  const wave = (s, p) => 1.7 * noise(s / 17 + p) + 0.8 * noise(s / 6 + p * 3.1);
  function points(d, amp, step, seed) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    const len = el.getTotalLength();
    const n = Math.max(6, Math.round(len / step));
    const p = [];
    for (let i = 0; i <= n; i++) p.push(el.getPointAtLength((len * i) / n));
    return p.map((a, i) => {
      const b = p[Math.max(0, i - 1)];
      const c = p[Math.min(n, i + 1)];
      const h = Math.hypot(c.x - b.x, c.y - b.y) || 1;
      const o = wave((len * i) / n, seed) * amp;
      return [a.x - ((c.y - b.y) / h) * o, a.y + ((c.x - b.x) / h) * o];
    });
  }
  /** SVG の線 d を、手で切ったようにゆらした Path2D。同じものは、1回だけ切る */
  function cut(d, amp = 1, open = false, nth = 0) {
    const key = d + amp + open + nth;
    let path = kept.get(key);
    if (path) return path;
    path = new Path2D();
    let seed = nth * 1.7;
    for (let i = 0; i < d.length; i++) seed = (seed * 31 + d.charCodeAt(i)) % 628;
    for (const sub of d.split(/(?=M)/)) {
      points(sub, amp, amp < 0.8 ? 3 : 5, seed).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
      if (!open) path.closePath();
    }
    if (kept.size > 900) kept.clear();
    kept.set(key, path);
    return path;
  }
  const boxD = (w, h, r) => `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
  const ovalD = (rx, ry) => `M${-rx} 0C${-rx} ${-ry * 1.33} ${rx} ${-ry * 1.33} ${rx} 0C${rx} ${ry * 1.33} ${-rx} ${ry * 1.33} ${-rx} 0Z`;
  function put(g, path, x, y, fill, k = 1) {
    g.save();
    g.translate(x, y);
    if (k !== 1) g.scale(k, k);
    g.fillStyle = fill;
    g.fill(path);
    g.restore();
  }
  function edge(g, path, x, y, color, width, k = 1) {
    g.save();
    g.translate(x, y);
    if (k !== 1) g.scale(k, k);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = g.lineCap = 'round';
    g.stroke(path);
    g.restore();
  }
  const box = (w, h, r, nth) => cut(boxD(Math.round(w), Math.round(h), r), 1, false, nth);
  const oval = (rx, ry, amp) => cut(ovalD(rx, ry), amp);
  /** 四角い紙 */
  const paper = (g, x, y, w, h, r, fill, nth) => put(g, box(w, h, r, nth), x, y, fill);
  const ring = (g, x, y, w, h, r, color, width) => edge(g, box(w, h, r), x, y, color, width);
  const round = (g, x, y, rx, ry, fill, amp) => put(g, oval(rx, ry, amp), x, y, fill);
  function say(g, str, x, y, size, color, align, face) {
    g.font = face === 'plain' ? `700 ${size}px ${GOTHIC}` : `400 ${size}px ${CUT}`;
    g.fillStyle = color;
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    g.fillText(str, x, y);
  }
  function button(g, r, label, fill, color, size) {
    paper(g, r.x, r.y, r.w, r.h, 14, fill, 1);
    say(g, label, r.x + r.w / 2, r.y + r.h / 2 + 1, size, color);
  }

  // ---- 空と紙のつぶ ----
  function sky(g, w, h, tm, n) {
    g.fillStyle = C.night;
    g.fillRect(0, 0, w, h);
    g.fillStyle = C.snow;
    const t = calm ? 0 : tm;
    for (let i = 0; i < n; i++) {
      const x = (i * 197 + Math.sin(t * 0.5 + i) * 14 + t * (3 + (i % 4))) % (w + 20);
      const y = (i * 131 + t * (16 + (i % 5) * 5)) % (h + 20);
      g.beginPath();
      g.arc(x - 6, y - 8, 2.4 + (i % 4) * 1.1, 0, 7);
      g.fill();
    }
  }
  let tile = null;
  function grain(g, w, h) {
    if (!tile) {
      tile = document.createElement('canvas');
      tile.width = tile.height = 192;
      const t = tile.getContext('2d');
      let z = 5;
      const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
      t.fillStyle = 'rgba(255,214,150,0.2)';
      for (let i = 0; i < 520; i++) t.fillRect(rnd() * 192, rnd() * 192, 1.3, 1.3);
    }
    g.fillStyle = g.createPattern(tile, 'repeat');
    g.fillRect(0, 0, w, h);
  }

  // ---- 具 ----
  const TONE = { daikon: ['#fbecc4', '#a5662c'], tamago: ['#fdf0d2', '#8a4f26'], chikuwa: ['#f7e2b4', '#a5602a'], konnyaku: ['#a9a7ae', '#4d4650'], hanpen: ['#ffffff', '#cbab78'], atsuage: ['#d2852c', '#74401a'] };
  const SHAPE = {
    daikon: ovalD(49, 46),
    tamago: 'M0 -50C28 -50 40 -12 40 10C40 34 22 49 0 49C-22 49 -40 34 -40 10C-40 -12 -28 -50 0 -50Z',
    chikuwa: 'M-34 -27H34Q56 -24 56 0T34 27H-34Q-56 24 -56 0T-34 -27Z',
    konnyaku: 'M0 -50L52 40H-52Z',
    hanpen: 'M-32 -44H32Q46 -44 46 -30V30Q46 44 32 44H-32Q-46 44 -46 30V-30Q-46 -44 -32 -44Z',
    atsuage: 'M-48 -40H48V40H-48Z',
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; };
  /** 具1つ。まん中 (x,y)、半径 r。t は煮え方 0〜1 */
  function ing(g, k, x, y, r, t, broken) {
    const u = broken ? 1 : t;
    const col = broken ? C.ash : mix(TONE[k][0], TONE[k][1], u);
    const mark = broken ? C.ink : mix('#b9782f', '#3a1c0c', u);
    const s = cut(SHAPE[k], 1.25);
    g.save();
    g.translate(x, y);
    g.scale(r / 50, r / 50);
    edge(g, s, 0, 0, C.ink, 9);
    g.fillStyle = col;
    g.fill(s);
    if (broken) edge(g, cut('M-28 -26L-6 -4 -20 22M24 -30L6 -2 28 24', 1, true), 0, 0, C.ink, 8);
    else if (k === 'daikon') edge(g, cut('M-20 0H20M0 -20V20', 1, true), 0, 0, mark, 7);
    else if (k === 'chikuwa') { put(g, cut('M-36 -24L-20 -25 -27 24 -42 22ZM-6 -26L10 -25 4 25 -12 25Z', 1.2), 0, 0, mark); put(g, oval(8, 15), 40, 0, C.ink); }
    else if (k === 'konnyaku') for (const [a, b] of [[-14, 18], [12, 6], [-2, -16], [26, 28], [-30, 30], [4, 28]]) put(g, oval(3.6, 3.6), a, b, C.ink);
    else if (k === 'atsuage') put(g, cut('M-34 -27H34V27H-34Z', 1.6), 0, 0, mix('#fff0cc', '#c08a4a', u));
    g.restore();
  }

  // ---- ちょうちん ----
  /** のこりのちょうちん（上の黒い板にならぶ小さいもの） */
  function lamp(g, x, y, k, on) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    const body = cut('M-7 -13H7C15 -10 16 -4 16 0C16 5 15 10 7 13H-7C-15 10 -16 5 -16 0C-16 -4 -15 -10 -7 -13Z', 0.5);
    g.fillStyle = on ? C.red : C.slot;
    g.fill(body);
    if (on) { g.save(); g.clip(body); put(g, oval(13, 10, 0.5), 0, 11, C.glow); g.restore(); }
    for (const yy of [-6, 0, 6]) edge(g, cut(`M-14 ${yy}H14`, 0.4, true), 0, 0, on ? C.dark : C.ink, 1.6);
    put(g, cut('M-8 -17H8V-12H-8ZM-7 12H7V16H-7Z', 0.4), 0, 0, on ? C.snow : '#4a5e98');
    g.restore();
  }
  /** 店の奥の大きなちょうちん。上は赤い肩、下は明かり。明かりは、のこりの数だけ明るい */
  const LIGHT = ['#3a3658', '#d9782f', '#f0a03a', C.glow];
  function shade(g, x, y, w, h, left) {
    const d = `M${w * 0.16} 0H${w * 0.84}C${w * 0.96} ${h * 0.05} ${w + 16} ${h * 0.24} ${w + 16} ${h * 0.6}V${h}H-16V${h * 0.6}C-16 ${h * 0.24} ${w * 0.04} ${h * 0.05} ${w * 0.16} 0Z`;
    const p = cut(d.replace(/\d+\.\d+/g, (n) => Math.round(n)), 1.4);
    put(g, p, x, y, C.red);
    g.save();
    g.translate(x, y);
    g.clip(p);
    const top = Math.round(h * 0.42);
    put(g, cut(`M-20 ${h + 9}C0 ${top} ${w * 0.3 | 0} ${top} ${w / 2 | 0} ${top}S${w} ${top} ${w + 20} ${h + 9}Z`, 1.4), 0, 0, LIGHT[Math.max(0, left)]);
    g.restore();
  }
  function ribs(g, x, y, w, h) {
    g.save();
    g.globalAlpha = 0.55;
    for (let v = 26; v < h - 6; v += 32) {
      const inset = v < h * 0.3 ? Math.round(w * 0.075 * (1 - v / (h * 0.3))) : 0;
      edge(g, cut(`M${inset} ${v}Q${w / 2} ${v - 5 + (v / h) * 12 | 0} ${w - inset} ${v}`, 1.1, true), x, y, C.dark, 4);
    }
    g.restore();
  }

  // ---- お客の影。足もと (0,4)、顔のまん中 (0,-64) ----
  const BODY = 'M-41 6C-42 -30 -34 -43 -13 -48L-11 -56H11L13 -48C34 -43 42 -30 41 6Z';
  const HEAD = 'M-19 -66C-19 -86 18 -87 18 -69L26 -60 18 -56C18 -47 9 -43 0 -43C-12 -43 -19 -53 -19 -66Z';
  const HAIR = ['M-19 -58C-25 -86 -6 -90 6 -87C16 -85 20 -78 19 -70L-8 -68Z', 'M-21 -60C-25 -90 16 -94 20 -70L-6 -68ZM-30 -86C-30 -98 -12 -98 -12 -86S-30 -74 -30 -86Z', 'M-24 -40C-30 -90 6 -95 20 -72L-6 -68 -5 -40Z', 'M-20 -60L-28 -74 -20 -76 -22 -90 -9 -85 0 -96 7 -85 19 -88 19 -70Z'];
  const HAT = ['', 'M-22 -70C-22 -92 18 -93 20 -76L36 -71 34 -66 -22 -65Z', 'M-15 -74L-35 -86 -31 -74 -38 -62 -14 -67Z'];
  function guest(g, look, flip) {
    g.save();
    if (flip) g.scale(-1, 1);
    g.scale(look.size, look.size);
    g.fillStyle = C.ink;
    for (const d of [BODY, HEAD, HAIR[look.shade], HAT[look.hat]]) if (d) g.fill(cut(d, 0.7));
    g.restore();
  }
  /** ゆげ。白い線が、ゆらゆら上がる */
  function steam(g, x, y, h, tm, w) {
    const a = calm ? 0 : Math.sin(tm * 2.2 + x) * h * 0.08;
    g.strokeStyle = C.snow;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x - h * 0.28 + a, y - h * 0.3, x + h * 0.3 - a, y - h * 0.62, x + a, y - h);
    g.stroke();
  }
  function plate(g, x, y, k) {
    round(g, x, y, 62 * k, 15 * k, C.snow, 0.7);
    round(g, x, y, 47 * k, 9 * k, C.plate, 0.6);
  }
  function finger(g, x, y, k, down) {
    g.save();
    g.translate(x, y + (down ? 0 : 10));
    g.rotate(-0.32);
    g.scale(k, k);
    const p = cut('M-4 3Q0 -4 4 3V11H9V22Q8 26 4 26H-5Q-9 25 -9 20V13L-4 15Z', 0.3);
    edge(g, p, 0, 0, C.ink, 4);
    g.fillStyle = '#ffffff';
    g.fill(p);
    g.restore();
  }

  // ---- 店じまいの屋台（ポスターと同じ絵。600×760） ----
  const LAN = 'M118 104H482C558 122 586 200 586 338C586 462 572 536 532 572H68C28 536 14 462 14 338C14 200 42 122 118 104Z';
  const COOK = 'M64 590C62 530 84 500 122 490L126 474C104 462 98 432 108 412C122 386 166 386 178 412L180 424L192 436L182 442L180 458C176 470 164 474 156 474L158 488C186 494 200 516 204 590ZM112 414L84 398L90 420L78 434L110 430Z';
  const DRIVER = 'M400 590C404 530 426 502 456 492L454 476C444 478 432 478 426 470L432 462L414 454L430 446L412 436L426 420L428 408H398L424 396C442 366 500 366 512 402C520 432 512 464 494 476L496 490C534 500 552 530 554 590ZM362 462H398L390 488H370ZM372 484L400 488L396 510L376 508Z';
  /**
   * o: { lit 明かり, board 板の字, yen, rank, guest お客がいるか, plates 出し終えた皿, pot 鍋にのこった具(3つまで), tm }
   */
  function stall(g, o) {
    const put0 = (d, c, amp) => put(g, cut(d, amp || 1.3), 0, 0, c);
    const wheel = [296, 684];
    put0('M92 590H190L184 706H146L141 640L136 706H100Z', C.blue);
    put0('M116 700H138V738H116ZM150 700H172V738H150Z', C.skin);
    put0('M96 736H192V749H96ZM108 746H122V764H108ZM164 746H178V764H164Z', C.wood);
    edge(g, oval(68, 68), ...wheel, C.wood, 15);
    round(g, ...wheel, 13, 13, C.wood);
    for (let i = 0; i < 8; i++) edge(g, cut(`M0 0L${Math.round(64 * Math.cos((i * Math.PI) / 4 + 0.2))} ${Math.round(64 * Math.sin((i * Math.PI) / 4 + 0.2))}`, 1, true), ...wheel, C.wood, 8);
    put0('M432 652H552V668H432ZM452 668L440 764H454L466 668ZM528 668L540 764H554L542 668Z', C.wood);
    if (o.guest) {
      put0('M442 590H540V656H452L446 700H410L420 640Z', C.moss);
      put0('M408 694H450L446 758H384C378 744 392 736 406 732Z', C.dark);
    }
    const lan = cut(LAN, 1.8);
    put(g, lan, 0, 0, o.lit ? C.red : '#4a3350');
    g.save();
    g.clip(lan);
    if (o.lit) put0('M10 580C10 420 130 326 300 326C470 326 590 420 590 580Z', C.glow, 1.8);
    if (o.lit) {
      put0(COOK, C.ink);
      edge(g, cut('M176 520L214 536L246 496', 1, true), 0, 0, C.ink, 22);
      edge(g, cut('M246 494L300 536M252 488L312 528', 0.8, true), 0, 0, C.ink, 5);
      if (o.guest) { put0(DRIVER, C.ink); edge(g, cut('M440 548L400 530L384 494', 1, true), 0, 0, C.ink, 20); }
      if (o.pot) { steam(g, 304, 488, 84, o.tm, 9); steam(g, 340, 478, 88, o.tm + 2, 9); }
    } else if (o.guest) put0(DRIVER, C.ink);
    // 鍋。のこった具が、ふちから見える
    put0('M252 540H378L370 590H260Z', C.ink);
    put0('M244 532H386V546H244Z', C.ink);
    (o.pot || []).slice(0, 3).forEach((p, i) => ing(g, p.k, 276 + i * 40, 520, 19, p.t, p.broken));
    for (let i = 1; i < 14; i++) {
      const y = Math.round(104 + i * 33.5);
      g.globalAlpha = y > 330 && o.lit ? 0.5 : 1;
      if (o.lit || y < 150 || y > 300) edge(g, cut(`M8 ${y}Q300 ${Math.round(y + (y - 338) * 0.1)} 592 ${y}`, 1.3, true), 0, 0, o.lit ? C.dark : '#33233c', 4);
      g.globalAlpha = 1;
    }
    g.restore();
    paper(g, 92, 20, 416, 88, 8, C.ink);
    say(g, o.board, 300, 67, o.board.length > 7 ? 40 : 58, C.snow);
    const size = Math.min(150, 560 / (0.62 * (String(o.yen).length + 1)));
    say(g, '¥' + o.yen, 300, 206, size, o.lit ? C.ink : C.snow);
    say(g, o.rank, 300, 298, 42, o.lit ? C.ink : C.snow);
    paper(g, 58, 564, 484, 40, 6, C.ink);
    // 出し終えた皿を、人数ぶん積む
    for (let i = 0; i < Math.min(o.plates || 0, 16); i++) round(g, 226 - (i % 2) * 3, 558 - i * 7, 24, 5, i % 2 ? C.plate : C.snow, 0.4);
  }
  /** 帰ってしまったお客の足あと。(x,y) から、道の先へ小さくなっていく */
  function tracks(g, x, y, dx, dy, n) {
    for (let i = 0; i < n; i++) {
      const k = 1 - (i / n) * 0.55;
      const s = i % 2 ? 1 : -1;
      g.save();
      g.translate(x + dx * i + s * 9 * k, y + dy * i);
      g.rotate(Math.atan2(dy, dx) + Math.PI / 2);
      put(g, cut('M-6 -13C-8 -22 8 -22 7 -12L5 -2H-4ZM-4 3H5C6 11 -5 11 -4 3Z', 0.5), 0, 0, '#c4b8b4', k);
      g.restore();
    }
  }

  if (document.fonts && document.fonts.load) document.fonts.load('30px Kiri', 'おでん').catch(() => {});
  return { C, GOTHIC, CUT, calm, cut, put, edge, box, oval, paper, ring, round, say, button, sky, grain, ing, lamp, shade, ribs, guest, steam, plate, finger, stall, tracks };
})();
