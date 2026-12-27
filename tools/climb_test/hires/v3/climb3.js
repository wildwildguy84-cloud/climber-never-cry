// 등산왕 고해상도 오르기 3판: 자세 그림 목록 없이, 손발이 닿는 홀드면 어디든 잡는다.
// 홀드는 미리 깔려 있고 움직이지 않는다. 한 번 찍으면 손이나 발 하나만 옮기고, 몸은 나머지 손발이 닿는 자리로 따라온다.
(function (root) {
  const B = root.BODY || require('./body.js');
  const T = root.TORSO || require('./torso.json');
  const hyp = Math.hypot;
  function rng(seed) { let s = seed || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
  // 벽: 가운데 띠(가로 −80~+80)에 홀드를 고르게 깐다. 가까이 붙은 홀드는 두지 않는다.
  const BAND = [24, 186], GAP = 22;
  function makeWall(rnd) { return { holds: [], top: 260, rnd } }
  function extendWall(Wl, toY) {
    while (Wl.top > toY) {
      const y = Wl.top - 7; Wl.top = y;
      for (let k = 0; k < 2; k++) {
        const x = BAND[0] + Wl.rnd() * (BAND[1] - BAND[0]);
        if (Wl.holds.some(h => hyp(h[0] - x, h[1] - y) < GAP)) continue;
        if (Wl.rnd() < 0.55) Wl.holds.push([Math.round(x), y]);
      }
    }
  }
  function start(seed) {
    const Wl = makeWall(rng(seed));
    const c = [[84, 120], [134, 228], [124, 118], [70, 228]];   // 왼손, 오른발, 오른손, 왼발
    Wl.holds.push(...c.map(p => p.slice())); extendWall(Wl, -600);
    const torso = B.placeBody(T, c, null);
    return { Wl, st: { torso, c } };
  }
  // 이 홀드로 옮길 수 있는 손발 (가까운 손발부터). 몸이 나머지 손발을 놓치지 않는 자리가 있어야 한다.
  function moves(st, hold) {
    const out = [];
    if (st.c.some(p => p && hyp(p[0] - hold[0], p[1] - hold[1]) < 1)) return out;
    const order = [0, 1, 2, 3].sort((a, b) => hyp(st.c[a][0] - hold[0], st.c[a][1] - hold[1]) - hyp(st.c[b][0] - hold[0], st.c[b][1] - hold[1]));
    for (const m of order) {
      const c = st.c.slice(); c[m] = hold;
      // 손은 손끼리, 발은 발끼리 좌우가 뒤바뀌지 않게(조금은 괜찮다)
      if (m === 0 && hold[0] > c[2][0] + 12) continue; if (m === 2 && hold[0] < c[0][0] - 12) continue;
      if (m === 3 && hold[0] > c[1][0] + 8) continue; if (m === 1 && hold[0] < c[3][0] - 8) continue;
      // 발이 손보다 위로 가지 않게
      if ((m === 1 || m === 3) && hold[1] < Math.min(c[0][1], c[2][1]) + 40) continue;
      if ((m === 0 || m === 2) && hold[1] > Math.max(c[1][1], c[3][1]) - 50) continue;
      const torso = B.placeBody(T, c, st.torso);
      if (torso) out.push({ m, st: { torso, c } });
    }
    return out;
  }
  function reachableHolds(st, Wl) {
    const near = Wl.holds.filter(h => hyp(h[0] - (st.torso[0] + 24), h[1] - (st.torso[1] + 60)) < 130);
    return near.filter(h => moves(st, h).length);
  }
  // 옮기는 동안의 사이 모습: 옮기는 손발은 옛 자리에서 새 자리로 살짝 들렸다 가고, 몸은 매 순간 닿는 자리로
  function frames(st0, mv, n) {
    const out = []; let prev = st0.torso; const a = st0.c[mv.m], b = mv.st.c[mv.m];
    for (let i = 1; i <= n; i++) {
      const t = i / n, e = t * t * (3 - 2 * t);
      const lift = Math.sin(Math.PI * t) * 8;
      const p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - lift];
      const c = st0.c.slice(); c[mv.m] = i === n ? b : p;
      const tgt = [st0.torso[0] + (mv.st.torso[0] - st0.torso[0]) * e, st0.torso[1] + (mv.st.torso[1] - st0.torso[1]) * e];
      let torso = i === n ? mv.st.torso : [Math.round(tgt[0]), Math.round(tgt[1])];
      const held = c.map((q, k) => k === mv.m ? null : q);
      if (!B.reachOk(T, torso, held)) torso = B.placeBody(T, held, prev) || prev;
      out.push({ torso, c, moving: i < n ? mv.m : -1 }); prev = torso;
    }
    return out;
  }
  const api = { start, moves, reachableHolds, frames, extendWall, T };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB3 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
