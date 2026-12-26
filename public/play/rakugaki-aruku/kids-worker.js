/* 「えが あるくよ」の練習。画面を止めないように、べつの場所で、先に30回ぶん計算しておく。 */
import { school } from './kids-logic.js';

onmessage = ({ data }) => {
  for (const r of school(data.strokes, data.seed)) if (r) postMessage(r);
};
