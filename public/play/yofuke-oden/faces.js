/* 常連の7人の顔。鍋の前・話の札・常連帳・はじめの画面で同じ絵を使う。1人 120×130。 */
window.JourenFaces = (function () {
  'use strict';
  const ink = '#2a1a16';
  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 3}" fill="${ink}"/>`;
  const line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c || ink}" stroke-width="${w || 3}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const F = {
    // 四角いあご、ねじったタオル、無精ひげ
    yama: `<path d="M8 130C8 102 28 94 60 94s52 8 52 36z" fill="#3f6b8f"/><path d="M46 92h28v14l-14 9-14-9z" fill="#c98a62"/>
      <path d="M28 44c0-22 14-32 32-32s32 10 32 32v24c0 20-12 32-32 32S28 88 28 68z" fill="#dc9f74"/>
      <path d="M31 72c4 16 12 27 29 27s25-11 29-27c-8 6-18 4-29 4s-21 2-29-4z" fill="#a8785a"/>
      <circle cx="26" cy="58" r="7" fill="#dc9f74"/><circle cx="94" cy="58" r="7" fill="#dc9f74"/>
      <path d="M25 40c10-12 60-12 70 0l-2-13C84 12 36 12 27 27z" fill="#f7f3ea"/><path d="M90 26l17-9-5 13 12 5-20 3z" fill="#f7f3ea"/>
      ${line('M37 47l14 3M83 47l-14 3', 5)}${eye(45, 57)}${eye(75, 57)}${line('M60 57l-5 12h8', 3, '#a8643c')}${line('M47 81c8 7 18 7 26 0', 4)}`,
    // 小さな丸い顔、白いおだんご、丸めがね
    toki: `<path d="M20 130c0-22 16-30 40-30s40 8 40 30z" fill="#7a4a78"/><path d="M46 100l14 14 14-14" fill="none" stroke="#f0e6d2" stroke-width="6"/>
      <circle cx="60" cy="20" r="14" fill="#e8e4ea"/><path d="M42 14l36 9" stroke="#e8553a" stroke-width="4" stroke-linecap="round"/>
      <circle cx="60" cy="64" r="37" fill="#e8e4ea"/><path d="M31 68c0-18 12-25 29-25s29 7 29 25c0 20-13 32-29 32S31 88 31 68z" fill="#f2c7a2"/>
      <circle cx="46" cy="68" r="11" fill="#fff" stroke="${ink}" stroke-width="3"/><circle cx="74" cy="68" r="11" fill="#fff" stroke="${ink}" stroke-width="3"/>${line('M57 67h6')}
      ${eye(48, 69)}${eye(76, 69)}${line('M52 87c4 4 12 4 16 0', 3)}<circle cx="37" cy="83" r="5" fill="#ec9a86"/><circle cx="83" cy="83" r="5" fill="#ec9a86"/>`,
    // 長い顔、制帽、口ひげ
    gen: `<path d="M12 130c0-24 18-32 48-32s48 8 48 32z" fill="#26303f"/><path d="M48 96h24l-6 34H54z" fill="#fff"/><path d="M57 102h6l4 28H53z" fill="#e8b32c"/>
      <path d="M34 40h52v34c0 18-11 30-26 30S34 92 34 74z" fill="#e6b186"/><circle cx="32" cy="64" r="6" fill="#e6b186"/><circle cx="88" cy="64" r="6" fill="#e6b186"/>
      <path d="M28 34c0-20 16-24 32-24s32 4 32 24l-4 8H32z" fill="#26303f"/><path d="M30 38h60v7H30z" fill="#e8b32c"/><path d="M28 45h64c-6 10-58 10-64 0z" fill="#11161f"/>
      ${line('M42 62h9M69 62h9', 4)}${line('M60 62v12', 3, '#b57a50')}<path d="M42 84c4-9 12-8 18-4 6-4 14-5 18 4-7 3-12 1-18-1-6 2-11 4-18 1z" fill="${ink}"/>${line('M54 92h12', 3)}`,
    // 大きなパーマ、赤い口、イヤリング
    mieko: `<path d="M16 130c0-24 18-32 44-32s44 8 44 32z" fill="#e0567d"/><path d="M48 94h24v10c-6 8-18 8-24 0z" fill="#e0a883"/>
      <g fill="#6b2f24"><circle cx="60" cy="26" r="22"/><circle cx="36" cy="34" r="19"/><circle cx="84" cy="34" r="19"/><circle cx="26" cy="58" r="17"/><circle cx="94" cy="58" r="17"/><circle cx="29" cy="80" r="14"/><circle cx="91" cy="80" r="14"/></g>
      <path d="M36 58c0-16 10-22 24-22s24 6 24 22c0 24-9 42-24 42S36 82 36 58z" fill="#f4c9a6"/>
      ${line('M41 52c4-4 9-4 12-1M67 51c3-3 8-3 12 1', 3)}${eye(48, 62, 3.5)}${eye(72, 62, 3.5)}${line('M42 60l-4-3M78 60l4-3', 3)}
      <path d="M50 82c6-4 14-4 20 0-4 9-16 9-20 0z" fill="#d02f3a"/><circle cx="34" cy="86" r="5" fill="#ffd23f"/><circle cx="86" cy="86" r="5" fill="#ffd23f"/>`,
    // 若い。ぱっつんでない寝ぐせ、下がったまゆ、名札
    nitta: `<path d="M18 130c0-22 16-30 42-30s42 8 42 30z" fill="#8fa3b8"/><path d="M46 98l14 12 14-12v32H46z" fill="#fff"/><path d="M56 108h8l3 22H53z" fill="#3a5fc4"/><rect x="76" y="114" width="18" height="11" rx="2" fill="#fff"/>
      <circle cx="30" cy="64" r="7" fill="#f3cba6"/><circle cx="90" cy="64" r="7" fill="#f3cba6"/><path d="M32 52c0-16 12-24 28-24s28 8 28 24v18c0 18-12 31-28 31S32 88 32 70z" fill="#f3cba6"/>
      <path d="M30 56c-4-26 10-40 32-40l6-10 3 11 13-5-5 11c9 6 13 17 11 33-6-4-7-12-10-17-12 4-34 5-42 0-3 5-3 13-8 17z" fill="${ink}"/>
      ${line('M41 58l10-4M79 58l-10-4', 3)}${eye(47, 67, 3.5)}${eye(73, 67, 3.5)}<circle cx="60" cy="86" r="4.5" fill="#a24a3a"/>${line('M88 44c5 6 5 9 1 11s-7-3-1-11', 2, '#69b7e8')}`,
    // 帽子とマスクとえり。目だけ見える
    kado: `<path d="M4 130c0-30 20-40 56-40s56 10 56 40z" fill="#4d4a3a"/><path d="M32 42h56v30c0 18-12 28-28 28S32 90 32 72z" fill="#d9a27a"/>
      <path d="M31 69c18-8 40-8 58 0v16c-8 12-18 17-29 17s-21-5-29-17z" fill="#f4f1e8"/>${line('M40 80h40M42 88h36', 2, '#cfc8b6')}
      <path d="M22 130l8-46 30 34 30-34 8 46z" fill="#6a664f"/>
      <path d="M34 34c0-18 10-24 26-24s26 6 26 24z" fill="#33352f"/><path d="M14 40c10-10 82-10 92 0-10 8-82 8-92 0z" fill="#33352f"/><path d="M35 28h50v7H35z" fill="#c43c2c"/>
      ${line('M41 55h11M68 55h11', 5)}${eye(50, 58, 2.5)}${eye(77, 58, 2.5)}`,
    // はげ頭に横の白い毛、下ぶくれ、目は笑って閉じている。耳の毛に、木の洗濯ばさみ
    shirai: `<path d="M10 130c0-24 18-32 50-32s50 8 50 32z" fill="#fff"/><path d="M34 130l4-30 12 8h20l12-8 4 30z" fill="#2f9c8a"/><path d="M42 96l18 13 18-13 2 10-14 8-6-6-6 6-14-8z" fill="#e3e9ea"/>
      <circle cx="23" cy="66" r="9" fill="#efc09a"/><circle cx="97" cy="66" r="9" fill="#efc09a"/>
      <path d="M60 6c20 0 27 16 29 36 2 14 9 20 9 34 0 18-16 28-38 28S22 94 22 76c0-14 7-20 9-34C33 22 40 6 60 6z" fill="#efc09a"/>
      <path d="M32 40c-14-6-20 4-15 9-8 3-6 12 3 12 5 0 9-3 10-8zM88 40c14-6 20 4 15 9 8 3 6 12-3 12-5 0-9-3-10-8z" fill="#fff"/>
      ${line('M48 16c6-4 14-5 20-2', 4, '#fbe3cc')}${line('M38 42c4-4 10-4 14-1M68 41c4-3 10-3 14 1', 4, '#fff')}${line('M38 57c4-6 11-6 15 0M67 57c4-6 11-6 15 0', 4)}
      <ellipse cx="60" cy="67" rx="8" ry="6" fill="#dc9a74"/>${line('M42 80c10 8 26 8 36 0', 4)}<circle cx="33" cy="76" r="6" fill="#ec9a86"/><circle cx="87" cy="76" r="6" fill="#ec9a86"/>
      <g transform="translate(101 44) rotate(28)" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><path d="M-8-22l6 0 2 18 0 20-6 0-1-18zM8-22l-6 0-2 18 0 20 6 0 1-18z" fill="#ffd98a"/><path d="M-7-5H7v5H-7z" fill="#dfe5ea"/></g>`,
  };
  const svg = (id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130" width="240" height="260">${F[id]}</svg>`;
  const images = {};
  for (const id of Object.keys(F)) {
    images[id] = new Image();
    images[id].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(id));
  }
  // はじめの画面の絵: 鍋をのぞきこむ7人
  const at = (id, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${F[id]}</g>`;
  const poster = () => `
    <circle cx="195" cy="150" r="172" fill="#c9482f"/>
    ${at('gen', 2, -6, 0.95)}${at('kado', 274, -6, 0.95)}${at('mieko', 88, -24, 1)}${at('shirai', 184, -26, 1)}
    ${at('yama', -8, 74, 1.12)}${at('nitta', 262, 74, 1.12)}${at('toki', 135, 78, 1)}
    <path d="M-6 212h402l-16 128H10z" fill="#17120f"/>
    <ellipse cx="195" cy="212" rx="201" ry="50" fill="#17120f"/><ellipse cx="195" cy="210" rx="186" ry="41" fill="#d98a2b"/>
    <ellipse cx="195" cy="216" rx="172" ry="32" fill="#e9a23f"/>
    <g stroke="#b5681a" stroke-width="3">
      <ellipse cx="100" cy="212" rx="44" ry="22" fill="#fff3d6"/><ellipse cx="100" cy="209" rx="30" ry="13" fill="none" stroke="#e2c48e"/>
      <path d="M165 224l34-34 34 34c-20 7-48 7-68 0z" fill="#8d8f93"/>
      <ellipse cx="262" cy="222" rx="24" ry="19" fill="#c98b52"/>
      <path d="M290 192l52 8 4 18-52-6z" fill="#e7b25c"/>
    </g>
    <g fill="#5d6066"><circle cx="190" cy="214" r="2.5"/><circle cx="203" cy="205" r="2.5"/><circle cx="212" cy="218" r="2.5"/></g>
    <g fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="7" stroke-linecap="round"><path d="M126 176c-12-14 12-22 0-38"/><path d="M262 178c-12-14 12-22 0-38"/></g>
    <rect x="-20" y="262" width="26" height="22" fill="#17120f"/><path d="M20 262h350" stroke="#3b302a" stroke-width="6" stroke-linecap="round"/>`;
  return { svg, inner: (id) => F[id], images, poster };
})();
