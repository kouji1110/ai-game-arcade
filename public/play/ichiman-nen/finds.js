/* 図鑑の32ます。どれも、起こそうとして起こせるものではない。test は、見つかった子か、true を返す。 */
import { isRing, thickOf } from './genome.js';
import { HOMES, LAND } from './world.js';

const rings = (c) => c.strokes.filter(isRing).length;
const alive = (w) => w.kinds.filter((k) => k.known && k.alive);
const hue = (c, home) => c.tone.s > 0.3 && Math.abs(((c.tone.h - LAND[home].hue + 540) % 360) - 180) < 24;
const one = (test) => (w) => w.folk.find(test);
export const FINDS = [
  { id: 'umi', name: '海へ', note: '海で暮らす子が、5ひきをこえる', test: (w) => w.folk.filter((c) => c.home === 'umi').length >= 5 && w.folk.find((c) => c.home === 'umi') },
  { id: 'iwa', name: '岩山へ', note: '岩山で暮らす子が、5ひきをこえる', test: (w) => w.folk.filter((c) => c.home === 'iwa').length >= 5 && w.folk.find((c) => c.home === 'iwa') },
  { id: 'ana', name: '洞くつへ', note: '洞くつで暮らす子が、5ひきをこえる', test: (w) => w.folk.filter((c) => c.home === 'ana').length >= 5 && w.folk.find((c) => c.home === 'ana') },
  { id: 'tani', name: '谷へ', note: '吹きあげ谷で暮らす子が、5ひきをこえる', test: (w) => w.folk.filter((c) => c.home === 'tani').length >= 5 && w.folk.find((c) => c.home === 'tani') },
  { id: 'tobu', name: '空へ', note: '地面にさわらず、1秒に1.2mより速く', test: one((c) => c.home === 'tani' && c.loft > 0.9 && c.v > 1.2) },
  { id: 'hane', name: '羽のように', note: '重さが、6kgより軽い', test: one((c) => c.mass < 6) },
  { id: 'zenbu', name: '島は、いっぱい', note: '6つの場所ぜんぶに、だれかがいる', test: (w) => HOMES.every((h) => w.folk.some((c) => c.home === h)) },
  { id: 'oyogi', name: '泳ぎの名人', note: '海を、1秒に1.2mより速く', test: one((c) => c.home === 'umi' && c.v > 1.2) },
  { id: 'hayai', name: '風のような子', note: '陸を、1秒に3mより速く', test: one((c) => c.home !== 'umi' && c.v > 3) },
  { id: 'nobori', name: '山のぼり', note: '岩山を、1秒に0.8mより速く', test: one((c) => c.home === 'iwa' && c.v > 0.8) },
  { id: 'nemuri', name: 'ほとんど、うごかない', note: '1秒に2cmも進まないのに、4世代生きた', test: one((c) => c.v < 0.02 && c.age >= 4) },
  { id: 'nagai', name: '長い子', note: '長さが、背の高さの3倍', test: one((c) => c.w > c.h * 3) },
  { id: 'nopo', name: '高い子', note: '背が、3mをこえる', test: one((c) => c.h > 300) },
  { id: 'chibi', name: '小さい子', note: '背も長さも、90cmより小さい', test: one((c) => c.h < 90 && c.w < 90) },
  { id: 'omoi', name: '重たい子', note: '重さが、はじめの子の3倍', test: (w) => w.kinds[0]?.type && w.folk.find((c) => c.mass > w.kinds[0].type.mass * 3) },
  { id: 'dango', name: '3つの体', note: 'まるい体が、3つつながる', test: one((c) => rings(c) >= 3) },
  { id: 'gonbuto', name: 'ごんぶと', note: '線の太さが、ふつうの1.8倍をこえる', test: one((c) => thickOf(c.strokes) > 1.8) },
  { id: 'itomimi', name: '糸のような子', note: '線の太さが、ふつうの6割より細い', test: one((c) => thickOf(c.strokes) < 0.6) },
  { id: 'ippon', name: '線1本', note: '体が、線1本だけになる', test: one((c) => c.strokes.length === 1) },
  { id: 'darake', name: '線だらけ', note: '線が、10本をこえる', test: one((c) => c.strokes.length > 10) },
  { id: 'kakure', name: 'かくれんぼ', note: '暮らす場所と、同じ色の子が4ひき', test: (w) => { const got = w.folk.filter((c) => hue(c, c.home)); return got.length >= 4 && got[0]; } },
  { id: 'kiba', name: 'きば', note: 'きばのある子が、生まれる', test: one((c) => c.fang > 0.35) },
  { id: 'kari', name: '狩りの名人', note: '1ぴきで、3びき食べた', test: one((c) => (c.ate || 0) >= 3) },
  { id: 'itsutsu', name: '6つの種類', note: '6種類が、いっしょに生きている', test: (w) => alive(w).length >= 6 },
  { id: 'hitori', name: 'さいごの種類', note: '3000年をすぎて、1種類しかいない', test: (w) => w.gen > 30 && alive(w).length === 1 && w.kinds.filter((k) => k.known).length > 2 && { kind: alive(w)[0].id } },
  { id: 'nagaiki', name: '生きた化石', note: '5000年、おなじ種類のまま', test: (w) => { const k = alive(w).find((q) => w.gen - q.born >= 50); return k && { kind: k.id }; } },
  { id: 'modori', name: '海から、帰る', note: '海の子の子孫が、また陸へ', test: (w) => w.folk.find((c) => { if (c.home === 'umi') return false; let wet = 0; for (let q = w.book.get(c.id), i = 0; q && i < 60; q = w.book.get(q.mom), i++) if (q.home === 'umi') wet++; return wet >= 5; }) },
  { id: 'girigiri', name: 'ぎりぎり', note: '14ひきまでへって、50ぴきまでもどる', test: (w) => { const low = w.history.findIndex((h) => h.gen > 3 && h.n <= 14); return low >= 0 && w.folk.length >= 50; } },
  { id: 'futari', name: 'なかよく、とは言えない', note: '2ひき放した島で、5000年、どちらの子孫もいる', test: (w) => w.kinds[1]?.root === 1 && w.gen >= 50 && [0, 1].every((r) => w.kinds.some((k) => k.root === r && k.alive)) },
  { id: 'kachi', name: 'のこったほう', note: '2ひき放した島で、かたほうの子孫だけになる', test: (w) => w.kinds[1]?.root === 1 && w.kinds[1].type && [0, 1].some((r) => !w.kinds.some((k) => k.root === r && k.alive)) },
  { id: 'samusa', name: '寒さに、なれる', note: 'いちばん寒い島で、60ぴきをこえる', test: (w, isle) => isle.cold >= 2 && w.folk.length > 60 },
  { id: 'ichiman', name: '1万年', note: '1万年、だれかが生きのびた', test: (w) => w.gen >= 100 && w.folk.length > 0 },
];
