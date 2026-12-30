// 등산왕 새 오르기 방식 (시험판): 홀드는 벽에 고정, 사람이 자세를 바꿔 손발을 홀드에 댄다.
// 한 번 누르면 손이나 발 하나만 움직이고, 나머지는 잡고 있는 홀드에 그대로 닿아야 한다.
// 사지 순서: 0 왼손, 1 오른발, 2 오른손, 3 왼발. 좌표는 게임 픽셀(2픽셀 = 1도트).
(function (root) {
  const D = (typeof CLIMB_DATA !== 'undefined') ? CLIMB_DATA : root.CLIMB_DATA;
  const TRAV0 = (typeof window !== 'undefined' && window.CLIMB_TRAVERSE) || (typeof process !== 'undefined' && process.env && process.env.TRAVERSE);
  const P = D.poses, NEXT = D.next, KEYS = Object.keys(P).filter(k => (!P[k].broken || (typeof process !== "undefined" && process.env && process.env.KEEPBROKEN)) && (TRAV0 || !P[k].mirror));   // 12-29: 기본 자세 좌우 반전(mirror)은 옆이동 시험 화면에서만   // broken: 원본 조합에서 팔뚝이 빠져 손이 떨어져 보이는 자세 (12-28)
  const HASGEN = KEYS.some(k => P[k].gen);
  const KEYS_NC = KEYS.filter(k => !P[k].combo);
  const KEYS_GEN = (typeof process !== 'undefined' && process.env && process.env.GENALL) ? KEYS : (HASGEN ? KEYS.filter(k => P[k].gen) : KEYS);   // 벽을 까는 길잡이가 쓰는 자세(예전 164가지)
  let GENONLY = false;
  const TOL0 = [5, 8, 5, 8];            // 손은 5px, 발은 8px 안에 닿아 있어야 한다
  const TOLP = (typeof process !== 'undefined' && process.env && process.env.TOLP) ? JSON.parse(process.env.TOLP) : [7, 10, 7, 10];   // 사람이 직접 고를 때: 손 7px·발 10px (홀드 그림 폭 30px 안)
  let TOL = TOL0;
  const SNAP = [5, 7.5, 5, 7.5];       // 가까운 홀드를 같이 쓸 때 허용
  let SNAPF = (typeof process !== 'undefined' && process.env && process.env.SNAPF) ? JSON.parse(process.env.SNAPF) : [9, 11, 9, 11];        // 벽에 깔린 홀드를 딛을 때 허용 (홀드 그림 폭 30px 안)
  const MAXBASE = 6;                   // 기본 오르기는 6번까지 연속, 다른 동작은 바로 이어서 나오지 않는다
  const hyp = (x, y) => Math.hypot(x, y);
  const FAR = (dx, dy) => Math.hypot(dx / 27, dy / 19);
  const FARS = (dx, dy) => Math.hypot(dx / 22, dy / 16);   // 1 이상이면 홀드 그림끼리 닿지 않는다
  const CRB = (typeof process !== "undefined" && process.env && process.env.CRB) ? JSON.parse(process.env.CRB) : [5, 120];
  const isBase = k => /^[NRL]-/.test(k);
  const isMid = k => /h[RL]/.test(k.split('+')[0]);   // 사이 자세 (스테밍·한 발 서기에서 다리 한쪽만 기본 다리)
  const W = (typeof process !== 'undefined' && process.env && process.env.WTS) ? JSON.parse(process.env.WTS) : { rise: 0.4, fresh: 3, varied: 2, rare: 6, hy: 14, up: 30, effort: 6, reuse: 8, stretch: 2, st0: 150 };
  function label(k) { return P[k].label }
  function fit(tb, holds, held) {
    let mx = 0, my = 0;
    for (const i of held) { mx += holds[i][0] - tb[i][0]; my += holds[i][1] - tb[i][1] }
    mx /= held.length; my /= held.length;
    const bx = 2 * Math.round(mx / 2), by = 2 * Math.round(my / 2); let best = null;
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
      const ox = bx + 2 * dx, oy = by + 2 * dy; let e = 0;
      for (const i of held) e = Math.max(e, hyp(tb[i][0] + ox - holds[i][0], tb[i][1] + oy - holds[i][1]) / TOL[i]);
      if (!best || e < best[0]) best = [e, ox, oy];
    }
    return best;
  }
  // 잡은 손발이 모두 닿는 몸 위치(2픽셀 단위)를 어긋남이 작은 순서로 모두
  // 위아래 허용(손발 닿는 자리 − 홀드 윗면): 신발 밑창은 홀드 윗면보다 위로 뜨면 안 되고(0.5도트까지), 아래로는 3도트까지 홀드 위에 얹힌다.
  // 주먹은 손가락 줄이 윗면 위 2도트 ~ 아래 3도트.
  const TYLO = (typeof process !== 'undefined' && process.env && process.env.TYLO) ? JSON.parse(process.env.TYLO) : [-4, -2, -4, -2], TYHI = (typeof process !== 'undefined' && process.env && process.env.TYHI) ? JSON.parse(process.env.TYHI) : [6, 8, 6, 8];
  const TY = [3, 3, 3, 3];
  // 발: 신발 밑창이 그려진 홀드 윗면에 닿는 높이로 판단한다 (12-28: 화면에서 신발을 위아래로 크게 옮기면 발목이 늘어나거나 신발이 정강이를 덮어 깨져 보임)
  const HN = D.holds ? D.holds.length : 0;
  function hIdx(h) { const k = (Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663); return ((k % HN) + HN) % HN }
  const FDY = (typeof process !== 'undefined' && process.env && process.env.FDY) ? JSON.parse(process.env.FDY) : [-4, 6];   // 몸을 맞출 때 발 위아래 허용 (12-28: -1~3 → -4~6. 신발이 실제로 맞는지는 footDrawOk·soleOk가 그림 그대로 본다. 좁으면 길잡이가 깐 홀드를 사람이 못 딛음)
  const vOk = (i, d, h) => {
    if ((i === 1 || i === 3) && h && D.holdTop && HN) { const ht = D.holdTop[hIdx(h)], top = ht ? ht[1] - 11 : 0, dy = top + (D.footLift || 0) - d; return dy >= FDY[0] && dy <= FDY[1] }
    return d >= TYLO[i] && d <= TYHI[i];
  };
  // 12-28 ('검수안했어?'): 멈춘 자세에서 딛은 발마다, 화면에서 신발을 홀드 위에 실제로 놓을 수 있는지 본다 (draw.js 신발 규칙과 같게).
  // 옆으로 4칸 넘게 옮겨야 하거나, 발목이 짧은데 옆으로 많이 옮겨야 하면 신발이 홀드에서 비켜나 떠 보이므로 그 자리로는 안 간다
  // 12-28: 화면(draw.js)과 같은 방법으로 밑창 아래 실제 홀드 윗면에 맞춘 위아래 옮김이 발목이 버티는 범위 안이고, 밑창 아래에 홀드가 2칸 넘게 있어야 한다
  const NOFDO = typeof process !== 'undefined' && process.env && process.env.NOFDO;
  const NOHALF = typeof process !== "undefined" && process.env && process.env.NOHALF;
  const FST = (typeof process !== 'undefined' && process.env && process.env.FDOSTAT) ? {} : null; function fst(r) { if (FST) FST[r] = (FST[r] || 0) + 1; return false }
  function soleOk(Q, i, h, ox, oy) {
    if (!D.holdProf || !D.shoeSole || !HN) return true;
    const sh = Q.shoes[i], tp = Q.tips[i], V = sh[3], lf = V === 'out' ? !sh[2] : sh[2], sole = D.shoeSole[V === 'tip' ? 'TIP' : V === 'smear' ? 'SMEAR' : 'SHOE'], prof = D.holdProf[hIdx(h)];
    if (!sole || !prof) return true;
    const vdx = V === 'tip' ? (sh[2] ? -1 : 1) : V === 'out' ? (sh[2] ? 4 : -4) : 0, vdy = (V === 'tip' || V === 'smear') ? -1 : 0;
    const lc = Q.legcut && Q.legcut[i];
    let dx = Math.round(h[0] - (tp[0] + ox)); dx = Math.max(-8, Math.min(8, dx)); if (!lc) dx = Math.max(-4, Math.min(4, dx));
    const xs = Math.round(ox) + sh[0] + dx + vdx, hx = Math.round(h[0]) - 15, hy = Math.round(h[1]) - 11; let top = 1e9, cover = 0;
    const tops = [];
    for (const c0 of sole.cols) { const c = lf ? c0 : sole.w - 1 - c0, ix = xs + c - hx; if (ix >= 0 && ix < prof.length && prof[ix] != null) { cover++; tops.push(hy + prof[ix]) } }
    tops.sort((a, b) => a - b); const K = Math.min(tops.length, Math.min(4, Math.max(3, sole.cols.length - 1))); top = K ? tops[K - 1] : 1e9;   // draw.js와 같게: K칸이 받치는 높이
    // 밑창이 실제로 닿는 칸(가장 높은 윗면에서 1칸 안)이 4칸 이상 (발끝 신발은 3칸) (홀드 모서리에 발끝만 걸치지 않게)
    if (tops.filter(y => y <= top + 1).length < (typeof process !== "undefined" && process.env && process.env.NEED ? +process.env.NEED : Math.min(4, Math.max(3, sole.cols.length - 1)))) return fst('s-cover');
    // 12-28: 밑창 아래 홀드가 받치는 높이보다 2칸 넘게 솟은 곳이 있으면 신발이 홀드에 박혀 보인다. 밑창 절반 넘게 홀드 위에 있어야 한다 (발끝만 걸치고 나머지가 허공에 뜨지 않게)
    if (!NOHALF && K && tops[0] < top - 2) return fst('s-bump');
    if (!NOHALF && tops.filter(y => y <= top + 1).length < Math.ceil(sole.cols.length / 2)) return fst('s-half');
    const dy = top - 1 - (Math.round(oy) + sh[1] + vdy + sole.h - 1);
    if (!lc) return (dy >= -1 && dy <= 3) || fst('s-dy-nolc');
    const nb = sh[1] + 2 + vdy - lc[0]; return (dy < Math.min(-1, 3 - nb) ? fst('s-dy-lo') : true) && dy >= Math.min(-1, 3 - nb) && (dy <= (V ? Math.max(3, 9 - nb) : Math.max(Math.min(-1, 3 - nb), 9 - nb)) || fst('s-dy-hi'));
  }
  function footDrawOk(kb, h2, ox, oy, only) {
    const Q = P[kb], LC = Q.legcut, SH = Q.shoes; if (!SH) return true;
    for (const i of (only ? [only] : [1, 3])) {
      const h = h2[i], sh = SH[i], tp = Q.tips[i]; if (!h || !sh || !tp) continue;
      if (!soleOk(Q, i, h, ox, oy)) return fst('sole' + (LC && LC[i] ? '' : '-nolc'));
      const dx = Math.round(h[0] - (tp[0] + ox)), lc = LC && LC[i]; if (Math.abs(dx) > (lc ? 8 : 4)) return fst('dx' + (lc ? '' : '-nolc'));
      if (!lc || !D.holdTop || !HN) continue;
      const ht = D.holdTop[hIdx(h)], top = ht ? ht[1] - 11 : 0, dy = Math.round(h[1] + top - (tp[1] - (D.footLift || 0) + oy));
      const V = sh[3], vdy = (V === 'tip' || V === 'smear') ? -1 : 0, nb = sh[1] + 2 + vdy - lc[0];
      const dyc = Math.max(Math.min(-1, 3 - nb), Math.min((V ? Math.max(3, 9 - nb) : Math.max(Math.min(-1, 3 - nb), 9 - nb)), dy)); if (dyc !== dy) return fst('ankleY');
      const n_ = nb + dy, c0 = lc[1] + (lc[2].length - 1) / 2 + 0.5, a0 = sh[0] + (sh[2] ? 8.5 : 4.5) + 0.5, ex = V ? c0 : c0 + (lc[3] || 0) * n_;
      if (Math.abs(a0 + dx - ex) > (V ? Math.max(1, n_ - 1) + Math.max(0, (lc[2].length - 6) / 2) : 2)) return fst('ankleX');   // 발목이 정강이 방향에서 꺾이는 자리로는 안 간다 (12-28)
    }
    return true;
  }
  function fits(tb, holds, held) {
    let mx = 0, my = 0;
    for (const i of held) { mx += holds[i][0] - tb[i][0]; my += holds[i][1] - tb[i][1] }
    mx /= held.length; my /= held.length;
    const bx = Math.round(mx), by = Math.round(my), out = [];   // 1픽셀 = 1도트: 몸을 1도트씩 맞춘다
    for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) {
      const ox = bx + dx, oy = by + dy; let e = 0;
      // 옆으로는 홀드 윗면 위에서 조금 미끄러져도 되고, 위아래는 거의 딱 맞아야 한다 (손발이 뜨거나 파고들지 않게)
      for (const i of held) { const vy = tb[i][1] + oy - holds[i][1]; e = vOk(i, vy, holds[i]) ? Math.max(e, Math.abs(tb[i][0] + ox - holds[i][0]) / TOL[i], Math.abs(vy - 1) / 9) : 2; if (e > 1) break }
      if (e <= 1) out.push([e, ox, oy]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }
  let RELAX = false;   // 길이 막힐 때만 같은 동작 연속 규칙을 잠시 푼다
  let FREE = false;    // 사람이 가고 싶은 홀드를 직접 고르는 모드
  function runOk(prev, kb) {
    if (RELAX || FREE || HIRES) return true;
    const lab = label(kb); let n = 0;
    for (let j = prev.length - 1; j >= 0; j--) { if (label(prev[j]) === lab) n++; else break }
    return n < (lab === 'base' ? MAXBASE : 1);
  }
  const HIRES = true;   // 고해상도 샘플: 기본 자세만 있어 같은 동작 연속 규칙을 쓰지 않는다
  let FIXED = false;   // true: 벽에 미리 깔린 홀드만 딛는다 (새 홀드를 만들지 않음)
  function placeNew(nh, m, oldH, wall, avoid) {
    // 가까운 홀드가 있으면 그 홀드를 같이 쓰고(조금 떨어져 있으면 안 된다), 없으면 새 자리
    let best = null, bd = 1e9;
    for (const q of wall) {
      if (oldH && hyp(q[0] - oldH[0], q[1] - oldH[1]) < 1) continue;
      if (!FIXED && GENONLY && q.x && FAR(nh[0] - q[0], nh[1] - q[1]) < 1 && (hyp(nh[0] - q[0], nh[1] - q[1]) > SNAP[m] || !vOk(m, nh[1] - q[1], q))) continue;   // 12-28: 덤 홀드는 길잡이 길을 막지 않는다 (비켜 준다)
      if (avoid && avoid.some(a => a && hyp(q[0] - a[0], q[1] - a[1]) < 1)) { if (!FIXED && FAR(nh[0] - q[0], nh[1] - q[1]) < 1) return null; continue }   // 방금 떠난 홀드로 되돌아가지 않는다
      if (FIXED) { const ax = Math.abs(nh[0] - q[0]), ay = Math.abs(nh[1] - q[1]), d = ax + 3 * ay; if (ax <= SNAPF[m] && vOk(m, nh[1] - q[1], q) && d < bd) { bd = d; best = q } continue }   // 위아래는 딱 맞게 (뜨거나 파고들지 않게)
      if ((q.s ? FARS(nh[0] - q[0], nh[1] - q[1]) : FAR(nh[0] - q[0], nh[1] - q[1])) < 1) { const d = hyp(nh[0] - q[0], nh[1] - q[1]); if (d < bd) { bd = d; best = q } }   // 12-29: 옆길 홀드는 실제 그림 크기(약 21×15)로 본다 (27×19로 보면 옆길 둘레에 길잡이가 홀드를 하나도 못 깐다)
    }
    if (FIXED) return best ? [best[0], best[1]] : null;
    if (!best) return [nh[0], nh[1]];
    if (bd > SNAP[m] || !vOk(m, nh[1] - best[1], best)) return null;
    return [best[0], best[1]];
  }
  // 한 번에 손이나 발 하나만 움직인다. 나머지 셋은 지금 잡은 홀드에 그대로 닿아 있어야 한다(손 5px, 발 8px).
  // (예전엔 '두 발 다시 딛기'가 있어서 발 하나를 눌렀는데 두 발이 같이 옮겨 갔다. 이제 없다)
  const NUDGE = []; for (let r = 1; r <= 5; r++) for (const ax of [0, -1, 1, -2, 2, -3, 3]) for (const ay of [r, -r]) if (Math.abs(ax) <= r) NUDGE.push([ax, ay]);
  // 12-30 (사용자가 고른 방법: 허벅지는 원본 그대로, 정강이·발목·신발만 무릎을 축으로 홀드 쪽으로 굽힌다): 발목 잇는 다리(legcut 있는 발)만.
  // 무릎 = 끊은 줄 가운데에서 정강이 방향으로 SHIN 위. 무릎 바로 아래 KEEP줄은 그대로, BEND줄에 걸쳐 조금씩 굽는다 (한 점에서 꺾이지 않게)
  const NOBEND = typeof process !== 'undefined' && process.env && process.env.NOBEND;
  const SHIN = 26, KEEP = 2.5, BENDL = 6;
  // 굽힘 [각도(도), 정강이 길이 배율]. 0번은 원본. 각도 작은 것부터 (원본에 가까운 것을 먼저 쓴다)
  const BV = [[0, 1]]; if (!NOBEND) for (const a of [0, 6, -6, 12, -12, 18, -18]) for (const sc of [1, 0.9, 1.1]) if (a || sc !== 1) BV.push([a, sc]);
  const BENDS = BV.map((_, i) => i).slice(1);
  function shinGeo(Q, i) {
    const lc = Q.legcut && Q.legcut[i]; if (!lc) return null;
    const C = [lc[1] + (lc[2].length - 1) / 2 + 0.5, lc[0] + 0.5], s = lc[3] || 0, n = Math.hypot(s, 1), d0 = [s / n, 1 / n];
    return { C, d0, K: [C[0] - SHIN * d0[0], C[1] - SHIN * d0[1]], L: SHIN };
  }
  const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  // 정강이 한 점 (무릎에서 u만큼 내려가고 옆으로 w) 이 굽힌 뒤 어디로 가는지
  function bendMap(g, a, u, w, sc) {
    const d0 = g.d0, K = g.K; sc = sc || 1;
    if (u <= KEEP) return [K[0] + u * d0[0] - w * d0[1], K[1] + u * d0[1] + w * d0[0]];
    u = KEEP + (u - KEEP) * sc;
    const t = Math.min(1, (u - KEEP) / BENDL), ph = a * t, ph2 = t < 1 ? a * t / 2 : a - a * BENDL / (2 * Math.max(u - KEEP, BENDL));
    const mv = rot(d0, ph2), dd = rot(d0, ph), cx = K[0] + KEEP * d0[0] + (u - KEEP) * mv[0], cy = K[1] + KEEP * d0[1] + (u - KEEP) * mv[1];
    return [cx - w * dd[1], cy + w * dd[0]];
  }
  const BENT = {};
  function ensureKey(k) { if (!P[k] && k && k.indexOf('~') > 0) { const [b, c] = k.split('~'), [c1, c3] = c.split(',').map(Number); bent(b, c1, c3) } return P[k] }
  // 굽힌 자세: 기본 자세를 그대로 쓰고 굽힌 발의 끝·신발·끊은 줄만 옮긴다. 그림은 draw.js가 bendImage로 만든다
  function bent(kb, b1, b3) {
    if (!b1 && !b3) return kb;
    const key = kb + '~' + (b1 || 0) + ',' + (b3 || 0); if (P[key]) return key;
    const Q = P[kb], R = Object.assign({}, Q, { tips: Q.tips.slice(), shoes: Q.shoes ? Q.shoes.slice() : Q.shoes, legcut: Q.legcut.slice(), bend: { base: kb, a: [0, b1 || 0, 0, b3 || 0] } });
    for (const [i, b] of [[1, b1], [3, b3]]) {
      if (!b) continue; const g = shinGeo(Q, i); if (!g) return null;
      const a = BV[b][0] * Math.PI / 180, C2 = bendMap(g, a, g.L, 0, BV[b][1]), dx = C2[0] - g.C[0], dy = C2[1] - g.C[1], e = rot(g.d0, a), lc = Q.legcut[i];
      R.legcut[i] = [Math.round(C2[1] - 0.5), Math.round(C2[0] - 0.5 - (lc[2].length - 1) / 2), lc[2], e[0] / e[1]];
      const rx = Math.round(dx), ry = Math.round(dy);
      R.tips[i] = [Q.tips[i][0] + rx, Q.tips[i][1] + ry]; if (Q.shoes[i]) { const sh = Q.shoes[i].slice(); sh[0] += rx; sh[1] += ry; R.shoes[i] = sh }
    }
    P[key] = R; return key;
  }
  // 굽힌 그림: 원본 그림(RGBA 바이트) → 새 바이트. 한 도트 한 색, 원본 색만 쓴다 (번짐 없음)
  function bendImage(src, Wd, Hd, key) {
    const Q = P[key], B = Q.bend, Q0 = P[B.base], out = new Uint8ClampedArray(src);
    const op = (x, y) => (y * Wd + x) * 4, alpha = (a, x, y) => x >= 0 && y >= 0 && x < Wd && y < Hd && a[op(x, y) + 3] > 0;
    for (const i of [1, 3]) {
      const b = B.a[i]; if (!b) continue; const g = shinGeo(Q0, i), a = BV[b][0] * Math.PI / 180, sc = BV[b][1], K = g.K, d0 = g.d0, n0 = [-d0[1], d0[0]];
      const mask = [];
      for (let y = Math.max(0, Math.floor(K[1] - 10)); y < Hd; y++) for (let x = 0; x < Wd; x++) {
        if (!alpha(src, x, y)) continue; const qx = x + .5 - K[0], qy = y + .5 - K[1], u = qx * d0[0] + qy * d0[1], w = qx * n0[0] + qy * n0[1];
        if (u > KEEP && u < g.L + 2 && Math.abs(w) <= 8) mask.push([x, y, u, w]);
      }
      for (const [x, y] of mask) out.fill(0, op(x, y), op(x, y) + 4);
      mask.sort((p, q) => p[2] - q[2]);
      for (const [x, y] of mask) {
        const o0 = op(x, y);
        for (const s3x of [1 / 6, .5, 5 / 6]) for (const s3y of [1 / 6, .5, 5 / 6]) {
          const qx = x + s3x - K[0], qy = y + s3y - K[1], u = qx * d0[0] + qy * d0[1], w = qx * n0[0] + qy * n0[1]; if (u <= KEEP) continue;
          const p = bendMap(g, a, u, w, sc), X = Math.floor(p[0]), Y = Math.floor(p[1]); if (X < 0 || Y < 0 || X >= Wd || Y >= Hd) continue;
          const o = op(X, Y); out[o] = src[o0]; out[o + 1] = src[o0 + 1]; out[o + 2] = src[o0 + 2]; out[o + 3] = 255;
        }
      }
      // 무릎 바깥 틈, 들쭉날쭉한 가장자리 (정강이 자리에서만): 빈 칸 둘레가 다리면 둘레에 많은 색으로, 홀로 삐져나온 칸은 뺀 다
      const C2 = bendMap(g, a, g.L, 0, sc), near = (x, y) => { const vx = C2[0] - K[0], vy = C2[1] - K[1], L2 = vx * vx + vy * vy, t = Math.max(0, Math.min(1, ((x + .5 - K[0]) * vx + (y + .5 - K[1]) * vy) / L2)); return Math.hypot(x + .5 - K[0] - t * vx, y + .5 - K[1] - t * vy) <= 9 };
      const nb = (x, y) => { const c = []; for (let j = -1; j <= 1; j++) for (let ii = -1; ii <= 1; ii++) if ((ii || j) && alpha(out, x + ii, y + j)) { const o = op(x + ii, y + j); c.push(out[o] << 16 | out[o + 1] << 8 | out[o + 2]) } return c };
      const x0 = Math.floor(Math.min(K[0], C2[0]) - 12), x1 = Math.ceil(Math.max(K[0], C2[0]) + 12), y0 = Math.floor(K[1] - 4), y1 = Math.ceil(C2[1] + 2);
      for (let it = 0; it < 2; it++) {
        const rm = [], add = [];
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= Wd || y >= Hd || !near(x, y)) continue; const c = nb(x, y);
          if (alpha(out, x, y)) { if (c.length <= 2 && y > K[1] + 2) rm.push([x, y]) }
          else if (c.length >= (Math.hypot(x + .5 - K[0], y + .5 - K[1]) <= 9 ? 5 : 6)) { const cnt = {}; let best = c[0]; for (const v of c) { cnt[v] = (cnt[v] || 0) + 1; if (cnt[v] > cnt[best]) best = v } add.push([x, y, best]) }
        }
        for (const [x, y] of rm) out.fill(0, op(x, y), op(x, y) + 4);
        for (const [x, y, v] of add) { const o = op(x, y); out[o] = v >> 16 & 255; out[o + 1] = v >> 8 & 255; out[o + 2] = v & 255; out[o + 3] = 255 }
      }
      // 끝은 가로 한 줄로 (그 아래는 draw.js가 발목·신발을 잇는다): 끊은 줄 아래 정강이 자리는 비우고, 끊은 줄은 원본 끊은 줄 색 그대로
      const lc = Q.legcut[i], yc = lc[0], l0 = lc[1], cols = lc[2];
      for (let y = yc; y <= y1 + 2 && y < Hd; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && x < Wd && near(x, y) && y >= yc && Math.hypot(x + .5 - C2[0], y + .5 - C2[1]) < 12) out.fill(0, op(x, y), op(x, y) + 4);
      for (let k = 0; k < cols.length; k++) { const x = l0 + k; if (x < 0 || x >= Wd) continue; const v = parseInt(cols[k].slice(1), 16), o = op(x, yc); out[o] = v >> 16 & 255; out[o + 1] = v >> 8 & 255; out[o + 2] = v & 255; out[o + 3] = 255 }
    }
    return out;
  }
  // 12-29 (사용자 '중력방향을 생각해 그럼 무게중심이 무너질거아냐 물리엔진부터 구현하자'): 균형 판정.
  // 손발이 홀드 모양마다 받을 수 있는 힘으로 무게중심을 버틸 때만 그 수를 둔다: 옮긴 뒤 네 점(또는 세 점)으로 버티고, 옮기는 동안(그 손발을 뗀 채) 남은 손발로도 버텨야 한다
  const PH = (typeof CLIMB_PHYS !== 'undefined') ? CLIMB_PHYS : (typeof require !== 'undefined' ? require('./phys.js') : null);
  let PHYS = !(typeof process !== 'undefined' && process.env && process.env.NOPHYS);   // 끄면 예전처럼 닿기만 보고 (못 가는 까닭을 알려 줄 때 씀)
  const hKind = h => Math.floor(hIdx(h) / 8);
  function contacts(holds) { return holds.map((h, m) => h ? { p: h, kind: hKind(h), m } : null) }
  function comOf(k, off) { ensureKey(k); const c = P[k].com; return c ? [c[0] + off[0], c[1] + off[1]] : null }
  function balOk(st, kb, ox, oy, h2, m) {
    if (!PH || !PHYS) return true;
    const c1 = comOf(kb, [ox, oy]); if (!c1) return true;
    const cs = contacts(h2); if (cs[m] && !PH.bears(cs[m], c1)) return false;   // 새로 댄 손발이 힘을 못 받으면(다리가 홀드 면과 어긋나 미끄러짐) 못 간다
    if (!PH.balance(cs, c1)) return false;                       // 옮긴 뒤
    const rest = contacts(h2.map((h, i) => i === m ? null : h));            // 옮기는 동안: 그 손발을 뗀 채
    const c0 = comOf(st.pose, st.off);
    return !!(PH.balance(rest, c1) || (c0 && PH.balance(rest, c0)));       // 몸을 먼저 옮기고 떼거나, 뗀 뒤 옮기거나
  }
  const DOWN = [6, 12, 6, 12];
  const FREEDOWN = +((typeof process !== 'undefined' && process.env && process.env.FREEDOWN) || (TRAV0 ? 130 : 80));   // 12-30 넓은 벽: 올라간 만큼 내려올 수 있게 (높이 딛기 111을 되돌리려면 80으로는 모자람)
  const HY = [-3, 4];   // 12-30 넓은 벽: 잡은 손이 홀드에 붙어 보이는 범위 (도트). 옆으로는 홀드 폭에 맞춰: 주먹(약 8도트)이 홀드 위에 다 얹히게
  function htOf(h) { const pr = D.holdProf && D.holdProf[hIdx(h)]; if (!pr) return [0, 3]; const xs = pr.map((v, i) => v == null ? -1 : i).filter(i => i >= 0), a = xs[0], b = xs[xs.length - 1]; return [(a + b + 1) / 2 - 15, Math.max(2, Math.round((b - a + 1) / 2 - 4))] }   // [홀드 그림 가운데 - 홀드 자리, 허용]   // 12-30 사람이 고를 때는 손발을 아래로 되돌려 놓을 수도 있다 (사용자 '왔던 쪽으로 되돌아가기')         // 옮기는 손발이 아래로 내려가도 되는 한도
  function steps(st, wall0, stopFn) { return TRAV0 ? stepsNew(st, wall0, stopFn) : stepsOld(st, wall0, stopFn) }
  function stepsNew(st, wall0, stopFn) {
    ensureKey(st.pose);
    const out = [], k = st.pose, holds = st.holds;
    const cx = st.off[0] + 100, cy = st.off[1] + 100;
    const wall = wall0.length > 16 ? wall0.filter(q => Math.abs(q[0] - cx) < 190 && Math.abs(q[1] - cy) < 200) : wall0;   // 손발이 닿는 곳(몸에서 150px 안) + 홀드 간격만 본다 (12-28 빠르게)
    const past = FREE ? (st.past || []).slice(-1) : (st.past || []);
    for (const kb of (GENONLY === 2 ? KEYS_NC : GENONLY ? KEYS_GEN : KEYS)) {
      if (!runOk(st.hist, kb)) continue;
      const tb = P[kb].tips;
      { const hd = P[kb].hands; if (hd && ((tb[0] && !hd[0]) || (tb[2] && !hd[2]))) continue; }   // 12-30 (폰 영상: 손이 홀드에 안 붙음) 주먹을 가슴 앞에 든 팔(arm1)은 끝점이 머리께라 홀드를 잡은 그림이 안 된다. 넓은 벽에서는 손이 늘 홀드에 있으니 뺀다
      for (let m = 0; m < 4; m++) {
        if (tb[m] === null) continue;
        let bad = false, rel = -1;
        for (let i = 0; i < 4; i++) if (i !== m && ((holds[i] === null) !== (tb[i] === null))) {
          if (tb[i] === null && P[kb].label === 'flag' && rel < 0 && (i === 1 || i === 3)) rel = i;   // 플래깅: 손을 뻗으며 발 하나를 홀드에서 떼어 옆으로 뻗는다
          else bad = true;
        }
        if (bad) continue;
        const held = [0, 1, 2, 3].filter(i => i !== m && i !== rel && holds[i] !== null);
        if (held.length < 2) continue;
        // 12-30 정강이 굽히기 (사용자가 고른 방법): 몸 위치는 잡은 손으로 맞추고, 디딘 발은 굽힘 가운데 신발이 홀드에 제대로 그려지는 것(원본 먼저)을, 옮기는 발은 굽힘마다 따로 본다
        const Q0 = P[kb], hands = held.filter(i => i === 0 || i === 2), feet = held.filter(i => i === 1 || i === 3);
        const flex = i => !!(BENDS.length && Q0.legcut && Q0.legcut[i]);
        if (!hands.length) continue;   // 손 하나는 늘 홀드에 (균형 판정도 같다)
        { let far = false;
          for (let a = 0; a < held.length && !far; a++) for (let b = a + 1; b < held.length; b++) {
            const i = held[a], j = held[b], slack = (flex(i) ? 12 : 0) + (flex(j) ? 12 : 0);
            if (hyp((tb[j][0] - tb[i][0]) - (holds[j][0] - holds[i][0]), (tb[j][1] - tb[i][1]) - (holds[j][1] - holds[i][1])) > TOL[i] + TOL[j] + slack) { far = true; break }
          }
          if (far) continue; }
        const old = holds[m]; let tries = 0, nOff = 0; const doneB = new Set();
        const footOk = (i, code, ox, oy, h2) => { const kk = bent(kb, i === 1 ? code : 0, i === 3 ? code : 0); if (!kk) return false; const t = P[kk].tips[i], h = h2[i];
          if (Math.abs(t[0] + ox - h[0]) > TOL[i] || !vOk(i, t[1] + oy - h[1], h)) return false; return NOFDO || footDrawOk(kk, h2, ox, oy, i) };
        // 몸 위치: 잡은 손이 맞는 자리 가운데, 디딘 발(굽히기 전)이 홀드에 가까운 순서로 (손 하나만 잡았을 때도 발이 맞는 자리를 먼저 본다)
        // 12-30 (폰 영상: 손이 홀드에서 떠 있음): 잡은 손은 홀드에서 옆으로 HT도트, 위아래 HY 안에서만
        const handOk = (i, t, ox, oy, h) => { const q = htOf(h), dy = t[1] + oy - h[1]; return Math.abs(t[0] + ox - h[0] - q[0]) <= q[1] && dy >= HY[0] && dy <= HY[1] };
        const offs = fits(tb, holds, hands).filter(o => hands.every(i => handOk(i, tb[i], o[1], o[2], holds[i]))).map(o => { let fe = 0; for (const i of feet) fe += Math.abs(tb[i][0] + o[1] - holds[i][0]) / 10 + Math.abs(tb[i][1] + o[2] - holds[i][1]) / 6; return [o[0] + fe, o[1], o[2], o[0]] }).sort((p, q) => p[0] - q[0]);
        for (const [, ox, oy, e] of offs) {   // 가장 잘 맞는 몸 위치부터
          if (nOff++ > 14) break;
          // 디딘 발마다 맞는 굽힘
          const code = [0, 0, 0, 0]; let okF = true;
          for (const i of feet) { let c = -1; for (const cc of (flex(i) ? BV.map((_, j) => j) : [0])) if (footOk(i, cc, ox, oy, holds)) { c = cc; break } if (c < 0) { okF = false; break } code[i] = c }
          if (!okF) continue;
          const mvB = ((m === 1 || m === 3) && flex(m)) ? BV.map((_, j) => j) : [0];
          for (const bm of mvB) {
            if (doneB.has(bm)) continue;
            const cc = code.slice(); if (m === 1 || m === 3) cc[m] = bm;
            const kv = bent(kb, cc[1], cc[3]); if (!kv) continue; const tbk = P[kv].tips;
            let nh = [tbk[m][0] + ox, tbk[m][1] + oy];
            if (old) {
              const dx = nh[0] - old[0], dy = nh[1] - old[1];
              if (hyp(dx, dy) < 10 || dy > (FREE ? FREEDOWN : DOWN[m]) || FAR(dx, dy) < 1) continue;
            }
            const nh0 = nh, pm = past.map(h => h[m]); nh = placeNew(nh0, m, old, wall, pm);
            if (nh && (m === 0 || m === 2) && !handOk(m, tbk[m], ox, oy, nh)) continue;
            const h2 = holds.slice(); h2[m] = nh; if (rel >= 0) h2[rel] = null;
            const isF = m === 1 || m === 3;
            if (!nh || (isF && !NOFDO && !footDrawOk(kv, h2, ox, oy, m))) {
              // 새로 까는 발 홀드는, 신발 밑창이 홀드 윗면에 붙고 다른 홀드에 겹치지 않는 자리로 조금 옮겨 깐다 (그림이 생길 수 있는 범위 안에서 생성)
              let okH = null;
              if (!FIXED && isF && tries++ < 6) {
                for (const [ax, ay] of NUDGE) { const c0 = [nh0[0] + ax, nh0[1] + ay]; h2[m] = c0; if (!NOFDO && !footDrawOk(kv, h2, ox, oy, m)) continue;
                  const c = placeNew(c0, m, old, wall, pm); if (!c) continue; if (hyp(c[0] - c0[0], c[1] - c0[1]) >= 1) { h2[m] = c; if (!NOFDO && !footDrawOk(kv, h2, ox, oy, m)) continue } okH = c; break }
              }
              if (!okH) continue;
              h2[m] = okH;
            }
            if (isF && FIXED && !vOk(m, tbk[m][1] + oy - h2[m][1], h2[m])) continue;
            if (!balOk(st, kv, ox, oy, h2, m)) continue;
            out.push({ pose: kv, off: [ox, oy], holds: h2, moved: [m], err: e + (cc[1] || cc[3] ? 0.05 : 0) });
            doneB.add(bm);
            if (stopFn && stopFn(out[out.length - 1])) return out;
          }
          if (doneB.size >= mvB.length) break;
          if (!(m === 1 || m === 3) && doneB.size) break;
        }
      }
    }
    return out;
  }
  // 기본 화면(위로만 오르기)은 예전 그대로 (12-30 정강이 굽히기·되돌아가기는 넓은 벽 시험 화면에서만)
  function stepsOld(st, wall0, stopFn) {
    const out = [], k = st.pose, holds = st.holds;
    const cx = st.off[0] + 100, cy = st.off[1] + 100;
    const wall = wall0.length > 16 ? wall0.filter(q => Math.abs(q[0] - cx) < 190 && Math.abs(q[1] - cy) < 200) : wall0;   // 손발이 닿는 곳(몸에서 150px 안) + 홀드 간격만 본다 (12-28 빠르게)
    const past = FREE ? (st.past || []).slice(-1) : (st.past || []);
    for (const kb of (GENONLY === 2 ? KEYS_NC : GENONLY ? KEYS_GEN : KEYS)) {
      if (!runOk(st.hist, kb)) continue;
      const tb = P[kb].tips;
      for (let m = 0; m < 4; m++) {
        if (tb[m] === null) continue;
        let bad = false, rel = -1;
        for (let i = 0; i < 4; i++) if (i !== m && ((holds[i] === null) !== (tb[i] === null))) {
          if (tb[i] === null && P[kb].label === 'flag' && rel < 0 && (i === 1 || i === 3)) rel = i;   // 플래깅: 손을 뻗으며 발 하나를 홀드에서 떼어 옆으로 뻗는다
          else bad = true;
        }
        if (bad) continue;
        const held = [0, 1, 2, 3].filter(i => i !== m && i !== rel && holds[i] !== null);
        if (held.length < 2) continue;
        { let far = false;
          for (let a = 0; a < held.length && !far; a++) for (let b = a + 1; b < held.length; b++) {
            const i = held[a], j = held[b];
            if (hyp((tb[j][0] - tb[i][0]) - (holds[j][0] - holds[i][0]), (tb[j][1] - tb[i][1]) - (holds[j][1] - holds[i][1])) > TOL[i] + TOL[j]) { far = true; break }
          }
          if (far) continue; }
        const old = holds[m]; let tries = 0;
        for (const [e, ox, oy] of fits(tb, holds, held)) {   // 가장 잘 맞는 몸 위치부터, 새 홀드를 놓을 수 있는 첫 위치
          let nh = [tb[m][0] + ox, tb[m][1] + oy];
          if (old) {
            const dx = nh[0] - old[0], dy = nh[1] - old[1];
            if (hyp(dx, dy) < 10 || dy > (FREE ? 30 : DOWN[m]) || FAR(dx, dy) < 1) continue;
          }
          const nh0 = nh, pm = past.map(h => h[m]); nh = placeNew(nh0, m, old, wall, pm);
          const h2 = holds.slice(); h2[m] = nh; if (rel >= 0) h2[rel] = null;
          // 12-28: 무릎 밑에 숨긴 발(L·R 자세, 발목 잇기 없음)은 신발을 옆으로 4칸까지만 옮길 수 있다. 그보다 먼 홀드면 신발이 홀드에서 비켜나 떠 보인다
          if (!nh || (!NOFDO && !footDrawOk(kb, h2, ox, oy))) {
            // 12-28: 새로 까는 발 홀드는, 신발 밑창이 홀드 윗면에 붙고 다른 홀드에 겹치지 않는 자리로 조금(위아래 5칸, 옆 3칸 안, 가장 잘 맞는 몸 위치 두 곳에서만) 옮겨 깐다 (그림이 생길 수 있는 범위 안에서 생성)
            let okH = null;
            if (!FIXED && tries++ < 2 && (m === 1 || m === 3) && (NOFDO || footDrawOk(kb, h2, ox, oy, 4 - m))) {   // 안 옮기는 발이 안 맞으면 옮겨 봐야 소용없다
              for (const [ax, ay] of NUDGE) { const c0 = [nh0[0] + ax, nh0[1] + ay]; h2[m] = c0; if (!NOFDO && !footDrawOk(kb, h2, ox, oy, m)) continue;
                const c = placeNew(c0, m, old, wall, pm); if (!c) continue; if (hyp(c[0] - c0[0], c[1] - c0[1]) >= 1) { h2[m] = c; if (!NOFDO && !footDrawOk(kb, h2, ox, oy, m)) continue } okH = c; break }
            }
            if (!okH) continue;
            h2[m] = okH;
          }
          if (!balOk(st, kb, ox, oy, h2, m)) continue;
          out.push({ pose: kb, off: [ox, oy], holds: h2, moved: [m], err: e });
          if (stopFn && stopFn(out[out.length - 1])) return out;
          break;
        }
      }
    }
    return out;
  }
  // 올라서는 사이 프레임 (보여 주기만 한다): 원본 자세 그림 중에서 고른다.
  //  1) 다리를 들어 올리는 중: 두 손과 디딘 발은 홀드에, 올리는 발은 옛 홀드와 새 홀드 사이 어딘가
  //  2) 몸을 일으키는 중: 두 손과 새로 디딘 발은 홀드에, 남은 발은 제 홀드 가까이(막 떨어지는 중)
  // 손은 6px, 디딘 발은 10px 안이어야 하고, 몸 높이는 처음과 끝 사이를 위로만 지난다.
  const TOL2 = [8, 12, 8, 12];
  function segDist(p, a, b) {
    const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy || 1;
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L));
    return hyp(p[0] - a[0] - u * vx, p[1] - a[1] - u * vy);
  }
  function betweenFrames(st0, s) {
    const dy = s.off[1] - st0.off[1], m = s.moved[0];
    if (dy > -14 || (m !== 1 && m !== 3)) return [];          // 발을 딛고 몸이 크게 올라가는 수에만
    const other = m === 1 ? 3 : 1, H0 = st0.holds, H = s.holds, out = [], used = new Set([st0.pose, s.pose]);
    const phases = [
      { t: 0.25, held: [0, 2, other], free: m, ok: p => segDist(p, H0[m], H[m]) <= 18 },
      { t: 0.62, held: [0, 2, m], free: other, ok: p => hyp(p[0] - H[other][0], p[1] - H[other][1]) <= 26 },
    ];
    for (const ph of phases) {
      const ty = st0.off[1] + dy * ph.t; let best = null;
      for (const kb of KEYS) {
        if (used.has(kb)) continue;
        const tb = P[kb].tips; if (tb.some(q => q === null)) continue;
        let mx = 0; for (const i of ph.held) mx += H[i][0] - tb[i][0]; mx /= ph.held.length;
        const bx = 2 * Math.round(mx / 2), by = 2 * Math.round(ty / 2);
        for (let ddx = -3; ddx <= 3; ddx++) for (let ddy = -6; ddy <= 6; ddy++) {
          const ox = bx + 2 * ddx, oy = by + 2 * ddy; let e = 0;
          for (const i of ph.held) { e = Math.max(e, hyp(tb[i][0] + ox - H[i][0], tb[i][1] + oy - H[i][1]) / TOL2[i]); if (e > 1) break }
          if (e > 1) continue;
          const prevY = out.length ? out[out.length - 1].off[1] : st0.off[1];
          if (!(oy <= prevY - 2 && oy >= s.off[1] + 2)) continue;
          if (!ph.ok([tb[ph.free][0] + ox, tb[ph.free][1] + oy])) continue;
          const c = e + Math.abs(oy - ty) / 10;
          if (!best || c < best.c) best = { c, e, pose: kb, off: [ox, oy] };
        }
      }
      if (best) { best.free = ph.free; out.push(best); used.add(best.pose) }   // free: 이 프레임에서 공중에 있는 발 (홀드에 맞추지 않는다)
    }
    return out;
  }
  function advance(st, s) { return { pose: s.pose, off: s.off, holds: s.holds, hist: st.hist.concat([s.pose]).slice(-8), past: (st.past || []).concat([st.holds]).slice(-3) } }
  function wallWith(wall, s) {
    if (FIXED) return wall;
    const w = wall.slice();
    for (const m of s.moved) { const h = s.holds[m]; if (!w.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) w.push(h) }
    return w;
  }
  // 기본 자세로 돌아올 길이 depth번 안에 있는지 (있어야 계속 오를 수 있다)
  function canReachBase(st, wall, depth, budget) {
    if (isBase(st.pose) && depth < 6 && steps(st, wall).length) return true;   // 12-28: 기본 자세로 돌아와도 발을 올릴 수 있어야 (손만 옆으로 바꾸는 막다른 자리 제외)
    if (depth <= 0 || budget.n-- <= 0) return false;
    const ss = steps(st, wall).sort((a, b) => (isBase(b.pose) - isBase(a.pose)) || (a.off[1] - b.off[1]));
    for (const s of ss.slice(0, 6)) if (canReachBase(advance(st, s), wallWith(wall, s), depth - 1, budget)) return true;
    return false;
  }
  // 힘이 들어가 보이는 자세: 뒤꿈치 든 발(R·L 기본), 무릎 굽혀 올린 다리(한 발 서기·무릎 올리기), 넓게 딛기(스테밍),
  // 굽혀 당기는 팔(arm2·arm6). 다리를 똑바로 모으고 서 있는 자세(두 발 모으기, 한 발 서기 사이 자세 중 곧은 다리 쪽)는 뒤로.
  function effort(k) {
    const lab = label(k), base = k.split('+')[0].replace(/-f$/, ''); let e = 0;
    if (/^[RL]-/.test(k)) e += 1;
    if (/^(leg[124-6]|stem)$/.test(lab)) e += 1;
    if (/arm2|arm6/.test(k)) e += 0.5;
    if (lab === 'leg3') e -= 1;
    if (/^leg[12]hR/.test(base)) e -= 0.5;
    if (/^N-arm5-arm5/.test(k)) e -= 0.5;
    return e;
  }
  function reachable(st, wall) {
    const was = FREE; FREE = true; TOL = TOLP;
    const byHold = new Map();
    for (const s of steps(st, wall)) {
      const h = s.holds[s.moved[0]], key = s.moved[0] + ':' + h[0] + ',' + h[1];
      const sc = s.err * 3 - effort(s.pose) * 2 + (isMid(s.pose) && isMid(st.pose) ? 2 : 0) + (/^(flag|hook)$/.test(label(s.pose)) && label(s.pose) !== label(st.pose) ? 4 : 0);   // 같은 홀드면 보통 자세 먼저, 그 자세로만 닿을 때 플래깅·힐훅
      const o = byHold.get(key); if (!o || sc < o.sc) byHold.set(key, { s, sc });
    }
    const out = [];
    const future = (x, d, b) => { if (d === 0) return true; if (b.n-- <= 0) return true; for (const y of steps(x, wall).slice(0, 4)) if (future(advance(x, y), d - 1, b)) return true; return false };
    const NOFUT = (TRAVSCC || (typeof process !== 'undefined' && process.env && process.env.NOFUT)) ? true : false;   // 12-30 넓은 벽은 막다른 곳 표(TRAVSCC)로 거르므로 앞을 내다보지 않는다
    for (const { s } of byHold.values()) if (NOFUT || future(advance(st, s), 3, { n: 40 })) out.push(s);   // 닿으면 다 갈 수 있다. 가서 막히면 그때 길을 열어 준다(rescue)
    FREE = was; TOL = TOL0;
    return out;
  }
  // 갈 곳이 없을 때 차례로: 되돌아가기 허용 → 조금 더 먼 홀드까지 → 그래도 없으면 새 홀드 하나
  function rescue(st, wall, rnd) {
    let c = reachable({ ...st, past: [] }, wall); if (c.length) return { cand: c };
    const keep = SNAPF; SNAPF = keep.map(v => v * 1.6);
    c = reachable({ ...st, past: [] }, wall); SNAPF = keep; if (c.length) return { cand: c };
    const was = FIXED; FIXED = false; c = choices({ ...st, past: [] }, wall, 3, rnd);
    if (!c.length) { const rl = RELAX, fr = FREE; RELAX = true; FREE = true; c = steps({ ...st, past: [] }, wall).sort((a, b) => a.off[1] - b.off[1]).slice(0, 3); RELAX = rl; FREE = fr }   // 그래도 없으면 어느 쪽으로든 한 수
    FIXED = was;
    const added = [];
    for (const x of c) for (const m of x.moved) { const h = x.holds[m]; if (!wall.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) { wall.push(h); added.push(h) } }
    return { cand: c, added };
  }
  // 찍은 홀드까지 가는 길: 손발을 한 번에 하나씩 옮기며, 어느 손발이든 그 홀드를 잡으면 끝.
  // 가까운 쪽부터 살펴보는 길찾기(최대 maxNodes개 자세). 끝난 자리에서 다음에 갈 곳이 있어야 한다.
  function planTo(st0, wall, target, maxNodes = 700) {
    const was = FREE; FREE = true;
    const on = (holds) => holds.some(h => h && hyp(h[0] - target[0], h[1] - target[1]) < 1);
    const hOf = (st) => Math.min(...st.holds.map(h => h ? hyp(h[0] - target[0], h[1] - target[1]) : 1e9)) / 45;
    const key = (st) => st.pose + '|' + st.holds.map(h => h ? Math.round(h[0]) + ',' + Math.round(h[1]) : '-').join('|');
    const open = [{ st: st0, g: 0, f: hOf(st0), path: [] }], seen = new Set([key(st0)]); let n = 0, result = null;
    let near = { h: hOf(st0), path: [] };   // 끝까지 못 가면 가장 가까이 간 자리까지
    while (open.length && n < maxNodes) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
      const cur = open.splice(bi, 1)[0]; n++;
      for (const s of steps(cur.st, wall)) {
        const nx = advance(cur.st, s), k = key(nx); if (seen.has(k)) continue; seen.add(k);
        const path = cur.path.concat([s]);
        if (on([s.holds[s.moved[0]]]) && steps(nx, wall).length) { result = path; break }
        const hn = hOf(nx);
        if (hn < near.h - 0.05 && steps(nx, wall).length) near = { h: hn, path };
        open.push({ st: nx, g: cur.g + 1, f: cur.g + 1 + hn * 1.6, path });
      }
      if (result) break;
    }
    FREE = was;
    if (typeof process !== 'undefined' && process.env && process.env.PLANDBG) { const hs = new Set(); for (const k of seen) for (const p of k.split('|').slice(1)) hs.add(p); console.log('touched holds', hs.size, 'states', seen.size) }
    if (result) return { path: result, nodes: n };
    const gain = (hOf(st0) - near.h) * 45;
    return { path: null, partial: gain >= 15 ? near.path : null, gain, nodes: n, exhausted: !open.length };
  }
  function newHolds(s) { return s.moved.map(m => s.holds[m]) }
  // 고를 수 있는 홀드: 서로 떨어진 자리 최대 3개, 그 뒤에도 기본 자세로 돌아올 길이 있는 것만.
  // 위로 오르는 것·최근에 안 나온 동작을 앞에 둔다.
  const SIDEON = typeof process !== 'undefined' && process.env && process.env.SIDEWALK;
  const LEAN = (typeof process !== 'undefined' && process.env && process.env.LEAN) ? +process.env.LEAN : 0.8;   // 12-29: 길잡이 셋 중 둘은 위로 오르며 왼쪽·오른쪽으로 비스듬히 (벽을 옆으로 넓힌다)
  let LEANW = 0;
  const cxOf = H => { let a = 0, n = 0; for (const h of H) if (h) { a += h[0]; n++ } return n ? a / n : 0 };   // 손발 홀드 가운데 x (옆으로 얼마나 왔나)
  const SIDEYP = (typeof process !== 'undefined' && process.env && process.env.SIDEYP) ? +process.env.SIDEYP : 0.1;
  let SIDE = null; const SIDEH = 330, SIDEY0 = 100, SIDEW = 700, SIDEMAX = 1200;   // 옆길: 11m마다, 출발 자리부터 양옆 약 23m까지   // 12-29: 옆길 길잡이 {dir: -1 왼쪽 / 1 오른쪽, y: 가는 높이}
  function choices(st, wall, n = 3, rnd = Math.random) {
    RELAX = false; let c = choicesInner(st, wall, n, rnd);
    if (!c.length) { RELAX = true; c = choicesInner(st, wall, n, rnd); RELAX = false }
    if (!c.length) {   // 마지막 수단: 기본 자세로 돌아올 길을 못 찾아도, 다음 한 수가 있는 길은 보여 준다
      RELAX = true; const ss = steps(st, wall); RELAX = false;
      const ok = ss.filter(s => steps(advance(st, s), wallWith(wall, s)).length);
      c = (ok.length ? ok : ss).sort((a, b) => a.off[1] - b.off[1]).slice(0, n);
    }
    return c;
  }
  function choicesInner(st, wall, n, rnd) {
    const scored = [];
    for (const s of steps(st, wall)) {
      const rise = -(s.off[1] - st.off[1]);
      const fresh = st.hist.slice(-6).includes(s.pose) ? 0 : 1;
      const varied = label(s.pose) !== label(st.pose) ? 1 : 0;
      const rare = /^(stem|leg\d)$/.test(label(s.pose)) ? 1 : 0;   // 스테밍·한 발 서기는 나올 수 있을 때 앞에 둔다
      const hy = isMid(s.pose) && isMid(st.pose) ? 1 : 0;           // 사이 자세에서 사이 자세로 옆걸음만 하지 않게
      // 12-28 (사용자 '둘 다'): 길을 만들 때 발은 이미 깔린 홀드(아까 손으로 잡았던 홀드)를 딛는 수를 앞에 둔다. 손 홀드가 나중에 발 홀드로도 쓰이게
      const reuse = s.moved.some(m => (m === 1 || m === 3) && wall.some(q => hyp(q[0] - s.holds[m][0], q[1] - s.holds[m][1]) < 1)) ? 1 : 0;
      // 12-28: 손만 끝까지 올리고 발이 한참 아래 남으면(몸이 다 펴지면) 다음에 발을 올릴 자세가 없어 길잡이가 멈춘다. 많이 펴지는 수는 뒤로
      const H = s.holds, lowF = Math.max(H[1] ? H[1][1] : -1e9, H[3] ? H[3][1] : -1e9), hiH = Math.min(H[0] ? H[0][1] : 1e9, H[2] ? H[2][1] : 1e9), stretch = lowF - hiH;
      if (SIDE) { const g = SIDE.dir * (cxOf(s.holds) - cxOf(st.holds)), drift = Math.abs(s.off[1] + 100 - SIDE.y) - Math.abs(st.off[1] + 100 - SIDE.y); scored.push({ s, score: g * 0.5 - drift * 0.5 + fresh * W.fresh + varied * W.varied + effort(s.pose) * W.effort - s.err * 3 + reuse * (W.reuse || 0) + rnd() * 4 }); continue }   // 12-29 옆길 길잡이: 옆으로 가는 수를 앞에, 위아래로는 그 높이 근처에
      const lean = LEANW ? LEANW * (cxOf(s.holds) - cxOf(st.holds)) * LEAN : 0;
      scored.push({ s, score: lean + rise * W.rise + fresh * W.fresh + varied * W.varied + rare * W.rare - hy * W.hy + effort(s.pose) * W.effort - s.err * 3 + reuse * (W.reuse || 0) - Math.max(0, stretch - (W.st0 || 150)) * (W.stretch || 0) + rnd() * 4 });
    }
    // 손이 위로 올라갈 길이 1~2수 안에 있는 쪽을 앞에 둔다 (발만 옆으로 옮겨 다니다 안 오르는 것을 막는다)
    scored.sort((a, b) => b.score - a.score);
    for (const c of (SIDE ? [] : scored.slice(0, 8))) {
      const up = s => -(s.off[1] - st.off[1]) > 20;   // 발을 딛고 몸이 크게 올라가는 수
      if (up(c.s)) { c.score += W.up; continue }
      const s1 = advance(st, c.s), w1 = wallWith(wall, c.s), n1 = steps(s1, w1);
      if (n1.some(up)) { c.score += W.up * 0.8; continue }
      for (const d of n1.slice(0, 5)) if (steps(advance(s1, d), wallWith(w1, d)).some(up)) { c.score += W.up * 0.4; break }
    }
    scored.sort((a, b) => b.score - a.score);
    const picked = []; let w = wall.slice();
    for (const c of scored) {
      const nh = newHolds(c.s).filter(h => !wall.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1));
      // 다른 후보의 새 홀드와 붙지 않게
      if (nh.some(h => picked.some(p => newHolds(p).some(q => hyp(q[0] - h[0], q[1] - h[1]) > 1 && FAR(q[0] - h[0], q[1] - h[1]) < 1)))) continue;
      if (picked.some(p => { const a = newHolds(p), b = newHolds(c.s); return a.length === b.length && a.every((q, j) => hyp(q[0] - b[j][0], q[1] - b[j][1]) < 1) })) continue;
      const w2 = wallWith(w, c.s);
      if (!canReachBase(advance(st, c.s), w2, GENONLY ? CRB[0] : 7, { n: GENONLY ? CRB[1] : 400 })) continue;
      picked.push(c.s); w = w2; if (picked.length >= n) break;
    }
    // 보인 홀드가 모두 벽에 남은 상태에서 다시 확인
    return picked.filter(s => canReachBase(advance(st, s), w, GENONLY ? CRB[0] : 7, { n: GENONLY ? CRB[1] : 400 }));
  }
  // ── 벽에 홀드를 미리 깔기 ──
  // 길잡이 몇 명이 시작 자리부터 실제 규칙대로 올라가며 홀드를 깔고(그래서 늘 오를 길이 있다),
  // 길잡이가 한 수마다 고를 수 있었던 자리도 모두 홀드로 남긴다(그래서 깔린 홀드는 모두 손발이 닿을 수 있는 자리). 사람이 위로 올라가면 화면 밖 위쪽으로 이어서 깐다.
  // 12-30 옆이동 시험 (사용자 '옆으로 못 가'): 옆길 527자리를 미리 다 따라가 보고, 자리마다 왼쪽 끝·오른쪽 끝까지 남은 수를 적어 둔 표 (-1 = 그 끝으로는 못 감)
  const TRAVD = (typeof window !== 'undefined' && window.CLIMB_TRAVD) || (typeof process !== 'undefined' && process.env && process.env.TRAVD ? require(process.env.TRAVD) : null);
  // 12-30 넓은 벽 (사용자 '왼쪽·오른쪽·위로 자유롭게, 되돌아가기'): 벽 홀드와, 출발 자리에서 갔다가 다시 돌아올 수 있는 자리(잡은 홀드 넷)의 표
  const TRAVWALL = (typeof window !== 'undefined' && window.CLIMB_TRAVWALL) || (typeof process !== 'undefined' && process.env && process.env.TRAVWALL ? require(process.env.TRAVWALL) : null);
  const TRAVSCC = (() => { const t = (typeof window !== 'undefined' && window.CLIMB_TRAVSCC) || (typeof process !== 'undefined' && process.env && process.env.TRAVSCC ? require('fs').readFileSync(process.env.TRAVSCC, 'utf8') : null); if (!t) return null; const m = new Map(); for (const p of t.split(',')) { const [k, v] = p.split(':'); m.set(k, v ? v.split('.').map(x => x === '' ? -1 : parseInt(x, 36)) : null) } return m })();
  function holdsKey(holds, pose) { const s = (pose ? pose.split('~')[0] + '#' : '') + holds.map(h => h ? h[0] + ',' + h[1] : '-').join('|'); let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0 } return x.toString(36) }
  function inScc(holds, pose) { return !TRAVSCC || TRAVSCC.has(holdsKey(holds, pose)) }
  function travDist(holds, pose) { return TRAVSCC ? TRAVSCC.get(holdsKey(holds, pose)) || null : null }   // [왼쪽 끝, 오른쪽 끝, 꼭대기]까지 남은 수
  function travKey(st) { return st.pose + '|' + st.holds.map(h => h ? h[0] + ',' + h[1] : '-').join('|') }
  function travInfo(st) { return TRAVD ? TRAVD[travKey(st)] || null : null }
  function sideEnd(k) { const e = SIDE_END[k]; return { pose: e.pose, off: e.off.slice(), holds: e.holds.map(h => h && h.slice()), hist: [e.pose] } }
  function makeField(st0, wall0, rnd) {
    const F = { extra: (typeof process !== 'undefined' && process.env && process.env.EXTRA) ? +process.env.EXTRA : 3, holds: wall0.map(h => { const c = h.slice(); if (h.s) c.s = 1; if (h.x) c.x = 1; return c }), walkers: NOSIDE ? [{ st: st0 }, { st: st0 }, { st: st0 }] : [], top: 0, filledTo: 200, rnd };
    return F;
  }
  // 12-29 ('홀드 겁나 반짝거리고'): 화면에 보이는 홀드는 길을 까는 동안 지우거나 새로 깔지 않는다. F.view = [위, 아래] (벽 좌표, 화면이 보이는 높이)
  const inView = (F, h) => !!(F.view && h[1] > F.view[0] - 30 && h[1] < F.view[1] + 30);
  const deadKey = H => [1, 3].map(i => H[i] ? Math.round(H[i][0] / 3) + ',' + Math.round(H[i][1] / 3) : '-').join('|');
  function walkOnce(F, w) {   // 길잡이 한 수: 지금 게임 규칙 그대로(새 홀드를 만들며) 한 수 오른다. 막히면 몇 수 되돌아가 다른 길로
    const prev = FIXED; FIXED = false; GENONLY = w.fails > 10 ? 2 : 1;   // 오래 막히면 원래 자세 모두로 (12-28: 새 다리 조합 자세는 길잡이가 쓰지 않는다. 조합 자세에서 길잡이 셋이 같이 막혔다)
    SIDE = w.side || null; LEANW = w.lean || 0; let ch = choices(w.st, F.holds, 3, F.rnd); SIDE = null; LEANW = 0;
    if (!ch.length && w.fails > 10) { const wf = FREE; FREE = true; ch = steps(w.st, F.holds).sort((a, b) => a.off[1] - b.off[1]).slice(0, 3); FREE = wf }   // 그래도 없으면 옆·아래로라도 한 수
    FIXED = prev; GENONLY = false;
    // 12-28: 길잡이가 오래 막혔던 두 발 자리(막다른 자리)로는 다시 들어가지 않는다. 손은 끝까지 뻗고 한 발은 접고 한 발은 아래 남은 자리에서 셋이 같이 멈췄다

    w.trail = w.trail || [];
    if (!ch.length) {
      w.fails = (w.fails || 0) + 1;
      if (false && w.fails === 8) { (F.dead = F.dead || new Set()).add(deadKey(w.st.holds)); const k0 = deadKey(w.st.holds); while (w.trail.length && deadKey(w.st.holds) === k0) { const t = w.trail.pop(); for (const h of t.added) { const j = F.holds.findIndex(q => hyp(q[0] - h[0], q[1] - h[1]) < 1); if (j >= 0) F.holds.splice(j, 1) } w.st = t.st } w.fails = 0; w.random = 3; return }
      if (w.side) { if (w.fails > 14) w.done = true; }
      else if (w.fails > 6) {   // 오래 막히면 가장 높이 오른 길잡이 자리에서 다시 (같은 자리 맴돌기 방지)
        const lead = F.walkers.filter(x => x !== w && (x.col || 0) === (w.col || 0)).sort((a, b) => a.st.off[1] - b.st.off[1])[0];   // 12-29: 같은 줄(가운데·왼쪽·오른쪽) 길잡이만 따라간다
        if (lead && lead.st.off[1] < w.st.off[1] && (lead.fails || 0) <= 6) { w.st = lead.st; w.trail = (lead.trail || []).slice(); w.fails = 0; return }   // 12-28: 앞선 길잡이의 지나온 길도 같이 (빈 길로 오면 막힌 자리에서 되돌아갈 수 없어 셋이 같이 멈췄다)
      }
      const back = Math.min(w.trail.length, (w.fails > 12 ? 6 : 2) + Math.floor(F.rnd() * (w.fails > 12 ? 8 : 4)));   // 오래 막히면 더 많이 되돌아간다
      for (let i = 0; i < back; i++) {
        const t = w.trail.pop();
        for (const h of t.added) { if (inView(F, h)) continue; const j = F.holds.findIndex(q => hyp(q[0] - h[0], q[1] - h[1]) < 1); if (j >= 0) F.holds.splice(j, 1) }
        w.st = t.st;
      }
      w.random = 3; return;
    }
    const greedy = !w.random && F.rnd() < 0.6; if (w.random) w.random--;
    const key = w.side ? (x => -w.side.dir * cxOf(x.holds) + 0.6 * Math.abs(x.off[1] + 100 - w.side.y)) : (x => x.off[1] - (w.lean || 0) * LEAN * cxOf(x.holds));   // 비스듬한 길잡이: 오르면서 제 쪽으로   // 옆길: 그 쪽으로 멀리, 높이는 그대로
    const s = greedy ? ch.slice().sort((a, b) => key(a) - key(b))[0] : ch[Math.floor(F.rnd() * ch.length)];
    const added = [];
    for (const c of ch) for (const m of c.moved) { const h = c.holds[m]; if (!F.holds.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) { F.holds.push(h); added.push(h) } }
    // 12-28: 새로 깐 길 홀드와 겹치는 덤 홀드는 치운다 (사람이 지금 잡고 있는 홀드는 그대로). 덤 홀드에 길이 막혀 길잡이가 5m쯤에서 멈췄다
    for (const h of added) for (let j = F.holds.length - 1; j >= 0; j--) { const q = F.holds[j]; if (q.x && q !== h && !inView(F, q) && FAR(h[0] - q[0], h[1] - q[1]) < 1 && !(F.keep || []).some(k => k && hyp(k[0] - q[0], k[1] - q[1]) < 1)) F.holds.splice(j, 1) }
    // 이 자리에서 손발 하나로 닿는 다른 자리도 홀드로 (모든 자세로, 몇 개만): 사람이 고를 수 있는 홀드가 늘어난다
    if (F.extra) {
      const was = FREE; FREE = true; FIXED = false;
      const more = steps(w.st, F.holds); FREE = was; FIXED = prev;
      let k = 0;
      F.pending = F.pending || [];
      for (const c of more.sort(() => F.rnd() - 0.5)) { if (k >= F.extra) break; const h = c.holds[c.moved[0]]; if (!F.holds.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) { F.pending.push(h); k++ } }   // 길잡이가 지나간 뒤에 깐다(길을 막지 않게)
    }
    w.trail.push({ st: w.st, added }); if (w.trail.length > 40) w.trail.shift();
    if (key(s) < (w.best === undefined ? 1e9 : w.best)) { w.best = key(s); w.fails = 0 }
    if (w.side && w.side.dir * (cxOf(s.holds) - w.side.x0) > SIDEW) w.done = true;   // 옆으로 충분히 갔다
    w.st = advance(w.st, s); (F.seen = F.seen || []).push(w.st); if (F.seen.length > 600) F.seen.shift();
  }
  // 12-29 옆길 길잡이: 지금 규칙(그림·균형 판정) 그대로의 수들로, 그 쪽으로 몸이 멀리 가는 길을 찾는다 (좋은 자리부터 넓혀 보는 찾기, 부를 때마다 몇 자리씩).
  // 몸이 4칸(40px) 넘게 옆으로 가는 길을 찾으면 그 길의 홀드를 벽에 깔고 그 자리에서 다시 찾는다. 높이는 크게 벗어나지 않게
  function sideWalk(F, w) {
    const prev = FIXED; FIXED = false;
    const k = st => st.pose + '|' + st.holds.map(h => h ? Math.round(h[0] / 4) + ',' + Math.round(h[1] / 4) : '-').join('|');
    const key = st => -w.side.dir * st.off[0] + SIDEYP * Math.abs(st.off[1] + 100 - w.side.y);   // 높이는 조금만 본다 (왼쪽은 비스듬히 올라가야 길이 열린다)
    if (!w.open) { w.open = [{ st: w.st, add: [] }]; w.seen = new Set([k(w.st)]); w.exp = 0; w.best = null }
    for (let e = 0; e < 4 && w.open.length; e++) {
      w.open.sort((a, b) => key(a.st) - key(b.st)); const cur = w.open.shift(); w.exp++;
      if (!w.best || key(cur.st) < key(w.best.st)) w.best = cur;
      const wall = cur.add.length ? F.holds.concat(cur.add) : F.holds;
      for (const c of steps(cur.st, wall)) {
        const st = advance(cur.st, c), kk = k(st); if (w.seen.has(kk)) continue; w.seen.add(kk);
        const add = cur.add.slice(); for (const m of c.moved) { const h = c.holds[m]; if (!wall.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1) && !add.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) add.push(h) }
        w.open.push({ st, add });
      }
      if (w.open.length > 300) { w.open.sort((a, b) => key(a.st) - key(b.st)); w.open.length = 300 }
    }
    FIXED = prev;
    const b = w.best;
    if (b && w.side.dir * (b.st.off[0] - w.st.off[0]) >= 40) {   // 이만큼 옆으로 가는 길: 홀드를 깔고 거기서 다시
      for (const h of b.add) if (!F.holds.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) F.holds.push(h);
      w.st = b.st; w.open = null; w.stuck = 0;
      if (w.side.dir * (w.st.off[0] - w.side.x0) > SIDEW) w.done = true;
    } else if (!w.open.length || w.exp > 220) w.done = true;   // 더 못 간다
  }
  function fill(F, y0, y1) {   // y0 > y1 (위로 갈수록 작다)
    const xs = F.holds.map(h => h[0]), x0 = Math.min(...xs) - 60, x1 = Math.max(...xs) + 60;
    for (let i = 0; i < 900; i++) {
      const p = [2 * Math.round((x0 + F.rnd() * (x1 - x0)) / 2), 2 * Math.round((y1 + F.rnd() * (y0 - y1)) / 2)];
      if (F.holds.every(q => FAR(p[0] - q[0], p[1] - q[1]) >= 1.1)) F.holds.push(p);
    }
  }
  // 12-28 (사용자 '그림이 생길 수 있는 범위 안에서 생성해'): 새로 깐 홀드 가운데, 길잡이가 지나간 어느 자리에서도
  // 지금 자세 그림으로 손발이 깨지지 않고 닿을 수 없는 홀드는 지운다 (닿는 것처럼 보이는데 못 가는 홀드를 만들지 않는다)
  function pruneField(F, before) {
    if (typeof process !== 'undefined' && process.env && process.env.NOPRUNE) return;
    const prev = FIXED; FIXED = true; const ok = new Set();
    const fresh = F.holds.filter(h => !before.has(h[0] + ',' + h[1])); if (!fresh.length) { FIXED = prev; return }
    const ys = fresh.map(h => h[1]), y0 = Math.min(...ys) - 260, y1 = Math.max(...ys) + 260;
    for (const st of (F.seen || [])) {
      if (st.off[1] + 100 < y0 || st.off[1] + 100 > y1) continue;
      for (const c of reachable(st, F.holds)) for (const m of c.moved) ok.add(Math.round(c.holds[m][0]) + ',' + Math.round(c.holds[m][1]));
      for (const h of st.holds) if (h) ok.add(Math.round(h[0]) + ',' + Math.round(h[1]));
    }
    FIXED = prev;
    F.holds = F.holds.filter(h => before.has(h[0] + ',' + h[1]) || ok.has(Math.round(h[0]) + ',' + Math.round(h[1])));
  }
  function extendField(F, topY, maxMoves = 400, maxMs = 1e9) {   // topY: 이 높이(음수)까지 길잡이를 올린다 (maxMs 넘으면 다음에 이어서)
    let n = 0; const t0 = Date.now(); const before = new Set(F.holds.map(h => h[0] + ',' + h[1]));
    F.trav = F.trav || []; F.band = F.band === undefined ? 1 : F.band;
    // 12-29 (사용자 '왼쪽으로도 이동하고 오른쪽으로도 이동하게 맵을 넓혀봐'): 높이 SIDEH마다 위로 가는 길잡이 자리에서 옆길 길잡이 둘(왼쪽·오른쪽)을 보내 옆으로 가는 길도 깐다
    if (SIDEON) for (const w of F.walkers) {
      const y = w.st.off[1] + 100;
      while (y < SIDEY0 - F.band * SIDEH && F.trav.length < 400) { const by = SIDEY0 - F.band * SIDEH; for (const dir of [-1, 1]) F.trav.push({ st: w.st, side: { dir, y: by, x0: w.st.off[0] }, trail: [] }); F.band++ }
    }
    if (SIDEON && !F.startSide) { F.startSide = true; for (const dir of [-1, 1]) F.trav.push({ st: F.walkers[0].st, side: { dir, y: F.walkers[0].st.off[1] + 100, x0: F.walkers[0].st.off[0] }, trail: [] }) }   // 출발 자리에서도 양옆으로
    while (n < maxMoves && Date.now() - t0 < maxMs) {
      const tl = F.trav.filter(w => !w.done && (w.moves = w.moves || 0) < SIDEMAX && !(F.view && F.bg && w.st.off[1] + 200 > F.view[0] - 30));
      if (tl.length) { for (const w of tl) { sideWalk(F, w); w.moves++; n++ } continue }
      const lag = F.walkers.filter(w => w.st.off[1] > topY && !(F.view && F.bg && w.st.off[1] + 200 > F.view[0] - 30)); if (!lag.length) break;   // 쉬는 동안(F.bg)은 화면 위로 벗어난 길잡이만 (보이는 곳에 홀드가 생기지 않게)
      for (const w of lag) { walkOnce(F, w); n++ }
    }
    if (F.pending && F.pending.length) {   // 모든 길잡이 몸보다 아래로 내려간 자리만 깐다
      const low = Math.max(...F.walkers.map(w => w.st.off[1])) + 230, keep = [];
      for (const h of F.pending) { if (inView(F, h)) { keep.push(h); continue } if (h[1] > low) { if (F.holds.every(q => FAR(h[0] - q[0], h[1] - q[1]) >= 1 || hyp(h[0] - q[0], h[1] - q[1]) < 1)) { if (!F.holds.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) { h.x = 1; F.holds.push(h) } } } else keep.push(h) }
      F.pending = keep;
    }
    // pruneField(F, before);   12-28: 길잡이가 이미 그림이 닿는 자리에만 깔아 지울 게 거의 없고(15개 중 0.4개) 느려서 끔
    return n;
  }
  // 12-29 (사용자 '왼쪽으로도 이동하고 오른쪽으로도 이동하게 맵을 넓혀봐'): 출발 자리에서 왼쪽·오른쪽으로 약 15m씩 가는 옆길 (지금 규칙·그림·균형 판정 그대로 미리 찾아 둔 홀드).
  // 위로 가는 길잡이는 가운데와 옆길 두 끝에서 하나씩 출발해 위로 길을 깐다. 자세 그림·규칙이 바뀌면 다시 찾아야 한다 (tools: route.js·merge.js·ends.js)
  // 12-29: 옆길은 옆이동 시험 화면(climb-traverse-test.html, window.CLIMB_TRAVERSE)에서만 깐다. 길잡이가 옆길 홀드 사이로는 위로 가는 길을 아직 못 깔아서, 기본 샘플은 그대로 둔다
  const TRAV = (typeof window !== 'undefined' && window.CLIMB_TRAVERSE) || (typeof process !== 'undefined' && process.env && process.env.TRAVERSE);
  const NOSIDE = !TRAV;
  const SIDEWALL = [[66.5,10.5],[145.5,178],[141.25,10.5],[62.5,177],[71.5,125],[116.5,180],[115,4.5],[42.5,123],[37.5,10.5],[114.5,71],[43.5,-23.5],[93.5,-42.5],[84.5,64],[12.5,122],[16.75,-27.5],[66,-42.5],[55.5,63],[-14.5,115],[37.5,-52.5],[-13.5,-31.5],[26.5,61],[-39.5,-37.5],[-44.5,115],[7.5,-53.5],[-3.5,54],[-18.5,-61.5],[-74.5,108],[-69.25,-40.5],[-31.5,51],[-101.5,105],[-98.5,-44.5],[-50.5,-60.5],[-60.5,45],[-131.5,97],[-78.5,-70.5],[-129.5,-50.5],[-90.5,36],[-160.5,93],[-156.25,-55.5],[-107,-71.5],[-118.5,34],[-134.5,-82.5],[-190.5,88],[-189.5,-60.5],[-148.5,30],[-218.5,84],[-166.5,-83.5],[-217.5,-62.5],[-177.5,30],[-243.5,-68.5],[-193.5,-89.5],[-249.5,86],[-205.5,27],[-270.5,-70.5],[-275.5,79],[-224.5,-86.5],[-234.5,17],[-249.5,-96.5],[-305.5,73],[-304.5,-75.5],[-263.5,16],[-333.5,68],[-281.5,-99.5],[-332.5,-78.5],[-292.5,12],[-362.5,66],[-310.5,-102.5],[-361.5,-82.5],[-321.5,5],[120.5,-42.5],[76.53,-19.46],[143.5,74],[102.53,-13.46],[149.5,-39.5],[99.5,130],[170.5,71],[131.53,-14.46],[179.5,-40.5],[126.5,130],[197.5,72],[158.53,-12.46],[206.5,-39.5],[153.5,131],[225.5,80],[185.53,-7.460000000000001],[232.5,-33.5],[181.5,136],[252.5,78],[212.53,-6.460000000000001],[260.5,-33.5],[208.5,137],[279.5,79],[239.53,-5.460000000000001],[287.5,-32.5],[235.5,138],[308.5,86],[266.53,-1.4600000000000009],[313.5,-26.5],[264.5,144],[335.5,92],[341.5,-21.5],[291.5,151],[297.53,1.5399999999999991],[366.5,95],[372.5,-17.5],[322.5,154],[328.53,5.539999999999999],[396.5,100],[403.5,-13.5],[352.5,158],[358.53,9.54],[425.5,104],[433.5,-9.5],[381.5,163],[387.53,15.54],[456.5,109],[462.5,-3.5],[412.5,168],[418.53,19.54],[484.5,115],[490.5,2.5],[440.5,172],[446.53,25.54],[512.5,121],[520.5,7.5],[468.5,179],[474.53,31.54],[543.5,125],[549.5,11.5],[500.5,184],[505.53,34.54],[573.5,128],[580.5,15.5],[529.5,187],[535.53,38.54],[604.5,131]], SIDE_END = {"L0":{"pose":"leg5+arm4-arm1-f","off":[-132,-77],"holds":[[-39.5,-37.5],[-3.5,54],[7.5,-53.5],[-44.5,115]]},"L1":{"pose":"leg5+arm5-arm1-f","off":[-421,-117],"holds":[[-332.5,-78.5],[-292.5,12],[-281.5,-99.5],[-333.5,68]]},"R0":{"pose":"R-arm3-arm7","off":[116,-39],"holds":[[185.53,-7.460000000000001],[252.5,78],[232.5,-33.5],[181.5,136]]},"R1":{"pose":"L-arm7-arm3-f","off":[440,5],"holds":[[505.53,34.54],[573.5,128],[549.5,11.5],[500.5,184]]}};
  function start() {
    const k = 'N-arm5-arm5', t = P[k].tips;
    const st = { pose: k, off: [0, 0], holds: t.map(p => [p[0], p[1]]), hist: [k] };
    const SW = TRAVWALL || SIDEWALL;
    const wall = st.holds.map(h => { const c = h.slice(); if (TRAVWALL) c.s = 1; return c }); if (!NOSIDE) for (const h of SW) if (!wall.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) { const c = h.slice(); c.s = 1; wall.push(c) }
    return { st, wall };
  }
  const api = { travDist, holdsKey, inScc, hasScc: () => !!TRAVSCC, ensureKey, BV, FST, bent, bendImage, shinGeo, BENDS, travInfo, travKey, PH, setPhys: v => { const w = PHYS; PHYS = v; return w }, soleOk, footDrawOk, balOk, contacts, comOf, hKind, planTo, rescue, reachable, makeField, extendField, setFixed: v => { FIXED = v }, betweenFrames, newHolds, P, KEYS, start, steps, choices, advance, wallWith, FAR, label, isBase, img: D.img, holdImgs: D.holds };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
