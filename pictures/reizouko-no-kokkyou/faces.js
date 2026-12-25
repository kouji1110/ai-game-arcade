/*
 * What is printed or written on the things in the fridge (scenes.py puts them there). A face is one sheet of HTML, `px` its size.
 * Two people write: the left one in Klee One, tidy, on white; the right one with a felt pen, on pink.
 */
const left = (t, px = [900, 600], s = 132) => ({ px, html: `<style>body{background:#fdfcf6;color:#0d1a30;-webkit-text-stroke:3px #0d1a30;font-family:'Klee One';font-weight:600;display:grid;place-content:center;text-align:center;font-size:${s}px;line-height:1.36}i{position:absolute;left:0;right:0;height:3px;background:#b9cbe0}</style>${[1, 2, 3, 4, 5, 6].map((k) => `<i style="top:${(k * px[1]) / 7}px"></i>`).join('')}<div style="position:relative">${t}</div>` });
const right = (t, px = [900, 600], s = 150) => ({ px, html: `<style>body{background:#ff9db4;color:#231318;font-family:'Yusei Magic';display:grid;place-content:center;text-align:center;font-size:${s}px;line-height:1.25}</style><div style="transform:rotate(-3deg)">${t}</div>` });
const label = (t) => ({ px: [700, 260], html: `<style>body{background:#fffef8;color:#23314a;font-family:'Klee One';font-weight:600;display:grid;place-content:center;font-size:112px;white-space:nowrap;border:10px solid #2f56a6}</style>${t}` });
const tag = (t, c, s = 180) => ({ px: [500, 300], html: `<style>body{background:${c};color:#fff;font-family:'Klee One';font-weight:600;display:grid;place-content:center;font-size:${s}px;white-space:nowrap;text-align:center}</style>${t}` });
export const FACES = {
  n1: left('ここから右は<br>見ません'),
  n2: left('不法入国<br>みかん 1名'),
  n3: left('はみ出し料<br>10cmにつき<br>たまご1こ', [900, 700], 124),
  n3b: right('はらった', [600, 360], 150),
  n4: left('壁を<br>たてました'),
  n5: right('壁<br>おいしかった'),
  n6: left('検問所<br><span style="font-size:.48em;white-space:nowrap">名前と、来た理由を言うこと</span>', [1000, 520], 150),
  p1: tag('観光', '#2c7f62'), p2: tag('仕事', '#2f56a6'), p3: tag('親せき', '#b8572a', 145),
  n7: left('第1回 会談<br><span style="font-size:.52em;white-space:nowrap">議題　カレーのにおい</span>', [1100, 520], 156),
  n8: left('給料日まで<br>あと4日', [900, 520], 150),
  n8b: right('こっちも', [700, 380], 164),
  n9: right('でかすぎて<br>どっちにも<br>入らない', [900, 760], 160),
  n9b: left('では まん中で', [900, 330], 118),
  n10: right('ここから奥は<br>見るな', [900, 560], 156),
  n10b: left('見ました', [620, 300], 146),
  goya: label('月 ひじき'), mon: label('火 きんぴら'), tue: label('水 豆'),
  milk: { px: [700, 1300], html: `<style>body{background:#fbfbf7;color:#1c4fa0;text-align:center;font-family:'Dela Gothic One'}</style><div style="height:470px;background:#2f74c8"></div><svg style="position:absolute;left:0;top:300px" width="700" height="330" viewBox="0 0 700 330"><path d="M0 170Q170 20 350 150T700 120V330H0Z" fill="#fbfbf7"/></svg><div style="position:absolute;top:120px;width:100%;color:#fff;font-size:64px;font-family:'Noto Sans JP';font-weight:900">坂の下牧場</div><div style="position:absolute;top:640px;width:100%;font-size:210px;letter-spacing:.06em">牛乳</div><div style="position:absolute;top:960px;width:100%;font-size:52px;font-family:'Noto Sans JP';font-weight:700">1000ml　要冷蔵<br>牛の名前はサクラです</div>` },
  tofu: { px: [900, 640], html: `<style>body{background:#e9f2f6;color:#1e5d73;text-align:center;font-family:'Yuji Syuku'}</style><div style="position:absolute;inset:26px;border:9px solid #1e5d73;border-radius:40px"></div><div style="font-size:290px;line-height:1.5">もめん</div><div style="font-size:70px;font-family:'Noto Sans JP';font-weight:700">となり町とうふ</div>` },
  natto: { px: [800, 800], html: `<style>body{background:#f2c230;color:#7c2012;text-align:center;font-family:'Reggae One'}</style><div style="height:120px;background:#7c2012"></div><div style="font-size:300px;line-height:1.45">納豆</div><div style="font-size:74px;font-family:'Noto Sans JP';font-weight:900">まぜる前に話を聞け</div>` },
  yogurt: { px: [1500, 500], html: `<style>body{background:#fff;color:#c03a68;font-family:'Mochiy Pop One';font-size:170px}div{position:absolute;top:120px}b{position:absolute;bottom:0;left:0;right:0;height:96px;background:#f08aa8}</style><b></b><div style="left:70px">ヨーグルト</div><div style="left:980px;font-size:100px;top:160px">すっぱい</div>` },
  can: { px: [1500, 900], html: `<style>body{background:#c9281f;color:#fff3d0;font-family:'Dela Gothic One';font-size:128px;line-height:1.3}div{position:absolute}</style><div style="left:0;right:0;top:0;height:90px;background:#f1c33b"></div><div style="left:0;right:0;bottom:0;height:90px;background:#f1c33b"></div>${[55, 555, 1055].map((x) => `<div style="left:${x}px;top:285px">なぞの<br>ソーダ</div>`).join("")}` },
  cheese: { px: [700, 420], html: `<style>body{background:#f4c63c;color:#a4351c;font-family:'Dela Gothic One';text-align:center;font-size:150px;line-height:420px}</style>チーズ` },
  jam: { px: [1500, 600], html: `<style>body{background:#fffaf0;color:#8c1f33;font-family:'Kaisei Tokumin';font-weight:800;font-size:230px}div{position:absolute;top:120px}</style><div style="left:90px">梅干し</div><div style="left:860px">梅干し</div>` },
  mustard: { px: [900, 320], html: `<style>body{background:#f3cf33;color:#22612f;font-family:'Dela Gothic One';font-size:170px;line-height:320px;text-align:center}</style>からし` },
};
