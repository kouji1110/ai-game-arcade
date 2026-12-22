/*
 * 送る絵（1280×800）。左はこの回にすべった跡がぜんぶ残った床、右は残った石けん。
 * 寄り道するほど跡がからまって、石けんはちびて、あわが増える。
 * ゲームの drawCell / drawSoap をそのまま使うので、ctx と盤の寸法を一時的に差しかえる。
 */
function sekkenPhoto() {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const screen = ctx;
  const keep = { cell, bx, by, squash };
  ctx = cv.getContext('2d');
  try {
    drawTileWall(0, 0, 1280, 800);
    // 外まわりの壁は描かないので、床が絵いっぱいになる大きさにする
    cell = Math.floor(Math.min(820 / (L.w - 2), 740 / (L.h - 2)));
    bx = Math.round(440 - (cell * L.w) / 2);
    by = Math.round(400 - (cell * L.h) / 2);
    squash = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(bx + cell + 10, by + cell + 14, (L.w - 2) * cell, (L.h - 2) * cell);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) drawCell(x, y, L.grid[y][x]);
    photoTracks();
    drawSoap(cellCX(soap.x), cellCY(soap.y), 1, 0, 1);

    // 右の札：ふじ山と、残った石けん
    card(886, 24, 370, 752);
    drawMural(904, 42, 334, 210, false);
    const extra = Math.max(0, slid.length - PAR[cur]);
    const left = Math.max(0.22, 1 - extra * 0.11); // 残った大きさ
    const sx = 1071;
    const sy = 454;
    // すのこ
    ctx.fillStyle = C.woodDark;
    rr(922, sy + 56, 298, 46, 10);
    ctx.fill();
    ctx.fillStyle = C.wood;
    for (let i = 0; i < 6; i++) ctx.fillRect(932 + i * 48, sy + 58, 38, 34);
    const foam = extra ? Math.min(52, 8 + extra * 6) : 0;
    for (let i = 0; i < foam; i++) {
      const u = (i * 0.618) % 1;
      drawBubble(930 + u * 282, sy + 50 - ((i * 0.377) % 1) * 62 * (1 - Math.abs(u - 0.5)), 9 + ((i * 7) % 5) * 4, 0.95);
    }
    drawSoap(sx, sy + 62 - cell * 0.23 * (250 / (cell * 0.66)) * left, (250 / (cell * 0.66)) * left, extra > 5 ? -0.06 : 0, 1);
    if (!extra) {
      // まっさらな石けんの、きらり
      ctx.fillStyle = '#e0a430';
      for (const [x, y, r] of [[948, 362, 28], [1200, 334, 20], [1186, 476, 14]]) {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const d = k % 2 ? r * 0.25 : r;
          ctx.lineTo(x + Math.cos((k * Math.PI) / 4) * d, y + Math.sin((k * Math.PI) / 4) * d);
        }
        ctx.fill();
      }
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = C.ink;
    ctx.font = `bold 48px ${SERIF}`;
    ctx.fillText(LEVELS[cur].name, sx, 650, 330);
    ctx.font = `bold 58px ${SANS}`;
    ctx.fillStyle = C.red;
    ctx.fillText(`${slid.length}回すべった`, sx, 732, 330);
    return cv.toDataURL('image/jpeg', 0.86);
  } finally {
    ctx = screen;
    ({ cell, bx, by, squash } = keep);
  }
}

/** ぬれた跡。同じ所を何度も通っても見えるように、1回ごとに少しずらす。 */
function photoTracks() {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  slid.forEach((s, i) => {
    const off = (((i * 3) % 5) - 2) * cell * (slid.length > 3 ? 0.07 : 0);
    const pts = [s.from, ...s.path].map(([x, y]) => [cellCX(x) + off, cellCY(y) + off]);
    for (const [w, c] of [[0.3, 'rgba(92,152,180,0.42)'], [0.11, 'rgba(255,255,255,0.8)']]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = cell * w;
      ctx.beginPath();
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
    }
    const [ex, ey] = pts[pts.length - 1];
    if (s.res === 'fall') {
      // 排水口で、ぽちゃん
      ctx.strokeStyle = C.red;
      ctx.lineWidth = cell * 0.06;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + 0.3;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(a) * cell * 0.34, ey + Math.sin(a) * cell * 0.34);
        ctx.lineTo(ex + Math.cos(a) * cell * 0.52, ey + Math.sin(a) * cell * 0.52);
        ctx.stroke();
      }
    } else if (s.res !== 'win') {
      for (const [dx, dy, r] of [[-0.2, 0.14, 0.13], [0.12, 0.24, 0.09], [0.24, -0.1, 0.07]]) drawBubble(ex + dx * cell, ey + dy * cell, r * cell, 0.9);
    }
  });
  // はじめの場所
  const [x, y] = L.start;
  ctx.setLineDash([cell * 0.12, cell * 0.12]);
  ctx.strokeStyle = C.soapDark;
  ctx.lineWidth = cell * 0.05;
  rr(cellCX(x) - cell * 0.36, cellCY(y) - cell * 0.26, cell * 0.72, cell * 0.52, cell * 0.2);
  ctx.stroke();
  ctx.setLineDash([]);
}
