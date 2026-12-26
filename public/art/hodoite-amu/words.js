// Somebody's own words and own picture, turned into stitches. Row 0 of every chart is its top, as in patterns.js.
(() => {
  const FONT = '100px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", "IPAGothic", sans-serif';
  /** A stitch is wider than tall: that many rows stand as tall as one column is wide. */
  const TALL = 16 / 12.5;

  /** Letters as stitches: each cell holds wool when enough of a big, bold letter lies over it. */
  function letters(lines, cols, rows) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d', { willReadFrequently: true });
    // Chinese characters keep their holes only with a lighter weight; big kana may be as fat as wool likes.
    const dense = lines.some((l) => /[\u3400-\u9fff]/.test(l));
    g.font = `600 ${FONT}`;
    const widths = lines.map((l) => g.measureText(l).width / 100);
    const gap = 3;
    // columns for one em, the same for all lines
    const em = Math.min(cols / Math.max(...widths), (rows - gap * (lines.length - 1)) / lines.length / TALL, 27);
    const K = 8; // pixels for one column
    return lines.map((line, n) => {
      const w = Math.min(cols, Math.ceil(widths[n] * em) + 1), h = Math.ceil(em * TALL) + 2;
      c.width = w * K;
      c.height = Math.ceil((h * K) / TALL);
      g.font = `${dense || em < 13 ? 600 : 800} ${FONT.replace('100px', `${(em * K).toFixed(2)}px`)}`;
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillText(line, c.width / 2, c.height / 2);
      if (!dense) {
        g.lineWidth = K * (em < 13 ? 0.1 : 0.35); // a device without a heavy weight still gets a strong letter
        g.strokeText(line, c.width / 2, c.height / 2);
      }
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const out = [];
      for (let y = 0; y < h; y++) {
        let row = '';
        for (let x = 0; x < w; x++) {
          let sum = 0, all = 0;
          for (let v = Math.floor((y * K) / TALL); v < Math.floor(((y + 1) * K) / TALL) && v < c.height; v++) {
            for (let u = x * K; u < (x + 1) * K; u++) { sum += px[(v * c.width + u) * 4 + 3]; all++; }
          }
          row += sum / (all || 1) > (dense ? 96 : 112) ? '#' : '.';
        }
        out.push(row);
      }
      while (out.length && !out[0].includes('#')) out.shift();
      while (out.length && !out.at(-1).includes('#')) out.pop();
      return out;
    }).filter((l) => l.length);
  }

  /** What is knitted beside the words when they name something there is a pattern for. */
  const KNOWN = [
    [/ねこ|ネコ|猫|にゃ|ニャ/, 'cat'], [/とり|鳥|ことり/, 'bird'], [/さかな|魚|めだか/, 'fish'], [/くじら|クジラ|鯨/, 'whale'], [/かめ|カメ|亀|部長/, 'tortoise'],
    [/りんご|リンゴ/, 'apple'], [/しか|シカ|鹿/, 'deer'], [/ふくろう|フクロウ/, 'owl'], [/きのこ|キノコ/, 'mushroom'], [/つき|月|おやすみ/, 'moon'], [/ふね|船|舟/, 'boat'],
    [/うみ|海|なみ|波/, 'wave'], [/茶|コーヒー|おつかれ|お疲れ/, 'cup'], [/いえ|家|ただいま|おかえり/, 'house'], [/星|ほし/, 'star'], [/クリスマス|もり|森/, 'fir'], [/寒|さむ|てぶくろ|手袋/, 'mitten'],
    [/ゆき|雪|ふゆ|冬/, 'snow'], [/はくちょう|白鳥/, 'swan'],
  ];
  const named = (text) => KNOWN.find(([re]) => re.test(text))?.[1];

  /**
   * Writes the rows from r0 up with the words in the middle and the picture (or the named pattern) under them.
   * Returns the rows [from, to) that hold the words, or null when there is no room: then nothing was written.
   */
  function write(grid, kind, COLS, R, r0, rnd, pal, contrast, words) {
    const { MOTIFS, BORDERS } = window.KNIT_PATTERNS;
    const ri = (n) => Math.floor(rnd() * n);
    const room = R - r0 - 2; // the ridge and the last plain row
    const own = words.chart;
    const text = words.lines.length ? letters(words.lines, COLS - 4, Math.min(room - 4, own ? 38 : 48)) : [];
    const high = text.reduce((n, l) => n + l.length, 0) + Math.max(0, text.length - 1) * 3;
    const name = named(words.lines.join(''));
    const m = own ? { rows: own } : name ? MOTIFS[name] : null;
    const both = m && text.length ? 2 : 0;
    let band = m ? m.rows.length : 0;
    if (!own && band && high + band + both + 4 > room) band = 0; // the words come first
    if (high + band + (band ? both : 0) + 2 > room || !(high + band)) return null;

    const ground = [0, 1, 1, 2, 3][ri(5)];
    // the wool that stands out most is for the words, any other for the borders
    const inks = contrast(ground);
    const ink = inks[0];
    const rest = inks.filter((i) => i !== ink);
    const alt = rest.length ? rest[ri(rest.length)] : ink;
    window.KNIT_WORDS.wool = [ground, ink, alt].map((i) => pal[i]);
    const put = (r, c, col) => { if (c >= 0 && c < COLS) grid[r * COLS + c] = col; };
    let r = r0;
    const plain = (n, k = 0, col = ground) => {
      for (; n > 0 && r < R; n--, r++) for (let c = 0; c < COLS; c++) { put(r, c, col); kind[r * COLS + c] = k; }
    };
    /** Rows of a chart, the lowest first, starting at column x0. */
    const lay = (rows, at, main = ink) => {
      for (let y = rows.length - 1; y >= 0; y--) {
        plain(1);
        for (const x0 of at) for (let x = 0; x < rows[y].length; x++) if (rows[y][x] !== '.') put(r - 1, x0 + x, rows[y][x] === '#' ? main : rows[y][x] === 'o' ? alt : 5);
      }
    };
    const edge = (n) => {
      // a border when there are rows for it, plain wool when not
      const fits = BORDERS.filter((b) => b.rows.length + 4 <= n);
      const b = fits.length ? fits[ri(fits.length)].rows : [];
      const under = Math.floor((n - b.length) / 2);
      plain(under);
      if (b.length) lay(b, Array.from({ length: Math.ceil(COLS / b[0].length) }, (_, i) => i * b[0].length), inks[ri(inks.length)]);
      plain(n - b.length - under);
    };

    plain(1, 1, ink);
    const left = room - high - band - (band ? both : 0);
    // Short words leave much wool free: more borders, one over the other.
    const share = (n) => { for (; n > 9; n -= 7) edge(7); edge(n); };
    share(Math.floor(left / 2));
    if (band) {
      const w = m.rows[0].length, gap = m.tight ? 0 : own ? 3 : 2 + ri(3);
      const n = m.tight ? Math.ceil(COLS / w) : Math.max(1, Math.floor((COLS - 2 + gap) / (w + gap)));
      const x0 = m.tight ? 0 : Math.floor((COLS - n * w - (n - 1) * gap) / 2);
      lay(m.rows, Array.from({ length: n }, (_, i) => x0 + i * (w + gap)));
      if (text.length) plain(2);
    }
    const from = r;
    for (const [i, l] of text.toReversed().entries()) {
      if (i) plain(3);
      lay(l, [Math.round((COLS - l[0].length) / 2)]);
    }
    const to = r;
    share(R - 1 - r);
    plain(R - r);
    return own ? [r0, to] : [from, to];
  }

  window.KNIT_WORDS = { letters, named, write };
})();
