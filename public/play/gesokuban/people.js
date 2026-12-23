/*
 * お客と靴の絵。人は足もとが (0,0)、背の高さは約 180。
 */
let ctx = null;
const lerp = (a, b, t) => a + (b - a) * t;
/** これから描く相手を決める。 */
export function brush(c) {
  ctx = c;
}
export const COAT_C = ['#3f74b8', '#4f8f45', '#e8b02c', '#cf4532', '#8a5aa8', '#8d8c8a', '#dfe6ea'];
const HEADS = ['none', 'knit', 'flat', 'bun', 'towel', 'hood'];
const ITEMS = ['none', 'umbrella', 'scarf', 'bag', 'glasses'];

export function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function ell(x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}
function fillC(c) {
  ctx.fillStyle = c;
  ctx.fill();
}
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const t = k < 0 ? 0 : 255;
  const a = Math.abs(k);
  r = Math.round(lerp(r, t, a));
  g = Math.round(lerp(g, t, a));
  b = Math.round(lerp(b, t, a));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function drawShoeOne(type, dim) {
  const F = (c) => {
    ctx.fillStyle = c;
    ctx.fill();
    if (dim) {
      ctx.fillStyle = 'rgba(20,10,0,0.28)';
      ctx.fill();
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (type) {
    case 'geta': {
      rr(-23, -12, 46, 6, 2);
      F('#c29559');
      rr(-15, -6, 8, 7, 1);
      F('#8d6236');
      rr(8, -6, 8, 7, 1);
      F('#8d6236');
      ctx.strokeStyle = dim ? '#7a2a20' : '#b8372a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(-4, -26, 12, -12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, -12);
      ctx.lineTo(12, -12);
      ctx.stroke();
      break;
    }
    case 'boots': {
      ctx.beginPath();
      ctx.moveTo(-17, 0);
      ctx.lineTo(-17, -40);
      ctx.lineTo(2, -40);
      ctx.lineTo(3, -17);
      ctx.quadraticCurveTo(18, -16, 25, -6);
      ctx.lineTo(25, 0);
      ctx.closePath();
      F('#6b4328');
      rr(-17, -44, 19, 8, 2);
      F('#8b5c38');
      rr(-18, -5, 44, 5, 2);
      F('#1d1410');
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-17, -30);
      ctx.lineTo(2, -30);
      ctx.stroke();
      break;
    }
    case 'sneakR':
    case 'sneakB': {
      const col = type === 'sneakR' ? '#c8402f' : '#3a68b0';
      ctx.beginPath();
      ctx.moveTo(-22, -4);
      ctx.lineTo(-22, -20);
      ctx.quadraticCurveTo(-8, -22, -2, -16);
      ctx.lineTo(8, -13);
      ctx.quadraticCurveTo(24, -12, 26, -4);
      ctx.closePath();
      F(col);
      rr(-24, -6, 52, 6, 3);
      F('#f1ead9');
      ctx.strokeStyle = '#f1ead9';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-1 + i * 5, -15 + i * 1.2);
        ctx.lineTo(3 + i * 5, -11 + i * 1.2);
        ctx.stroke();
      }
      break;
    }
    case 'leather': {
      ctx.beginPath();
      ctx.moveTo(-22, -4);
      ctx.lineTo(-22, -17);
      ctx.quadraticCurveTo(-4, -19, 4, -13);
      ctx.quadraticCurveTo(22, -12, 27, -4);
      ctx.closePath();
      F('#201a1a');
      rr(-24, -5, 52, 5, 2);
      F('#0b0808');
      rr(-24, -5, 11, 8, 1);
      F('#0b0808');
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, -11);
      ctx.quadraticCurveTo(17, -10, 21, -6);
      ctx.stroke();
      break;
    }
    case 'sandal': {
      rr(-24, -5, 48, 5, 2.5);
      F('#d0b27a');
      ctx.strokeStyle = dim ? '#27504d' : '#37817b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.quadraticCurveTo(-1, -20, 10, -5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-21, -5);
      ctx.quadraticCurveTo(-23, -14, -17, -14);
      ctx.stroke();
      break;
    }
    case 'kids': {
      ctx.save();
      ctx.scale(0.82, 0.82);
      ctx.beginPath();
      ctx.moveTo(-20, -2);
      ctx.lineTo(-20, -22);
      ctx.quadraticCurveTo(-4, -24, 2, -18);
      ctx.quadraticCurveTo(24, -18, 25, -4);
      ctx.closePath();
      F('#e8bb3a');
      rr(-22, -5, 49, 6, 3);
      F('#f6efdc');
      rr(-10, -18, 17, 6, 2);
      F('#f6efdc');
      // little tag
      ctx.strokeStyle = '#7a5a3a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-18, -22);
      ctx.quadraticCurveTo(-26, -30, -22, -38);
      ctx.stroke();
      rr(-30, -46, 14, 10, 2);
      F('#f4ead2');
      ctx.fillStyle = '#c44a3a';
      ctx.beginPath();
      ctx.arc(-23, -41, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    default: {
      // slipper
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.quadraticCurveTo(-22, -9, -8, -9);
      ctx.lineTo(12, -9);
      ctx.quadraticCurveTo(26, -9, 26, 0);
      ctx.closePath();
      F('#ddd2b6');
      ctx.fillStyle = 'rgba(80,60,30,0.4)';
      rr(-23, -2, 50, 3, 1.5);
      ctx.fill();
    }
  }
}
export function shoePair(type, s) {
  ctx.save();
  ctx.scale(s || 1, s || 1);
  ctx.save();
  ctx.translate(11, -5);
  drawShoeOne(type, true);
  ctx.restore();
  ctx.save();
  ctx.translate(-8, 0);
  drawShoeOne(type, false);
  ctx.restore();
  ctx.restore();
}

