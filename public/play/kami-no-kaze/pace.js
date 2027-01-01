/** 何かが起きたあと、ふつうの速さで見せておく秒数 */
export const LOOK = 1.4;
/**
 * 時間の進む速さ。風を使いきったら、何も起きないあいだだけ、ひとりでに早く進む。
 * だれかがしゃべる・物が落ちる・願いがだめになる所は、ふつうの速さで見せる。
 */
export function pace({ drag, fast, waiting, since, failing }) {
  if (drag) return 0.25;
  if (fast) return 3.5;
  if (waiting && !failing && since >= LOOK) return 3.5;
  return 1;
}
