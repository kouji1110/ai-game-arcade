/* 中継先。delay = 何秒おくれるか、walk = 歩く速さ（はじめの2つは、待たせないように速い）、sky/far/land = 色、seen = 影を出すか。名前と順番は記録に使うので、足すときは終わりに */
const h = (x, w = 1) => ({ k: 'hole', x, w });
const b = (x) => ({ k: 'beam', x });
const g = (x, from = 0, every = 6, open = 3) => ({ k: 'gate', x, from, every, open });
const m = (x, w) => ({ k: 'mud', x, w });
const d = (x, w) => ({ k: 'dog', x, w });
const byX = (list) => list.sort((p, q) => p.x - q.x);
export const SPOTS = [
  { name: '駅前', delay: 1, walk: 2.1, seen: true, end: 16.5, sky: '#f6c9b4', far: '#e79a7c', land: '#2c2a4a', view: 'town', things: byX([h(5), h(9.4), h(13)]), say: '穴は、ぜんぶで3つでした。数えながら、とびました。' },
  { name: '商店街', delay: 1, walk: 2, seen: false, end: 21, sky: '#ffe3a6', far: '#efb04c', land: '#5a2a27', view: 'town', things: byX([b(5.5), h(9), b(13.5), h(17)]), say: '看板が低いのは、店主の背が低いからだそうです。' },
  { name: '川の土手', delay: 2, seen: true, end: 27, sky: '#c6e3ea', far: '#7fb7c4', land: '#2b4a3a', view: 'hill', things: byX([h(7.5), b(12), h(16), h(19.2), b(23)]), say: 'ここから海が見えると聞いていましたが、見えません。' },
  { name: '牧場', delay: 2, seen: false, end: 31, sky: '#d9ecc4', far: '#8fbf6b', land: '#4a3a22', view: 'hill', things: byX([h(7), m(10, 4), h(17), b(21), m(23, 2), h(27.2)]), say: '羊はいま、わたしの台本を食べています。' },
  { name: 'ふみきり', delay: 2, seen: false, end: 30, sky: '#f2d5e0', far: '#cf8aa6', land: '#33304f', view: 'town', things: byX([h(6.5), g(12, 0), b(17), h(21), g(25.5, 2)]), say: '電車は3両でした。わたしは、1人です。' },
  { name: '小さな島', delay: 3, seen: true, end: 30, sky: '#bfe6dd', far: '#5fae9f', land: '#6a4a2c', view: 'sea', things: byX([h(8), b(12.5), h(16.5), h(20), b(24), h(26.8)]), say: 'スタジオとは、3秒はなれています。' },
  { name: '海のむこう', delay: 3, seen: false, end: 36, sky: '#ffd0a8', far: '#e07b52', land: '#3a2440', view: 'sea', things: byX([h(8), h(12), b(16), h(20), b(23.5), h(27), h(30.5, 1.2)]), say: 'こちらは朝です。そちらの夜は、もう終わりましたか。' },
  { name: '犬のいる村', delay: 3, seen: false, end: 43, sky: '#e6dcf2', far: '#a68cc7', land: '#3b2c25', view: 'hill', things: byX([b(8), d(12, 11), h(18), h(27), d(30, 9), b(36), h(40)]), say: '犬は、追っていたのではなく、いっしょに走りたかったそうです。' },
  { name: '工事中の国', delay: 3, seen: false, end: 45, sky: '#ffe08a', far: '#d99a2b', land: '#40352a', view: 'crane', things: byX([h(8), g(13, 1), h(18), m(20, 4), b(27), h(31), g(35.5, 4), h(40, 1.2)]), say: '完成は、わたしがとんだ穴を、ぜんぶうめてからです。' },
  { name: '月', delay: 5, seen: false, end: 48, sky: '#1b2145', far: '#39427a', land: '#d9d3c4', view: 'moon', jump: 1.9, things: byX([h(13, 1.6), h(19, 1.6), b(24), h(29.5, 1.6), h(35, 1.8), b(39.5), h(44, 1.6)]), say: 'ご覧ください。だれもいません。わたしがいます。' },
  { name: '南極', delay: 4, seen: false, end: 45, sky: '#d3eaf5', far: '#8fc0dc', land: '#f4f8fa', view: 'ice', birds: true, things: byX([h(9.5), h(14), b(18.5), h(23), g(27.5, 2), h(32, 1.2), b(36.5), h(41)]), say: '月からの帰りの船が、ここに着きました。ペンギンは、わたしの後ろを歩くと決めたようです。' },
  // echo: 言葉は、とどいた2秒あとにもう1度とどく。3.2マスおきにならぶ物は、1回のお願いで2つこえられる
  { name: 'やまびこ谷', delay: 2, echo: 2, seen: false, end: 45, sky: '#ffdf8a', far: '#d9784a', land: '#3b2b3f', view: 'valley', things: byX([h(7.5), h(10.7), b(15), b(18.2), h(22.4), b(28.6), g(33, 2.1), h(38), h(41.2)]), tip: '言葉は、山にはねかえって2秒あとにもう1度とどきます。「とまれ」も、2度めで歩きだします。', say: 'ここでは何を言っても、2回言われます。2回言われます。' },
];
export const LIVE = { name: '終わらない生中継', delay: 3, seen: false, sky: '#c6e3ea', far: '#6f9fb8', land: '#2c2a4a', view: 'town' };