function drawFace(mood, hasGlasses) {
  const ink = '#2a1a10';
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const ey = -152;
  if (mood === 'happy') {
    ctx.beginPath();
    ctx.arc(-8, ey + 1, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, ey + 1, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -143, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else if (mood === 'angry') {
    ctx.beginPath();
    ctx.arc(-8, ey + 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, ey + 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, ey - 7);
    ctx.lineTo(-4, ey - 3);
    ctx.moveTo(14, ey - 7);
    ctx.lineTo(4, ey - 3);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -138, 5, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else if (mood === 'sad') {
    ctx.beginPath();
    ctx.arc(-8, ey + 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, ey + 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-13, ey - 4);
    ctx.lineTo(-4, ey - 6);
    ctx.moveTo(13, ey - 4);
    ctx.lineTo(4, ey - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -140);
    ctx.lineTo(4, -140);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-8, ey + 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, ey + 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3.5, -141);
    ctx.quadraticCurveTo(0, -139, 3.5, -141);
    ctx.stroke();
  }
  // cheeks
  ctx.fillStyle = 'rgba(205,110,90,0.28)';
  ctx.beginPath();
  ctx.arc(-14, -145, 4, 0, Math.PI * 2);
  ctx.arc(14, -145, 4, 0, Math.PI * 2);
  ctx.fill();
  if (hasGlasses) {
    ctx.strokeStyle = '#2a2420';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-9, ey + 1, 7.4, 0, Math.PI * 2);
    ctx.moveTo(24 - 7.4 - 9 + 7.4, ey + 1);
    ctx.arc(9, ey + 1, 7.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1.6, ey);
    ctx.lineTo(1.6, ey);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16.4, ey);
    ctx.lineTo(-22, ey - 2);
    ctx.moveTo(16.4, ey);
    ctx.lineTo(22, ey - 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(-9, ey + 1, 6.6, 0, Math.PI * 2);
    ctx.arc(9, ey + 1, 6.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeadgear(kind, coatCol) {
  const hy = -152;
  switch (kind) {
    case 'none': {
      // short dark hair
      ctx.beginPath();
      ctx.arc(0, hy, 23, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(14, hy - 14, 0, hy - 12);
      ctx.quadraticCurveTo(-14, hy - 14, -22.6, hy - 4);
      ctx.closePath();
      fillC('#2d2522');
      break;
    }
    case 'knit': {
      ctx.beginPath();
      ctx.arc(0, hy - 2, 24.5, Math.PI, Math.PI * 2);
      ctx.closePath();
      fillC('#e7d8b2');
      ctx.strokeStyle = '#b8483a';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 8, hy - 2);
        ctx.quadraticCurveTo(i * 8.6, hy - 14, i * 5.5, hy - 24);
        ctx.stroke();
      }
      rr(-26, hy - 10, 52, 11, 5);
      fillC('#bda677');
      ctx.beginPath();
      ctx.arc(0, hy - 29, 7, 0, Math.PI * 2);
      fillC('#b8483a');
      break;
    }
    case 'flat': {
      ctx.beginPath();
      ctx.moveTo(-25, hy - 2);
      ctx.quadraticCurveTo(-24, hy - 24, -2, hy - 26);
      ctx.quadraticCurveTo(24, hy - 26, 27, hy - 7);
      ctx.lineTo(34, hy - 3);
      ctx.quadraticCurveTo(10, hy + 3, -25, hy - 2);
      ctx.closePath();
      fillC('#52402f');
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, hy - 22);
      ctx.quadraticCurveTo(0, hy - 14, 20, hy - 10);
      ctx.stroke();
      break;
    }
    case 'bun': {
      ctx.beginPath();
      ctx.arc(0, hy, 24, Math.PI * 0.98, Math.PI * 2.02);
      ctx.quadraticCurveTo(14, hy - 12, 0, hy - 10);
      ctx.quadraticCurveTo(-14, hy - 12, -23.6, hy - 4);
      ctx.closePath();
      fillC('#1d1818');
      ctx.beginPath();
      ctx.arc(0, hy - 30, 10.5, 0, Math.PI * 2);
      fillC('#1d1818');
      ctx.strokeStyle = '#c9a24a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-8, hy - 31);
      ctx.lineTo(10, hy - 36);
      ctx.stroke();
      break;
    }
    case 'towel': {
      ctx.beginPath();
      ctx.moveTo(-17, hy - 21);
      ctx.quadraticCurveTo(0, hy - 31, 17, hy - 21);
      ctx.lineTo(19, hy - 12);
      ctx.quadraticCurveTo(0, hy - 18, -19, hy - 12);
      ctx.closePath();
      fillC('#f3efe2');
      ctx.strokeStyle = '#6f93b4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-17, hy - 17);
      ctx.quadraticCurveTo(0, hy - 24, 17, hy - 17);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3, hy - 28);
      ctx.lineTo(-2, hy - 16);
      ctx.stroke();
      break;
    }
    case 'hood': {
      ctx.strokeStyle = '#4b3c33';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, hy - 1, 22, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, hy - 3, 26, Math.PI * 1.04, Math.PI * 1.96);
      ctx.lineTo(0, hy - 30);
      ctx.closePath();
      fillC('#4b3c33');
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, hy - 1, 17, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      break;
    }
  }
}

