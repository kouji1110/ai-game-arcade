// What stands in the snow. Every thing is drawn in its daylight colours, standing on (0,0) and going up;
// the night is laid over all of it afterwards. No thing knows anything about snow: snow finds the tops by itself.
(() => {
  'use strict';
  const KEY = '#1b2233';

  /** A brush on one canvas: filled shapes with the dark key line of a woodblock print. Letters stay readable on a `mirrored` one. */
  function brush(c, mirrored = false) {
    const b = {
      c,
      fill(color, draw, line = 2.4) {
        c.beginPath(); draw(c); c.fillStyle = color; c.fill();
        if (line) { c.strokeStyle = KEY; c.lineWidth = line; c.lineJoin = 'round'; c.stroke(); }
        return b;
      },
      box(x, y, w, h, color, line = 2.4, r = 0) { return b.fill(color, (k) => (r ? k.roundRect(x, y, w, h, r) : k.rect(x, y, w, h)), line); },
      line(color, width, draw, cap = 'round') { c.beginPath(); draw(c); c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(); return b; },
      /** A stroke with a key line on both sides: tubes, poles, rails. */
      tube(color, width, draw) { b.line(KEY, width + 4, draw); return b.line(color, width, draw); },
      dot(x, y, r, color, line = 2.4) { return b.fill(color, (k) => k.arc(x, y, r, 0, 7), line); },
      /** Shade inside the shape drawn last by `draw`. */
      shade(draw, color, dark) { c.save(); c.beginPath(); draw(c); c.clip(); c.beginPath(); dark(c); c.fillStyle = color; c.fill(); c.restore(); return b; },
      text(t, x, y, size, color, font = '700') { c.font = `${font} ${size}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; if (!mirrored) c.fillText(t, x, y); else { c.save(); c.translate(x, y); c.scale(-1, 1); c.fillText(t, 0, 0); c.restore(); } return b; },
    };
    return b;
  }

  const poly = (...p) => (c) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };

  /** 丸い郵便ポスト */
  function post(b) {
    const body = (c) => { c.moveTo(-45, -18); c.lineTo(-45, -206); c.lineTo(45, -206); c.lineTo(45, -18); c.closePath(); };
    b.box(-54, -20, 108, 20, '#8d9296');
    b.fill('#cf4632', body).shade(body, '#a93426', (c) => c.rect(18, -210, 40, 200)).shade(body, '#de6a4f', (c) => c.rect(-34, -210, 9, 200));
    b.box(-49, -44, 98, 10, '#b53a2a');
    const cap = (c) => { c.moveTo(-60, -206); c.bezierCurveTo(-58, -252, -30, -264, 0, -264); c.bezierCurveTo(30, -264, 58, -252, 60, -206); c.closePath(); };
    b.fill('#cf4632', cap).shade(cap, '#a93426', (c) => c.ellipse(46, -214, 34, 44, 0, 0, 7));
    b.box(-60, -210, 120, 12, '#b53a2a', 2.4, 3);
    b.dot(0, -266, 7, '#cf4632');
    b.box(-30, -186, 60, 13, '#22262f', 2);
    b.box(-34, -190, 68, 6, '#b53a2a', 2);
    b.box(-21, -160, 42, 56, '#f3ead2', 2).text('〒', 0, -143, 24, '#b5341f').text('便', 0, -118, 18, KEY);
  }

  /** 自転車 */
  function bicycle(b, r) {
    const teal = r() < 0.5 ? '#2f7f86' : '#c9a227', R = 63, A = [-98, -R], B = [98, -R];
    for (const [x, y] of [A, B]) {
      b.line('#c3c8cc', 1.4, (c) => { for (let i = 0; i < 9; i++) { const a = (i * Math.PI) / 9 + 0.2; c.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x - Math.cos(a) * R, y - Math.sin(a) * R); } });
      b.line('#23262e', 8, (c) => c.arc(x, y, R - 4, 0, 7)); b.line('#aab0b5', 2, (c) => c.arc(x, y, R - 10, 0, 7));
      b.dot(x, y, 6, '#aab0b5', 2);
      b.tube('#c3c8cc', 4, (c) => c.arc(x, y, R + 5, Math.PI * 1.12, Math.PI * (x < 0 ? 1.95 : 1.78)));
    }
    b.tube('#8f969b', 3, (c) => { c.moveTo(-98, -R); c.lineTo(-122, -2); });
    b.tube(teal, 6, (c) => { c.moveTo(-98, -R); c.lineTo(-14, -52); c.lineTo(-38, -140); c.lineTo(-98, -R); });
    b.tube(teal, 7, (c) => { c.moveTo(-14, -52); c.bezierCurveTo(30, -64, 58, -96, 70, -140); });
    b.tube(teal, 6, (c) => { c.moveTo(64, -168); c.lineTo(98, -R); });
    b.fill('#d8dcd8', (c) => { c.moveTo(-102, -72); c.lineTo(-10, -64); c.lineTo(-6, -42); c.lineTo(-98, -52); c.closePath(); });
    b.dot(-14, -52, 11, '#8f969b'); b.tube('#8f969b', 4, (c) => { c.moveTo(-14, -52); c.lineTo(2, -26); }); b.box(-6, -30, 24, 7, '#23262e', 1.5);
    b.tube('#9aa1a6', 4, (c) => { c.moveTo(-160, -136); c.lineTo(-58, -136); c.moveTo(-148, -136); c.lineTo(-100, -R); });
    b.tube('#9aa1a6', 5, (c) => { c.moveTo(-38, -140); c.lineTo(-42, -160); });
    b.fill('#5d3f2c', (c) => { c.moveTo(-78, -172); c.bezierCurveTo(-72, -182, -40, -176, -12, -172); c.bezierCurveTo(-8, -164, -22, -160, -36, -158); c.lineTo(-68, -156); c.bezierCurveTo(-80, -158, -82, -166, -78, -172); });
    b.tube('#9aa1a6', 5, (c) => { c.moveTo(64, -166); c.lineTo(60, -190); c.bezierCurveTo(56, -204, 40, -200, 22, -190); }); b.line('#23262e', 10, (c) => { c.moveTo(30, -194); c.lineTo(14, -186); });
    const bk = poly(82, -176, 160, -176, 150, -116, 92, -116);
    b.fill('#b98d55', bk).shade(bk, '#8a6436', (c) => { for (let i = 0; i < 9; i++) c.rect(84 + i * 9, -178, 2.5, 64); for (let i = 0; i < 5; i++) c.rect(80, -166 + i * 12, 84, 2.5); });
    b.tube('#8a6436', 4, (c) => { c.moveTo(78, -177); c.lineTo(164, -177); });
    b.dot(166, -100, 9, '#f5e7ad'); b.dot(-160, -122, 6, '#d2442f');
  }

  /** お地蔵さん。まんなかの1人だけ、笠をかぶっている */
  function jizo(b) {
    [[-78, 0.94, 0], [78, 0.9, 0], [0, 1.06, 1]].forEach(([x, s, hat]) => {
      const c = b.c; c.save(); c.translate(x, 0); c.scale(s, s);
      b.box(-40, -20, 80, 20, '#858b8d'); b.fill('#949a9b', (k) => k.ellipse(0, -24, 36, 9, 0, 0, 7));
      const body = (k) => { k.moveTo(-28, -24); k.bezierCurveTo(-36, -70, -34, -112, -14, -122); k.lineTo(14, -122); k.bezierCurveTo(34, -112, 36, -70, 28, -24); k.closePath(); };
      b.fill('#a9afae', body).shade(body, '#868d90', (k) => k.rect(10, -130, 40, 120));
      b.line(KEY, 1.6, (k) => { k.moveTo(-12, -62); k.bezierCurveTo(-10, -40, -14, -32, -16, -26); k.moveTo(12, -62); k.bezierCurveTo(10, -44, 13, -34, 15, -26); });
      const face = (k) => k.ellipse(0, -140, 25, 27, 0, 0, 7);
      b.fill('#b4b9b6', face).shade(face, '#929899', (k) => k.ellipse(18, -136, 14, 30, 0, 0, 7));
      b.line(KEY, 1.8, (k) => { k.moveTo(-14, -141); k.quadraticCurveTo(-9, -137, -4, -141); k.moveTo(4, -141); k.quadraticCurveTo(9, -137, 14, -141); k.moveTo(-5, -127); k.quadraticCurveTo(0, -124, 5, -127); });
      const bib = (k) => { k.moveTo(-23, -120); k.quadraticCurveTo(0, -106, 23, -120); k.bezierCurveTo(30, -96, 22, -72, 0, -70); k.bezierCurveTo(-22, -72, -30, -96, -23, -120); };
      b.fill('#c93a2d', bib).shade(bib, '#a52c23', (k) => k.rect(8, -124, 30, 60)); b.line('#f3ead2', 2, (k) => { k.moveTo(-23, -118); k.quadraticCurveTo(0, -103, 23, -118); });
      if (hat) {
        const kasa = (k) => { k.moveTo(-62, -150); k.quadraticCurveTo(-20, -186, 0, -198); k.quadraticCurveTo(20, -186, 62, -150); k.quadraticCurveTo(0, -140, -62, -150); };
        b.fill('#d3ab62', kasa).line('#9a7434', 1.5, (k) => { for (let i = -5; i <= 5; i++) { k.moveTo(0, -196); k.lineTo(i * 11.4, -148); } });
      }
      c.restore();
    });
  }

  /** ベンチと、だれかの忘れもの */
  function bench(b, r) {
    for (const x of [-104, 96]) { b.box(x, -66, 12, 66, '#5a626c'); b.fill('#5a626c', poly(x + 2, -66, x + 12, -66, x + 4, -140, x - 6, -140)); }
    b.box(-128, -142, 256, 14, '#a9774a'); b.box(-126, -118, 252, 14, '#b98656'); b.box(-134, -76, 268, 12, '#b98656'); b.box(-136, -64, 272, 9, '#8d6039');
    const what = Math.floor(r() * 3);
    if (what === 0) { // ランドセル
      const bag = (c) => c.roundRect(-92, -148, 66, 72, 12);
      b.fill('#c9392c', bag).shade(bag, '#a02a20', (c) => c.rect(-44, -150, 30, 80)); b.fill('#d8513f', (c) => { c.moveTo(-94, -140); c.bezierCurveTo(-94, -156, -24, -156, -24, -140); c.lineTo(-26, -100); c.quadraticCurveTo(-59, -92, -92, -100); c.closePath(); });
      b.box(-64, -104, 10, 14, '#e9c65a', 1.8); b.tube('#8a2219', 4, (c) => { c.moveTo(-28, -130); c.bezierCurveTo(-8, -120, -10, -92, -26, -84); });
    } else if (what === 1) { // くまのぬいぐるみ
      const fur = '#b57a45', dark = '#8e5b2f';
      b.fill(fur, (c) => c.ellipse(46, -104, 26, 30, 0, 0, 7)); b.fill(fur, (c) => c.ellipse(24, -84, 13, 9, -0.3, 0, 7)); b.fill(fur, (c) => c.ellipse(68, -84, 13, 9, 0.3, 0, 7));
      b.fill('#e4c08d', (c) => c.ellipse(46, -98, 14, 16, 0, 0, 7), 0); b.fill(fur, (c) => c.ellipse(20, -112, 9, 16, 0.7, 0, 7)); b.fill(fur, (c) => c.ellipse(72, -112, 9, 16, -0.7, 0, 7));
      b.dot(24, -166, 10, fur); b.dot(68, -166, 10, fur); b.fill(fur, (c) => c.ellipse(46, -148, 28, 25, 0, 0, 7)); b.fill('#e4c08d', (c) => c.ellipse(46, -140, 12, 9, 0, 0, 7), 1.5);
      b.dot(36, -152, 3, KEY, 0).dot(56, -152, 3, KEY, 0).dot(46, -144, 3.6, dark, 0); b.fill('#3f6fa3', poly(32, -126, 46, -120, 60, -126, 60, -114, 46, -120, 32, -114), 1.8);
    } else { // 黄色い傘
      const c = b.c; c.save(); c.translate(-20, -80); c.rotate(-0.1);
      b.tube('#8a5a34', 5, (k) => { k.moveTo(-104, -4); k.lineTo(90, -4); k.quadraticCurveTo(104, -4, 102, -18); }); b.fill('#f0c52e', (k) => { k.moveTo(-98, -6); k.quadraticCurveTo(-20, -30, 44, -20); k.lineTo(50, -4); k.lineTo(44, 6); k.quadraticCurveTo(-20, 12, -98, -2); k.closePath(); });
      b.line('#c79a17', 2, (k) => { k.moveTo(-90, -5); k.quadraticCurveTo(-20, -16, 46, -10); k.moveTo(-90, -4); k.quadraticCurveTo(-20, 2, 46, 0); }); c.restore();
    }
  }

  /** 自動販売機 */
  function vending(b) {
    const body = (c) => c.roundRect(-80, -290, 160, 280, 6);
    b.box(-74, -12, 148, 12, '#3a404b'); b.fill('#e8ecee', body).shade(body, '#c3ccd2', (c) => c.rect(56, -292, 30, 290));
    b.box(-68, -276, 112, 142, '#fdf6df', 2.4, 3);
    const cans = ['#c93a2d', '#2f7f86', '#e6b422', '#3f5fa3', '#5b8a4a', '#a4633a'];
    for (let row = 0; row < 3; row++) { b.box(-68, -234 + row * 47, 112, 5, '#8f9aa3', 0); for (let i = 0; i < 6; i++) { b.box(-62 + i * 17.6, -266 + row * 47, 12, 31, cans[(i * 2 + row * 3) % 6], 1.4, 3); b.box(-62 + i * 17.6, -254 + row * 47, 12, 8, '#f3ead2', 0); } }
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) b.box(-60 + i * 17.6, -228 + row * 47, 8, 4, row === 2 ? '#d2442f' : '#3f6fa3', 0);
    b.box(52, -250, 20, 60, '#5a626c', 2, 2); b.box(57, -240, 10, 4, '#f3ead2', 0); b.dot(62, -206, 4, '#f3ead2', 0);
    b.box(-60, -112, 96, 24, '#c93a2d', 2, 3).text('あたたかい', -12, -99, 16, '#fff6df');
    b.box(-56, -68, 88, 34, '#3a404b', 2.4, 4); b.box(-50, -62, 76, 22, '#252a33', 0);
  }

  /** 犬小屋 */
  function kennel(b) {
    b.box(-82, -112, 164, 112, '#c08a55'); b.line('#94643a', 2, (c) => { for (let i = 1; i < 6; i++) { c.moveTo(-82, -112 + i * 19); c.lineTo(82, -112 + i * 19); } });
    b.fill('#1e2028', (c) => { c.moveTo(-40, -1); c.lineTo(-40, -58); c.arc(0, -58, 40, Math.PI, 0); c.lineTo(40, -1); c.closePath(); });
    // ねている犬の鼻先と前足
    b.fill('#e8dcc4', (c) => c.ellipse(0, -26, 27, 19, 0, 0, 7)); b.fill('#a8683a', (c) => c.ellipse(-22, -38, 9, 14, 0.5, 0, 7)); b.fill('#a8683a', (c) => c.ellipse(22, -38, 9, 14, -0.5, 0, 7));
    b.line(KEY, 2.2, (c) => { c.moveTo(-14, -31); c.quadraticCurveTo(-9, -27, -4, -31); c.moveTo(4, -31); c.quadraticCurveTo(9, -27, 14, -31); }); b.fill(KEY, (c) => c.ellipse(0, -20, 6, 4, 0, 0, 7), 0);
    b.fill('#e8dcc4', (c) => c.ellipse(-20, -7, 13, 7, 0, 0, 7)); b.fill('#e8dcc4', (c) => c.ellipse(20, -7, 13, 7, 0, 0, 7));
    const roof = poly(-108, -108, 0, -186, 108, -108, 100, -94, 0, -166, -100, -94);
    b.fill('#3f6fa3', roof); b.fill('#c08a55', poly(-78, -112, 0, -166, 78, -112), 2.4); b.fill('#3f6fa3', roof);
    b.box(-30, -136, 60, 22, '#f3ead2', 2, 3).text('ポチ', 0, -124, 17, KEY); b.fill('#c9392c', (c) => { c.moveTo(118, 0); c.lineTo(124, -22); c.lineTo(172, -22); c.lineTo(178, 0); c.closePath(); }); b.fill('#8e5b2f', (c) => c.ellipse(148, -22, 24, 6, 0, 0, 7), 2);
  }

  /** バス停 */
  function busstop(b) {
    b.fill('#8d9296', poly(-44, 0, -34, -26, 34, -26, 44, 0)); b.tube('#d8dcd8', 8, (c) => { c.moveTo(0, -26); c.lineTo(0, -282); });
    b.dot(0, -300, 46, '#f3ead2', 3); b.line('#c9392c', 9, (c) => c.arc(0, -300, 38, 0, 7)); b.box(-46, -312, 92, 24, '#3f5fa3', 2.4).text('橋のたもと', 0, -299, 16, '#fff6df');
    b.box(-32, -232, 64, 94, '#f3ead2', 2.4, 2); b.box(-32, -232, 64, 16, '#3f5fa3', 0); b.line('#8f9aa3', 1.6, (c) => { for (let i = 0; i < 6; i++) { c.moveTo(-24, -204 + i * 11); c.lineTo(24, -204 + i * 11); } c.moveTo(-8, -210); c.lineTo(-8, -142); });
  }

  /** 山茶花の植えこみ */
  function sazanka(b, r) {
    const leaves = [];
    for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()); leaves.push([Math.cos(a) * d * 104, -96 + Math.sin(a) * d * 84, r() * 3.14, r()]); }
    leaves.sort((p, q) => q[1] - p[1]);
    b.tube('#5d3f2c', 9, (c) => { c.moveTo(-8, 0); c.lineTo(-22, -60); c.moveTo(10, 0); c.lineTo(26, -64); c.moveTo(0, 0); c.lineTo(2, -70); });
    b.fill('#1f3f38', (c) => c.ellipse(0, -96, 104, 80, 0, 0, 7), 0);
    for (const [x, y, a, k] of leaves) b.fill(k < 0.35 ? '#2b5a48' : k < 0.7 ? '#356b50' : '#48835d', (c) => c.ellipse(x, y, 17, 8, a * 0.5 - 0.7, 0, 7), 1.4);
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.283, d = 0.3 + 0.62 * r(), x = Math.cos(a) * d * 92, y = -98 + Math.sin(a) * d * 70;
      for (let k = 0; k < 5; k++) b.fill('#d2495a', (c) => c.ellipse(x + Math.cos(k * 1.256) * 9, y + Math.sin(k * 1.256) * 8, 9, 7.5, k * 1.256, 0, 7), 1.5);
      b.dot(x, y, 5, '#f0c84a', 1.2);
    }
  }

  /** 石灯籠 */
  function lantern(b) {
    const st = '#a3a9a7', sh = '#7f8688';
    b.fill(st, poly(-52, 0, -46, -20, 46, -20, 52, 0)); const pole = (c) => c.rect(-17, -112, 34, 92); b.fill(st, pole).shade(pole, sh, (c) => c.rect(4, -114, 20, 100));
    b.box(-21, -72, 42, 9, st); b.fill(st, poly(-26, -112, -46, -130, 46, -130, 26, -112));
    const room = (c) => c.rect(-34, -178, 68, 48); b.fill(st, room).shade(room, sh, (c) => c.rect(14, -180, 24, 56)); b.box(-18, -170, 36, 34, '#ffcf78', 2.4); b.line(KEY, 2, (c) => { c.moveTo(0, -170); c.lineTo(0, -136); c.moveTo(-18, -153); c.lineTo(18, -153); });
    const kasa = (c) => { c.moveTo(-76, -178); c.quadraticCurveTo(-70, -192, -52, -196); c.quadraticCurveTo(-24, -210, -14, -226); c.lineTo(14, -226); c.quadraticCurveTo(24, -210, 52, -196); c.quadraticCurveTo(70, -192, 76, -178); c.closePath(); };
    b.fill(st, kasa).shade(kasa, sh, (c) => { c.moveTo(20, -230); c.lineTo(90, -230); c.lineTo(90, -170); c.lineTo(8, -170); });
    b.fill(st, (c) => { c.moveTo(-13, -226); c.bezierCurveTo(-20, -244, -8, -252, 0, -264); c.bezierCurveTo(8, -252, 20, -244, 13, -226); c.closePath(); });
  }

  /** 雪だるまにされる前の、三輪車とバケツ */
  function tricycle(b) {
    const red = '#d2442f'; b.line('#23262e', 9, (c) => c.arc(46, -34, 29, 0, 7)); b.dot(46, -34, 22, '#e9ecec', 2); b.line('#23262e', 7, (c) => c.arc(-46, -20, 16, 0, 7)); b.dot(-46, -20, 10, '#e9ecec', 2);
    b.tube(red, 8, (c) => { c.moveTo(-50, -24); c.bezierCurveTo(-30, -62, 0, -60, 30, -84); c.moveTo(46, -34); c.lineTo(28, -100); }); b.fill('#3f5fa3', (c) => { c.moveTo(-34, -72); c.bezierCurveTo(-24, -82, 0, -76, 8, -68); c.lineTo(-4, -58); c.lineTo(-30, -60); c.closePath(); });
    b.tube('#c3c8cc', 5, (c) => { c.moveTo(28, -100); c.lineTo(20, -112); c.lineTo(2, -106); }); b.line('#e6b422', 9, (c) => { c.moveTo(8, -108); c.lineTo(-4, -103); }); b.dot(46, -34, 5, red, 1.6); b.tube('#8f969b', 4, (c) => { c.moveTo(46, -34); c.lineTo(62, -20); });
    b.fill('#e6b422', poly(92, 0, 84, -46, 142, -46, 134, 0)); b.fill('#b98c10', (c) => c.ellipse(113, -46, 29, 7, 0, 0, 7)); b.line('#8f969b', 3, (c) => c.arc(113, -46, 28, Math.PI * 1.02, Math.PI * 1.98)); b.tube('#3f6fa3', 5, (c) => { c.moveTo(118, -48); c.lineTo(132, -96); }); b.fill('#3f6fa3', (c) => c.roundRect(120, -122, 28, 28, 6));
  }

  // name, width it needs, how to draw it, and what shines by itself: [x, y, radius, colour]
  window.THINGS = [
    { id: 'post', w: 140, h: 290, draw: post },
    { id: 'bicycle', w: 360, h: 220, draw: bicycle },
    { id: 'jizo', w: 260, h: 230, draw: jizo },
    { id: 'bench', w: 300, h: 190, draw: bench },
    { id: 'vending', w: 180, h: 300, draw: vending, glow: [-12, -205, 230, '255,238,205'], panel: [-68, -276, 112, 142] },
    { id: 'kennel', w: 330, h: 200, draw: kennel, dx: -36 },
    { id: 'busstop', w: 120, h: 356, draw: busstop },
    { id: 'sazanka', w: 230, h: 200, draw: sazanka },
    { id: 'lantern', w: 170, h: 280, draw: lantern, glow: [0, -153, 170, '255,196,110'], panel: [-18, -170, 36, 34] },
    { id: 'tricycle', w: 230, h: 140, draw: tricycle, dx: -40 },
  ];
  window.brush = brush;
})();
