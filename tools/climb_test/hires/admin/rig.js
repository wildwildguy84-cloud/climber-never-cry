// 어드민: 자세 그림에서 관절 자리를 찾고, 원본 그림 결 그대로 팔다리를 관절에서 돌린다 (브라우저·노드 둘 다).
(function (root) {
  const PW = 205;
  // 그림 왼쪽 팔·오른쪽 팔·다리의 뿌리(어깨·엉덩이). 게임 순서: 0 왼손, 1 오른발, 2 오른손, 3 왼발
  const ROOT = [[88, 58], [114, 118], [122, 58], [93, 118]];
  const ARM = m => m === 0 || m === 2;
  // 관절이 실제로 움직이는 범위(도). 굽힘은 원래 굽은 쪽으로만, 0~150도
  const LIM = { root: { arm: 70, leg: 45 }, bend: 150, ankle: 25 };
  function rootOf(k, m) { const r = ROOT[m]; if (!/-f$/.test(k)) return r.slice(); const mm = [2, 3, 0, 1][m], q = ROOT[mm]; return [PW - 1 - q[0], q[1]] }
  function endOf(P, m) {   // 팔은 손이 홀드에 닿는 곳, 다리는 발목(신발은 화면에서 따로 그린다)
    if (!ARM(m) && P.shoes && P.shoes[m]) { const sh = P.shoes[m]; return [sh[0] + (sh[2] ? 9 : 4), sh[1] + 1] }
    return P.tips[m] ? [P.tips[m][0] - 0.5, P.tips[m][1] - 0.5] : null;
  }
  function nearestOpaque(A, w, h, p, R) {
    let best = null, bd = 1e9; const x0 = Math.round(p[0]), y0 = Math.round(p[1]);
    for (let y = Math.max(0, y0 - R); y <= Math.min(h - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(w - 1, x0 + R); x++)
      if (A[y * w + x]) { const d = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (d < bd) { bd = d; best = [x, y] } }
    return best;
  }
  function path(A, w, h, a, b) {   // 불투명 픽셀만 지나는 가장 짧은 길 (8방향)
    const prev = new Int32Array(w * h).fill(-1), q = [a[1] * w + a[0]]; prev[q[0]] = q[0]; const goal = b[1] * w + b[0];
    for (let i = 0; i < q.length; i++) {
      const c = q[i]; if (c === goal) break; const cx = c % w, cy = (c / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue; const n = y * w + x;
        if (prev[n] < 0 && A[n]) { prev[n] = c; q.push(n) }
      }
    }
    if (prev[goal] < 0) return null; const out = []; let c = goal; while (c !== prev[c]) { out.push([c % w, (c / w) | 0]); c = prev[c] } out.push(a); return out.reverse();
  }
  // 자세 하나의 팔다리 관절: 뿌리 R, 가운데 관절 J(팔꿈치·무릎), 끝 T
  function joints(k, P, A, w, h) {
    const out = [];
    for (let m = 0; m < 4; m++) {
      const T = endOf(P, m); if (!T) { out.push(null); continue }
      const R = nearestOpaque(A, w, h, rootOf(k, m), 6), Te = nearestOpaque(A, w, h, T, 6);
      if (!R || !Te) { out.push(null); continue }
      const pth = path(A, w, h, R, Te); if (!pth || pth.length < 8) { out.push(null); continue }
      const vx = Te[0] - R[0], vy = Te[1] - R[1], L = Math.hypot(vx, vy) || 1;
      let bi = -1, bd = 2.5; const n = pth.length;
      for (let i = Math.floor(n * .3); i <= Math.floor(n * .7); i++) { const p = pth[i], d = Math.abs((p[0] - R[0]) * vy - (p[1] - R[1]) * vx) / L; if (d > bd) { bd = d; bi = i } }
      let J = bi >= 0 ? pth[bi] : [R[0] + vx * .5, R[1] + vy * .5];
      out.push({ R: R, J: J.slice(), T: T.slice(), arm: ARM(m), path: pth, iJ: bi >= 0 ? bi : Math.floor(n * .5) });
    }
    return out;
  }
  const rot = (p, c, a) => { const s = Math.sin(a), co = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co] };
  function segDist(p, a, b) { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1; let t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2; const tc = Math.max(0, Math.min(1, t)); return [Math.hypot(p[0] - a[0] - vx * tc, p[1] - a[1] - vy * tc), t] }
  const sgnAng = (u, v) => Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
  // 지금 굽힘(도): 위팔·허벅지 방향과 아래팔·정강이 방향 사이
  function bendOf(j) { return sgnAng([j.J[0] - j.R[0], j.J[1] - j.R[1]], [j.T[0] - j.J[0], j.T[1] - j.J[1]]) * 180 / Math.PI }
  // 고친 값 e = {r: 뿌리에서 돌린 도, b: 굽힘 바꾼 도, a: 발목 도} 를 관절 범위 안으로
  function clampEdit(j, e) {
    const b0 = bendOf(j), lr = j.arm ? LIM.root.arm : LIM.root.leg; const o = Object.assign({ r: 0, b: 0, a: 0 }, e);
    o.r = Math.max(-lr, Math.min(lr, o.r));
    let nb = b0 + o.b; if (b0 >= 0) nb = Math.max(0, Math.min(LIM.bend, nb)); else nb = Math.min(0, Math.max(-LIM.bend, nb)); o.b = nb - b0;   // 원래 굽은 쪽으로만, 반대로 꺾이지 않게
    o.a = Math.max(-LIM.ankle, Math.min(LIM.ankle, o.a)); return o;
  }
  // 점 p 가 고친 뒤 어디로 가는지 (아래 마디면 lower=true)
  function moveP(j, e, p, lower) { let q = p; const ra = e.r * Math.PI / 180, ba = e.b * Math.PI / 180; if (lower) q = rot(q, j.J, ba); return rot(q, j.R, ra) }
  // 원본 픽셀 배열(RGBA, Uint8ClampedArray)에 고친 값을 적용한 새 배열. 원본 픽셀을 그대로 옮기므로 음영·근육 결이 남는다
  function apply(k, P, src, w, h, J, edits) {
    const A = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) A[i] = src[i * 4 + 3] > 0 ? 1 : 0;
    const out = new Uint8ClampedArray(src); const segs = [];
    for (let m = 0; m < 4; m++) {
      const j = J[m], e0 = edits && edits[m]; if (!j || !e0 || (!e0.r && !e0.b)) continue;
      const e = clampEdit(j, e0), U = new Uint8Array(w * h), L = new Uint8Array(w * h), pth = j.path, n = pth.length;
      const i0 = Math.floor(n * .12);   // 어깨·엉덩이 바로 옆(몸통)은 팔다리로 치지 않는다
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (!A[i]) continue;
        let bd = 1e9, bi = 0; for (let q = 0; q < n; q += 1) { const d = (pth[q][0] - x) ** 2 + (pth[q][1] - y) ** 2; if (d < bd) { bd = d; bi = q } }
        const d = Math.sqrt(bd), far = bi > n * .8;   // 손·발 쪽은 넓게 (펼친 손가락까지)
        const r = j.arm ? (far ? 9 : 6) : (far ? 9 : 8);
        if (d > r || bi < i0) continue;
        if (bi >= j.iJ) L[i] = 1; else U[i] = 1;
      }
      segs.push({ j, e, U, L });
    }
    if (!segs.length) return out;
    for (const s of segs) for (let i = 0; i < w * h; i++) if (s.U[i] || s.L[i]) {   // 뿌리 근처(어깨·엉덩이 둥근 곳)만 원래대로 남기고 지운다
      const x = i % w, y = (i / w) | 0; if (Math.hypot(x - s.j.R[0], y - s.j.R[1]) > (s.j.arm ? 4 : 5)) out[i * 4 + 3] = 0;
    }
    const paint = (s, set, lower) => {   // 거꾸로 따라가기: 새 자리 픽셀마다 원본 어디서 왔는지 찾아 그 색을 가져온다
      const ra = s.e.r * Math.PI / 180, ba = s.e.b * Math.PI / 180;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let q = rot([x + .0, y + .0], s.j.R, -ra); if (lower) q = rot(q, s.j.J, -ba);
        const sx = Math.round(q[0]), sy = Math.round(q[1]); if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
        const si = sy * w + sx; if (!set[si]) continue; const o = (y * w + x) * 4, so = si * 4;
        out[o] = src[so]; out[o + 1] = src[so + 1]; out[o + 2] = src[so + 2]; out[o + 3] = 255;
      }
    };
    for (const s of segs) {
      // 관절 이음매: 위 마디의 관절 쪽 끝을 아래 마디 각도로도 한 번 그려, 꺾인 틈을 원본 살결로 메운다
      const near = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (s.U[i] && Math.hypot(i % w - s.j.J[0], ((i / w) | 0) - s.j.J[1]) < (s.j.arm ? 5 : 7)) near[i] = 1;
      paint(s, near, true); paint(s, s.U, false); paint(s, s.L, true);
    }
    return out;
  }
  const api = { joints, apply, clampEdit, moveP, bendOf, endOf, LIM, ARM };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB_RIG = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