// c: customer; o: {x,y,s,mode,mood,bow,walk,alpha}
export function drawPerson(c, o) {
  const coat = COAT_C[c.coat];
  const inn = c.coat === 6;
  const coatDark = shade(coat, -0.22);
  const head = HEADS[c.head];
  const item = ITEMS[c.item];
  const mode = o.mode;
  const skin = '#e8c09a';
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(o.x, o.y);
  ctx.scale(o.s, o.s);
  // shadow
  ctx.fillStyle = 'rgba(25,14,6,0.28)';
  ell(2, 1, 40, 8);
  ctx.fill();
  const ph = o.walk || 0;
  const bob = ph ? Math.abs(Math.sin(ph * 9)) * 5 : 0;
  const sway = ph ? Math.sin(ph * 9) * 0.03 : 0;
  ctx.translate(0, -bob);
  ctx.translate(0, -70);
  ctx.rotate((o.bow || 0) * 0.42 + sway);
  ctx.translate(0, 70);

  // legs
  if (!inn) {
    ctx.fillStyle = '#35302d';
    rr(-19, -68, 15, 62, 4);
    ctx.fill();
    rr(4, -68, 15, 62, 4);
    ctx.fill();
  } else {
    ctx.fillStyle = skin;
    rr(-15, -40, 11, 40, 4);
    ctx.fill();
    rr(4, -40, 11, 40, 4);
    ctx.fill();
  }
  // footwear
  ctx.save();
  ctx.translate(2, 1);
  if (mode === 'in' && c.shoesOn !== false) shoePair(c.shoe, 1);
  else shoePair('slipper', 1);
  ctx.restore();

  // body
  if (!inn) {
    ctx.beginPath();
    ctx.moveTo(-28, -128);
    ctx.quadraticCurveTo(0, -136, 28, -128);
    ctx.lineTo(37, -58);
    ctx.quadraticCurveTo(0, -52, -37, -58);
    ctx.closePath();
    fillC(coat);
    ctx.fillStyle = coatDark;
    ctx.beginPath();
    ctx.moveTo(-3, -131);
    ctx.lineTo(3, -131);
    ctx.lineTo(3, -54);
    ctx.lineTo(-3, -54);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(-11, -108, 2.4, 0, Math.PI * 2);
    ctx.arc(-11, -90, 2.4, 0, Math.PI * 2);
    ctx.arc(-11, -72, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // collar
    ctx.beginPath();
    ctx.moveTo(-18, -133);
    ctx.lineTo(0, -112);
    ctx.lineTo(18, -133);
    ctx.lineTo(10, -134);
    ctx.lineTo(0, -122);
    ctx.lineTo(-10, -134);
    ctx.closePath();
    fillC(coatDark);
    // sleeves
    ctx.lineCap = 'round';
    ctx.strokeStyle = coat;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(-30, -122);
    ctx.lineTo(-41, -80);
    ctx.moveTo(30, -122);
    ctx.lineTo(41, -80);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(-42, -70, 7, 0, Math.PI * 2);
    ctx.arc(42, -70, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // yukata
    ctx.beginPath();
    ctx.moveTo(-27, -128);
    ctx.quadraticCurveTo(0, -135, 27, -128);
    ctx.lineTo(32, -26);
    ctx.quadraticCurveTo(0, -20, -32, -26);
    ctx.closePath();
    fillC('#c9d3d8');
    ctx.fillStyle = 'rgba(70,104,138,0.5)';
    for (let yy = -116; yy < -34; yy += 17) {
      for (let xx = -24 + ((yy / 17) & 1) * 9; xx < 28; xx += 18) {
        ctx.beginPath();
        ctx.arc(xx, yy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    rr(-30, -92, 60, 15, 3);
    fillC('#5e4a3a');
    ctx.beginPath();
    ctx.moveTo(-16, -132);
    ctx.lineTo(1, -104);
    ctx.lineTo(17, -132);
    ctx.lineTo(10, -134);
    ctx.lineTo(1, -118);
    ctx.lineTo(-9, -134);
    ctx.closePath();
    fillC('#f4f0e6');
    // sleeves (wide)
    ctx.beginPath();
    ctx.moveTo(-26, -126);
    ctx.lineTo(-48, -96);
    ctx.lineTo(-42, -66);
    ctx.lineTo(-30, -78);
    ctx.closePath();
    fillC('#b9c5cc');
    ctx.beginPath();
    ctx.moveTo(26, -126);
    ctx.lineTo(48, -96);
    ctx.lineTo(42, -66);
    ctx.lineTo(30, -78);
    ctx.closePath();
    fillC('#b9c5cc');
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(-42, -58, 6.5, 0, Math.PI * 2);
    ctx.arc(42, -62, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // neck
  ctx.fillStyle = skin;
  rr(-6, -138, 12, 14, 3);
  ctx.fill();
  // scarf
  if (item === 'scarf') {
    rr(-19, -141, 38, 14, 6);
    fillC('#efe4c4');
    ctx.strokeStyle = '#b8483a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, -140);
    ctx.lineTo(-10, -128);
    ctx.moveTo(0, -140);
    ctx.lineTo(0, -128);
    ctx.moveTo(10, -140);
    ctx.lineTo(10, -128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, -130);
    ctx.lineTo(-2, -128);
    ctx.lineTo(-4, -94);
    ctx.lineTo(-16, -96);
    ctx.closePath();
    fillC('#efe4c4');
    ctx.strokeStyle = '#b8483a';
    ctx.lineWidth = 2.4;
    for (let y = -118; y < -96; y += 8) {
      ctx.beginPath();
      ctx.moveTo(-15, y);
      ctx.lineTo(-3, y + 1);
      ctx.stroke();
    }
  }
  // head
  if (head === 'hood') {
    ctx.beginPath();
    ctx.arc(0, -153, 28, 0, Math.PI * 2);
    fillC('#4b3c33');
  }
  ctx.beginPath();
  ctx.arc(-22, -151, 4.5, 0, Math.PI * 2);
  ctx.arc(22, -151, 4.5, 0, Math.PI * 2);
  fillC(skin);
  ctx.beginPath();
  ctx.arc(0, -152, 22, 0, Math.PI * 2);
  fillC(skin);
  if (head === 'towel') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-6, -165, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (o.hot) {
    // 湯上がりの、赤い顔
    ctx.fillStyle = 'rgba(232,84,60,0.3)';
    ctx.beginPath();
    ctx.arc(0, -150, 21, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFace(o.mood || 'neutral', item === 'glasses');
  drawHeadgear(head, coat);

  // items held
  if (item === 'umbrella') {
    const hx = mode === 'in' ? 42 : 42;
    const hy = mode === 'in' ? -72 : -62;
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy - 52);
    ctx.lineTo(hx, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx - 7, hy - 52, 7, 0, Math.PI, true);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - 3, hy - 44);
    ctx.lineTo(hx + 3, hy - 44);
    ctx.lineTo(hx + 9, hy + 10);
    ctx.lineTo(hx + 1, hy + 40);
    ctx.lineTo(hx - 1, hy + 40);
    ctx.lineTo(hx - 9, hy + 10);
    ctx.closePath();
    fillC('#24262d');
    ctx.strokeStyle = '#d9c9a0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy + 6);
    ctx.lineTo(hx + 8, hy + 6);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(hx, hy + 2, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'bag') {
    const hx = 45;
    const hy = mode === 'in' ? -68 : -58;
    ctx.strokeStyle = '#6b4c33';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy + 14);
    ctx.quadraticCurveTo(hx, hy + 2, hx + 8, hy + 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - 17, hy + 18);
    ctx.quadraticCurveTo(hx - 24, hy + 48, hx, hy + 52);
    ctx.quadraticCurveTo(hx + 24, hy + 48, hx + 17, hy + 18);
    ctx.quadraticCurveTo(hx, hy + 10, hx - 17, hy + 18);
    fillC('#3d7f86');
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (const [dx, dy] of [[-8, 28], [4, 24], [10, 36], [-2, 40], [-12, 40]]) {
      ctx.beginPath();
      ctx.arc(hx + dx, hy + dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(hx, hy + 6, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

