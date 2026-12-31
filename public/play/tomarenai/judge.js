/* 面を数える係。画面が止まらないように、べつの所ではたらく */
import { judge, longest } from './made.js';

addEventListener('message', ({ data: { id, f, c } }) => {
  postMessage({ id, c, got: c ? longest(f, c, Date.now() + 3500) : judge(f) });
});
