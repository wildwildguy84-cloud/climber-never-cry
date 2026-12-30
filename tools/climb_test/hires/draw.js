// 시험판 그리기 (브라우저와 노드 둘 다에서 쓴다). 2픽셀 = 1도트라 그림 위치는 늘 짝수 픽셀에 맞춘다.
(function (root) {
  const W = 390, H = 700;
  const ev = v => Math.round(v);   // 고해상도 샘플: 1픽셀 = 1도트
  const Z = 2;   // 화면을 두 배로 당겨 보여 준다
  const SHOE = [".......OOOO...", "......OKKKKO..", ".....ODHHMDDO.", "....ORLLRDMDO.", "...ORLRRRrDDO.", "..ORLRRRrrDDDO", ".ORRRRRrrrDDDO", "OMRRRrrrrDDDDO", "OMMMMDDDDDDDDO", "OSSSSSSSSSSSSO", ".OOOOOOOOOOOO."];
  const MARK_HAND = { x: 8.5, y: 12.5, c: [2, 4, 2, 5, 2, 6, 2, 7, 2, 8, 2, 9, 2, 10, 2, 11, 2, 12, 2, 13, 2, 14, 3, 3, 3, 15, 4, 3, 4, 16, 5, 2, 5, 3, 5, 4, 5, 5, 5, 6, 5, 7, 5, 8, 5, 9, 5, 17, 6, 1, 6, 17, 7, 1, 7, 17, 8, 1, 8, 2, 8, 3, 8, 4, 8, 5, 8, 6, 8, 7, 8, 8, 8, 9, 8, 17, 9, 0, 9, 17, 10, 0, 10, 17, 11, 1, 11, 2, 11, 3, 11, 4, 11, 5, 11, 6, 11, 7, 11, 8, 11, 9, 11, 17, 12, 2, 12, 16, 13, 2, 13, 15, 14, 3, 14, 4, 14, 5, 14, 6, 14, 7, 14, 8, 14, 9, 14, 10, 14, 14, 15, 10, 15, 14, 16, 9, 16, 13, 17, 8, 17, 12, 18, 8, 18, 11, 19, 9, 19, 10] };   // 2px 칸 (x, y) 목록, x/y = 홀드가 올 가운데
  const MARK_FOOT = { x: 8.5, y: 11.5, c: [2, 4, 3, 3, 3, 4, 3, 7, 3, 8, 3, 9, 3, 10, 4, 6, 4, 11, 4, 12, 5, 2, 5, 3, 5, 5, 5, 13, 5, 14, 5, 15, 5, 16, 6, 2, 6, 3, 6, 5, 6, 17, 7, 5, 7, 18, 8, 1, 8, 2, 8, 5, 8, 18, 9, 1, 9, 2, 9, 5, 9, 18, 10, 5, 10, 18, 11, 2, 11, 3, 11, 5, 11, 17, 12, 1, 12, 2, 12, 3, 12, 5, 12, 13, 12, 14, 12, 15, 12, 16, 13, 2, 13, 3, 13, 6, 13, 12, 14, 7, 14, 8, 14, 9, 14, 10, 14, 11] };
  const SHOE_C = { O: '#2a292a', D: '#403e42', M: '#4e504d', H: '#6a6867', R: '#cf513f', L: '#e27d54', r: '#93341e', S: '#261f37', K: '#ec9f75' };
  const SHOE_TIP = ["........OOOO..", ".......OKKKKO.", "......ODHHMDDO", ".....ORLLRDMDO", "....ORLRRRrDDO", "...ORLRRRrrDDO", "..ORRRRRrrDDSO", ".ORRRRrrrDSSO.", "ORRRrrrrSSOO..", "OMMMDSSSOO....", "OSSSSOOO......", ".OOOO........."];   // 작은 홀드에 앞꿈치로 (뒤꿈치 3칸 들기)
  const SHOE_SMEAR = [".......OOOO...", "......OKKKKO..", ".....ODHHMDDO.", "...OORLLRDMDO.", ".OORLRRRRrDDO.", "ORLRRRRrrrDDDO", "OMRRRRrrrrDDDO", "OSMMRrrrrDDDDO", ".OSSMMDDDDDDDO", "..OOSSSSSSSSSO", "....OOOSSSSSSO", ".......OOOOOO."];   // 큰 홀드에 밑창 넓게 (뒤꿈치 2칸 낮추기)
  function holdIndex(h, n) { const k = (Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663); return ((k % n) + n) % n }
  const PEL = [102.6, 99.75];   // 자세 그림 안의 골반 자리
  // 12-30 정강이 굽힌 자세 그림: 처음 쓸 때 원본 그림에서 한 번 만들어 둔다 (climb.js bendImage)
  // 12-30 홀드 그림의 바깥 테두리 (한 도트 바깥), 홀드마다 한 번 계산해 둔다
  const HOL = {};
  function holdOutline(im, idx) {
    if (HOL[idx]) return HOL[idx]; if (!im || !im.width) return null;
    const mk = root.CLIMB_MKCANVAS || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c });
    const W0 = im.width, H0 = im.height, c = mk(W0, H0), x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W0, H0).data;
    const a = (i, j) => i >= 0 && j >= 0 && i < W0 && j < H0 && d[(j * W0 + i) * 4 + 3] > 0, p = []; let x0 = 99, x1 = -1, y0 = 99, y1 = -1;
    for (let j = -1; j <= H0; j++) for (let i = -1; i <= W0; i++) if (!a(i, j) && (a(i + 1, j) || a(i - 1, j) || a(i, j + 1) || a(i, j - 1))) { p.push(i, j); x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j) }
    return HOL[idx] = { p, x0, x1, y0, y1 };
  }
  const ICON_HAND = ['.o.o.o..', 'oxoxoxo.', 'oxoxoxoo', 'oxxxxxox', 'oxxxxxxo', '.oxxxxo.', '..oxxo..', '...oo...'];
  const ICON_FOOT = ['oo.o.o..', 'xxoxoxo.', 'oo.o.o..', '.oooo...', 'oxxxxo..', 'oxxxxo..', '.oxxo...', '..oo....'];
  function poseImg(img, k) {
    let im = img.pose[k]; if (im) return im;
    const CD = typeof CLIMB_DATA !== 'undefined' ? CLIMB_DATA : root.CLIMB_DATA, Q = CD && CD.poses[k], CL = root.CLIMB || (typeof require !== 'undefined' ? require('./climb.js') : null);
    if (!Q || !Q.bend || !CL) return null; const b0 = img.pose[Q.bend.base]; if (!b0 || !b0.width) return null;
    const mk = root.CLIMB_MKCANVAS || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c });
    const c0 = mk(b0.width, b0.height), x0 = c0.getContext('2d'); x0.drawImage(b0, 0, 0);
    const d = x0.getImageData(0, 0, b0.width, b0.height), o = CL.bendImage(d.data, b0.width, b0.height, k);
    const c1 = mk(b0.width, b0.height), x1 = c1.getContext('2d'), d1 = x1.createImageData(b0.width, b0.height); d1.data.set(o); x1.putImageData(d1, 0, 0);
    img.pose[k] = c1; return c1;
  }
  function draw(ctx, S, img, t) {
    // S: {st, wall, cand, tween:{from:[x,y], to:[x,y], a:0..1}, cam:[x,y]}
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(Z, 0, 0, Z, 0, 0);   // 도트 경계가 늘 짝수 픽셀에 오게 (화면에서 도트 크기가 고르게)
    const cx = ev(Math.round(S.cam[0])), cy = ev(Math.round(S.cam[1]));
    const sx = x => ev(Math.round(x - cx + W / 2 / Z)), sy = y => ev(Math.round(y - cy + H * 0.6 / Z));
    // 벽
    const wall = img.wall, tw = wall.width;
    const ox = ((sx(0) % tw) + tw) % tw - tw, oy = ((sy(0) % tw) + tw) % tw - tw;
    for (let y = oy; y < H / Z; y += tw) for (let x = ox; x < W / Z; x += tw) ctx.drawImage(wall, x, y);
    // 홀드 (자리로 모양·색이 정해진다)
    for (const h of S.wall) {
      const hx = sx(h[0]), hy = sy(h[1]); if (hx < -40 || hx > W / Z + 40 || hy < -40 || hy > H / Z + 40) continue;   // 화면 밖 홀드는 안 그린다
      const hi = img.holds[holdIndex(h, img.holds.length)];
      const isHand = h.hand; const dy = 4;
      const ht = img.holdTop && img.holdTop[holdIndex(h, img.holds.length)];   // 홀드 윗면 가운데를 홀드 자리에 맞춘다 (손발이 윗면에 닿게)
      ctx.drawImage(hi, sx(h[0]) - 15, sy(h[1]) - 15 + dy);   // 처음 고해상도 샘플처럼 홀드 가운데에 손발이 닿게 (사용자: 그때 홀드가 좋았다)
    }
    // 고를 수 있는 홀드: 은색 테두리가 깜빡인다 (2픽셀 도트)
    const blink = (Math.floor(t / 260) % 2) === 0;
    // 12-30 (폰 영상: 표시가 크고 겹쳐 캐릭터를 덮음): 고를 수 있는 홀드는 그 홀드 테두리만 반짝이고, 왼쪽 위에 작은 손·발 아이콘.
    // 사람보다 먼저 그려 몸을 덮지 않는다. 화살(◀ ▶ ▲)은 그 홀드로 가면 가까워지는 쪽, 홀드 바로 옆에 작게
    for (const c of S.cand) for (const m of c.moved) {
      const h = c.holds[m], idx = holdIndex(h, img.holds.length), ol = holdOutline(img.holds[idx], idx); if (!ol) continue;
      const x0 = sx(h[0]) - 15, y0 = sy(h[1]) - 11; ctx.fillStyle = blink ? '#f5e7d3' : '#cfbfb4';
      for (let i = 0; i < ol.p.length; i += 2) ctx.fillRect(x0 + ol.p[i], y0 + ol.p[i + 1], 1, 1);
      const ic = (m === 0 || m === 2) ? ICON_HAND : ICON_FOOT, mir = (m === 1 || m === 2), ix = x0 + ol.x0 - ic[0].length - 1, iy = y0 + ol.y0 - ic.length + 2;
      for (let j = 0; j < ic.length; j++) for (let i = 0; i < ic[j].length; i++) { const ch = ic[j][mir ? ic[j].length - 1 - i : i]; if (ch === '.') continue; ctx.fillStyle = ch === 'o' ? '#1d1a22' : (blink ? '#f5e7d3' : '#cfbfb4'); ctx.fillRect(ix + i, iy + j, 1, 1) }
      if (c.go) { ctx.fillStyle = blink ? '#f5e7d3' : '#cfbfb4'; const cy = y0 + ((ol.y0 + ol.y1) >> 1), cx = x0 + ((ol.x0 + ol.x1) >> 1);
        const tri = (px, py, k) => { for (let j = 0; j < 4; j++) for (let i = -j; i <= j; i++) { if (k === 0) ctx.fillRect(px + j, py + i, 1, 1); else if (k === 1) ctx.fillRect(px - j, py + i, 1, 1); else ctx.fillRect(px + i, py + j, 1, 1) } };
        if (c.go[0]) tri(x0 + ol.x0 - 6, cy, 0); if (c.go[1]) tri(x0 + ol.x1 + 6, cy, 1); if (c.go[2]) tri(cx, y0 + ol.y0 - 6, 2); }
    }
    // 찍은 홀드(가는 중): 금색 테두리
    if (S.target) {
      const h = S.target, x = sx(h[0]), y = sy(h[1]) + 4; ctx.fillStyle = (Math.floor(t / 200) % 2) ? '#f2c14e' : '#c99a2e';
      for (let a = 0; a < 24; a++) { const th = a / 24 * Math.PI * 2; ctx.fillRect(ev(Math.round(x + Math.cos(th) * 18)), ev(Math.round(y + Math.sin(th) * 14)), 2, 2) }
    }
    // 안 닿는 홀드를 눌렀을 때: 빨간 테두리가 잠깐 깜빡인다
    if (S.deny && t - S.deny.t0 < 500 && (Math.floor((t - S.deny.t0) / 125) % 2) === 0) {
      const h = S.deny.h, x = sx(h[0]), y = sy(h[1]) + 4; ctx.fillStyle = '#d0463c';
      for (let a = 0; a < 20; a++) { const th = a / 20 * Math.PI * 2; ctx.fillRect(ev(Math.round(x + Math.cos(th) * 16)), ev(Math.round(y + Math.sin(th) * 12)), 2, 2) }
    }
    // 사람
    const tw2 = S.tween; let off = S.st.off;
    if (tw2 && tw2.a < 1) { const e = tw2.a * tw2.a * (3 - 2 * tw2.a); off = [tw2.from[0] + (tw2.to[0] - tw2.from[0]) * e, tw2.from[1] + (tw2.to[1] - tw2.from[1]) * e] }
    const sp = poseImg(img, S.st.pose);
    // 신발: 그림에 굽지 않고, 딛은 홀드 윗면에 앞꿈치 밑창을 딱 맞춰 그린다(뜨지도 파고들지도 않게). 발목이 조금 떠 있으면 발목을 이어 그린다
    const CD = typeof CLIMB_DATA !== 'undefined' ? CLIMB_DATA : root.CLIMB_DATA; const P = CD && CD.poses[S.st.pose];
    const EO = root.CLIMB_EDITOFF ? root.CLIMB_EDITOFF(S.st.pose) : null;
    // 12-28 ('엉덩이 짤린다'): 무릎을 몸 앞으로 접은 L·R 자세의 발(발목 잇기 없음)은 몸 그림 뒤에 그린다. 원본처럼 무릎 밑으로 보이는 만큼만 보이고 엉덩이를 덮지 않는다
    // 벽에 붙은 발은 보는 쪽에서 몸 뒤에 있다: 신발·발목은 모두 몸 그림보다 먼저 그려, 높이 올린 발이 엉덩이·초크백을 덮지 않게 한다
    const ORDER = (P && P.shoes) ? [...[1, 3].filter(m => P.shoes[m]), 'body'] : ['body'];
    for (const m of ORDER) {
      if (m === 'body') { ctx.drawImage(sp, sx(off[0]), sy(off[1])); continue }
      const sh = P.shoes[m], tp = P.tips[m]; if (!sh || !tp) continue;
      const h = S.st.holds[m]; let dx = 0, dy = 0; const eo = EO && EO[m];
      if (eo) { dx = Math.round(eo.dx); dy = Math.round(eo.dy) }   // 어드민에서 다리를 고쳤으면 고친 발목 자리에 그대로 그린다
      else if (h) {   // 신발 밑창은 그려진 홀드의 윗면에 맞춘다
        const ht = img.holdTop && img.holdTop[holdIndex(h, img.holds.length)], top = ht ? ht[1] - 11 : 0;
        const so = S.snapOff || S.st.off;   // 신발을 홀드에 맞출 때는 도착한 몸 자리 기준 (움직이는 중에도 발목이 늘어나지 않게, 12-28)
        dx = Math.round(h[0] - (tp[0] + so[0])); dy = Math.round(h[1] + top - (tp[1] - ((CD && CD.footLift) || 0) + so[1])); if (Math.abs(dx) > 12 || Math.abs(dy) > 12) { dx = 0; dy = 0 }
      }
      // 확정된 발 3가지 (12-27): 'tip' 높이 올린 다리=뒤꿈치 든 신발, 'smear' 옆으로 벌린 다리=뒤꿈치 낮춘 신발, 'out' 안쪽으로 돌린 다리=뒤집어 바깥 모서리. 발목 구멍과 밑창 맨 아래 줄은 기본 신발 자리 그대로
      const V = sh[3], SB = V === 'tip' ? SHOE_TIP : V === 'smear' ? SHOE_SMEAR : SHOE, lf = V === 'out' ? !sh[2] : sh[2];
      const vdx = V === 'tip' ? (sh[2] ? -1 : 1) : V === 'out' ? (sh[2] ? 4 : -4) : 0, vdy = (V === 'tip' || V === 'smear') ? -1 : 0;
      // 신발이 다리에서 떨어지지 않게 (12-27), 발목이 흐느적거리지 않게 (12-28): 옆으로는 4칸까지만 옮긴다. 신발을 홀드 안으로 밀어 넣지 않는다
      const lc = P.legcut && P.legcut[m];
      const dxRaw = dx; if (!eo) dx = Math.max(-8, Math.min(8, dx));   // 발목을 이어 그리는 발은 아래 '줄 수만큼만 옆으로' 규칙이 따로 막는다 (12-28)
      const dx0 = dxRaw, dy0 = dy;
      if (!eo && !lc && h) { dx = Math.max(-4, Math.min(4, dx)); dy = Math.max(-1, Math.min(3, dy)) }   // 12-28: 무릎 밑에 숨긴 발(L·R 자세, 발목 잇기 없음)은 무릎에서 떨어지지 않게 조금만 옮긴다
      if (!eo && lc) {   // 12-28: 자세가 바뀌는 사이 프레임에서 신발이 정강이 위로 올라가거나(겹침) 발목이 길게 늘어나지 않게, 발목은 3~9줄 안에서만. 멈춘 자세는 홀드 고를 때 이미 이 안이라 밑창이 그대로 붙는다
        const nb = sh[1] + 2 + vdy - lc[0]; dy = Math.max(Math.min(-1, 3 - nb), Math.min((V ? Math.max(3, 9 - nb) : Math.max(Math.min(-1, 3 - nb), 9 - nb)), dy));
        // 발목이 짧을 때 신발을 옆으로 많이 옮기면 정강이 끝과 모서리만 닿아 떨어져 보인다: 줄 수만큼만 옆으로 (12-28)
        // 발목은 정강이가 내려오던 방향 그대로 곧게 (12-28 '발목 꺾였다고'): 신발 입구 가운데를 그 줄에서 2칸 안으로만
        const n_ = nb + dy, c0_ = lc[1] + (lc[2].length - 1) / 2 + 0.5, a0 = sh[0] + (sh[2] ? 8.5 : 4.5) + 0.5, ex = V ? c0_ : c0_ + (lc[3] || 0) * n_, lim = V ? Math.max(1, n_ - 1) + Math.max(0, (lc[2].length - 6) / 2) : 2;   // 확정된 발 3가지(V)는 확정 때 모양 그대로
        if (Math.abs(a0 + dx - ex) > lim) dx = Math.round(Math.max(ex - lim, Math.min(ex + lim, a0 + dx)) - a0);
      }
      // 12-28 ('발이 떠 보여'): 위아래는 홀드 가운데 윗면이 아니라, 신발 밑창 바로 아래 칸들의 실제 홀드 윗면에 맞춘다 (둥근 홀드 모서리에 발끝만 걸쳐 떠 보이던 것)
      if (!eo && h && CD && CD.holdProf && CD.shoeSole) {
        const so = S.snapOff || S.st.off, prof = CD.holdProf[holdIndex(h, img.holds.length)], sole = CD.shoeSole[V === 'tip' ? 'TIP' : V === 'smear' ? 'SMEAR' : 'SHOE'];
        if (prof && sole) {
          const xs = sx(so[0]) + sh[0] + dx + vdx, hx = sx(h[0]) - 15, hy = sy(h[1]) - 11, tops = [];
          for (const c0 of sole.cols) { const c = lf ? c0 : sole.w - 1 - c0, ix = xs + c - hx; if (ix >= 0 && ix < prof.length && prof[ix] != null) tops.push(hy + prof[ix]) }
          // 홀드 꼭대기의 좁은 돌기(1~2칸)에 얹혀 뜨지 않게: 밑창 아래 K칸 이상이 받치는 높이에 놓는다 (K: 보통 신발 4, 발끝 신발 3)
          tops.sort((a, b) => a - b); const K = Math.min(tops.length, Math.min(4, Math.max(3, sole.cols.length - 1))), top = K ? tops[K - 1] : 1e9, cover = tops.length;
          if (cover >= 2) {
            dy = top - 1 - (sy(so[1]) + sh[1] + vdy + sole.h - 1);
            if (!lc) dy = Math.max(-1, Math.min(3, dy));
            else { const nb = sh[1] + 2 + vdy - lc[0]; dy = Math.max(Math.min(-1, 3 - nb), Math.min((V ? Math.max(3, 9 - nb) : Math.max(Math.min(-1, 3 - nb), 9 - nb)), dy)) }
          }
        }
      }
      const X = sx(off[0]), Y = sy(off[1]);
      const rows = lf ? SB : SB.map(r => r.split('').reverse().join('')), x0 = X + sh[0] + dx + vdx, y0 = Y + sh[1] + dy + vdy;
      if (root.CLIMB_DBG && !lc) root.CLIMB_DBG.push({ m, nolc: 1, dx0, dy0, dx, dy, held: !!h, pose: S.st.pose, x: x0 * Z, y: y0 * Z, sw: rows[0].length * Z, shh: rows.length * Z });
      if (eo && eo.a) { shoeRot(ctx, rows, x0, y0, sh[2] ? 9 : 4, 1, eo.a); continue }
      if (lc) {   // 발목: 원본 정강이 끝(끊은 줄) 색 그대로, 굵기는 신발 입구(6도트)까지만 줄이고, 신발 바로 위 두 줄은 곧게 세운다
        const yc = lc[0], cols = lc[2], w0 = cols.length, c0 = lc[1] + (w0 - 1) / 2 + 0.5;
        const ac = sh[0] + dx + (sh[2] ? 8.5 : 4.5) + 0.5, ar = sh[1] + 1 + dy + vdy, n = ar + 1 - yc;
        const inner = cols.length > 2 ? cols.slice(1, -1) : cols, edge = '#9d4a42';
        if (root.CLIMB_DBG) root.CLIMB_DBG.push({ m, n: ar + 1 - yc, dx, dy, held: !!h, pose: S.st.pose, x: x0 * Z, y: y0 * Z, sw: rows[0].length * Z, shh: rows.length * Z });
        for (let y = yc + 1; y <= ar + 1; y++) {
          const k = y - yc, tt = n <= 2 ? 1 : Math.min(1, k / (n - 2));
          const w = Math.max(6, Math.round(w0 + (6 - w0) * tt)), c = c0 + (ac - c0) * tt, l = Math.round(c - w / 2);
          for (let i = 0; i < w; i++) { ctx.fillStyle = (i === 0 || i === w - 1) ? edge : inner[Math.round((i - 1) * (inner.length - 1) / Math.max(1, w - 3))]; ctx.fillRect(X + l + i, Y + y, 1, 1) }
        }
      }
      for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const ch = rows[j][i]; if (ch === '.') continue; ctx.fillStyle = SHOE_C[ch]; ctx.fillRect(x0 + i, y0 + j, 1, 1) }
    }
    // 손: 새 손 (사용자 12-27 확정). 뻗는 동안 1번 쫙 편 손, 홀드를 잡으면 바로 6번 엄지까지 감싼 손 (사용자: '1번 그립 감싸기 전, 6번은 감싼 후')
    if (P && P.hands && CD && CD.handImg) for (const m of [0, 2]) {
      const hd = P.hands[m]; if (!hd) continue;
      const he = EO && EO[m], hx = sx(off[0]) + (he ? Math.round(he.dx) : 0), hy = sy(off[1]) + (he ? Math.round(he.dy) : 0);
      const gt = S.grab && S.grab[m], el = gt == null ? 1e9 : t - gt;
      const f = el < 0 ? 0 : 5;
      const fr = CD.handImg[(hd[2] ? 'L' : 'R') + hd[3]]; if (!fr) continue;
      const im = handIm(fr[f]); if (im) ctx.drawImage(im, hx + hd[0], hy + hd[1]);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  // 발목에서 돌린 신발 (어드민): 새 자리 픽셀마다 원래 신발 그림 어디서 왔는지 찾아 칠한다
  function shoeRot(ctx, rows, x0, y0, ax, ay, deg) {
    const a = -deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), hh = rows.length, ww = rows[0].length;
    for (let y = -6; y < hh + 6; y++) for (let x = -6; x < ww + 6; x++) {
      const u = x - ax, v = y - ay, sxx = Math.round(ax + u * c - v * s), syy = Math.round(ay + u * s + v * c);
      if (syy < 0 || syy >= hh || sxx < 0 || sxx >= ww) continue; const ch = rows[syy][sxx]; if (ch === '.') continue;
      ctx.fillStyle = SHOE_C[ch]; ctx.fillRect(x0 + x, y0 + y, 1, 1);
    }
  }
  // 손 그림 캐시
  const HIM = {};
  function handIm(u) {
    if (typeof Image === 'undefined') return null; let im = HIM[u]; if (!im) { im = HIM[u] = new Image(); im.src = u }
    return im.complete !== false && im.width ? im : null;
  }
  // (옛 손) 편 손가락 끝마디 그림 — 지금은 쓰지 않음
  const OPEN = {};
  function drawOpen(ctx, op, ox, oy, part) {
    if (typeof Image === 'undefined') return; let im = OPEN[op[2]]; if (!im) { im = OPEN[op[2]] = new Image(); im.src = op[2] }
    if (!im.complete || !im.width) return; const w = im.width, h = im.height, hh = Math.max(1, Math.round(h * part)), sy0 = h - hh;
    if (op[3]) { ctx.save(); ctx.translate(ox + op[0] + w, 0); ctx.scale(-1, 1); ctx.drawImage(im, 0, sy0, w, hh, 0, oy + op[1] + sy0, w, hh); ctx.restore() }
    else ctx.drawImage(im, 0, sy0, w, hh, ox + op[0], oy + op[1] + sy0, w, hh);
  }
  const GRIP_OF = ['half', 'half', 'pinch', 'claw', 'pocket'];   // 홀드 그림 8개씩: 0~15 둥근·납작, 16~23 세로, 24~31 얇은 모서리, 32~39 구멍
  const HC = { o: '#9d4a42', s: '#cc7864', k: '#ec9f75', K: '#f7b885', H: '#facd96', W: '#f8dab4' };
  function px(ctx, c, x, y) { ctx.fillStyle = HC[c]; ctx.fillRect(x, y, 1, 1) }
  // 접힌 손가락들: 손가락마다 둥근 마디 윤곽, 밝은 마디, 손가락 사이 어두운 줄. kind 로 끝마디 모양만 바꾼다
  function caps(ctx, x0, x1, y, kind, fold) {
    const w = x1 - x0 + 1, n = Math.max(1, Math.min(4, Math.floor((w + 1) / 3))), fw = Math.max(1, Math.floor((w - (n - 1)) / n));
    let x = x0 + Math.floor((w - (n * fw + n - 1)) / 2);
    for (let f = 0; f < n; f++) {
      const yy = y + (fold && fold(f, n) || 0);
      for (let i = 0; i < fw; i++) { px(ctx, 'o', x + i, yy); px(ctx, 'W', x + i, yy + 1); px(ctx, i === 0 ? 'W' : 'H', x + i, yy + 2) }
      if (kind === 'claw') { px(ctx, 's', x + fw - 1, yy + 3); px(ctx, 'o', x + fw - 1, yy + 4) }   // 끝마디를 갈고리처럼 아래로 굽힌 끝
      if (f < n - 1) { px(ctx, 'o', x + fw, yy + 1); px(ctx, 's', x + fw, yy + 2) }
      x += fw + 1;
    }
  }
  function drawGrip(ctx, g, hd, ox, oy) {
    if (g === 'open') return;   // 그립 없음(원본 그대로 끝마디만 접힌 채)
    const fy = hd[0], runs = hd[1], left = hd[2];
    // 엄지 쪽(몸 안쪽)부터 차례: 오른손은 왼쪽부터, 왼손은 오른쪽부터
    const ord = left ? runs.slice().reverse() : runs.slice(), n = ord.length;
    // 손가락이 붙은 덩어리를 한데 모아 손가락 4개로 나눈다
    const x0 = Math.min(...ord.map(r => r[0])), x1 = Math.max(...ord.map(r => r[1]));
    const fold = g === 'pocket' ? (f, n) => (f === 0 || f === n - 1) ? 2 : 0      // 포켓: 가운데 두 손가락만 걸고 바깥은 접어 넣는다
      : g === 'pinch' ? (f, n) => (left ? f : n - 1 - f) * 1 : null;             // 핀치: 손가락을 비스듬히 모아 옆에서 감싼다
    caps(ctx, ox + x0, ox + x1, oy + fy, g, fold);
  }
  const api = { draw, W, H, PEL, ev, Z };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB_DRAW = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
