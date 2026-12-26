// Charts and the pattern writer. Row 0 of a chart is its top.
// '#' main yarn, 'o' second yarn, 'y' lamp yellow, '.' ground.
(() => {
  const C = (rows, extra) => ({ rows: rows.trim().split(/\s+/), ...extra });
  const MOTIFS = {
    fir: C(`....#.... ...###... ..#####.. ...###... ..#####.. .#######. ..#####.. .#######. ######### ....o.... ....o....`),
    apple: C(`...####... .##o####.. .######o#. ####o##### ##########  .#o####o#. ..######.. ....##.... ....##.... ...####...`),
    bird: C(`.......##.. ......##o#. ......####o #.....###.. ##...####.. .#########. ..#######.. ...#####... .....o.o... ....oo.oo..`, { facing: true }),
    mitten: C(`...###... ..#####.. ..#####.. #.##o##.. ###ooo##. ####o###. .#######. ..######. ..#####.. ..ooooo.. ..#.#.#.. ..ooooo..`, { mirror: true }),
    cat: C(`.#...#.... .##.##.... .#####.... .#o#o#.... .#####.... ..###..... .#####...# .#####...# #######..# #######.#. ########..`, { mirror: true }),
    snow: C(`....#.... .#..#..#. ..#.#.#.. ...ooo... ###o#o### ...ooo... ..#.#.#.. .#..#..#. ....#....`),
    star: C(`.....#..... .##..#..##. .###.#.###. ..##.#.##.. ....o#o.... ###########  ....o#o.... ..##.#.##.. .###.#.###. .##..#..##. .....#.....`),
    house: C(`.......oo.. .....#.oo.. ....###oo.. ...#####o.. ..#######.. .#########. ########### .#########. .#..###..#. .#..###..#. .#########. .####oo###. .####oo###.`, { house: true }),
    wave: C(`..##.... .#..#... #....#.. ......## ..oo.... oo..oooo`, { tight: true }),
    fish: C(`....###.... #..#####... ##.####o##. ########### ##.#######. #..#####... ....###....`, { mirror: true, facing: true }),
    tortoise: C(`....ooooo...... ..oo#o#o#oo.... .o#o#o#o#o#o.## ooooooooooooo#o ooooooooooooo## .#############. .##.##...##.##.`, { facing: true }),
    mushroom: C(`...###... .##o###.. ####..##. ##o####o# ######### ..ooooo.. ...ooo... ...ooo... ..ooooo..`),
    boat: C(`.....y..... .....#..... ....##o.... ...###oo... ..####ooo.. .#####oooo. .....#..... ########### .#########. ..#######..`),
    deer: C(`.......#.#.. .......###.. ........#... ........##o. ........###. .#########.. ##########.. .########... .#.#..#.#... .#.#..#.#...`, { mirror: true }),
    owl: C(`#.......# ##.###.## ######### #ooo#ooo# #o#o#o#o# #ooo#ooo# ####y#### ##.#.#.## ###.#.### .#######. ..o...o..`),
    cup: C(`..o..o..... ...o..o.... ..o..o..... ########... ########### ##oooooo#.# ########### ########... .######.... ..####.....`),
    whale: C(`...o.o........ ....o........# ..######....## .########...## ##y########.#. ############.. .##########... ...oooooo.....`, { mirror: true }),
    moon: C(`...yyy..... .yyy....o.. .yy....ooo. yyy.....o.. yyy........ .yyy....... .yyyyy.y... ...yyyy....`),
    swan: C(`.....##..... ....#o#..... ....#.#..... ......#..... .....#...... .....##..### .....####### ......#####. .o.oo.oo.oo.`, { mirror: true }),
  };
  const BORDERS = [
    C(`##.. ..##`), C(`#... .#.# ..#.`), C(`o.o. .#.#`), C(`#### .... oo..`),
    C(`..#... .###.. ##o##. .###.. ..#...`), C(`### ... ###`), C(`#..#.. .##... .##... #..#..`), C(`oooooo`), C(`#.#.#.`),
    C(`...## ..##. .##.. ##...`),
  ];
  const DOTS = C(`#..... ...... ...o.. ......`);

  // Palettes: [light, dark, a, b, c, lamp]
  const PALETTES = [
    ['#e8ddc4', '#2e3a55', '#a3463b', '#c08f3a', '#687350', '#e0ad3f'],
    ['#ded3bd', '#3c3a37', '#ad5a34', '#86967a', '#3f566b', '#dfa53c'],
    ['#e7e3d8', '#243b55', '#9b3b34', '#7f9bac', '#8c877d', '#dbb04a'],
    ['#e5dccb', '#4a3d33', '#76844f', '#b98c3e', '#9c5f46', '#e6b84a'],
    ['#eadfd0', '#632e3a', '#bd655c', '#41544a', '#c99a50', '#e9b447'],
    ['#dfd4bb', '#33302d', '#a6442f', '#5f7d7f', '#bb8d37', '#e8b43e'],
    ['#e6e0cc', '#31473b', '#b5523b', '#8a7a45', '#6b7f8e', '#e3ae45'],
  ];

  const lum = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
  };

  /**
   * Write rows r0..R-1 (row 0 is the bottom of the fabric) into `grid` (colour index per stitch)
   * and `kind` (0 knit, 1 ridge, 2 rib-purl).
   */
  function write(grid, kind, COLS, R, r0, rnd, pal, state, notes) {
    const ri = (n) => Math.floor(rnd() * n);
    const contrast = (g) => pal.map((_, i) => i).filter((i) => i !== 5 && Math.abs(lum(pal[i]) - lum(pal[g])) > 62);
    const fillRow = (r, col, k = 0) => {
      for (let c = 0; c < COLS; c++) { grid[r * COLS + c] = col; kind[r * COLS + c] = k; }
    };
    let r = r0;
    let ground = rnd() < 0.62 ? 0 : 1;
    const pickInk = (g, not) => {
      let list = contrast(g).filter((i) => i !== not);
      if (!list.length) list = contrast(g);
      return list[ri(list.length)];
    };
    const plain = (n, col) => { for (let i = 0; i < n && r < R; i++) fillRow(r++, col); };
    const border = () => {
      const fits = BORDERS.filter((b) => b.rows.length <= R - r);
      if (!fits.length) return;
      const b = fits[ri(fits.length)];
      const g = rnd() < 0.5 ? ground : [0, 1, 2, 3][ri(4)];
      const ink = pickInk(g);
      const alt = pickInk(g, ink);
      const w = b.rows[0].length;
      for (let y = b.rows.length - 1; y >= 0; y--) {
        for (let c = 0; c < COLS; c++) {
          const ch = b.rows[y][c % w];
          grid[r * COLS + c] = ch === '#' ? ink : ch === 'o' ? alt : g;
          kind[r * COLS + c] = 0;
        }
        r++;
      }
    };
    if (r0 === 0) {
      // Ribbed cuff, two knit two purl.
      const rib = rnd() < 0.5 ? 1 : 2 + ri(3);
      for (; r < 5; r++) {
        fillRow(r, rib);
        for (let c = 0; c < COLS; c++) if (c % 4 >= 2) kind[r * COLS + c] = 2;
      }
    } else {
      // The mark where somebody stopped it: one ridge in another yarn.
      const under = grid[(r0 - 1) * COLS + (COLS >> 1)];
      const ridge = [2, 3, 1, 4, 0].filter((i) => i !== under);
      fillRow(r++, ridge[ri(ridge.length)], 1);
    }
    plain(1, ground);
    let first = true;
    while (r < R) {
      if (!first || r0 > 0 || rnd() < 0.7) border();
      first = false;
      if (r >= R) break;
      const room = R - r;
      if (rnd() < 0.6) ground = ground === 0 ? (rnd() < 0.5 ? 1 : 2 + ri(2)) : 0;
      let names = Object.keys(MOTIFS).filter((n) => MOTIFS[n].rows.length + 2 <= room);
      if (!names.length) {
        if (room >= 4) {
          const ink = pickInk(ground);
          const alt = pickInk(ground, ink);
          for (let y = 0; y < room; y++, r++) {
            for (let c = 0; c < COLS; c++) {
              const ch = DOTS.rows[y % 4][c % 6];
              grid[r * COLS + c] = ch === '#' ? ink : ch === 'o' ? alt : ground;
              kind[r * COLS + c] = 0;
            }
          }
        } else plain(room, ground);
        break;
      }
      const fresh = names.filter((n) => !state.used.has(n));
      if (fresh.length) names = fresh;
      else state.used.clear();
      const name = names[ri(names.length)];
      state.used.add(name);
      const m = MOTIFS[name];
      const w = m.rows[0].length;
      const h = m.rows.length;
      const ink = pickInk(ground);
      const alt = pickInk(ground, ink);
      const gap = m.tight ? 0 : 2 + ri(3);
      const count = m.tight ? Math.ceil(COLS / w) : Math.max(1, Math.floor((COLS + gap - 2) / (w + gap)));
      const total = count * w + (count - 1) * gap;
      const x0 = m.tight ? -ri(w) : Math.floor((COLS - total) / 2);
      const flipAll = m.facing || m.mirror ? rnd() < 0.5 : false;
      const odd = m.facing && count > 2 && rnd() < (state.oddDone ? 0.15 : 0.5) ? ri(count) : -1;
      if (odd >= 0) { state.oddDone = true; notes.push({ odd: name, row: r }); }
      const lit = m.house ? ri(count) : -1;
      const runOut = !state.ranOut && rnd() < 0.09 ? { row: ri(h - 3) + 2, col: 8 + ri(COLS - 16) } : null;
      const runCol = runOut ? pickInk(ground, ink) : ink;
      if (runOut) { state.ranOut = true; notes.push({ ranOut: r + runOut.row, col: runOut.col }); }
      plain(1, ground);
      for (let y = h - 1; y >= 0 && r < R; y--, r++) {
        const up = h - 1 - y; // rows knitted so far in this band
        fillRow(r, ground);
        const n = count + (m.tight ? 1 : 0);
        for (let t = 0; t < n; t++) {
          const flip = flipAll !== (t === odd) !== (!!m.mirror && !m.facing && t % 2 === 1);
          for (let x = 0; x < w; x++) {
            const c = x0 + t * (w + gap) + x;
            if (c < 0 || c >= COLS) continue;
            const ch = m.rows[y][flip ? w - 1 - x : x];
            if (ch === '.') continue;
            let col = ch === '#' ? ink : ch === 'o' ? alt : 5;
            // Exactly one house has its light on: the others keep dark windows.
            if (runOut && col === ink && (up > runOut.row || (up === runOut.row && ((r % 2 === 0) ? c <= runOut.col : c >= runOut.col)))) col = runCol;
            grid[r * COLS + c] = col;
          }
        }
        if (m.house && (y === 8 || y === 9)) {
          for (let t = 0; t < count; t++) {
            const bx = x0 + t * (w + gap);
            for (const x of [2, 3, 7, 8]) {
              const on = t === lit && x >= 7;
              grid[r * COLS + bx + x] = on ? 5 : ground === 1 ? 0 : 1;
            }
          }
        }
        // Small flecks in the gaps, like falling snow.
        if (!m.tight && (name === 'fir' || name === 'deer' || name === 'house') && y < 4) {
          for (let c = (r * 5) % 7; c < COLS; c += 7) {
            const p = (c - x0) % (w + gap);
            if (p >= w && grid[r * COLS + c] === ground) grid[r * COLS + c] = ground === 0 ? alt : 0;
          }
        }
      }
      plain(1, ground);
    }
  }

  window.KNIT_PATTERNS = { MOTIFS, BORDERS, PALETTES, write, contrast: (pal, g) => pal.map((_, i) => i).filter((i) => i !== 5 && Math.abs(lum(pal[i]) - lum(pal[g])) > 62).sort((a, b) => Math.abs(lum(pal[b]) - lum(pal[g])) - Math.abs(lum(pal[a]) - lum(pal[g]))) };
})();
