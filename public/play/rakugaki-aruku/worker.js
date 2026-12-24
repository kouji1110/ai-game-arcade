/* 練習は、画面の動きを止めないように、べつの場所（Worker）でする。 */
import { litter } from './child.js';
import { jobOf } from './practice.js';

onmessage = async ({ data }) => {
  if (data.parents) return postMessage(litter(data.parents, data.seed));
  for await (const note of jobOf(data)) postMessage(note);
};
