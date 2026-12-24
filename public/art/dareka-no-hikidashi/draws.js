// The papers of the six drawers, and the few pictures only one of them has. Sizes in centimetres, as in things.js.
(() => {
  'use strict';
  const { shade } = window.DRAWER;
  const INK = '#35312e', PENCIL = '#77736d', BLUE = '#2f5597', RED = '#c23b2e', WHITE = '#fbf9f4';
  const FACE = {
    o: '"Hiki Syuku", serif', m: '"Hiki Mai", serif', k: '"Hiki Klee", cursive', y: '"Hiki Yomogi", cursive',
    z: '"Hiki Kurenaido", cursive', p: '"Hiki Sans", sans-serif', stamp: '"Hiki Syuku", serif',
  };
  // Letters below a pixel or so are not drawn at their size by every browser: draw them large, scaled down.
  function words(g, hand, size, text, x, y, colour, align = 'left') {
    g.save(); g.translate(x, y); g.scale(size / 40, size / 40);
    g.font = `40px ${FACE[hand]}`; g.fillStyle = colour || INK; g.textAlign = align; g.textBaseline = 'alphabetic';
    g.fillText(text, 0, 0); g.restore();
  }
  function paper(b, spec, card) {
    const [w, h, ground, ...lines] = spec, g = b.g, m = Math.min(1.5, w * 0.13);
    b.box(w, h, ground, 0.08);
    const total = lines.reduce((s, l) => s + (l[4] && l[4].y ? 0 : l[1] * 1.5), 0);
    // folded once or twice before it went in: one half of the sheet catches less light
    if (h > 10 && !card) { b.rect(-w / 2, 0, w, h / 2, 'rgba(70,55,35,0.035)'); b.rect(-w / 2, -0.04, w, 0.08, 'rgba(70,55,35,0.13)'); b.rect(-w / 2, 0.04, w, 0.07, 'rgba(255,255,255,0.5)'); }
    let y = -h / 2 + Math.max(0.5, (h - total) * 0.42);
    for (const [hand, size, text, colour, at] of lines) {
      if (hand === 'stamp') { b.ring(at.x - w / 2, at.y - h / 2, 0.85, 0.1, colour); [...text].forEach((c, i) => words(g, 'o', 0.72, c, at.x - w / 2, at.y - h / 2 - 0.08 + i * 0.7, colour, 'center')); continue; }
      const flows = typeof at === 'object' && (at.strike || at.under || at.ring);   // a string has a .strike of its own
      if (typeof at === 'object' && !flows) { words(g, hand, size, text, at.x - w / 2, at.y - h / 2, colour); continue; }
      y += size * 1.5;
      const x = at === 'c' ? 0 : at === 'r' ? w / 2 - m : -w / 2 + m;
      words(g, hand, size, text, x, y - size * 0.4, colour, at === 'c' ? 'center' : at === 'r' ? 'right' : 'left');
      if (!flows) continue;
      g.save(); g.font = `40px ${FACE[hand]}`;
      const wide = (t) => (g.measureText(t).width * size) / 40;
      const word = at.under || at.ring || text, from = x + wide(text.slice(0, text.indexOf(word))), to = from + wide(word), base = y - size * 0.4;
      g.restore();
      if (at.strike) b.line([[from - 0.2, base - size * 0.3], [to + 0.2, base - size * 0.4]], 0.11, RED);
      else if (at.under) b.line([[from, base + 0.26], [to, base + 0.22]], 0.1, RED);
      else for (const k of [0.82, 1.04]) b.ring((from + to) / 2, base - size * 0.36, size * k, 0.07, RED);
    }
  }
  const person = (b, x, y, k, c, face = '#e2bd98') => { b.oval(x, y - 1.05 * k, 0.42 * k, 0.5 * k, face); b.path(`M${x - 0.8 * k} ${y + 1.6 * k} C${x - 0.8 * k} ${y - 0.5 * k} ${x + 0.8 * k} ${y - 0.5 * k} ${x + 0.8 * k} ${y + 1.6 * k} Z`, c); b.path(`M${x - 0.46 * k} ${y - 1.05 * k} A${0.46 * k} ${0.55 * k} 0 0 1 ${x + 0.46 * k} ${y - 1.05 * k} L${x + 0.4 * k} ${y - 1.25 * k} L${x - 0.4 * k} ${y - 1.2 * k} Z`, '#2d2724'); };

  /** Something written on a thing: on a strip of tape, or cut into it. */
  function mark(b, [text, x, y, size, kind, upright]) {
    const long = [...text].length * size * (upright ? 1.12 : /^[0-9]+$/.test(text) ? 0.62 : 1), w = upright ? size * 1.35 : long + 0.5, h = upright ? long + 0.5 : size * 1.45;
    if (kind === 'tape') { b.rect(x - w / 2, y - h / 2, w, h, '#f4eed8'); b.rect(x - w / 2, y + h / 2 - 0.08, w, 0.08, '#cfc6a8'); }
    const c = kind === 'tape' ? INK : 'rgba(20,24,18,0.85)';
    if (upright) [...text].forEach((t, i) => words(b.g, 'o', size, t, x, y - long / 2 + (i + 0.82) * size * 1.12, c, 'center'));
    else words(b.g, 'o', size, text, x, y + size * 0.36, c, 'center');
  }
  // A cylinder key as every flat has one: round head with a hole, flat blade, teeth on one side.
  const flatKey = (b, c) => {
    b.disc(0, 0, 1.35, c); b.rect(-0.95, 1, 1.9, 0.7, c, 0.2);
    b.poly([[-0.5, 1.4], [0.5, 1.4], [0.5, 2.3], [0.22, 2.6], [0.5, 2.95], [0.5, 3.4], [0.15, 3.75], [0.5, 4.1], [0.3, 4.5], [0.5, 4.9], [0.1, 5.5], [-0.25, 5.5], [-0.5, 5.2]], c);
    b.line([[-0.2, 1.8], [-0.2, 5]], 0.14, shade(c, -0.3)); b.ring(0, 0, 0.95, 0.07, shade(c, -0.2)); b.disc(0, -0.72, 0.3, '#3a3532');
  };

  const DRAWS = {
    key: { w: 6.4, h: 9.4, z: 0.5, draw(b, o) {
      const c = o.pair ? '#d5d8d8' : '#b7a676';
      b.ring(0.9, -3.5, 1.05, 0.2, '#8d9294');
      if (o.pair) b.at(0.5, -1.9, 0.42, () => flatKey(b, shade(c, -0.12)));
      b.at(1.35, -1.9, -0.18, () => flatKey(b, c));
      b.line([[0.1, -3.2], [-1.1, -1.6], [-1.5, -0.2]], 0.14, RED);
      b.at(-1.6, 1.9, 0.12, () => { b.poly([[-1.35, -1.6], [-0.6, -2.4], [0.6, -2.4], [1.35, -1.6], [1.35, 2], [-1.35, 2]], '#eadfc4'); b.disc(0, -1.7, 0.26, INK); words(b.g, 'o', 1.15, o.words, 0, 0.8, INK, 'center'); });
    } },
    ringBox: { w: 6, h: 9.6, z: 1.6, draw(b) {
      b.rect(-2.9, -4.7, 5.8, 4.6, '#5a2333', 0.7); b.rect(-2.35, -4.2, 4.7, 3.7, '#efe6d6', 0.4); b.rect(-2.4, -0.25, 4.8, 0.5, '#b9a45f', 0.1);
      b.rect(-2.9, 0.1, 5.8, 4.6, '#6d2b3f', 0.7); b.rect(-2.35, 0.6, 4.7, 3.6, '#f3ecdf', 0.5); b.rect(-1.5, 2.1, 3, 0.55, '#3c1b26', 0.27);
    } },
    eraser: { w: 3.4, h: 5.4, z: 0.9, draw(b) {
      b.box(3.3, 5.4, WHITE, 0.04); b.box(3.4, 3.7, '#3f6fae'); b.rect(-1.7, -1.85, 3.4, 0.6, '#d8a83d'); b.rect(-1.7, -1.05, 3.4, 2.5, WHITE);
      words(b.g, 'y', 0.95, '3の2', 0, -0.02, INK, 'center'); words(b.g, 'y', 0.98, 'おおた', 0, 1.15, INK, 'center');
    } },
    party: { w: 13, h: 9, z: 0.1, draw(b) {
      b.box(13, 9, WHITE); b.rect(-6, -4, 12, 8, '#a77f55'); b.rect(-6, -4, 12, 3.6, '#c9a676');
      for (const x of [-5, -2.6, 3.4]) b.rect(x, -3.6, 1.5, 2.1, '#efe4c8');
      const g = b.g; g.save(); g.beginPath(); g.rect(-6, -4, 12, 8); g.clip();
      [[-4.9, 0.4, '#53617a'], [-3.1, 0.2, '#8a4b45'], [-1.3, 0.35, '#454a44'], [2.6, 0.2, '#6d7b58'], [4.5, 0.4, '#7a6a88']].forEach(([x, y, c]) => person(b, x, y, 1.15, c));
      person(b, 0.7, 1, 1.4, '#e6e3dc');
      b.poly([[0.1, 3.4], [-0.5, 1.6], [2.1, 1.5], [1.4, 3.4]], '#f3efe6');
      for (const [x, y, c] of [[-0.3, 1.5, '#d2564c'], [0.5, 1.1, '#e7a9b4'], [1.3, 1.2, '#d2564c'], [2, 1.6, '#e8c35a'], [0.9, 1.7, '#f2efe6']]) b.disc(x, y, 0.5, c);
      b.rect(-6, 3, 12, 1.2, '#6b4a33'); for (const x of [-4.4, -2.2, 3.4]) { b.rect(x, 2.2, 0.7, 1.1, '#e0ab3f'); b.rect(x, 2.1, 0.7, 0.3, '#fffaf0'); }
      g.restore();
      words(b.g, 'p', 0.5, '13. 3.22', 5.7, 3.7, '#ef8a3c', 'right');
    } },
    lottery: { w: 15, h: 7.4, z: 0.05, draw(b, it) {
      const c = it.c; b.box(15, 7.4, shade(c, 0.78)); b.rect(-7.1, -3.3, 14.2, 6.6, shade(c, 0.55));
      b.g.save(); b.g.beginPath(); b.g.rect(-7.1, -3.3, 14.2, 6.6); b.g.clip(); for (let i = 0; i < 26; i++) b.ring(-7 + i * 0.56, 0, 2.6, 0.04, shade(c, 0.3)); b.g.restore();
      b.rect(-6.6, -2.9, 13.2, 1.7, c); words(b.g, 'p', 1.05, '年末のくじ', -6.1, -1.65, WHITE); words(b.g, 'p', 0.75, `${it.n[0]}年`, 6.2, -1.75, WHITE, 'right');
      b.rect(-6.6, -0.6, 13.2, 2.4, WHITE); words(b.g, 'p', 0.8, `${it.n[1]}組`, -6.1, 1, INK); words(b.g, 'p', 1.9, it.n[2], 6.1, 1.3, INK, 'right');
      words(b.g, 'p', 0.6, '1枚 300円', 6.4, 2.85, shade(c, -0.5), 'right');
    } },
    bib: { w: 21, h: 15, z: 0.1, draw(b) {
      b.box(21, 15, '#fbfaf6', 0.2); b.rect(-10.5, -7.5, 21, 3, '#2f7f8c'); words(b.g, 'p', 1.5, '市民マラソン 2018', 0, -5.4, WHITE, 'center');
      words(b.g, 'p', 8.6, '417', 0, 4, INK, 'center'); words(b.g, 'p', 0.9, '番号は、申込書の希望です', 0, 6.4, PENCIL, 'center');
      for (const x of [-9.7, 9.7]) for (const y of [-6.7, 6.7]) { b.disc(x, y, 0.32, '#cfcabd'); b.line([[x - 0.5, y + 0.3], [x + 0.6, y - 0.3]], 0.12, '#8d9294'); }
    } },
    board: { w: 13, h: 9, z: 0.1, draw(b) {
      b.box(13, 9, WHITE); b.rect(-6, -4, 12, 8, '#8f9a94'); b.rect(-5.5, -3.6, 11, 6.6, '#6f5a43'); b.rect(-5, -3.2, 10, 5.8, '#f4f2ea');
      const n = ['402', '405', '409', '411', '413', '416', '418', '419', '423', '426', '430', '431'];
      n.forEach((t, i) => { const x = -3.7 + (i % 4) * 2.45, y = -1.35 + Math.floor(i / 4) * 1.75; words(b.g, 'p', 1.12, t, x + 0.1, y + 0.05, 'rgba(50,48,44,0.35)', 'center'); words(b.g, 'p', 1.12, t, x, y, INK, 'center'); });
      const g = b.g; g.save(); g.beginPath(); g.rect(-6, -4, 12, 8); g.clip();
      for (const [x, k, c] of [[-4.6, 1.25, '#2c3140'], [-2.6, 1.05, '#3a2f2c'], [3.4, 1.2, '#2b2b2f'], [5.2, 1, '#3d3a48']]) { b.disc(x, 2.5, 0.62 * k, '#241f1e'); b.path(`M${x - 1.2 * k} 5 C${x - 1.2 * k} 2.6 ${x + 1.2 * k} 2.6 ${x + 1.2 * k} 5 Z`, c); }
      g.restore(); words(b.g, 'p', 0.5, "'97 3 10", 5.7, 3.75, '#ef8a3c', 'right');
    } },
    house: { w: 13, h: 9, z: 0.1, draw(b) {
      b.box(13, 9, '#efe6d2'); b.rect(-6, -4, 12, 8, '#27304a'); b.rect(-6, 2.6, 12, 1.4, '#1b2033');
      for (const [x, y] of [[-5, -3.2], [-1.4, -3.5], [4.8, -2.9], [2.4, -3.6]]) b.disc(x, y, 0.07, '#e9e4cf');
      b.poly([[-4.9, -2], [4.9, -2], [4.4, -2.9], [-4.4, -2.9]], '#141a2b'); b.rect(-4.5, -2, 9, 4.7, '#584a42');
      for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = -4 + i * 2.95, y = -1.6 + j * 2.35; b.disc(x + 1, y + 0.75, 1.5, 'rgba(255,205,110,0.16)'); b.rect(x, y, 2.05, 1.45, '#ffd986'); b.rect(x + 0.96, y, 0.12, 1.45, '#584a42'); b.rect(x, y + 0.66, 2.05, 0.1, '#584a42'); }
      b.rect(-4.7, 0.3, 9.4, 0.16, '#2c2523'); words(b.g, 'o', 0.7, 'ひので荘', 0, 3.65, '#d9d0b8', 'center');
      b.poly([[-4.4, 2.75], [4.4, 2.75], [5.4, 4], [-5.4, 4]], 'rgba(255,205,110,0.1)');
    } },
    trip: { w: 12, h: 11, z: 0.1, draw(b) {
      for (const [x, y, a, cut] of [[-0.6, -2.4, -0.1, true], [0.5, 2.4, 0.06, false]]) b.at(x, y, a, () => {
        b.rect(-5, -1.95, 10.1, 4, 'rgba(60,40,20,0.25)'); b.box(10, 3.9, '#cfe0cf'); b.rect(-5, -1.95, 10, 0.5, '#7fa587');
        words(b.g, 'p', 1.02, 'ひので町 → 湯の浜', 0, 0.15, INK, 'center'); words(b.g, 'p', 0.66, '1998年10月10日', -4.4, 1.35, PENCIL);
        if (cut) b.at(3.1, 1, -0.12, () => { b.g.strokeStyle = RED; b.g.lineWidth = 0.09; b.g.strokeRect(-1.05, -0.72, 2.1, 1.15); words(b.g, 'p', 0.8, '使用済', 0, 0.2, RED, 'center'); });
        if (cut) { b.g.save(); b.g.globalCompositeOperation = 'destination-out'; b.disc(4.95, -0.6, 0.62, '#000'); b.g.restore(); }
      });
    } },
    base: { w: 19, h: 15, z: 0.08, draw(b) {
      b.box(19, 15, '#ece6d4', 0.08); const L = (p, c = BLUE, w = 0.16) => b.line(p, w, c);
      words(b.g, 'y', 1.3, 'ひみつきち 図面', -8.4, -5.4, RED);
      L([[-6.6, 5.6], [-6.4, -1.2], [0, -4.2], [6.2, -1], [6.4, 5.7], [-6.6, 5.6]]); L([[-6.4, 1.7], [6.3, 1.9]]); L([[-2, 1.8], [-2.1, 5.6]]); L([[1.9, -3.3], [2, 1.8]]);
      words(b.g, 'y', 0.95, 'おかし', -5.6, 4.1, INK); words(b.g, 'y', 0.95, 'ゲーム', -0.6, 4.1, INK); words(b.g, 'y', 0.95, '見はり', 2.9, 1, INK); words(b.g, 'y', 0.95, 'ベッド', -4.4, 0.4, INK);
      L([[4.8, 5.6], [4.8, 3.6], [6, 3.6], [6.1, 5.6]], RED); words(b.g, 'y', 0.75, '合言葉', 3.1, 6.6, RED);
      L([[7.4, 6.4], [7.4, -5.6]], INK); L([[7.4, -5.6], [9, -4.8], [7.4, -4]], RED, 0.22); words(b.g, 'y', 0.9, '6月までに作る', -8.2, 6.9, PENCIL);
    } },
  };
  window.DRAWER.words = words; window.DRAWER.mark = mark; window.DRAWER.paper = paper; window.DRAWER.DRAWS = DRAWS;
})();
