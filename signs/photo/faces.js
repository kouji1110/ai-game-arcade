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
  // 月極駐車場: the name board and the list of spaces under it, on a fence.
  tsukigime: {
    px: [1800, 640],
    html: `<style>body{background:#f4f2ea;color:#14171c;font-family:'Noto Sans JP';font-weight:900}</style>
<div style="position:absolute;inset:24px;border:14px solid #b8231d;border-radius:30px"></div>
<div style="position:absolute;left:0;right:0;top:58px;text-align:center;font-size:282px;line-height:1.15;white-space:nowrap;letter-spacing:.02em"><span style="color:#b8231d">月極</span>駐車場</div>
<div style="position:absolute;left:66px;right:66px;bottom:60px;height:146px;background:#b8231d;color:#fff;text-align:center;font-size:88px;line-height:142px;white-space:nowrap">無断駐車は、雪だるまにします</div>`,
  },
  kukaku: {
    px: [1500, 1000],
    html: `<style>body{background:#f6f5ef;color:#16263f;font-family:'Noto Sans JP';font-weight:800}.h{position:absolute;left:0;right:0;top:0;height:176px;background:#16263f;color:#fff;text-align:center;font-size:96px;line-height:172px}.r{position:absolute;left:66px;right:66px;height:172px;border-bottom:6px solid #9aa3b0;font-size:90px;line-height:180px;white-space:nowrap}.r b{display:inline-block;width:250px;font-weight:900}.r i{font-style:normal;font-size:70px}</style>
<div class="h">ご利用の区画</div>${[['1番', '町内会長'], ['2番', '空き<i>（電柱あり）</i>'], ['3番', 'ソリ　<i>12月のみ</i>'], ['4番', 'カメ　<i>入庫中（おとといから）</i>']].map(([a, b], k) => `<div class="r" style="top:${190 + k * 180}px"><b>${a}</b>${b}</div>`).join('')}<div style="position:absolute;left:0;right:0;top:920px;text-align:center;font-size:42px;color:#555">管理　坂の下土地　雪かきは各自でお願いします</div>`,
  },
  // 踏切: the plate by the emergency button, and the arrow under the lamps.
  hijou: {
    px: [800, 1040],
    html: `<style>body{background:#f7f5ec;color:#141414;font-family:'Noto Sans JP';font-weight:900;text-align:center}div{white-space:nowrap}</style>
<div style="position:absolute;left:0;right:0;top:0;height:290px;background:#cf2a1c;color:#fff;font-size:136px;line-height:280px">非常ボタン</div>
<div style="position:absolute;left:0;right:0;top:362px;font-size:100px;line-height:1.3">止まったら<br>押す</div>
<div style="position:absolute;left:60px;right:60px;top:672px;height:8px;background:#141414"></div>
<div style="position:absolute;left:0;right:0;top:724px;font-size:70px;line-height:1.55;color:#cf2a1c">急いでいるだけの<br>ときは押さない</div>
<div style="position:absolute;left:0;right:0;bottom:30px;font-size:42px;color:#555">となり町踏切　3号</div>`,
  },
  yajirushi: {
    px: [600, 260],
    html: `<style>body{background:#050505}</style><svg width="600" height="260" viewBox="0 0 600 260"><path d="M70 130l120-84v50h220V46l120 84-120 84v-50H190v50z" fill="#ff3a22"/></svg>`,
  },
  // 塾: the papers on the glass.
  goukaku: {
    px: [900, 1240],
    html: `<style>body{background:#fbfaf3;color:#17140f;font-family:'Noto Sans JP';font-weight:900;text-align:center}div{position:absolute;left:0;right:0;white-space:nowrap;line-height:1.15}</style>
<div style="top:56px;font-size:250px;color:#c4231b;font-family:'Yuji Syuku';font-weight:400">祝</div>
<div style="top:364px;font-size:136px">合格　12名</div>
<div style="top:546px;font-size:76px">（受けた人　12名）</div>
<div style="left:70px;right:70px;top:700px;height:8px;background:#17140f"></div>
<div style="top:756px;font-size:118px">冬期講習</div>
<div style="top:924px;font-size:88px">31日も休みません</div>
<div style="top:1074px;font-size:88px;color:#c4231b">先生は休みます</div>`,
  },
  kamiA: {
    px: [700, 1000],
    html: `<style>body{background:#f3df5a;color:#111;font-family:'Noto Sans JP';font-weight:900;text-align:center}div{white-space:nowrap}</style><div style="font-size:150px;padding-top:90px;line-height:1.2">自習室</div><div style="font-size:92px;line-height:1.5">夜9時まで</div><div style="font-size:66px;line-height:1.6;padding-top:80px">こたつは<br>ありません</div>`,
  },
  kamiB: {
    px: [700, 1000],
    html: `<style>body{background:#f7f7f2;color:#123a7a;font-family:'Noto Sans JP';font-weight:900;text-align:center}div{white-space:nowrap}</style><div style="font-size:120px;padding-top:110px;line-height:1.3">入塾<br>受付中</div><div style="font-size:70px;line-height:1.7;padding-top:90px">小学生<br>中学生<br>町内会長</div>`,
  },
  kaidan: {
    px: [500, 700],
    html: `<style>body{background:#1d3566;color:#fff;font-family:'Noto Sans JP';font-weight:900;text-align:center}div{white-space:nowrap}</style><div style="font-family:Barlow;font-size:200px;line-height:1.2;padding-top:40px">2F</div><div style="font-size:88px;line-height:1.4">となり町<br>ゼミ</div><div style="font-size:130px">↗</div>`,
  },
  // 豆腐屋: the name painted on the shutter, 210 × 105 cm, and the paper taped to it.
  toufu: {
    px: [1600, 800],
    html: `<style>body{background:#fff;color:#15356e;font-family:'Yuji Syuku';text-align:center}div{white-space:nowrap}</style><div style="font-size:560px;line-height:760px;letter-spacing:.08em;padding-left:.08em">豆腐</div>`,
  },
  nenmatsu: {
    px: [900, 1240],
    html: `<style>body{background:#fbfaf3;color:#17140f;font-family:'Yusei Magic';text-align:center}div{position:absolute;left:0;right:0;white-space:nowrap;line-height:1.2}</style>
<div style="top:70px;font-size:104px;color:#c4231b">年末年始の<br>お知らせ</div>
<div style="left:90px;right:90px;top:352px;height:7px;background:#17140f"></div>
<div style="top:412px;font-size:86px">年内は<br>31日の昼まで</div>
<div style="top:678px;font-size:86px">新年は</div>
<div style="top:790px;font-size:124px">起きたら<br>開けます</div>
<div style="top:1128px;font-size:62px;text-align:right;right:80px">店主</div>`,
  },
  // 電柱: the paper about the cat, and the plate of the street.
  kainushi: {
    px: [1000, 1414],
    html: `<style>body{background:#fcfbf5;color:#1b1a17;font-family:'Yusei Magic';text-align:center}div{position:absolute;left:0;right:0;white-space:nowrap;line-height:1.2}</style>
<div style="left:0;right:0;top:0;height:300px;background:#f4d21f"></div>
<div style="top:26px;font-size:122px;line-height:1.02">飼い主を<br>さがしています</div>
<svg style="position:absolute;left:180px;top:318px" width="640" height="470" viewBox="0 0 640 470" stroke="#1b1a17" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M508 372c74 10 96-34 84-84-8-34 18-52 34-38" fill="none" stroke-width="40"/><path d="M508 372c74 10 96-34 84-84-8-34 18-52 34-38" fill="none" stroke="#e39a3f" stroke-width="24"/><path d="M96 400c-34-106 30-196 214-196 156 0 246 66 236 154-6 60-60 82-226 82-140 0-206-4-224-40z" fill="#e8a04a"/><path d="M330 208l-8 56M384 212l-4 60M438 226l-6 54M488 254l-14 44" stroke="#a85f1d" stroke-width="16"/><path d="M62 250c-22-50-18-104-10-160l60 40c40-14 82-14 118-2l56-44c12 58 14 112-6 162-22 56-190 66-218 4z" fill="#eda650"/><path d="M144 122l2 40M170 118v46M196 122l-2 40" stroke="#a85f1d" stroke-width="14"/><path d="M108 214q16-20 34 0M202 212q16-20 34 0" fill="none"/><path d="M162 240h20l-10 12zM172 252c-4 18-24 18-30 6M172 252c4 18 24 18 30 6" fill="#c3564b"/><path d="M84 236l-66-10M84 252l-62 14M258 234l64-14M260 250l66 8" stroke-width="5"/><path d="M130 420c0 26 60 28 66 4M250 424c2 24 58 24 62 0" fill="#fff3dc"/></svg>
<div style="top:800px;font-size:70px">茶色　おす　よく食べます</div>
<div style="top:918px;font-size:88px">うちに来て<span style="color:#c4231b;font-size:104px">3年</span>です</div>
<div style="top:1064px;font-size:78px">急いでは いません</div>
${Array.from({ length: 9 }, (_, k) => `<div style="left:${k * 111.1}px;right:auto;width:111px;top:1204px;height:210px;border-left:${k ? 3 : 0}px dashed #8d8a80;border-top:3px solid #8d8a80;writing-mode:vertical-rl;font-size:44px;line-height:108px;text-align:center">坂の下3</div>`).join('')}`,
  },
  gaiku: {
    px: [300, 1200],
    html: `<style>body{background:#1f6b4a;color:#fff;font-family:'Noto Sans JP';font-weight:900;text-align:center}</style><div style="writing-mode:vertical-rl;font-size:210px;line-height:300px;height:860px;letter-spacing:.04em;padding-top:60px">坂の下</div><div style="font-family:Barlow;font-size:270px;line-height:290px">3</div>`,
  },
  // クリーニング: the fascia, 440 × 80 cm, and the board on the pavement.
  cleaning: {
    px: [2200, 400],
    html: `<style>body{background:#eef1ee;color:#1d4f9c;font-family:'Zen Maru Gothic';font-weight:900}</style>
<div style="position:absolute;left:0;top:0;width:470px;height:400px;background:#2b64ae"></div><div style="position:absolute;left:470px;right:0;bottom:0;height:44px;background:#2b64ae"></div>
<svg style="position:absolute;left:40px;top:26px" width="400" height="348" viewBox="0 0 400 348"><path d="M150 262C96 262 60 236 40 196c26 8 40 8 52 4-24-18-38-44-40-74 26 28 50 38 72 40-12-22-14-46-6-70 24 52 72 78 126 84 34 4 52-4 58-22 8-26-30-46-32-82-2-34 24-56 56-52 22 3 34 16 40 32l36 22-44 2c-6-18-20-30-36-26-18 6-14 24 2 46 20 28 36 52 26 90-14 48-62 72-118 72z" fill="#fff"/><circle cx="326" cy="52" r="6" fill="#2b64ae"/><path d="M362 66l38 20-38 0z" fill="#f2b21c"/><path d="M40 306q30-20 60 0t60 0 60 0 60 0 60 0" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/></svg>
<div style="position:absolute;left:560px;top:52px;font-size:190px;line-height:1.3;white-space:nowrap;letter-spacing:-.01em">クリーニング</div>
<div style="position:absolute;left:1740px;top:32px;font-size:216px;line-height:1.3;white-space:nowrap;color:#14315f">白鳥</div>
${[[520, 26], [1360, 22], [2160, 26], [1680, 372]].map(([x, y], k) => `<div style="position:absolute;left:${x - 9}px;top:${y - 9}px;width:18px;height:18px;border-radius:9px;background:#6b3b1c"></div><div style="position:absolute;left:${x - 8}px;top:${y}px;width:${14 + (k % 2) * 6}px;height:${k === 3 ? 28 : 120 + k * 50}px;background:linear-gradient(#8a4a1ecc,#8a4a1e00)"></div>`).join('')}`,
  },
  nedan: {
    px: [900, 1150],
    html: `<style>body{background:#fbfaf4;color:#14213d;font-family:'Noto Sans JP';font-weight:900}.r{position:absolute;left:64px;right:64px;height:142px;border-bottom:5px solid #b9c4d6;font-size:82px;line-height:150px;white-space:nowrap}.r span{float:right}</style>
<div style="position:absolute;left:0;right:0;top:0;height:190px;background:#2b64ae;color:#fff;text-align:center;font-size:104px;line-height:184px">料金表</div>
${[['ワイシャツ', '180円'], ['コート', '900円'], ['墨', '相談'], ['カレー', '相談']].map(([a, b], k) => `<div class="r" style="top:${214 + k * 156}px">${a}<span>${b}</span></div>`).join('')}
<div style="position:absolute;left:40px;right:40px;top:878px;height:230px;border:9px solid #c3271f;border-radius:22px;color:#c3271f;text-align:center;white-space:nowrap"><div style="font-size:70px;line-height:1.25;padding-top:14px">評判</div><div style="font-size:92px;line-height:1.25">落とせません</div></div>`,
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
