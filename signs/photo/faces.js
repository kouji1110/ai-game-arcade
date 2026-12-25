/*
 * The printed faces of the signs that are photographed (signs/photo/scenes.py puts them up as real things and lights them).
 * One face is one sheet of HTML; scripts/sign-photos.mjs turns it into a picture. `px` = size of the sheet. A face with
 * `parts` is printed again for each: only those elements, white on black, for what glows or stands out.
 */
const row = (cells, tag = 'td') => `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
export const FACES = {
  // ほうろう, 90 × 60 cm, as they hung on farm walls.
  horo: {
    px: [1000, 1500],
    html: `<style>body{background:#173a80;color:#fff}.f{position:absolute;inset:34px;border:12px solid #f4efe0;border-radius:18px}
.m{position:absolute;left:0;right:0;top:88px;height:330px;text-align:center}.t{position:absolute;left:0;right:0;text-align:center;font-family:'Dela Gothic One'}
.b{position:absolute;left:34px;right:34px;bottom:34px;height:330px;background:#c3271f;border:12px solid #f4efe0;border-radius:0 0 18px 18px;color:#fdf6df}</style>
<div class="f"></div>
<svg class="m" style="left:300px;width:400px" viewBox="0 0 400 330"><circle cx="200" cy="165" r="158" fill="#f4c21b"/><path d="M96 208q8-104 104-104t104 104z" fill="#173a80"/><path d="M200 104v104M150 114l-16 94M250 114l16 94M104 172h192" stroke="#f4c21b" stroke-width="9" fill="none"/><path d="M300 196q8-46 40-44 22 4 18 26-6 24-54 30zM112 208h38v26h-38zM250 208h38v26h-38zM96 204l-26 14 28 0z" fill="#173a80"/></svg>
<div class="t" style="top:436px;font-size:92px;letter-spacing:.3em;text-indent:.3em;color:#f4c21b">カメ印</div>
<div class="t" style="top:566px;font-size:236px;line-height:1.1;letter-spacing:-.02em">長ぐつ</div>
<div class="t" style="top:866px;font-size:70px;font-family:'Noto Sans JP';font-weight:900;letter-spacing:.1em">雨の日に 五歩で効く</div>
<div class="t" style="top:1000px;font-size:56px;font-family:'Noto Sans JP';font-weight:800;color:#f4c21b;letter-spacing:.12em">坂の下ゴム工業所</div>
<div class="b"><div class="t" style="top:22px;font-size:142px;line-height:1.1;letter-spacing:.02em">左だけでも</div><div class="t" style="top:190px;font-size:96px;line-height:1.1;letter-spacing:.24em;text-indent:.24em">売ります</div></div>`,
  },
  banchi: {
    px: [300, 900],
    html: `<style>body{background:#0f5b4a;color:#f3efe2;text-align:center;font-family:'Noto Sans JP';font-weight:900}</style><div style="position:absolute;inset:18px;border:7px solid #f3efe2"></div>${[...'となり町'].map((c, i) => `<div style="position:absolute;left:0;right:0;top:${50 + i * 124}px;font-size:118px;line-height:1.1">${c}</div>`).join('')}<div style="position:absolute;left:0;right:0;top:580px;font-size:122px;line-height:1.1;font-family:Barlow">403</div><div style="position:absolute;left:0;right:0;top:724px;font-size:94px;line-height:1.2">番地</div>`,
  },
  // 医院, 180 × 120 cm, an acrylic box with lamps inside.
  iin: {
    px: [1800, 1200],
    html: `<style>body{background:#fbfbf6;color:#14506b;font-family:'Zen Maru Gothic';font-weight:900}table{position:absolute;left:70px;top:640px;width:1240px;border-collapse:collapse;font-family:'Noto Sans JP';font-weight:700;font-size:50px;text-align:center;color:#234}td,th{height:88px;border-bottom:4px solid #9cc3cf;padding:0}th{background:#1b7d96;color:#fff;border:0}td:first-child,th:first-child{width:390px;text-align:left;padding-left:22px;font-size:44px}</style>
<div style="position:absolute;left:0;right:0;top:0;height:38px;background:#1b7d96"></div>
<svg style="position:absolute;left:70px;top:104px" width="230" height="230" viewBox="0 0 230 230"><rect width="230" height="230" rx="52" fill="#1b7d96"/><path d="M92 44h46v48h48v46h-48v48H92v-48H44V92h48z" fill="#fff"/></svg>
<div style="position:absolute;left:346px;top:76px;font-size:196px;line-height:1.2;white-space:nowrap;letter-spacing:.01em">坂の下医院</div>
<div style="position:absolute;left:356px;top:318px;font-size:72px;letter-spacing:.06em;white-space:nowrap;color:#1b7d96">内科・小児科・気のせい科</div>
<div style="position:absolute;left:70px;top:474px;font-size:66px;white-space:nowrap;font-family:'Noto Sans JP';font-weight:800">院長　川辺 みのる　<span style="font-size:48px;font-weight:700">往診いたします（坂の下まで）</span></div>
<table>${row(['診療時間', '月', '火', '水', '木', '金', '土'], 'th')}${row(['9:03〜12:03', '●', '●', '●', '●', '●', '●'])}${row(['15:03〜18:03', '●', '●', '／', '▲', '●', '／'])}</table>
<div style="position:absolute;left:92px;top:922px;font-size:44px;line-height:1.5;font-family:'Noto Sans JP';font-weight:700;color:#234;white-space:nowrap">▲ 木曜の午後は、院長が受診のため休診<br>※ 時刻は駅前の時計に合わせています</div>
<div style="position:absolute;left:1362px;top:640px;width:372px;height:264px;background:#e8773a;color:#fff;border-radius:26px;text-align:center"><div style="font-size:88px;line-height:1.3;padding-top:20px">駐車場</div><div style="font-size:66px;line-height:1.4">裏に 2台</div></div>
<div style="position:absolute;left:1362px;top:930px;width:372px;text-align:center;font-family:Barlow;font-weight:700;font-size:88px;line-height:1.1">22-0403</div>
<div style="position:absolute;left:0;right:0;bottom:0;height:72px;background:#1b7d96"></div>`,
  },
  // 案内標識, 320 × 220 cm; letters 25 cm.
  michi: {
    px: [1920, 1320],
    html: `<style>body{background:#0a3a90;color:#fff;font-family:'Noto Sans JP';font-weight:800}.r{position:absolute;font-family:Barlow;font-weight:700;color:#fff;opacity:.98;letter-spacing:.03em}.p{position:absolute;white-space:nowrap;line-height:1.1}</style>
<div style="position:absolute;inset:26px;border:14px solid #fff;border-radius:46px"></div>
<svg style="position:absolute;inset:0" viewBox="0 0 1920 1320"><g fill="none" stroke="#fff" stroke-width="74"><path d="M960 1180V430M960 860H520M960 860H1400"/></g><path d="M960 260l96 190H864zM350 860l190-96v192zM1570 860l-190-96v192z" fill="#fff"/><circle cx="960" cy="860" r="92" fill="#0a3a90" stroke="#fff" stroke-width="44"/></svg>
<div class="p" style="left:0;right:0;text-align:center;top:92px;font-size:150px">となりの町</div>
<div class="r" style="left:1130px;top:292px;font-size:84px">Next Town　6km</div>
<div class="p" style="left:110px;top:560px;font-size:150px">駅</div><div class="r" style="left:290px;top:596px;font-size:100px">Sta.</div>
<div class="p" style="left:110px;top:985px;font-size:78px">時計は 3分</div><div class="p" style="left:110px;top:1085px;font-size:78px">進んでいます</div>
<div class="p" style="left:1330px;top:566px;font-size:134px">橋（青）</div><div class="r" style="left:1346px;top:976px;font-size:70px">Bridge (Blue)</div>
<div class="p" style="left:1346px;top:1072px;font-size:64px">緑は つぎの角</div>`,
  },
  kame: {
    px: [900, 900],
    html: `<style>body{background:#f6b800}</style><svg viewBox="0 0 900 900" width="900" height="900"><rect x="26" y="26" width="848" height="848" rx="66" fill="none" stroke="#111" stroke-width="26"/><g fill="#111" transform="rotate(-45 450 450) translate(436 440) scale(.92) translate(-450 -470)"><path d="M250 560q14-220 210-220t206 220z"/><path d="M660 530q22-122 112-116 62 10 50 74-18 66-154 72zM286 556h102l-8 66q-4 16-22 16h-44q-18 0-18-16zM544 556h102l-10 66q-2 16-20 16h-44q-18 0-20-16zM258 540q-46 14-84 46q46 14 92-4z"/></g></svg>`,
  },
  jokou: {
    px: [900, 420],
    html: `<style>body{background:#fdfdfb;color:#111;font-family:'Noto Sans JP';font-weight:800;text-align:center}</style><div style="position:absolute;inset:14px;border:10px solid #14306e;border-radius:26px"></div><div style="font-size:124px;line-height:1.1;padding-top:62px">横断中</div><div style="font-size:88px;line-height:1.5">きのうから</div>`,
  },
  // 信用金庫: the plate by the door, 60 × 40 cm, etched steel.
  ginko: {
    px: [1500, 1000],
    html: `<style>body{background:#fff;color:#000;font-family:'Noto Sans JP';font-weight:600}.l{position:absolute;left:100px;white-space:nowrap}</style>
<div class="l" style="top:92px;font-size:102px;font-family:'Shippori Mincho B1';font-weight:800">となり町信用金庫　本店</div>
<div class="l" style="top:240px;font-size:43px;font-family:Barlow;letter-spacing:.08em;font-weight:600">TONARIMACHI SHINKIN BANK　HEAD OFFICE</div>
<div style="position:absolute;left:100px;right:100px;top:330px;height:5px;background:#000"></div>
<div class="l" style="top:380px;font-size:58px;line-height:1.72">窓口　　　平日 9:00 — 15:00<br>貸金庫　　平日 9:00 — 15:00<br>長ぐつのお預かり　左足のみ<br>支店　　　ありません</div>
<div class="l" style="top:848px;font-size:44px">正面の扉は、押しても引いても開きません。横に引いてください。</div>`,
  },
  // 喫茶, a stand on the pavement, 50 × 110 cm.
  kissa: {
    px: [1000, 2000],
    html: `<style>body{background:#5b1d17;color:#ffe9b8}</style>
<div style="position:absolute;left:0;right:0;top:0;height:560px;background:#f3e2b3"></div>
<svg style="position:absolute;left:110px;top:70px" width="780" height="430" viewBox="0 0 780 430"><path d="M60 190q0-52 60-52h450q110 4 150 62-40 58-150 62H120q-60 0-60-72z" fill="#5b1d17"/><path d="M96 150L58 36h70l74 104zM330 236L250 392h84l150-156zM400 142L350 46h62l92 96z" fill="#5b1d17"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${220 + i * 54}" cy="184" r="15" fill="#f3e2b3"/>`).join('')}<path d="M610 160q60 4 78 34h-78z" fill="#f3e2b3"/></svg>
<div style="position:absolute;left:0;right:0;top:600px;text-align:center;font-family:'Yuji Syuku';font-size:200px;letter-spacing:.2em;text-indent:.2em;line-height:1.2">喫茶</div>
<div style="position:absolute;left:0;right:0;top:872px;text-align:center;font-family:'Yuji Syuku';font-size:178px;line-height:1.12">飛ばない<br>飛行機</div>
<div style="position:absolute;left:100px;right:100px;top:1318px;height:6px;background:#ffe9b8"></div>
<div style="position:absolute;left:104px;right:104px;top:1352px;font-family:'Shippori Mincho B1';font-weight:700;font-size:74px;line-height:1.58">珈琲<span style="float:right">450円</span><br>機内食<span style="float:right">900円</span><br>窓側の席<span style="float:right">満席</span><br>離陸<span style="float:right">未定</span></div>
<div style="position:absolute;left:0;right:0;bottom:46px;text-align:center;font-family:'Shippori Mincho B1';font-weight:700;font-size:52px">坂の下　機内でお待ちしています</div>`,
  },
  // 銭湯: enamel under the neon, and the price board.
  yu: {
    px: [1200, 1500],
    html: `<style>body{background:#f2f0e6;color:#1b2a5a}</style><div style="position:absolute;inset:40px;border:10px solid #1b2a5a"></div>`,
  },
  fuda: {
    px: [600, 1000],
    html: `<style>body{background:#c9a26b;color:#1d120a;font-family:'Yuji Syuku'}</style><div style="position:absolute;left:0;right:0;top:40px;text-align:center;font-size:118px;line-height:1.2">営業中</div><div style="position:absolute;left:56px;right:56px;top:220px;font-size:66px;line-height:1.62">大人<span style="float:right">四五〇円</span><br>小人<span style="float:right">百五〇円</span><br>カメ<span style="float:right">無料</span></div><div style="position:absolute;left:56px;top:600px;font-size:52px;line-height:1.5">体重計は 2キロ<br>軽く出ます。<br>直しません。</div><div style="position:absolute;left:56px;top:880px;font-size:50px">午後三時から</div>`,
  },
  // 工事, 110 × 140 cm.
  kouji: {
    px: [1100, 1400],
    html: `<style>body{background:#fefefc;color:#12245c;font-family:'Noto Sans JP';font-weight:900}.r{display:flex;height:126px;border-bottom:5px solid #12245c;align-items:center;font-size:58px}.r b{width:270px;font-weight:900;padding-left:26px;border-right:5px solid #12245c;height:100%;display:flex;align-items:center}.r span{padding-left:26px;font-weight:700;white-space:nowrap}</style>
<div style="position:absolute;left:0;right:0;top:0;height:330px;background:#f5c400;color:#111;text-align:center"><div style="font-size:176px;line-height:1.1;padding-top:16px;letter-spacing:.06em">ご協力を</div><div style="font-size:88px;line-height:1.2">お願いします</div></div>
<div style="position:absolute;left:0;right:0;top:346px;text-align:center;font-size:104px;line-height:1.3;color:#c2201a">橋の色を きめています</div>
<div style="position:absolute;left:36px;right:36px;top:506px;border:5px solid #12245c;border-bottom:0">${[['工事名', 'となり橋 塗装工事'], ['いまの色', '右 青　左 緑'], ['投票', '412票 対 412票'], ['工期', '11年目'], ['時間', '9:03 〜 17:03'], ['施工', '坂の下塗装店']].map(([a, b]) => `<div class="r"><b>${a}</b><span>${b}</span></div>`).join('')}</div>
<div style="position:absolute;left:36px;top:1290px;font-size:52px;white-space:nowrap">まんなかでの待ち合わせは できます</div>`,
  },
};
// 雑居ビル: a column of boxes, 90 × 110 cm each, from the top.
const floor = (bg, ink, no, name, small, font = "'Noto Sans JP'") => ({
  px: [900, 1100],
  html: `<style>body{background:${bg};color:${ink};text-align:center}</style><div style="position:absolute;left:46px;top:26px;font-family:Barlow;font-weight:700;font-size:150px;line-height:1.1">${no}</div><div style="position:absolute;left:0;right:0;top:${name.includes('<br>') ? 220 : 262}px;font-family:${font};font-weight:900;font-size:${name.includes('<br>') ? 250 : 408}px;line-height:1.12;white-space:nowrap">${name}</div><div style="position:absolute;left:0;right:0;bottom:60px;font-family:'Noto Sans JP';font-weight:800;font-size:88px;line-height:1.2;white-space:nowrap">${small}</div>`,
});
FACES.z5 = floor('#1d3f2c', '#f6eccb', '5F', '囲碁', '3年 同じ対局中', "'Shippori Mincho B1'");
FACES.z4 = floor('#fbfcff', '#1f63b5', '4F', '歯科', 'いたくありません', "'Zen Maru Gothic'");
FACES.z3 = floor('#121212', '#ffd21e', '3F', '探偵', '尾行は ご予約を');
FACES.z2 = floor('#f3f1ea', '#b9b4a6', '2F', '空室', '10年 空いています');
FACES.z1 = floor('#c9241c', '#fff6d8', '1F', '中華', '出前は 3階まで');
