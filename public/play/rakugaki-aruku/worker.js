/* 練習は、画面の動きを止めないように、べつの場所（Worker）でする。 */
import { practice } from './practice.js';

onmessage = async ({ data }) => {
  for await (const note of practice(data)) postMessage(note);
};
