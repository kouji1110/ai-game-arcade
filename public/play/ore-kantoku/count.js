/* 同じ残り時間を何百回もやってみる係。画面を止めないように、別の部屋で数える */
import { TIMES, many } from './logic.js';
self.onmessage = ({ data }) => {
  for (const job of data.jobs) {
    let into;
    for (let i = 0; i < TIMES; i += 20) { into = many(job.o, i, 20, into); self.postMessage({ id: data.id, who: job.who, r: into }); }
  }
};
