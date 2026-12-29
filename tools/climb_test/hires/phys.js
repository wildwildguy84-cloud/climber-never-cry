// 균형 판정 (12-29 사용자 '중력방향을 생각해 그럼 무게중심이 무너질거아냐 물리엔진부터 구현하자').
// 손발이 홀드에서 받을 수 있는 힘(방향 범위·크기 한도)으로, 몸무게(아래로 1)와 몸이 무게중심을 돌아 도는 힘(문짝처럼 돌기)을 함께 버틸 수 있는지 본다.
// 벽 앞에서 본 평면(x 오른쪽, y 아래)만 본다. 힘은 '홀드가 사람을 미는 방향'이다. 위로 = -90도.
(function (root) {
  // 홀드 모양 (그림 번호 8개씩): 0 저그(위가 튀어나온 큰 홀드), 1 납작 엣지, 2 세운 기둥, 3 긴 레일, 4 둥근 홀드
  // 발: 윗면을 아래로 누른다 → 홀드가 위로 민다. 마찰로 옆으로 조금 (각도 ±). 손: 매달려 당긴다 → 위로, 모양마다 옆으로 버티는 정도가 다르다
  const FOOT = [{ c: -90, w: 40, max: 1.0 }, { c: -90, w: 30, max: 1.0 }, { c: -90, w: 22, max: 0.9 }, { c: -90, w: 30, max: 1.0 }, { c: -90, w: 35, max: 0.9 }];
  const HAND = [{ c: -90, w: 70, max: 0.8 }, { c: -90, w: 40, max: 0.6 }, { side: true, w: 45, max: 0.6 }, { c: -90, w: 45, max: 0.7 }, { c: -90, w: 25, max: 0.5 }];
  const rad = a => a * Math.PI / 180;
  // 손발은 제 팔다리 줄기 방향으로만 힘을 낸다: 팔은 어깨에서 손 쪽으로 당기고, 다리는 발에서 엉덩이 쪽으로 민다 (팔꿈치·무릎·발목 힘으로 조금 비틀 수 있는 만큼 ±).
  // 어깨·엉덩이 자리는 무게중심에서 떨어진 거리로 어림한다 (기본 자세 그림에서 잰 값, 몸이 기울면 조금 틀릴 수 있다)
  const ROOT = [[-13, -28], [10, 25], [13, -28], [-10, 25]], LIMBLEN = [57, 71, 57, 71];
  // 쭉 편 팔다리는 제 줄기 방향으로만 힘을 낸다 (±25도). 무릎·팔꿈치를 굽힐수록 관절 힘으로 방향을 더 틀 수 있다 (반쯤 굽히면 ±75도까지)
  function limbW(m, len) { const f = len / LIMBLEN[m]; return f >= 0.85 ? 25 : f <= 0.45 ? 75 : 25 + 50 * (0.85 - f) / 0.4 }
  const deg = (x, y) => Math.atan2(y, x) * 180 / Math.PI;
  const wrap = a => ((a + 540) % 360) - 180;
  function cone(kind, m, h, com) {
    const T = (m === 1 || m === 3) ? FOOT : HAND, t = T[Math.max(0, Math.min(4, kind))];
    let c = t.c; if (t.side) c = h[0] > com[0] ? -30 : -150;   // 사이드풀: 홀드 쪽으로 당긴다 (몸은 반대로 기댄다)
    const r = [com[0] + ROOT[m][0], com[1] + ROOT[m][1]];
    const L = (m === 1 || m === 3) ? deg(r[0] - h[0], r[1] - h[1]) : deg(h[0] - r[0], h[1] - r[1]);   // 홀드가 사람을 미는 방향 = 다리: 발→엉덩이, 팔: 어깨→손
    const lw = limbW(m, Math.hypot(h[0] - r[0], h[1] - r[1])), d = wrap(L - c), lo = Math.max(-t.w, d - lw), hi = Math.min(t.w, d + lw);
    if (lo > hi) return { E: [], max: 0, limb: L, hold: c };   // 팔다리 방향이 홀드가 받아 주는 방향 밖: 이 손발로는 힘을 못 받는다 (미끄러짐)
    const E = [0, .25, .5, .75, 1].map(f => { const a = rad(c + lo + (hi - lo) * f); return [Math.cos(a), Math.sin(a)] });
    return { E, max: t.max, limb: L, lw, hold: c, lo: c + lo, hi: c + hi };
  }
  // 작은 단체법(심플렉스) 1단계: A x = b, x >= 0 가 되는 x가 있는지
  function feasible(A, b) {
    const m = A.length, n = A[0].length; const T = [];
    for (let i = 0; i < m; i++) { const s = b[i] < 0 ? -1 : 1; const row = A[i].map(v => v * s); for (let j = 0; j < m; j++) row.push(i === j ? 1 : 0); row.push(b[i] * s); T.push(row) }
    const N = n + m; const obj = new Array(N + 1).fill(0); for (let i = 0; i < m; i++) for (let j = 0; j <= N; j++) if (j < n || j === N) obj[j] -= T[i][j];
    const basis = []; for (let i = 0; i < m; i++) basis.push(n + i);
    for (let it = 0; it < 200; it++) {
      let pc = -1; for (let j = 0; j < N; j++) if (obj[j] < -1e-9) { pc = j; break }   // Bland
      if (pc < 0) break;
      let pr = -1, best = 1e18; for (let i = 0; i < m; i++) if (T[i][pc] > 1e-9) { const r = T[i][N] / T[i][pc]; if (r < best - 1e-12) { best = r; pr = i } }
      if (pr < 0) break;
      const pv = T[pr][pc]; for (let j = 0; j <= N; j++) T[pr][j] /= pv;
      for (let i = 0; i < m; i++) if (i !== pr) { const f = T[i][pc]; if (f) for (let j = 0; j <= N; j++) T[i][j] -= f * T[pr][j] }
      { const f = obj[pc]; for (let j = 0; j <= N; j++) obj[j] -= f * T[pr][j] }
      basis[pr] = pc;
    }
    if (-obj[N] > 1e-7) return null;
    const x = new Array(n).fill(0); for (let i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = T[i][N]; return x;
  }
  // contacts: [{ p:[x,y], kind, m }], com:[x,y]. 버티면 각 손발 힘 [fx, fy] 목록, 못 버티면 null
  function balance(contacts, com, W = 1, cap = 1) {
    const C = contacts.filter(c => c && c.p); if (!C.length) return null;
    if (!C.some(c => c.m === 0 || c.m === 2)) return null;   // 세운 벽: 손이 하나도 없으면 뒤로 넘어간다 (벽에서 몸이 떨어지는 쪽은 이 평면 밖이라, 손 하나는 꼭)
    const cs = C.map(c => cone(c.kind, c.m, c.p, com)), n = C.length;
    // 변수: 손발마다 방향 5개의 크기, 그리고 한도 여유 s (합 + s = max)
    const G = 5, V = G + 1, cols = V * n, A = []; for (let r = 0; r < 3 + n; r++) A[r] = new Array(cols).fill(0);
    const b = [0, -W, 0]; for (let i = 0; i < n; i++) b.push(cs[i].max * cap);
    for (let i = 0; i < n; i++) {
      const rx = C[i].p[0] - com[0], ry = C[i].p[1] - com[1];
      cs[i].E.forEach((e, k) => { const j = V * i + k; if (!e) return; A[0][j] = e[0]; A[1][j] = e[1]; A[2][j] = rx * e[1] - ry * e[0]; A[3 + i][j] = 1 });
      A[3 + i][V * i + G] = 1;
    }
    // 길이 단위(픽셀)가 돌림힘 줄을 크게 만들지 않게 줄을 맞춘다
    for (let j = 0; j < cols; j++) A[2][j] /= 100;
    const x = feasible(A, b); if (!x) return null;
    return C.map((c, i) => { let fx = 0, fy = 0; cs[i].E.forEach((e, k) => { fx += x[V * i + k] * e[0]; fy += x[V * i + k] * e[1] }); return [fx, fy] });
  }
  // 보여 주기용: 손발에 고르게 나눈 힘 (가장 힘든 손발의 몫이 가장 작은 나눔, 손발 한도를 줄여 가며 찾는다)
  function spread(contacts, com) {
    let f = balance(contacts, com); if (!f) return null; let lo = 0, hi = 1;
    for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2, g = balance(contacts, com, 1, mid); if (g) { f = g; hi = mid } else lo = mid }
    return f;
  }
  // 새로 댄 손발이 힘을 받을 수 있는지 (팔다리 방향이 홀드가 받아 주는 방향 안인지)
  function bears(c, com) { return cone(c.kind, c.m, c.p, com).E.length > 0 }
  const api = { balance, spread, cone, bears, FOOT, HAND, ROOT };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB_PHYS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
