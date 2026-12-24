/** The sheet as a picture to keep: on its red wall, with the day. */
export async function sheetPicture(ink: HTMLCanvasElement, red: HTMLCanvasElement | null, now = new Date()): Promise<File | null> {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c63f2a';
  ctx.fillRect(0, 0, c.width, c.height);
  const k = Math.min(960 / ink.width, 1270 / ink.height);
  const w = ink.width * k;
  const h = ink.height * k;
  const x = (c.width - w) / 2;
  ctx.fillStyle = '#fbf9f2';
  ctx.fillRect(x, 80, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(ink, x, 80, w, h);
  if (red) ctx.drawImage(red, x, 80, w, h);
  ctx.font = '700 34px "Hiragino Sans", "Noto Sans JP", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(now.toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric' }), 80, 1428);
  ctx.textAlign = 'right';
  ctx.fillText('迷うとにじむ書き初め　ai.degucha.com', 1120, 1428);
  const blob = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/jpeg', 0.9));
  return blob && new File([blob], 'kakizome.jpg', { type: 'image/jpeg' });
}
