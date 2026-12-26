/* 送る絵: 着いた順に並んだ、こまたち。ひとりのときも、みんなのときも */
import { pieceSvg } from './draw.js';

/** order: [[だれ, 何番], …] を1番から。left は1番の上の字、lines は右の [字, 大きさ, 色] */
export async function photo(order, left, lines) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = '#cddc39';
  g.fillRect(0, 0, 1280, 800);
  const imgs = await Promise.all(
    order.map(async ([w]) => {
      const im = new Image();
      im.src = `data:image/svg+xml,${encodeURIComponent(pieceSvg(w))}`;
      await im.decode();
      return im;
    }),
  );
  await document.fonts.load("40px 'Maru'");
  g.textAlign = 'center';
  g.lineJoin = 'round';
  const text = (t, x, y, size, color) => {
    g.font = `${size}px 'Maru', sans-serif`;
    g.fillStyle = g.strokeStyle = color;
    g.lineWidth = size * 0.06;
    g.strokeText(t, x, y);
    g.fillText(t, x, y);
  };
  // 1番は大きく、うしろへ行くほど小さく
  let x = 330;
  const base = 620;
  order.forEach(([, n], k) => {
    const s = k ? 210 - k * 22 : 470;
    g.drawImage(imgs[k], x - s / 2, base - s, s, s);
    text(`${n}`, x, base + 72, k ? 44 : 70, '#20310f');
    x += k ? 192 - k * 8 : 385;
  });
  text(left, 330, 128, 74, '#20310f');
  let y = 190;
  for (const [t, size, color] of lines) {
    if (t) text(t, 890, y, size, color);
    y += 90;
  }
  return c.toDataURL('image/jpeg', 0.86);
}
