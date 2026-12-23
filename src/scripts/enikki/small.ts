/** The picture of a round, made small enough to be kept: 480×360, about 15 KB. */
const ROOM = 20_000; // letters of base64, so 15 KB

export async function small(src: string): Promise<string | undefined> {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    let last: string | undefined;
    for (const w of [480, 400]) {
      const cv = Object.assign(document.createElement('canvas'), { width: w, height: w * 0.75 });
      const g = cv.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, cv.width, cv.height);
      // Where a browser cannot write WebP it answers with a PNG.
      const type = cv.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
      for (const q of [0.8, 0.68, 0.56, 0.44]) {
        last = cv.toDataURL(type, q);
        if (last.length <= ROOM) return last;
      }
    }
    return last && last.length < ROOM * 1.6 ? last : undefined;
  } catch {
    return undefined;
  }
}
