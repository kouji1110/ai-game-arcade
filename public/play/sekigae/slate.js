// 席替え: 黒板とチョーク。地のむら（黒板消しのあと）、チョークのかすれ、丸つけの印、送る絵。どれも、ここで描く。
(function (root) {
  'use strict';
  const GREEN = '#23543f';
  const WHITE = '#fbf8ec';
  const PINK = '#ff9db3';
  const YELLOW = '#ffdf70';
  const FONT = 'Chalk, "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';
  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

  /** 黒板の地。黒板消しで、ふいた向きにうすく残った粉。 */
  function board(c, w, h, k) {
    const r = rng(11);
    c.fillStyle = GREEN;
    c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    const n = Math.round((w * h) / (26000 * k * k));
    for (let i = 0; i < n; i++) {
      const len = (120 + r() * 260) * k;
      c.save();
      c.translate(r() * w, r() * h);
      c.rotate(-0.28 + r() * 0.5);
      c.strokeStyle = 'rgba(228,242,232,' + (0.006 + r() * 0.012).toFixed(4) + ')';
      for (let j = 0; j < 26; j++) {
        c.lineWidth = (3 + r() * 16) * k;
        const y = (j - 13) * 2.6 * k;
        c.beginPath();
        c.moveTo(-len / 2 + r() * 50 * k, y);
        c.lineTo(len / 2 - r() * 50 * k, y);
        c.stroke();
      }
      c.restore();
    }
  }

  /** チョークのかすれ。板のざらざらに、引っかかった分だけ残る（つなぎ目の出ない 256×256）。 */
  function grain(low) {
    const S = 256;
    const r = rng(5);
    const cv = Object.assign(document.createElement('canvas'), { width: S, height: S });
    const c = cv.getContext('2d');
    const n = new Float32Array(S * S).map(r);
    const at = (x, y) => n[((y + S) % S) * S + ((x + S) % S)];
    // 横に長いむら
    const cell = [32, 8];
    const wave = (x, y) => {
      const [u, v] = [x / cell[0], y / cell[1]];
      const [i, j] = [u | 0, v | 0];
      const [f, g] = [u - i, v - j];
      const q = (a, b) => n[(((b % (S / cell[1])) * 37 + (a % (S / cell[0])) * 101) % 1000) + 77];
      return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g;
    };
    const img = c.createImageData(S, S);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const m = (at(x, y) + at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) / 5;
        const v = Math.max(low, Math.min(1, (m * 0.75 + wave(x, y) * 0.42 - 0.34) * 6));
        img.data[(y * S + x) * 4 + 3] = v * 255;
      }
    c.putImageData(img, 0, 0);
    return cv;
  }

  /** 丸つけの印。花丸・丸・三角・ばつを、手で描いた線で。48×48。 */
  const MARKS = (() => {
    const p = (r, a) => (24 + r * Math.cos(a)).toFixed(1) + ' ' + (24 + r * Math.sin(a)).toFixed(1);
    let spiral = 'M' + p(1.5, 0);
    for (let i = 1; i <= 44; i++) spiral += 'L' + p(1.5 + i * 0.27, i * 0.32);
    const from = 44 * 0.32;
    let petals = 'L' + p(15.5, from + 0.3);
    for (let i = 1; i <= 9; i++) petals += 'A5.700 5.700 0 0 1 ' + p(i % 2 ? 15.8 : 15.2, from + 0.3 + (i * Math.PI * 2) / 9);
    return [
      spiral + petals,
      'M26 5.500C13 4 4.500 14 5.500 25S16 44 26 42.500 44 31 42.500 20 32 5 20 6.500',
      'M25 6C18 18 11 29 5.500 41.500 18 40.500 31 41 43.500 40.500 38 29 31 17 24 7.500',
      'M9 8C19 18 29 29 40 40M39 8C29 18 18 30 8 41',
    ];
  })();
  const markSvg = (i) => '<svg viewBox="0 0 48 48" aria-hidden="true"><path pathLength="100" d="' + MARKS[i] + '"/></svg>';

  /** 黒板を画面のうしろに敷き、かすれを CSS（--chalk）に渡す。 */
  function mount() {
    const cv = document.getElementById('slate');
    const draw = () => {
      const w = Math.min(1400, window.innerWidth);
      const h = Math.min(1400, window.innerHeight);
      if (cv.width === w && cv.height >= h) return;
      cv.width = w;
      cv.height = h;
      board(cv.getContext('2d'), w, h, 1);
    };
    draw();
    window.addEventListener('resize', draw);
    const pass = (name, low) =>
      grain(low).toBlob((blob) => {
        if (blob) document.documentElement.style.setProperty(name, 'url(' + URL.createObjectURL(blob) + ')');
      });
    pass('--chalk', 0.22); // 大きな字と絵
    pass('--chalk-thin', 0.55); // 線
  }

  // ---------- 送る絵（1280×800） ----------
  const DIGITS = '〇一二三四五六七八九';
  const kanji = (n) => (n >= 20 ? DIGITS[(n / 10) | 0] : '') + (n >= 10 ? '十' : '') + (n % 10 ? DIGITS[n % 10] : '');
  const WEEK = '日月火水木金土';
  /** 「十二月二十四日（木）」 */
  function dateLine(ymd) {
    const d = new Date(ymd + 'T00:00:00Z');
    return kanji(d.getUTCMonth() + 1) + '月' + kanji(d.getUTCDate()) + '日（' + WEEK[d.getUTCDay()] + '）';
  }
  function photo(write) {
    const W = 1280;
    const H = 800;
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const c = cv.getContext('2d');
    board(c, W, H, 1.6);
    const top = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const g = top.getContext('2d');
    g.lineCap = g.lineJoin = 'round';
    const pen = {
      g,
      text(t, x, y, size, color, align) {
        g.font = size + 'px ' + FONT;
        g.textAlign = align || 'left';
        g.fillStyle = color || WHITE;
        g.fillText(t, x, y);
      },
      /** 縦書き。かっこは横にたおす */
      down(t, x, y, size, color) {
        [...t].forEach((ch, i) => {
          g.save();
          g.translate(x, y + i * size * 1.06);
          if ('（）ー'.includes(ch)) g.rotate(Math.PI / 2);
          g.font = size + 'px ' + FONT;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillStyle = color || WHITE;
          g.fillText(ch, 0, 0);
          g.restore();
        });
      },
      mark(i, x, y, size, color) {
        g.save();
        g.translate(x, y);
        g.scale(size / 48, size / 48);
        g.lineWidth = 3.4;
        g.strokeStyle = color || PINK;
        g.stroke(new Path2D(MARKS[i]));
        g.restore();
      },
      WHITE, PINK, YELLOW,
    };
    write(pen);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = g.createPattern(grain(0.2), 'repeat');
    g.fillRect(0, 0, W, H);
    c.drawImage(top, 0, 0);
    // 木の受けざらと、短くなったチョーク
    c.fillStyle = '#c98f4f';
    c.fillRect(0, 744, W, 56);
    c.fillStyle = '#e6b678';
    c.fillRect(0, 744, W, 10);
    for (const [x, w, k] of [[96, 118, PINK], [250, 66, YELLOW], [360, 150, WHITE]]) {
      c.fillStyle = k;
      c.beginPath();
      c.roundRect(x, 722, w, 26, 8);
      c.fill();
      c.fillStyle = 'rgba(60,40,20,.16)';
      c.fillRect(x + 4, 737, w - 8, 9);
    }
    return cv.toDataURL('image/jpeg', 0.86);
  }

  root.SekigaeSlate = { mount, photo, markSvg, dateLine };
})(window);
