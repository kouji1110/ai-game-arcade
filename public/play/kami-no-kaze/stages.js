/** 元日の10の朝と、二日の3つの朝。`way` は、本当にかなう吹きかた（scripts/kami-no-kaze-ways.mjs がさがす。手で書かない）。 */
import { who, item, thing } from './logic.js';

const met = (g, a, b) => g.met.has([a, b].sort().join('+'));
const on = (g, it) => item(g, it).on;
/** このふたりで、先に「すみません」と言ったほう */
const sorry = (g) => g.log.find((l) => l.kind === 'bump' && [l.a, l.b].sort().join() === 'mina,ryo')?.a;
const ON_TIME = 22;
/** ほかの人のにぎわい。何にも関わらない所を歩く */
const passer = (id, look, tier, x, todo, more = {}) => ({ id, look, tier, x, todo, numb: true, speed: 34, ...more });

export const STAGES = [
  {
    id: 'kami', done: '毛ではありませんが、ふえました。',
    name: '元日 8時', winds: 2, long: 20,
    wishes: [{ by: 'oji', text: 'かみの毛が|ふえますように', ok: (g) => on(g, 'ko-wool') === 'oji', why: 'まだつるつるです。' }],
    people: [
      { id: 'oji', look: 'oji', tier: 1, x: 262, face: 1, todo: [['pray', 99]], wear: '……はえた' },
      { id: 'ko', look: 'ko', tier: 1, x: 60, speed: 30, item: { kind: 'wool' }, cry: 'ぼうし！', todo: [['go', 1, 140], ['wait', 60]] },
      passer('a', 'obasan', 2, 330, [['go', 2, 60], ['go', 2, 300]]),
      passer('b', 'gakusei', 0, 330, [['go', 0, 150], ['pray', 4], ['go', 0, 340]]),
    ],
  },
  {
    id: 'bus', done: '運転手さん、ごめんなさい。',
    name: '元日 9時', winds: 2, long: 26,
    wishes: [{ by: 'kaisha', text: '9時のバスに|まにあいますように', ok: (g) => who(g, 'kaisha').boarded === true, no: (g) => !!thing(g, 'bus').left && !who(g, 'kaisha').boarded, why: (g) => (g.winds.some((w) => w[1] === 2) && g.winds.findLast((w) => w[1] === 2)[0] < 10.5 ? 'ぼうしが落ちるのが早すぎて、運転手さんもまにあいました。' : '運転手さんが乗って、バスは行ってしまいました。') }],
    things: [{ kind: 'bus', tier: 2, x: 330 }],
    people: [
      { id: 'kaisha', look: 'kaisha', tier: 0, x: 170, speed: 66, hurry: true, todo: [['say', 'まにあわない！'], ['go', 2, 312], ['board']] },
      { id: 'unten', look: 'unten', tier: 2, x: 190, face: 1, item: { kind: 'cap' }, cry: 'ぼうしが！', todo: [['until', 2], ['say', 'わたしが乗ったら発車です'], ['until', 10.5], ['say', '発車します'], ['go', 2, 318], ['drive']] },
      passer('a', 'obasan', 1, 40, [['until', 12], ['go', 1, 200], ['wait', 20]]),
      passer('b', 'gakusei', 0, 60, [['pray', 5], ['wait', 30]]),
    ],
  },
  {
    id: 'koe', done: 'ふたりはまだ話しています。落とし物のことは、もういいそうです。',
    name: '元日 10時', winds: 2, long: 17,
    wishes: [
      { by: 'mina', text: '向こうから来る人と|話せますように', ok: (g) => met(g, 'mina', 'ryo'), why: '目もあわずに、すれちがいました。' },
      { by: 'ryo', text: '向こうから来る人と|話せますように', ok: (g) => met(g, 'mina', 'ryo'), why: '同じことを思ったまま、すれちがいました。' },
    ],
    people: [
      { id: 'mina', look: 'mina', tier: 1, x: 30, speed: 24, item: { kind: 'scarf' }, cry: 'マフラー！', todo: [['go', 1, 366], ['go', 0, 200]] },
      { id: 'ryo', look: 'ryo', tier: 1, x: 360, speed: 24, item: { kind: 'hat' }, cry: 'ぼうし！', todo: [['go', 1, 24], ['go', 2, 200]] },
      passer('a', 'obasan', 2, 60, [['go', 2, 330]]),
      passer('b', 'ko', 0, 120, [['go', 0, 300], ['go', 0, 100]]),
    ],
  },
  {
    id: 'tai', done: 'がまんできた手がらは本人にゆずります。',
    name: '元日 正午', winds: 2, long: 21, keep: true,
    wishes: [
      { by: 'mise', text: 'たい焼きが|3つ|売れますように', ok: (g) => g.sold >= 3, why: (g) => `売れたのは、${g.sold}つでした。` },
      { by: 'yase', text: 'きょうこそ、|あまい物を|がまんできますように', ok: (g) => !who(g, 'yase').ate, no: (g) => who(g, 'yase').ate, why: 'においには勝てませんでした。' },
    ],
    things: [{ kind: 'stall', tier: 2, x: 200 }],
    people: [
      { id: 'mise', look: 'mise', tier: 2, x: 200, stay: true, numb: true, todo: [] },
      { id: 'yase', look: 'yase', tier: 2, x: 20, speed: 30, todo: [['go', 2, 380], ['home']] },
      { id: 'a', look: 'gakusei', tier: 2, x: 372, speed: 27, todo: [['go', 2, 20], ['home']] },
      { id: 'b', look: 'ko', tier: 1, x: 170, speed: 34, todo: [['go', 2, 372], ['home']] },
      { id: 'c', look: 'kaisha', tier: 1, x: 262, speed: 34, todo: [['go', 2, 372], ['home']] },
    ],
  },
  {
    id: 'inu', done: 'ポチは、新聞を読みに出ただけだと言っています。',
    name: '元日 1時', winds: 4, long: 34,
    near: (g) => (who(g, 'pochi').tier * 400 + (who(g, 'pochi').tier === 1 ? 390 - who(g, 'pochi').x : who(g, 'pochi').x)) / 1200,
    wishes: [{ by: 'shiori', text: 'いなくなったポチに|会えますように', ok: (g) => g.found === true, why: (g) => ['ポチは、上の段で止まりました。下の段までつれてきて。', 'ポチは、中の段で止まりました。下の段までつれてきて。', '同じ段まで来たのに、はなれすぎていました。'][who(g, 'pochi').tier] }],
    each(g) {
      const d = who(g, 'pochi');
      const s = who(g, 'shiori');
      if (!g.found && !d.stair && !s.stair && d.tier === s.tier && Math.abs(d.x - s.x) < 75) {
        g.found = true;
        d.mode = null;
        d.todo = [['go', s.tier, s.x + (d.x > s.x ? 26 : -26)]];
        s.mode = { kind: 'talk', until: 99 };
        s.face = d.x > s.x ? 1 : -1;
        g.log.push({ t: g.t, id: 'shiori', text: 'ポチ！', x: s.x, tier: s.tier });
      }
    },
    people: [
      { id: 'shiori', look: 'shiori', tier: 2, x: 60, speed: 26, numb: true, todo: [['go', 2, 150], ['wait', 2], ['go', 2, 60], ['wait', 2], ['go', 2, 150], ['wait', 2], ['go', 2, 60], ['wait', 40]] },
      { id: 'pochi', look: 'pochi', dog: true, tier: 0, x: 312, speed: 40, todo: [] },
      { id: 'jii', look: 'jii', tier: 0, x: 226, run: 44, item: { kind: 'news' }, cry: 'わしの新聞', todo: [] },
      passer('a', 'obasan', 1, 300, [['go', 1, 90], ['go', 1, 300], ['go', 1, 90]]),
    ],
  },
  {
    id: 'ten', done: 'かくしごとは、けむりになりました。',
    name: '元日 2時', winds: 2, long: 27, keep: true,
    wishes: [
      { by: 'taku', text: '0点のテストが|母に|見つかりませんように', ok: (g) => !g.caught, no: (g) => g.caught === true, why: 'ばっちり見られました。' },
      { by: 'haha', text: 'むすこが、|かくしごとを|しませんように', ok: (g) => item(g, 'taku-paper').burnt || g.caught === true, why: 'テストは、まだもえていません。' },
    ],
    each(g) {
      const t = who(g, 'taku');
      const h = who(g, 'haha');
      const p = item(g, 'taku-paper');
      if (g.caught || p.burnt || p.fly || h.stair) return;
      const at = p.on ? who(g, p.on) : p;
      if (at.stair || at.tier !== h.tier || Math.abs(at.x - h.x) > (p.on ? 34 : 46)) return;
      g.caught = true;
      h.mode = { kind: 'talk', until: 99 };
      t.mode = { kind: 'talk', until: 99 };
      g.log.push({ t: g.t, id: 'haha', text: '……これは何？', x: h.x, tier: h.tier });
    },
    things: [{ kind: 'fire', tier: 2, x: 196 }],
    people: [
      { id: 'taku', look: 'taku', tier: 1, x: 250, speed: 40, item: { kind: 'paper' }, cry: 'うわっ', todo: [['wait', 5], ['go', 1, 160], ['wait', 60]] },
      { id: 'haha', look: 'haha', tier: 2, x: 372, speed: 24, todo: [['go', 2, 250], ['wait', 4], ['go', 1, 60], ['wait', 1.5], ['go', 1, 190], ['wait', 30]] },
      passer('b', 'jii', 0, 330, [['go', 0, 160], ['pray', 9], ['go', 0, 330]]),
    ],
  },
  {
    id: 'ibiki', done: '鐘は鳴らさないのがいちばん楽でした。',
    name: '元日 3時', winds: 2, long: 24, keep: true,
    wishes: [
      { by: 'baa', text: 'となりのいびきが|やみますように', ok: (g) => !who(g, 'neru').asleep, why: 'まだいびきをかいています。' },
      { by: 'mago', text: '歩く雪だるまを|見られますように', ok: (g) => who(g, 'neru').snowed || who(g, 'baa').snowed || who(g, 'mago').snowed, why: '雪だるまは、できませんでした。' },
      { by: 'dokusho', text: 'だれも|鐘を|鳴らしませんように', ok: (g) => !g.bells, no: (g) => g.bells > 0, why: '鐘がよく鳴りました。' },
    ],
    things: [{ kind: 'bell', tier: 1, x: 60 }, { kind: 'pine', tier: 1, x: 318 }],
    people: [
      { id: 'neru', look: 'neru', tier: 1, x: 214, asleep: true, run: 58, item: { kind: 'hat' }, cry: 'んがぼうし', todo: [] },
      { id: 'baa', look: 'baa', tier: 1, x: 170, numb: true, todo: [] },
      { id: 'mago', look: 'mago', tier: 2, x: 200, speed: 26, numb: true, todo: [['go', 2, 300], ['go', 2, 120], ['go', 2, 300], ['go', 2, 120]] },
      { id: 'dokusho', look: 'gakusei', tier: 0, x: 150, numb: true, todo: [] },
    ],
  },
  {
    id: 'kuji', done: '凶を引いて、こんなに喜ぶ人は初めてです。',
    name: '元日 4時', winds: 2, long: 22, keep: true,
    wishes: [
      { by: 'yuka', text: '大吉が|出ますように', ok: (g) => on(g, 'kane-paper') === 'yuka', why: (g) => (on(g, 'yuka-paper') === 'yuka' ? '持っているのは、凶のままです。' : '大吉は、手に入りませんでした。') },
      { by: 'kane', text: '運がよすぎて、|こわいです', ok: (g) => on(g, 'yuka-paper') === 'kane', why: (g) => (on(g, 'kane-paper') === 'kane' ? '大吉のまま、ふるえています。' : '凶は、手に入りませんでした。') },
    ],
    people: [
      { id: 'yuka', look: 'yuka', tier: 1, x: 30, speed: 26, item: { kind: 'paper', luck: '凶' }, cry: 'おみくじ！', todo: [['go', 1, 106], ['wait', 5], ['go', 1, 24], ['go', 2, 160], ['wait', 60]] },
      { id: 'kane', look: 'kane', tier: 0, x: 330, speed: 28, item: { kind: 'paper', luck: '大吉' }, cry: 'おみくじ！', todo: [['go', 1, 204], ['wait', 4], ['go', 1, 340], ['wait', 60]] },
      passer('a', 'ko', 2, 320, [['go', 2, 60], ['go', 2, 320]]),
    ],
  },
  {
    id: 'futari', done: '運転手さんのぼうしは、2回めです。ごめんなさい。',
    name: '元日 5時', winds: 3, long: 30, keep: true,
    wishes: [
      { by: 'kaisha', text: '最後のバスに|まにあいますように', ok: (g) => who(g, 'kaisha').boarded === true, no: (g) => !!thing(g, 'bus').left && !who(g, 'kaisha').boarded, why: 'バスは行ってしまいました。' },
      { by: 'mina', text: '彼が|最後のバスに|乗りおくれますように', ok: (g) => !who(g, 'ryo').boarded && !!thing(g, 'bus').left, no: (g) => who(g, 'ryo').boarded === true, why: '彼は時間どおりに帰りました。' },
    ],
    things: [{ kind: 'bus', tier: 2, x: 330 }],
    people: [
      { id: 'kaisha', look: 'kaisha', tier: 0, x: 60, speed: 66, hurry: true, todo: [['say', 'また、まにあわない！'], ['go', 2, 312], ['board']] },
      { id: 'mina', look: 'mina', tier: 2, x: 92, numb: true, todo: [] },
      { id: 'ryo', look: 'ryo', tier: 2, x: 120, speed: 40, face: -1, item: { kind: 'hat' }, cry: 'ぼうし！', todo: [['until', 8.5], ['say', 'じゃあ、また'], ['go', 2, 312], ['board']] },
      { id: 'unten', look: 'unten', tier: 2, x: 262, face: -1, item: { kind: 'cap' }, cry: 'また、ぼうしが！', todo: [['until', 13.5], ['say', '発車します'], ['go', 2, 318], ['drive']] },
    ],
  },
  {
    id: 'kami-sama', done: 'ごちそうさまでした。風、またいつでも吹きます。',
    name: '元日 日ぐれ', winds: 3, long: 36, last: true,
    wishes: [{ by: 'kamisama', text: 'たい焼きが食べたい', ok: (g) => g.people.some((p) => p.offered), why: 'おさい銭は、5円でした。' }],
    things: [{ kind: 'stall', tier: 2, x: 250 }],
    people: [
      { id: 'mise', look: 'mise', tier: 2, x: 250, stay: true, numb: true, todo: [] },
      { id: 'shiori', look: 'shiori', tier: 2, x: 376, speed: 38, todo: [['go', 0, 120], ['offer'], ['pray', 30]] },
      { id: 'pochi', look: 'pochi', dog: true, tier: 1, x: 200, todo: [] },
      { id: 'ko', look: 'ko', tier: 1, x: 130, face: -1, speed: 26, item: { kind: 'wool' }, cry: 'ぼうし！', numb: true, todo: [] },
      { id: 'yase', look: 'yase', tier: 2, x: 30, speed: 20, numb: true, todo: [['go', 2, 180], ['wait', 60]] },
    ],
    each(g) {
      // ポチは、たい焼きを持って通る人からもらう
      const d = who(g, 'pochi');
      if (d.stair || g.t < 1) return;
      for (const p of g.people)
        if (!p.dog && p.ate && !p.robbed && !p.offered && !p.stair && p.tier === d.tier && Math.abs(p.x - d.x) < 26 && d.mode?.kind !== 'fetch') {
          p.ate = false;
          p.robbed = true;
          g.log.push({ t: g.t, id: 'pochi', text: 'パクッ', x: d.x, tier: d.tier });
        }
    },
  },
  {
    id: 'yasumi', done: 'きょうは、雪のせいで休むそうです。',
    name: '二日 8時', winds: 3, long: 27, keep: true,
    wishes: [
      { by: 'kaisha', text: 'きょうは|バスに|乗りおくれますように', ok: (g) => !who(g, 'kaisha').boarded && !!thing(g, 'bus').left, no: (g) => who(g, 'kaisha').boarded === true, why: 'きのうとちがって、まにあってしまいました。' },
      { by: 'unten', text: 'きょうは|時間どおりに|発車できますように', ok: (g) => thing(g, 'bus').left < ON_TIME, no: (g) => g.t >= ON_TIME && !thing(g, 'bus').left, why: 'バスは、またおくれました。' },
    ],
    things: [{ kind: 'bus', tier: 2, x: 330 }, { kind: 'pine', tier: 1, x: 214 }],
    people: [
      { id: 'kaisha', look: 'kaisha', tier: 0, x: 96, speed: 66, todo: [['say', '行きたくない'], ['go', 2, 312], ['board']] },
      { id: 'unten', look: 'unten', tier: 2, x: 262, face: -1, item: { kind: 'cap' }, cry: 'またか！', todo: [['until', 20.4], ['say', '発車します'], ['go', 2, 318], ['drive']] },
      { id: 'mina', look: 'mina', tier: 2, x: 60, speed: 24, item: { kind: 'scarf' }, cry: 'マフラー！', todo: [['go', 2, 190], ['wait', 3], ['go', 2, 60], ['wait', 40]] },
      { id: 'ko', look: 'ko', tier: 1, x: 330, speed: 26, item: { kind: 'wool' }, cry: 'ぼうし！', todo: [['go', 1, 270], ['wait', 3], ['go', 1, 340], ['wait', 40]] },
    ],
  },
  {
    id: 'gomen', done: 'そのあとの「ごめん」は、ちゃんと自分で言いました。',
    name: '二日 10時', winds: 3, long: 28, keep: true,
    wishes: [
      { by: 'mina', text: '彼のほうから|「すみません」と|言いますように', ok: (g) => sorry(g) === 'ryo', why: 'まだ言われていません。走ってぶつかれば、言うのに。' },
      { by: 'jii', text: 'きょうこそ、|だれにも|ぶつかられませんように', ok: (g) => !g.log.some((l) => l.kind === 'bump' && (l.a === 'jii' || l.b === 'jii')), no: (g) => g.log.some((l) => l.kind === 'bump' && (l.a === 'jii' || l.b === 'jii')), why: 'もう、ぶつかられました。' },
    ],
    people: [
      { id: 'mina', look: 'mina', tier: 1, x: 96, speed: 22, todo: [['say', 'もう、いい！'], ['go', 1, 190], ['wait', 1], ['go', 1, 262], ['wait', 5], ['go', 1, 150], ['wait', 2], ['go', 1, 262], ['wait', 40]] },
      { id: 'ryo', look: 'ryo', tier: 0, x: 268, face: -1, item: { kind: 'hat' }, cry: 'ぼうし！', todo: [['pray', 99]] },
      { id: 'jii', look: 'jii', tier: 1, x: 300, face: -1, speed: 30, run: 60, item: { kind: 'news' }, cry: 'わしの新聞', todo: [['wait', 3], ['go', 1, 70], ['wait', 3.5], ['go', 1, 300], ['wait', 40]] },
      passer('a', 'obasan', 2, 330, [['go', 2, 60], ['go', 2, 330]]),
    ],
  },
  {
    id: 'shinbun', done: 'いちばん大きくのっていたのは「元日にふしぎな風」でした。',
    name: '二日 正午', winds: 3, long: 44, keep: true,
    near: (g) => (g.starred ? 1 : 0) + (item(g, 'jii-news').on === 'jii' ? 0.5 : 0),
    wishes: [
      { by: 'kane', text: '一度でいいから、|新聞に|のりたい', ok: (g) => g.starred === true, why: '新聞には、のれませんでした。' },
      { by: 'kamisama', text: '神さまも、|きょうの新聞が|読みたい', ok: (g) => { const i = item(g, 'jii-news'); return on(g, 'jii-news') === 'jii' && who(g, 'jii').tier === 0 && who(g, 'jii').x < 130 && !i.fly; }, no: (g) => item(g, 'jii-news').burnt, why: (g) => (item(g, 'jii-news').burnt ? '新聞は、もえてしまいました。' : '新聞は、まだ来ていません。') },
    ],
    each(g) {
      if (on(g, 'jii-news') === 'kane') g.starred = true;
    },
    things: [{ kind: 'fire', tier: 2, x: 48 }],
    people: [
      { id: 'jii', look: 'jii', tier: 2, x: 210, speed: 40, run: 60, item: { kind: 'news' }, cry: 'わしの新聞', todo: [['go', 0, 112], ['pray', 99]] },
      { id: 'kane', look: 'kane', tier: 1, x: 300, speed: 20, read: 'のった！', todo: [['go', 1, 210], ['wait', 3], ['go', 1, 300], ['wait', 3], ['go', 1, 210], ['wait', 3], ['go', 1, 300], ['wait', 40]] },
      passer('a', 'gakusei', 0, 330, [['go', 0, 200], ['wait', 6], ['go', 0, 330]]),
      passer('b', 'haha', 2, 330, [['go', 2, 130], ['wait', 5], ['go', 2, 330]]),
    ],
  },
];
