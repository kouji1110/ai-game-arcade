/* 点と、友だちに送るリンク。時間は、ぜんぶ 1/100秒の整数で持つ（足しても、画面の数字とずれないように） */
export const GOAL = 1000;
export const LAST = 1500; // ここまで押さなければ、そこで終わり
export const QUIET = 'shizuka';
export const TEN = ['baa', 'kouchou', 'neko', 'uso', 'machi', 'tokei', 'kuku', 'shitsumon', 'densha', 'kame'];
/** あとから来た人。はじめの2回が終わると、まだ会っていない人から来る */
export const LATER = ['kushami', 'jihou'];
export const ALL = [...TEN, ...LATER];
const IDS = [QUIET, ...ALL]; // リンクの中の番号。並びは変えない（ふえたら、うしろに足す）

/** はじめの2回で10人みんなに会う。そのあとは、くじ */
export function lineup(games, random = Math.random, met = {}) {
  if (games < 2) return [QUIET, ...TEN.slice(games * 5, games * 5 + 5)];
  const pool = [...ALL];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const fresh = LATER.filter((id) => !met[id]);
  const five = [...fresh, ...pool.filter((id) => !fresh.includes(id))].slice(0, 5);
  return [QUIET, ...pool.filter((id) => five.includes(id))];
}
export const cs = (ms) => Math.max(0, Math.min(LAST, Math.round(ms / 10)));
export const off = (t) => t - GOAL;
export const sum = (times) => times.reduce((n, t) => n + Math.abs(off(t)), 0);
export const show = (n) => (Math.abs(n) / 100).toFixed(2);
export const say = (t) => (t >= LAST ? '15秒たちました' : off(t) === 0 ? 'ぴったり' : `${show(off(t))}秒 ${off(t) < 0 ? 'はやい' : 'おそい'}`);

/** いちばんつられた相手（静かな1回めは入れない）。何番めか */
export function weakest(times) {
  let at = 1;
  for (let i = 2; i < times.length; i += 1) if (Math.abs(off(times[i])) > Math.abs(off(times[at]))) at = i;
  return at;
}
/** じゃまがあると、どちらへずれるか。静かなときの自分とくらべた平均（1/100秒） */
export function pull(times) {
  const rest = times.slice(1).filter((t) => t < LAST); // 押さなかった回は、速さの話に入れない
  if (!rest.length) return 0;
  return Math.round(rest.reduce((n, t) => n + t, 0) / rest.length - times[0]);
}
export function title(total) {
  if (total <= 100) return '体の中に、時計がある人';
  if (total <= 250) return 'だれが話しかけても、だいじょうぶな人';
  if (total <= 500) return '少しだけ、人の話を聞いてしまう人';
  if (total <= 900) return '人の話を、よく聞く人';
  return 'だまっていてもらうほうがいい人';
}

/* ---- リンク ---- */
export const HASH = '#damatte=';
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const toHash = (ids, times) => HASH + ids.map((id, i) => ABC[IDS.indexOf(id)] + ABC[times[i] >> 6] + ABC[times[i] & 63]).join('');
/** { ids, times } か null */
export function fromHash(hash) {
  const s = String(hash ?? '');
  if (!s.startsWith(HASH)) return null;
  const code = s.slice(HASH.length);
  if (code.length !== 18) return null;
  const ids = [];
  const times = [];
  for (let i = 0; i < 18; i += 3) {
    const id = IDS[ABC.indexOf(code[i])];
    const [a, b] = [ABC.indexOf(code[i + 1]), ABC.indexOf(code[i + 2])];
    if (!id || a < 0 || b < 0 || a * 64 + b > LAST) return null;
    ids.push(id);
    times.push(a * 64 + b);
  }
  return ids[0] === QUIET && new Set(ids).size === 6 ? { ids, times } : null;
}
/** 覚えてあるものが、こわれていても遊べるように */
export function clean(x) {
  const n = (v) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
  const met = {};
  for (const id of ALL) {
    const m = x?.met?.[id];
    if (Array.isArray(m) && n(m[0]) > 0 && Number.isFinite(m[1])) met[id] = [n(m[0]), Math.round(m[1]), n(m[2])];
  }
  return { all: Number.isFinite(x?.all) ? n(x.all) : null, games: n(x?.games), best: Number.isFinite(x?.best) ? n(x.best) : null, met };
}
export const metAll = (kept) => TEN.every((id) => kept.met[id]);
/** 1回ぶんを足す: met[id] = [会った回数, ずれの合計（向きつき）, いちばん小さいずれ] */
export function add(kept, ids, times) {
  const total = sum(times);
  const met = { ...kept.met };
  ids.forEach((id, i) => {
    if (id === QUIET) return;
    const d = off(times[i]);
    const [n, all, best] = met[id] ?? [0, 0, Infinity];
    met[id] = [n + 1, all + d, Math.min(best, Math.abs(d))];
  });
  return { ...kept, games: kept.games + 1, best: kept.best === null ? total : Math.min(kept.best, total), met };
}
