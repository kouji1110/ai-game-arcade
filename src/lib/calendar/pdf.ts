/** JPEG を1枚1ページにした、いちばん小さな形の PDF（A4。よこ長の絵は、紙もよこ）。 */
export interface PdfPage {
  jpeg: Uint8Array;
  width: number;
  height: number;
}
const A4 = [595.276, 841.89] as const;

export function jpegPdf(pages: readonly PdfPage[], title: string): Uint8Array {
  const text = new TextEncoder();
  const parts: Uint8Array[] = [];
  const at: number[] = [];
  let size = 0;
  const put = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? text.encode(part) : part;
    parts.push(bytes);
    size += bytes.length;
  };
  const object = (n: number, body: string, data?: Uint8Array | string) => {
    at[n] = size;
    put(`${n} 0 obj\n${body}\n`);
    if (data !== undefined) {
      put('stream\n');
      put(data);
      put('\nendstream\n');
    }
    put('endobj\n');
  };
  put('%PDF-1.4\n');
  put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  // 1 目次、2 ページの束、3 題、そのあと1ページに3つずつ
  const first = (i: number) => 4 + i * 3;
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first(i)} 0 R`).join(' ')}] >>`);
  const hex = [...title].flatMap((ch) => Array.from({ length: ch.length }, (_, i) => ch.charCodeAt(i).toString(16).padStart(4, '0'))).join('');
  object(3, `<< /Title <feff${hex}> >>`);
  pages.forEach((p, i) => {
    const n = first(i);
    const [w, h] = p.width > p.height ? [A4[1], A4[0]] : A4;
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /I ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    const draw = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    object(n + 1, `<< /Length ${draw.length} >>`, draw);
    object(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`, p.jpeg);
  });
  const start = size;
  const count = at.length;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${at.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
