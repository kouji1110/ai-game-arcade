'use strict';
/* The picture sent from the result screen: this round's bill, or the dreams that will go on arriving. */
function kaiyakuPhoto(r) {
  const F = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans JP','Noto Sans CJK JP',Meiryo,sans-serif";
  const load = (svg) =>
    new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => ok(null);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  const draw = async () => {
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 800;
    const g = c.getContext('2d');
    const t = (s, x, y, size, color, align, w) => {
      g.font = (w || 800) + ' ' + size + 'px ' + F;
      g.fillStyle = color;
      g.textAlign = align || 'left';
      g.fillText(s, x, y);
    };
    const box = (x, y, w, h, rad, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, h, rad);
      g.fill();
    };
    const y = (n) => '¥' + n.toLocaleString('ja-JP');
    if (r.night) {
      g.fillStyle = '#1d2340';
      g.fillRect(0, 0, 1280, 800);
      t(r.time + 'で、目がさめた', 60, 112, 64, '#ffd873');
      const n = r.dreams.length;
      t(n ? 'でも、今夜からもとどく夢' : 'もう夢はとどかない。羊が1匹、見おくっている', 60, 176, 36, '#eceafc');
      const pics = await Promise.all((n ? r.dreams : [svgOf('<path fill="#8fb5d6" d="M0 0h320v200H0z"/><circle cx="250" cy="60" r="26" fill="#fff1b8"/><path d="M0 146q80-34 160-14t160-6v74H0z" fill="#7a9a5b"/>' + sheepAt(130, 124, 1.3))]).map(load));
      const cols = n <= 1 ? 1 : n <= 4 ? 2 : 3;
      const rows = Math.max(1, Math.ceil(n / cols));
      const label = n ? 52 : 0;
      const room = (560 - (rows - 1) * 20) / rows;
      const w = Math.min((1160 - (cols - 1) * 24) / cols, (room - label) * 1.6);
      const h = w / 1.6 + label;
      const y0 = 210 + (560 - rows * h - (rows - 1) * 20) / 2;
      const x0 = (1280 - (w * cols + (cols - 1) * 24)) / 2;
      pics.forEach((im, i) => {
        const x = x0 + (i % cols) * (w + 24);
        const yy = y0 + Math.floor(i / cols) * (h + 20);
        g.save();
        g.beginPath();
        g.roundRect(x, yy, w, h, 22);
        g.clip();
        g.fillStyle = '#2f3764';
        g.fillRect(x, yy, w, h);
        if (im) g.drawImage(im, x, yy, w, w / 1.6);
        g.restore();
        if (n) {
          const name = r.charges[i].name.replace(/（.*/, '');
          let size = 28;
          g.font = '800 ' + size + 'px ' + F;
          while (g.measureText(name).width > w - 24 && size > 18) g.font = '800 ' + --size + 'px ' + F;
          t(name, x + w / 2, yy + h - 17, size, '#fff', 'center');
        }
      });
    } else {
      g.fillStyle = r.call ? '#0c5a50' : '#ff5a1f';
      g.fillRect(0, 0, 1280, 800);
      t(r.call ? '電話で解約' : '解約に', 70, 190, 60, '#fff');
      t(r.time, 66, 310, r.time.length > 5 ? 92 : 112, '#fff');
      t('ひっかかった手口', 70, 440, 36, '#fff');
      t(r.nFell + ' / ' + r.nMet, 68, 530, 84, '#ffe14d');
      if (r.backs) t('マイページにもどされた　' + r.backs + '回', 70, 610, 32, '#fff');
      const rows = [[r.name, '解約ずみ', '#22875f']].concat(r.charges.length ? r.charges.map((k) => [k.name, y(k.yen), '#b3261e']) : [['ほかの契約', 'なし', '#24221f']]);
      const gap = Math.min(74, 440 / rows.length);
      const bh = 250 + gap * rows.length;
      const by = (800 - bh) / 2;
      box(660, by, 550, bh, 10, '#fff');
      t('これからのご請求（毎月）', 935, by + 70, 32, '#24221f', 'center');
      rows.forEach((k, i) => {
        t(k[0], 700, by + 140 + i * gap, 32, k[2], 'left', 600);
        t(k[1], 1170, by + 140 + i * gap, 32, k[2], 'right', 600);
      });
      g.fillStyle = '#24221f';
      g.fillRect(700, by + bh - 100, 470, 3);
      t('合計', 700, by + bh - 40, 42, '#24221f');
      t(y(r.extra), 1170, by + bh - 40, 52, '#24221f', 'right');
    }
    return c.toDataURL('image/jpeg', 0.86);
  };
  const wait = new Promise((ok) => setTimeout(() => ok(null), 1500));
  return Promise.race([draw().catch(() => null), wait]);
}
