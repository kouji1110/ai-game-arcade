/* 画面のないところ: いまどの道で、どこへ寄ったか */
import { PLOTS, STREETS } from './streets.js';
export const ALL = STREETS.flatMap((s) => s.plots);
export const fresh = () => ({ at: 0, seen: [], wrong: 0, asked: 0, side: [] });
/** その角をまがる。ok=道があっていた。何度まちがえても、昔の店が1つ見えるだけ */
export function turn(run, id) {
  const s = STREETS[run.at];
  if (!s.plots.includes(id)) return { ok: false, first: false };
  const first = !run.seen.includes(id);
  if (first) run.seen.push(id);
  const ok = id === s.goal;
  if (!ok && first) {
    run.wrong += 1;
    run.side.push(id);
  }
  return { ok, first };
}
export const onward = (run) => (run.at < STREETS.length - 1 ? ((run.at += 1), true) : false);
/** 覚えておいたものを、たしかめてから使う */
export function clean(d) {
  const r = fresh();
  if (!d || typeof d !== 'object') return r;
  r.at = Number.isInteger(d.at) && d.at >= 0 && d.at < STREETS.length ? d.at : 0;
  const ids = (v) => (Array.isArray(v) ? ALL.filter((id) => v.includes(id)) : []);
  r.seen = ids(d.seen);
  r.side = ids(d.side);
  r.wrong = r.side.length;
  r.asked = Math.max(0, Math.min(99, Number(d.asked) || 0));
  return r;
}
export function verdict({ wrong }) {
  if (!wrong) return '1回もまよわなかった';
  return `より道 ${wrong}回`;
}
export const names = (ids) => ids.map((id) => PLOTS[id].was);
