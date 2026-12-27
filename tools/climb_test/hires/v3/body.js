// 등산왕 고해상도 몸 그리기 (1픽셀 = 1도트, 팔레트 색만, 반투명 없음).
// 몸통·머리·반바지는 원본 그림, 팔다리는 어깨·엉덩이에서 이어지게 그때그때 그린다.
// 손은 홀드 윗면을 감싸 쥐고, 신발은 앞꿈치 밑창이 홀드 윗면에 딱 올라선다 (닿는 자리가 그대로 홀드 자리).
(function (root) {
  const SK = { out: [157, 74, 66], shade: [204, 120, 100], mid: [236, 159, 117], base: [247, 184, 133], hi: [250, 205, 150], hi2: [248, 218, 180] };
  const ARM = { L1: 23, L2: 21, w: [10, 8, 8, 6] };      // 위팔·아래팔 길이, 굵기(어깨·팔꿈치·팔꿈치·손목)
  const LEG = { L1: 28, L2: 27, w: [15, 11, 11, 7] };    // 넓적다리·정강이
  // 손: 홀드를 쥔 손등 (손가락 끝 4개가 홀드 윗면 위에 걸리고, 그 아래 손등·손목). 'T'는 엄지(몸 안쪽).
  const HAND = [
    ".o.o.o.o..",
    "oWoWoWoWo.",
    "oHWHWHWHWo",
    "oKHKHKHKKo",
    "TKKKKKKKko",
    "TTKKKKKkko",
    ".oKKKKKko.",
    "..oKKKko..",
  ];
  const HAND_GRIP = 2;        // 이 줄이 홀드 윗면에 닿는다
  const HAND_WRIST = [4.5, 7]; // 손목 (열, 줄)
  // 신발 (왼발: 발끝이 왼쪽). 밑창(짙은 줄) 아래가 홀드 윗면.
  const SHOE = [
    "..........ooooo..",
    ".........oKKKKo..",
    "........oRRRRRDo.",
    "......ooRRLRRRDDo",
    "....ooRRLRRRRrDDo",
    "..ooRRRRRRRrrrDDo",
    ".oRRRRRRRRrrrrDDo",
    "oMMMMMMMMDDDDDDDo",
    "oSSSSSSSSSSSSSSSo",
    ".ooooooooooooooo.",
  ];
  const SHOE_TOE = [5, 9];    // 앞꿈치 밑창 맨 아래 줄 (열, 줄): 이 줄이 홀드 윗면과 겹친다 (뜨는 틈 0)
  const SHOE_ANK = [12.5, 1]; // 발목
  const C = { o: [42, 41, 42], O: [157, 74, 66], W: [248, 218, 180], H: [250, 205, 150], K: [247, 184, 133], k: [236, 159, 117], T: [236, 159, 117],
              R: [207, 81, 63], L: [226, 125, 84], r: [147, 52, 30], D: [64, 62, 66], M: [78, 80, 77], S: [38, 31, 55] };
  const HC = { o: [157, 74, 66] };   // 손 테두리는 살 테두리 색
  function put(buf, W, H, x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255 }
  // 팔다리 한 마디: A→B, 굵기 wa→wb, 가운데가 조금 불룩(근육). 빛은 왼쪽 위.
  function seg(buf, W, H, A, B, wa, wb, bulge) {
    const vx = B[0] - A[0], vy = B[1] - A[1], L = Math.hypot(vx, vy) || 1, ux = vx / L, uy = vy / L, nx = -uy, ny = ux;
    const lit = (nx * -1 + ny * -0.5) > 0 ? 1 : -1;   // 노멀이 빛 쪽이면 +
    const r = Math.max(wa, wb) / 2 + bulge + 2;
    const x0 = Math.floor(Math.min(A[0], B[0]) - r), x1 = Math.ceil(Math.max(A[0], B[0]) + r), y0 = Math.floor(Math.min(A[1], B[1]) - r), y1 = Math.ceil(Math.max(A[1], B[1]) + r);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5 - A[0], py = y + 0.5 - A[1]; let t = (px * ux + py * uy) / L; const tt = Math.min(1, Math.max(0, t));
      const half = (wa + (wb - wa) * tt) / 2 + bulge * Math.sin(Math.PI * tt);
      let s = px * nx + py * ny;
      if (t < 0 || t > 1) { const cx = A[0] + ux * L * tt, cy = A[1] + uy * L * tt; if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > half) continue }
      else if (Math.abs(s) > half) continue;
      const k = Math.max(-1, Math.min(1, s / half)) * lit;   // +1 빛 쪽 가장자리, -1 그늘 쪽 가장자리
      const edge = Math.abs(s) > half - 1 && (t >= 0 && t <= 1);
      const c = edge && k < 0.3 ? SK.out : k < -0.45 ? SK.shade : k < 0.05 ? SK.mid : k < 0.55 ? SK.base : SK.hi;
      put(buf, W, H, x, y, c);
    }
  }
  function joint(buf, W, H, P, r) {
    for (let y = Math.floor(P[1] - r); y <= P[1] + r; y++) for (let x = Math.floor(P[0] - r); x <= P[0] + r; x++) {
      const dx = x + 0.5 - P[0], dy = y + 0.5 - P[1], d = Math.hypot(dx, dy); if (d > r) continue;
      const k = (dx * -1 + dy * -0.5) / (1.118 * r);
      put(buf, W, H, x, y, d > r - 1 && k < 0.3 ? SK.out : k > 0.35 ? SK.base : k > -0.3 ? SK.mid : SK.shade);
    }
  }
  function stamp(buf, W, H, rows, ox, oy, flip, pal) {
    const w = rows[0].length;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][flip ? w - 1 - i : i]; if (ch === '.') continue;
      put(buf, W, H, ox + i, oy + j, (pal && pal[ch]) || C[ch]);
    }
  }
  // 두 마디 팔다리의 관절 자리: root→end, 길이 L1·L2, 굽는 쪽 out(바깥 방향 x 부호)
  function ik(root, end, L1, L2, out, down) {
    let dx = end[0] - root[0], dy = end[1] - root[1], d = Math.hypot(dx, dy);
    const dmax = L1 + L2 - 0.5; if (d > dmax) { dx *= dmax / d; dy *= dmax / d; d = dmax }
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const mx = root[0] + dx * a / d, my = root[1] + dy * a / d, nx = -dy / d, ny = dx / d;
    const c1 = [mx + nx * h, my + ny * h], c2 = [mx - nx * h, my - ny * h];
    const sc = p => (p[0] - root[0]) * out + (down ? (p[1] - root[1]) * 0.6 : 0);
    return sc(c1) >= sc(c2) ? c1 : c2;
  }
  // 손목·발목 자리: 닿는 자리에서 그림 틀만큼
  const handWrist = (g, left) => [g[0] + (left ? -1 : 1) * 0, g[1] + (HAND_WRIST[1] - HAND_GRIP)];
  const footAnk = (g, left) => [g[0] + (left ? 1 : -1) * (SHOE_ANK[0] - SHOE_TOE[0]), g[1] - (SHOE_TOE[1] - SHOE_ANK[1])];
  // st: { torso: [x, y] (몸통 그림 왼쪽 위, 월드), c: [왼손, 오른발, 오른손, 왼발] (홀드 자리, 월드; 발이 null이면 들고 있음) }
  // 몸통 그림의 어깨·엉덩이 자리
  function roots(T, tl) { const p = T.pts; return { sL: [tl[0] + p.shoulderL[0], tl[1] + p.shoulderL[1]], sR: [tl[0] + p.shoulderR[0], tl[1] + p.shoulderR[1]], hL: [tl[0] + p.hipL[0], tl[1] + p.hipL[1]], hR: [tl[0] + p.hipR[0], tl[1] + p.hipR[1]] } }
  function reachOk(T, tl, c) {
    const r = roots(T, tl), lim = [[r.sL, ARM, handWrist(c[0] || [0, 0], true)], [r.hR, LEG, footAnk(c[1] || [0, 0], false)], [r.sR, ARM, handWrist(c[2] || [0, 0], false)], [r.hL, LEG, footAnk(c[3] || [0, 0], true)]];
    for (let m = 0; m < 4; m++) { if (!c[m]) continue; const [R, S, E] = lim[m]; const d = Math.hypot(E[0] - R[0], E[1] - R[1]); if (d > S.L1 + S.L2 - 1 || d < (S === ARM ? 12 : 18)) return false }
    // 손은 어깨보다 너무 아래로, 발은 엉덩이보다 위로 너무 가지 않는다
    if (c[0] && c[0][1] > r.sL[1] + 28) return false; if (c[2] && c[2][1] > r.sR[1] + 28) return false;
    if (c[1] && c[1][1] < r.hR[1] - 18) return false; if (c[3] && c[3][1] < r.hL[1] - 18) return false;
    return true;
  }
  // 몸 자리 고르기: 손발이 모두 닿는 몸통 자리 중, 팔다리가 편한(덜 펴진) 곳
  function placeBody(T, c, prev) {
    let best = null, bs = 1e9; const cx = (prev ? prev[0] : (c.filter(Boolean).reduce((s, p) => s + p[0], 0) / c.filter(Boolean).length) - T.pts.pelvis[0]);
    const cy = prev ? prev[1] : ((c[0] ? c[0][1] : 0) + (c[2] ? c[2][1] : 0)) / 2 + 10 - T.pts.shoulderL[1];
    for (let dy = -40; dy <= 40; dy += 1) for (let dx = -30; dx <= 30; dx += 1) {
      const tl = [Math.round(cx + dx), Math.round(cy + dy)]; if (!reachOk(T, tl, c)) continue;
      const r = roots(T, tl); let s = 0;
      const ext = (R, E, S) => Math.hypot(E[0] - R[0], E[1] - R[1]) / (S.L1 + S.L2);
      if (c[0]) s += (ext(r.sL, handWrist(c[0], true), ARM) - 0.85) ** 2; if (c[2]) s += (ext(r.sR, handWrist(c[2], false), ARM) - 0.85) ** 2;
      if (c[1]) s += (ext(r.hR, footAnk(c[1], false), LEG) - 0.75) ** 2; if (c[3]) s += (ext(r.hL, footAnk(c[3], true), LEG) - 0.75) ** 2;
      const fx = (c[1] && c[3]) ? (c[1][0] + c[3][0]) / 2 : null; if (fx !== null) s += 0.0004 * ((tl[0] + T.pts.pelvis[0]) - fx) ** 2;   // 몸은 두 발 사이 위
      if (prev) s += 0.0006 * ((tl[0] - prev[0]) ** 2 + (tl[1] - prev[1]) ** 2);
      if (s < bs) { bs = s; best = tl }
    }
    return best;
  }
  // 그리기: 월드 좌표 그대로 그릴 버퍼(W×H, 왼쪽 위 ox,oy)
  function render(T, torsoBuf, st, ox, oy, W, H) {
    const buf = new Uint8ClampedArray(W * H * 4); const tl = [st.torso[0] - ox, st.torso[1] - oy]; const r = roots(T, tl);
    const c = st.c.map(p => p ? [p[0] - ox, p[1] - oy] : null);
    // 다리 (몸통 아래에 깔린다)
    for (const [m, R, left] of [[3, r.hL, true], [1, r.hR, false]]) {
      let ank = c[m] ? footAnk(c[m], left) : [R[0] + (left ? -14 : 14), R[1] + 40];
      const K = ik(R, ank, LEG.L1, LEG.L2, left ? -1 : 1, false);
      seg(buf, W, H, R, K, LEG.w[0], LEG.w[1], 1.2); joint(buf, W, H, K, LEG.w[1] / 2); seg(buf, W, H, K, ank, LEG.w[2], LEG.w[3], 1.0);
      const toe = c[m] || [ank[0] + (left ? -1 : 1) * (SHOE_ANK[0] - SHOE_TOE[0]), ank[1] + (SHOE_TOE[1] - SHOE_ANK[1])];
      const w = SHOE[0].length, sx = left ? toe[0] - SHOE_TOE[0] - 0.5 : toe[0] - (w - 1 - SHOE_TOE[0]) - 0.5;
      stamp(buf, W, H, SHOE, Math.round(sx), Math.round(toe[1] - SHOE_TOE[1]), !left);
    }
    // 몸통·머리·반바지
    const tw = T.size[0], th = T.size[1];
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = (y * tw + x) * 4; if (!torsoBuf[i + 3]) continue; put(buf, W, H, tl[0] + x, tl[1] + y, [torsoBuf[i], torsoBuf[i + 1], torsoBuf[i + 2]]) }
    // 팔 (몸통 위, 어깨에서 이어진다)
    for (const [m, R, left] of [[0, r.sL, true], [2, r.sR, false]]) {
      const g = c[m] || [R[0] + (left ? -10 : 10), R[1] - 40]; const wr = handWrist(g, left);
      const E = ik(R, wr, ARM.L1, ARM.L2, left ? -1 : 1, true);
      seg(buf, W, H, R, E, ARM.w[0], ARM.w[1], 1.0); joint(buf, W, H, E, ARM.w[1] / 2); seg(buf, W, H, E, wr, ARM.w[2], ARM.w[3], 0.6);
      const hw = HAND[0].length; stamp(buf, W, H, HAND, Math.round(g[0] - hw / 2), Math.round(g[1] - HAND_GRIP), !left, HC);
    }
    return buf;
  }
  const api = { render, placeBody, reachOk, roots, ARM, LEG, handWrist, footAnk };
  if (typeof module !== 'undefined') module.exports = api; else root.BODY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
