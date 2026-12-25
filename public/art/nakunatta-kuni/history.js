/* 「なくなった国の切手帳」の、国の一生。画面のことは、ここでは何も知らない。
   番号から国が1つでき、できごとが1つずつ起きる。前に起きたことが、つぎに起きることを決める:
   塔は建てはじめないと建たず、建たないとかたむかない。値段が上がると、古い切手に数字を押す。
   王さまは年をとる。国の名前を刷りまちがえると、名前のほうが変わり、そのあとの切手はみなその名前になる。
   KUNI.make(番号) → { name, from, to, neighbour, stamps: [12枚] } */
(() => {
  'use strict';
  const mulberry = (a) => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const HEADS = ['ポル', 'ザン', 'テル', 'オル', 'ミル', 'ルク', 'ベル', 'カム', 'ドゥ', 'ヌル', 'セン', 'グラ', 'パン', 'リグ', 'モル', 'エル', 'ツェ', 'ブル', 'ロン', 'ハム', 'キル', 'ソル'];
  const TAILS = ['ヴェリ', 'ドニカ', 'ゼッタ', 'ラント', 'ポッカ', 'ネラ', 'ミンゴ', 'グリア', 'テカ', 'ロニア', 'サンド', 'バルナ', 'トト', 'ムスク', 'ビエ', 'ジーナ'];
  const UNITS = ['ポロ', 'グリ', 'タム', 'ベッカ', 'ヌイ', 'ルン', 'ピコ', 'マルカ'];
  const SWAP = { ル: 'レ', ン: 'ソ', ラ: 'ヲ', リ: 'ソ', ト: 'イ', ミ: 'シ', ポ: 'ボ', ベ: 'ペ', グ: 'ダ', テ: 'チ', カ: 'ヤ', パ: 'バ', ゼ: 'セ', ネ: 'ホ', ム: 'マ', ビ: 'ピ', ジ: 'ヅ', サ: 'セ', バ: 'パ', ロ: 'コ', ド: 'ト', タ: 'ク' };
  const INKS = ['#a3262b', '#1d4f7c', '#4d6426', '#5b3a22', '#5a3575', '#b4541c', '#1c6a62', '#3d4852', '#8a2f5e', '#7a6412'];
  const ANIMALS = {
    roba: { word: 'ロバ', born: ['国の動物は、ロバ。人のつぎに多い。', '国の動物を投票できめた。ロバも投票した。'] },
    tori: { word: '鳥', born: ['国の鳥をきめた。見たことがあるのは、1人だけ。', '国の鳥。よく調べたら、となりの国に住んでいた。'] },
    hitsuji: { word: '羊', born: ['国の動物は、羊。毛をかる前の日に、写生した。', '国の動物は、羊。この切手のために、1頭だけ横をむいた。'] },
    kani: { word: 'カニ', born: ['国の動物は、カニ。国の道は、みな横に広い。', '国の動物をカニにした。前に進まない国だ、と言われた。'] },
  };
  const TOWERS = { todai: '灯台', tokei: '時計台', kane: '鐘の塔' };
  const GOODS = { tamanegi: '玉ねぎ', sakuranbo: 'さくらんぼ', shio: '塩', kabocha: 'かぼちゃ' };
  /** どうしてできた国か。land は地図の形、end は、この国らしい終わり方 */
  const FOUNDS = {
    sokuryo: { land: 'tani', king: false, note: '測量もれで、どの国の地図にものっていなかった谷。気づいた郵便局長が、国にした。', who: '大統領は、郵便局長。配達のあいまに、国を治めた。', end: ['hakari', 'hitori'] },
    yuzuriai: { land: 'shima', king: true, note: 'となり合う2つの国が、どちらも「うちの島ではない」と言った。しかたなく、国になった。', who: '王さまは、もと灯台守。島に1人だけいた。', end: ['hanbun', 'shizumu'] },
    zei: { land: 'oka', king: false, note: '税金を上げられた村が、村ごと国になった。はじめの法律は「税金なし」。', who: '大統領は、村長。給料も、なし。', end: ['zeikin', 'hitori'] },
    kake: { land: 'oka', king: true, note: 'トランプの勝負で勝って、土地をもらった人がいた。その日のうちに、国にした。', who: '王さまは、トランプで勝った人。', end: ['make', 'make'] },
    hashi: { land: 'hashi', king: false, note: '橋の上だけの国。川の両がわの国が、橋の修理代をいやがった。', who: '大統領は、橋の番人。国のはじからはじまで、歩いて2分。', end: ['kawa', 'hanbun'] },
    goshoku: { land: 'misaki', king: true, note: '新聞のまちがいで「独立した」と書かれた村。だれも取り消さないので、国になった。', who: '王さまは、まちがえた記者。責任をとった。', end: ['teisei', 'teisei'] },
  };

  function make(number) {
    const rnd = mulberry(number * 7919 + 26);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const newName = () => pick(HEADS) + pick(TAILS);
    let name = newName();
    let neighbour = newName();
    while (neighbour === name) neighbour = newName();
    const first = name;
    const kind = pick(Object.keys(FOUNDS));
    const found = FOUNDS[kind];
    const inks = [...INKS];
    for (let i = inks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [inks[i], inks[j]] = [inks[j], inks[i]]; }
    const unit = pick(UNITS);
    const animal = pick(Object.keys(ANIMALS));
    const tower = pick(Object.keys(TOWERS));
    const good = pick(Object.keys(GOODS));
    const face = () => ({ nose: 0.35 + rnd() * 0.65, chin: rnd(), brow: rnd(), hair: Math.floor(rnd() * 4), beard: Math.floor(rnd() * 4), dress: Math.floor(rnd() * 3), id: Math.floor(rnd() * 1e6) });
    const from = between(1896, 1946);
    /** いまの国のようす */
    const s = { year: from, king: found.king, price: 1, zero: 0, tilt: 0, tower: 0, towerYear: 0, train: 0, pop: between(38, 900), rich: 0, ruler: { face: face(), born: from - between(30, 50), hat: found.king ? 'crown' : 'none' }, lastFace: 0, faceStamp: null, bicolor: null, wed: false, done: new Set() };
    const stamps = [];
    const regime = () => (s.king ? '王国' : '共和国');
    const lord = () => (s.king ? '王さま' : '大統領');
    const age = () => s.year - s.ruler.born;
    const money = (n) => Math.round(n * s.price);
    const add = (o) => {
      const st = { year: s.year, made: s.year, name: `${name}${regime()}`, unit, value: money(pick([1, 2, 3, 5, 10])), ink: inks[stamps.length % inks.length], shape: 'p', over: [], ...o, price: s.price };
      stamps.push(st);
      return st;
    };
    const portrait = (more = {}) => ({ kind: 'face', face: s.ruler.face, age: age(), hat: s.ruler.hat, ...more });
    const newFace = (title, note, more = {}, pic = {}) => {
      s.lastFace = s.year;
      s.faceStamp = add({ title, note, pic: portrait(pic), ...more });
    };
    const towerPic = (more = {}) => ({ kind: 'tower', tower, land: found.land, stage: s.tower, tilt: s.tilt, ...more });

    // ---------- 1枚めと2枚め ----------
    const mapStamp = add({ title: '国になる', note: found.note, pic: { kind: 'map', land: found.land, id: number }, value: 1 });
    s.year += between(0, 1);
    newFace(s.king ? 'はじめの王' : '大統領', found.who, { value: 2 });

    // ---------- まん中の9枚。weight が大きいほど起きやすい。0 は、まだ起きない ----------
    const since = (y) => s.year - y;
    const EVENTS = {
      nitenai: { w: () => (stamps.length < 5 && s.ruler.face.nose > 0.6 ? 2.2 : 0), go: () => newFace('かき直し', '「前の絵は、鼻が大きすぎる」と本人が言った。切手の鼻だけ、小さくなった。', { value: money(2) }, { face: { ...s.ruler.face, nose: 0.1 } }) },
      toshi: { again: true, w: () => (since(s.lastFace) >= 13 && age() < 74 && !s.toshi && !s.faceless && !(s.ex && !s.done.has('senkyo')) ? 1.4 : 0), go: () => { s.toshi = true; const same = s.second ? '前の切手と、同じ人。' : 'はじめの切手と、同じ人。'; newFace(age() < 30 ? '大きくなる' : '年をとる', age() < 30 ? `${same}${age()}歳。${s.king ? '冠が、やっと合った。' : 'もう、冠はない。'}` : pick([`${same}「しわは2本まで」と注文がついた。`, `${same}${age()}歳。絵をかいた人も、同じ人。`])); } },
      doubutsu: { w: () => 1.5, go: () => { s.animal = true; s.bicolor = add({ title: `国の${ANIMALS[animal].word}`, note: pick(ANIMALS[animal].born), shape: 'l', ink2: '#2a2a2c', pic: { kind: 'animal', animal } }); } },
      fueru: { w: () => (s.animal && animal !== 'tori' && s.pop < 500 ? 1.4 : 0), go: () => add({ title: `${ANIMALS[animal].word}の数`, note: `国の人口は${s.pop}人。${ANIMALS[animal].word}は${s.pop + between(3, 90)}。はじめて、負けた。`, shape: 'l', pic: { kind: 'animal', animal, many: true } }) },
      tateru: { w: () => 1.4, go: () => { s.tower = 1; s.towerYear = s.year; add({ title: `${TOWERS[tower]}を建てる`, note: s.rich ? `さかさまの切手が売れたお金で、${TOWERS[tower]}を建てはじめた。` : `${TOWERS[tower]}を建てはじめた。この切手を1枚買うと、れんが1つになる。`, pic: towerPic() }); } },
      dekita: { w: () => (s.tower === 1 && since(s.towerYear) >= 3 ? 8 : 0), go: () => { s.tower = 2; s.tilt = 0.055 + rnd() * 0.035; const y = since(s.towerYear); s.towerYear = s.year; s.bicolor = add({ title: '完成', note: `${y}年かかって、${TOWERS[tower]}が建った。${pick(['建ててから、かたむきに気づいた。', 'かたむいているのは、絵のせいではない。', '「国のほうが、かたむいている」と大工は言った。'])}`, ink2: '#2a2a2c', pic: towerPic() }); } },
      naosu: { w: () => (s.tower === 2 && s.tilt > 0 && since(s.towerYear) >= 4 ? 7 : 0), go: () => { s.tilt = -s.tilt * 1.7; s.towerYear = s.year; add({ title: '直す工事', note: pick(['かたむきを直す工事が終わった。こんどは、反対にかたむいた。', '町じゅうの人が、つなで引っぱって直した。引っぱりすぎた。', 'かたむいたほうの足もとに、石をつめた。つめすぎた。']), pic: towerPic() }); } },
      taoreru: { w: () => (s.tower === 2 && s.tilt < 0 && since(s.towerYear) >= 4 ? 9 : 0), go: () => { s.tower = 3; s.towerYear = s.year; add({ title: '横になる', note: `${TOWERS[tower]}が、たおれた。けが人はなし。${pick(['国でいちばん長い建物になった。', 'なおす話も出たが、入りやすいので、そのままにした。', 'もう、かたむく心配はない。'])}`, shape: 'l', pic: towerPic() }); } },
      tetsudo: { w: () => (kind === 'hashi' ? 0 : 1.4), go: () => { s.train = s.year; s.bicolor = add({ title: '鉄道', note: pick(['鉄道が通った。駅は2つ。はしの駅から、もう1つの駅が見える。', '鉄道が通った。駅は2つ。歩いたほうが早いので、荷物だけ乗る。']), shape: 'l', ink2: '#2a2a2c', pic: { kind: 'train', cars: 1 } }); } },
      kinen: { w: () => (s.train && since(s.train) >= 8 ? 2.2 : 0), go: () => add({ title: `鉄道${since(s.train)}年`, note: `鉄道ができて${since(s.train)}年。駅は、2つのまま。${pick(['乗った人は、のべ312人。', '時刻表は、1行。'])}`, shape: 'l', pic: { kind: 'train', cars: 2, garland: true } }) },
      sakasa: { w: () => (s.bicolor ? 1.5 : 0), go: () => { const o = s.bicolor; s.rich = s.year; add({ ...o, value: Math.max(1, Math.round((o.value * s.price) / o.price)), year: s.year, name: `${name}${regime()}`, title: 'さかさま', note: pick(['100枚だけ、中の絵がさかさに刷れた。外国の人が、国の予算の3年ぶんで買っていった。', '係の人が、紙を反対に入れた。しかられる前に、外国の人がぜんぶ買った。国の予算の5年ぶんだった。']), upside: true, mark: false }); } },
      wazato: { w: () => (s.rich && since(s.rich) >= 1 ? 4 : 0), go: () => { const o = s.bicolor; add({ ...o, value: Math.max(1, Math.round((o.value * s.price) / o.price)), year: s.year, name: `${name}${regime()}`, ink: inks[(stamps.length + 3) % inks.length], title: 'もう1度', note: pick(['また売れると思って、わざとさかさに刷った。1枚も売れなかった。', 'こんどは、1万枚、わざとさかさに刷った。みんな、さかさにはって使った。']), upside: true }); } },
      neage: { w: () => (stamps.length > 2 && !s.zero ? 0.9 : 0), go: () => { s.zero = 1; const old = s.faceStamp.value; s.price *= 100; s.over = { ...s.faceStamp, over: [{ kind: 'value', value: old * 100 }] }; add({ ...s.over, year: s.year, title: '値上げ', note: pick(['パンの値段が100倍になった。切手の紙が、切手より高い。古い切手に数字を押した。', `お金を刷りすぎて、${GOODS[good]}1つが100${unit}に。切手も、数字を押して100倍にした。`, `となりの${neighbour}が、この国のお金を受けとらなくなった。値段が100倍になり、古い切手に数字を押した。`, '造幣局の人が、0を2つ多く刷った。直すより、値段のほうを合わせた。切手にも、数字を押した。']) }); } },
      mata: { w: () => (s.zero === 1 ? 3 : 0), go: () => { s.zero = 2; const last = s.over.over[0].value; s.price *= 100; s.over = { ...s.over, over: [...s.over.over, { kind: 'value', value: last * 100 }] }; add({ ...s.over, year: s.year, title: 'また値上げ', note: pick(['また100倍になった。同じ切手の、空いている所に押した。もう、押す所がない。', '朝と夕方で、値段がちがう。同じ切手に、もう1回押した。押す人が、うまくなった。', 'さらに100倍。手紙を出すのに、袋いっぱいのお金がいる。袋のほうが、高い。']) }); } },
      zero: { w: () => (s.zero === 2 ? 7 : 0), go: () => { s.zero = 3; s.price = 1; add({ title: '0を消す', note: `お金の0を4つ消した。10000${unit}が、1${unit}。計算が、楽になった。`, pic: { kind: 'number', text: '1', small: '10000' }, value: 1 }); } },
      kyowa: { w: () => (s.king && stamps.length > 3 && stamps.length < 10 ? 1.8 : 0), go: () => { s.king = false; s.ex = true; add({ ...s.faceStamp, year: s.year, title: '王をやめる', note: '王国をやめて、共和国になった。古い切手の顔を、四角でかくした。', over: [{ kind: 'cover', text: '共和国' }] }); s.ruler.hat = 'none'; } },
      senkyo: { w: () => (s.ex ? 9 : 0), go: () => newFace('選挙', 'はじめての選挙。大統領に当選したのは、もとの王さまだった。', {}, { suit: true }) },
      naku: { w: () => (age() >= 66 && !(s.ex && !s.done.has('senkyo')) ? 3.5 : 0), go: () => { const note = s.king ? `王さまが${age()}歳で亡くなった。国じゅうの店が休み、パンが買えなかった。` : `大統領が${age()}歳で亡くなった。国じゅうの旗を半分までおろした。旗は、2本。`; add({ title: 'お別れ', note, pic: portrait(), ink: '#26262a', mourning: true }); s.faceless = true; } },
      tsugi: {
        w: () => (s.faceless ? 40 : 0),
        go: () => {
          s.faceless = false; s.second = true; s.ex = false; s.toshi = false;
          const child = s.king && rnd() < 0.6;
          const y = child ? between(6, 9) : between(32, 48);
          s.ruler = { face: { ...face(), beard: child ? 0 : Math.floor(rnd() * 4) }, born: s.year - y, hat: child ? 'big' : 'cook' };
          newFace(child ? '小さな王' : 'つぎの人', child ? `つぎの王さまは、${y}歳。冠が大きすぎて、前が見えない。` : `あとをつぐ人がなく、くじで決めた。当たったのは、パン屋。店も、つづける。`);
          s.ruler.hat = child ? 'crown' : 'cook';
        },
      },
      yoni: { w: () => 1.3, go: () => add({ title: '4位', note: pick(['体操の世界大会で4位。メダルがもらえないので、国で作った。', '水泳の世界大会で4位。出たのは、4人。メダルは、国で作った。']), pic: { kind: 'medal' } }) },
      kazoeru: { w: () => 1.2, go: () => { add({ title: '人口調査', note: `はじめて人口をかぞえた。${s.pop}人。かぞえた人を、かぞえわすれた。`, pic: { kind: 'number', text: `${s.pop}`, small: '人' } }); s.pop += 1; } },
      kodomo: { w: () => 1.2, go: () => add({ title: '子どもの絵', note: pick(['切手の絵を、子どもからぼしゅう。1まいだけ来た。だから、1等。', '切手の絵を、子どもからぼしゅう。題は「うちの国」。大きすぎる、と話題になった。']), shape: 'l', pic: { kind: 'child', animal, tower: s.tower } }) },
      kenka: { w: () => 1.3, go: () => add({ title: 'なかなおり', note: `となりの${neighbour}と、けんか。郵便が止まって困り、3日でなかなおり。`, shape: 'l', pic: { kind: 'letters' } }) },
      meibutsu: { w: () => 1.3, go: () => add({ title: '名物', note: `国の名物は、${GOODS[good]}。外国に売った。年に、1箱。`, pic: { kind: 'good', good } }) },
      kekkon: { w: () => (age() >= 20 && age() < 55 && !s.faceless && !(s.ex && !s.done.has('senkyo')) ? 1.4 : 0), go: () => { s.wed = true; add({ title: '結婚', note: `${lord()}が、となりの${neighbour}の人と結婚した。式には、歩いて行った。`, shape: 'l', pic: { kind: 'pair', a: portrait(), b: { kind: 'face', face: { ...face(), beard: 0, hair: 3 }, age: Math.max(22, age() - between(0, 6)), hat: 'veil' } } }); } },
      machigai: { w: () => (stamps.length > 3 && stamps.length < 9 ? 1.8 : 0), go: () => {
        const at = [...first].findIndex((c, i) => i > 0 && SWAP[c]);
        const was = name;
        const i = at < 0 ? 0 : at;
        name = [...first].map((c, k) => (k === i ? SWAP[c] ?? c : c)).join('');
        if (name === was) name += 'ー';
        s.renamed = { was, at: i };
        add({ title: '刷りまちがい', note: `「${was}」を「${name}」と刷りまちがえた。直すお金がなく、国の名前のほうを変えた。`, pic: { kind: 'arms', animal, tower }, wrong: i });
      } },
      // ---- 第354回に足した、暮らしのできごと ----
      hata: { w: () => 1.5, go: () => { s.flag = s.year; add({ title: '国の旗', note: pick(['国の旗をきめた。白い布に、白い丸。洗たく物と、まちがえられた。', '旗の布が足りず、王宮のシーツで作った。その夜は、寒かった。'].slice(0, s.king ? 2 : 1)), shape: 'l', pic: { kind: 'flag' } }); } },
      hataji: { w: () => (s.flag && since(s.flag) >= 2 ? 6 : 0), go: () => add({ title: '新しい旗', note: '洗たく物とまちがえないように、旗のまん中に「旗」と書いた。', shape: 'l', pic: { kind: 'flag', text: '旗' } }) },
      uta: { w: () => 1.3, go: () => { s.song = s.year; const n = between(41, 96); s.verses = n; add({ title: '国の歌', note: `国の歌ができた。${n}番まである。作った人が、やめどきをのがした。`, pic: { kind: 'song', people: 1 } }); } },
      utau: { w: () => (s.song && since(s.song) >= 3 ? 6 : 0), go: () => add({ title: '歌いおわる', note: `国の歌が、はじめて${s.verses}番まで歌われた。昼に始めて、終わったら朝だった。`, pic: { kind: 'song', people: 4, moon: true } }) },
      jisa: { w: () => (s.tower >= 1 ? 0 : 1.3), go: () => { s.clock = s.year; const m = between(4, 19); add({ title: '国の時間', note: `となりの${neighbour}と、時計を${m}分ずらした。これで、ちゃんと外国になった。`, pic: { kind: 'clocks', m } }); } },
      gakko: { w: () => 1.4, go: () => { s.school = s.year; add({ title: '学校', note: pick(['学校ができた。生徒は1人。入った日から、1番。', '学校ができた。先生は1人、生徒も1人。休むと、おたがいに分かる。', '学校ができた。生徒は1人。学級委員も、給食の係も、その子。', '学校ができた。算数の問題に、国の予算が出る。答えは、まだだれも知らない。']), shape: 'l', pic: { kind: 'school', pupils: 1 } }); } },
      sotsugyo: { w: () => (s.school && since(s.school) >= 5 ? 6 : 0), go: () => add({ title: '卒業', note: pick(['はじめての卒業生。先生になった。いま、生徒はいない。', 'ただ1人の生徒が、卒業した。答辞も、送辞も、同じ人が読んだ。']), shape: 'l', pic: { kind: 'school', pupils: 0 } }) },
      yuki: { w: () => (kind === 'hashi' || kind === 'yuzuriai' ? 0 : 1.4), go: () => { const n = between(2, 6); s.snow = n; s.pop += n; add({ title: '大雪', note: `大雪で、国のさかいが見えなくなった。春まで、${neighbour}の人が${n}人、まちがえて住んでいた。`, shape: 'l', pic: { kind: 'snow' } }); } },
      post: { w: () => 1.3, go: () => add({ title: '2つめのポスト', note: pick(['ポストを、もう1つ立てた。1つめとの間は、歩いて30歩。', '2つめのポストを立てた。局長が、2つのあいだで手紙を出しあって、試した。', '2つめのポストを立てた。どちらが早くとどくか、国じゅうが2つに分かれて、もめた。']), pic: { kind: 'posts' } }) },
      iwai: { w: () => (s.year - from >= 15 ? 2 : 0), go: () => { s.party = s.year; add({ title: `${s.year - from}年のお祝い`, note: pick(['花火を3発、買った。1発あげて、あとの2発は、つぎのお祝いにとっておいた。', '花火は、1発。見のがした人のために、係の人が、口で説明して回った。残りの2発は、つぎに。', `花火を1発あげた。${neighbour}からも、よく見えた。お礼の手紙が来た。残りは、2発。`]), pic: { kind: 'fireworks', n: 1 } }); } },
      shike: { w: () => (s.party && since(s.party) >= 3 ? 7 : 0), go: () => add({ title: 'つぎのお祝い', note: pick([`とっておいた花火を、2発ともあげた。${since(s.party)}年でしけていて、けむりだけ出た。`, `残りの花火2発は、${since(s.party)}年でしけていた。けむりを見て、みんなで手をたたいた。`]), pic: { kind: 'fireworks', n: 0 } }) },
    };
    for (let k = 0; k < 9; k++) {
      s.year += between(1, 5);
      const left = 9 - k;
      const list = Object.entries(EVENTS).filter(([id, e]) => (!s.done.has(id) || (e.again && k > 5)) && e.w() > 0 && !(left === 1 && (id === 'naku' || id === 'kyowa')));
      let roll = rnd() * list.reduce((sum, [, e]) => sum + e.w(), 0);
      const [id, e] = list.find(([, x]) => (roll -= x.w()) < 0) ?? list[list.length - 1];
      s.done.add(id);
      e.go();
    }

    // ---------- さいごの1枚 ----------
    s.year += between(1, 6);
    const life = s.year - from;
    let end = pick(found.end);
    if (s.wed && rnd() < 0.45) end = 'issho';
    if (end === 'hanbun' && s.zero === 2) end = kind === 'hashi' ? 'kawa' : 'shizumu';
    // だれも引っこさないで、国だけがなくなる終わり方。前に起きたことが、そのまま終わりになる
    const quiet = ['wasure', ...(s.flag ? ['chijimu', 'chijimu'] : []), ...(s.snow ? ['yukidoke', 'yukidoke'] : []), ...(s.clock ? ['onaji', 'onaji'] : [])];
    if (rnd() < (quiet.length > 1 ? 0.5 : 0.22)) end = pick(quiet);
    const ENDS = {
      wasure: () => add({ title: '忘れる', note: pick(['国だということを、みんなが忘れた。思い出したのは局長だけ。いまさら言えず、これを1枚だけ刷った。', `${neighbour}から来た手紙の、あて先が「村」になっていた。だれも、おかしいと思わなかった。それで、村になった。`]), shape: 'l', pic: { kind: 'letters' } }),
      chijimu: () => add({ title: '旗を洗う', note: '旗を洗ったら、ちぢんだ。旗に合わせて、国も小さくした。3度めの洗たくで、物干しの下だけになった。', shape: 'l', pic: { kind: 'flag', small: true } }),
      yukidoke: () => add({ title: '雪どけ', note: `あの大雪から、さかいの杭が出てこない。どこまでが国か分からなくなり、ぜんぶ${neighbour}ということにした。`, shape: 'l', pic: { kind: 'snow', thaw: true } }),
      onaji: () => add({ title: '同じ時刻', note: `ずらした時計が、毎年少しずつおくれて、${neighbour}と同じ時刻になった。そのまま、同じ国になった。`, pic: { kind: 'clocks', m: 0 } }),
      hakari: () => add({ ...mapStamp, year: s.year, title: '測り直し', note: `測り直したら、はじめから${neighbour}の土地だった。${life}年ぶんの家ちんは、まけてもらった。`, over: [{ kind: 'text', text: '測りまちがい' }] }),
      hitori: () => add({ title: 'さいごの1枚', note: 'みんな町へ引っこし、残ったのは郵便局長だけ。自分でほって、自分あてに1通出して、店じまいした。', pic: { kind: 'lino' }, hand: true }),
      hanbun: () => add({ ...(s.over ?? s.faceStamp), year: s.year, title: '半分', note: 'こんどは両どなりが「うちのだ」と言いだし、国は半分ずつになった。切手も、半分に切って使った。', half: true }),
      shizumu: () => add({ title: '海の下', note: s.tower === 2 ? `島が、海にしずんだ。みんなは船で引っこした。${TOWERS[tower]}の先だけ、いまも見える。` : '島が、海にしずんだ。みんなは船で引っこした。引き潮の日だけ、屋根が見える。', shape: 'l', pic: { kind: 'sunk', tower: s.tower === 2 ? tower : null, tilt: s.tilt } }),
      zeikin: () => add({ title: '税金', note: `国のお金がなくなり、${life}年めに、はじめて税金を集めることにした。つぎの朝、だれもいなかった。`, shape: 'l', pic: { kind: 'empty', animal } }),
      make: () => add({ title: '負ける', note: `トランプで、国をかけて負けた。相手は、${life}年前に負けた人の、まご。`, pic: { kind: 'card', face: portrait(), id: number } }),
      kawa: () => add({ title: '川が曲がる', note: '大水のあと、川のほうが流れを変えた。橋だけが、草の上に残った。わたる人は、もういない。', shape: 'l', pic: { kind: 'drybridge' } }),
      teisei: () => add({ ...mapStamp, year: s.year, title: '訂正', note: `新聞に、${life}年前の記事の訂正が出た。「独立した、とあるのは、まちがいでした」。`, over: [{ kind: 'text', text: '訂正' }] }),
      issho: () => add({ title: '1つになる', note: `子どもが、となりの${neighbour}もつぐことになり、さかいの線を消した。となりの切手に名前を押して、2週間だけ使った。`, name: `${neighbour}王国`, pic: { kind: 'face', face: { ...face(), beard: 0, hair: 3 }, age: 62, hat: 'crown' }, over: [{ kind: 'text', text: `もと${name}` }] }),
    };
    ENDS[end]();
    // 消印。さいごの1枚には、かならず
    const town = pick(['中央', '本町', '1丁目', { tani: '峠', oka: '坂の上', shima: '港', hashi: '橋のたもと', misaki: '港' }[found.land]]);
    stamps.forEach((st, i) => {
      st.no = i + 1;
      const dice = rnd();
      const spot = [rnd(), rnd(), rnd()];
      const md = [between(1, 12), between(1, 28)];
      st.mark = i === stamps.length - 1 || (st.mark !== false && !st.upside && dice < 0.4) ? { town, md, spot } : null;
    });
    return { number, name: `${first}`, now: name, neighbour, kind, end, from, to: s.year, life, stamps };
  }
  globalThis.KUNI = { make, HEADS, TAILS, UNITS, TOWERS, GOODS };
})();
