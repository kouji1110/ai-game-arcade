/*
 * 数字を、できるだけ少ないビットでならべて文字にする。島の記録（15ビットで1字）と、たまごのリンク（6ビットで1字）で使う。
 * もう作られたリンクや記録を読むための形なので、変えるときは、読むほうの古い形を残す。
 */
const LINK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** 記録の1字: 0x100 から。引用符や、2つで1字になる文字に当たらない所だけを使う。 */
const FROM = 0x100;
export const FORMS = {
  link: { per: 6, to: (v) => LINK[v], from: (ch) => LINK.indexOf(ch) },
  disk: { per: 15, to: (v) => String.fromCharCode(FROM + v), from: (ch) => ch.charCodeAt(0) - FROM },
};

export function writer({ per, to }) {
  let out = '';
  let [acc, n] = [0, 0];
  const bit = (b) => {
    acc = acc * 2 + (b ? 1 : 0);
    if (++n < per) return;
    out += to(acc);
    [acc, n] = [0, 0];
  };
  /** 0 から 2^bits - 1 まで。はみ出した数は、はしの数にする。 */
  const put = (v, bits) => {
    const q = Math.min(2 ** bits - 1, Math.max(0, Math.round(v) || 0));
    for (let i = bits - 1; i >= 0; i--) bit(Math.floor(q / 2 ** i) % 2);
  };
  /** 大きさの分からない数。小さいほど短い。 */
  const num = (v, step = 4) => {
    let q = Math.max(0, Math.round(v) || 0);
    do {
      put(q % 2 ** step, step);
      q = Math.floor(q / 2 ** step);
      bit(q > 0);
    } while (q > 0);
  };
  const signed = (v, step = 4) => {
    const q = Math.round(v) || 0;
    num(q < 0 ? -2 * q - 1 : 2 * q, step);
  };
  const end = () => {
    while (n) bit(0);
    return out;
  };
  return { bit, put, num, signed, end };
}
export function reader({ per, from }, text) {
  let [at, acc, left] = [0, 0, 0];
  const bit = () => {
    if (!left) {
      if (at >= text.length) throw new Error('short');
      acc = from(text[at++]);
      if (!(acc >= 0 && acc < 2 ** per)) throw new Error('letter');
      left = per;
    }
    left--;
    return Math.floor(acc / 2 ** left) % 2;
  };
  const put = (bits) => {
    let v = 0;
    for (let i = 0; i < bits; i++) v = v * 2 + bit();
    return v;
  };
  const num = (step = 4) => {
    let [v, k] = [0, 1];
    for (let i = 0; i < 12; i++) {
      v += put(step) * k;
      k *= 2 ** step;
      if (!bit()) return v;
    }
    throw new Error('long');
  };
  const signed = (step = 4) => {
    const q = num(step);
    return q % 2 ? -(q + 1) / 2 : q / 2;
  };
  return { bit, put, num, signed };
}
