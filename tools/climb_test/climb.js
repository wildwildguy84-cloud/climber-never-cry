// 등산왕 새 오르기 방식 (시험판): 홀드는 벽에 고정, 사람이 자세를 바꿔 손발을 홀드에 댄다.
// 한 번에 손이나 발 하나(또는 두 발 다시 딛기)만 움직이고, 나머지는 잡고 있는 홀드에 그대로 닿아야 한다.
// 사지 순서: 0 왼손, 1 오른발, 2 오른손, 3 왼발. 좌표는 게임 픽셀(2픽셀 = 1도트).
(function (root) {
  const D = (typeof CLIMB_DATA !== 'undefined') ? CLIMB_DATA : root.CLIMB_DATA;
  const P = D.poses, NEXT = D.next, KEYS = Object.keys(P);
  const TOL = [5, 8, 5, 8];            // 손은 5px, 발은 8px 안에 닿아 있어야 한다
  const SNAP = [5, 7.5, 5, 7.5];       // 가까운 홀드를 같이 쓸 때 허용
  const MAXBASE = 6;                   // 기본 오르기는 6번까지 연속, 다른 동작은 바로 이어서 나오지 않는다
  const hyp = (x, y) => Math.hypot(x, y);
  const FAR = (dx, dy) => Math.hypot(dx / 27, dy / 19);   // 1 이상이면 홀드 그림끼리 닿지 않는다
  const isBase = k => /^[NRL]-/.test(k);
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
  let RELAX = false;   // 길이 막힐 때만 같은 동작 연속 규칙을 잠시 푼다
  function runOk(prev, kb) {
    if (RELAX) return true;
    const lab = label(kb); let n = 0;
    for (let j = prev.length - 1; j >= 0; j--) { if (label(prev[j]) === lab) n++; else break }
    return n < (lab === 'base' ? MAXBASE : 1);
  }
  function placeNew(nh, m, oldH, wall) {
    // 가까운 홀드가 있으면 그 홀드를 같이 쓰고(조금 떨어져 있으면 안 된다), 없으면 새 자리
    let best = null, bd = 1e9;
    for (const q of wall) {
      if (oldH && hyp(q[0] - oldH[0], q[1] - oldH[1]) < 1) continue;
      if (FAR(nh[0] - q[0], nh[1] - q[1]) < 1) { const d = hyp(nh[0] - q[0], nh[1] - q[1]); if (d < bd) { bd = d; best = q } }
    }
    if (!best) return [nh[0], nh[1]];
    if (bd > SNAP[m]) return null;
    return [best[0], best[1]];
  }
  function steps(st, wall) {
    const out = [], k = st.pose, holds = st.holds;
    for (const [kb, m] of NEXT[k]) {
      if (!runOk(st.hist, kb)) continue;
      const tb = P[kb].tips; let bad = false;
      for (let i = 0; i < 4; i++) if (i !== m && ((holds[i] === null) !== (tb[i] === null))) bad = true;
      if (bad) continue;
      const held = [0, 1, 2, 3].filter(i => i !== m && holds[i] !== null);
      if (held.length < 2 || (held.length < 3 && tb[m] === null)) continue;
      const [e, ox, oy] = fit(tb, holds, held); if (e > 1) continue;
      if (tb[m] === null) continue;
      let nh = [tb[m][0] + ox, tb[m][1] + oy];
      const old = holds[m];
      if (old) {
        const dx = nh[0] - old[0], dy = nh[1] - old[1];
        if (hyp(dx, dy) < 10 || dy > 6 || FAR(dx, dy) < 1) continue;
      }
      nh = placeNew(nh, m, old, wall); if (!nh) continue;
      const h2 = holds.slice(); h2[m] = nh;
      out.push({ pose: kb, off: [ox, oy], holds: h2, moved: [m], err: e });
    }
    // 두 발 다시 딛기: 두 손은 그대로, 두 발만 새 홀드로
    for (const kb of KEYS) {
      if (kb === k || !runOk(st.hist, kb)) continue;
      const tb = P[kb].tips; if (tb.some(t => t === null)) continue;
      const [e, ox, oy] = fit(tb, holds, [0, 2]); if (e > 1) continue;
      let n1 = [tb[1][0] + ox, tb[1][1] + oy], n3 = [tb[3][0] + ox, tb[3][1] + oy];
      const o1 = holds[1], o3 = holds[3];
      if (hyp(n1[0] - o1[0], n1[1] - o1[1]) < 10 && hyp(n3[0] - o3[0], n3[1] - o3[1]) < 10) continue;
      if (n1[1] > o1[1] + 12 || n3[1] > o3[1] + 12) continue;
      const m1 = hyp(n1[0] - o1[0], n1[1] - o1[1]) > 1, m3 = hyp(n3[0] - o3[0], n3[1] - o3[1]) > 1;
      if ((m1 && FAR(n1[0] - o1[0], n1[1] - o1[1]) < 1) || (m3 && FAR(n3[0] - o3[0], n3[1] - o3[1]) < 1)) continue;
      if (m1) { n1 = placeNew(n1, 1, o1, wall); if (!n1) continue } else n1 = o1;
      if (m3) { n3 = placeNew(n3, 3, o3, wall); if (!n3) continue } else n3 = o3;
      if (hyp(n1[0] - n3[0], n1[1] - n3[1]) < 1) continue;
      const h2 = holds.slice(); h2[1] = n1; h2[3] = n3;
      out.push({ pose: kb, off: [ox, oy], holds: h2, moved: [m1 ? 1 : -1, m3 ? 3 : -1].filter(x => x >= 0), err: e, feet: true });
    }
    return out;
  }
  function advance(st, s) { return { pose: s.pose, off: s.off, holds: s.holds, hist: st.hist.concat([s.pose]).slice(-8) } }
  function wallWith(wall, s) {
    const w = wall.slice();
    for (const m of s.moved) { const h = s.holds[m]; if (!w.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1)) w.push(h) }
    return w;
  }
  // 기본 자세로 돌아올 길이 depth번 안에 있는지 (있어야 계속 오를 수 있다)
  function canReachBase(st, wall, depth, budget) {
    if (isBase(st.pose) && depth < 6 && steps(st, wall).length) return true;
    if (depth <= 0 || budget.n-- <= 0) return false;
    const ss = steps(st, wall).sort((a, b) => (isBase(b.pose) - isBase(a.pose)) || (a.off[1] - b.off[1]));
    for (const s of ss.slice(0, 6)) if (canReachBase(advance(st, s), wallWith(wall, s), depth - 1, budget)) return true;
    return false;
  }
  function newHolds(s) { return s.moved.map(m => s.holds[m]) }
  // 고를 수 있는 홀드: 서로 떨어진 자리 최대 3개, 그 뒤에도 기본 자세로 돌아올 길이 있는 것만.
  // 위로 오르는 것·최근에 안 나온 동작을 앞에 둔다.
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
      scored.push({ s, score: rise * 0.4 + fresh * 6 + varied * 5 - s.err * 3 + rnd() * 4 });
    }
    scored.sort((a, b) => b.score - a.score);
    const picked = []; let w = wall.slice();
    for (const c of scored) {
      const nh = newHolds(c.s).filter(h => !wall.some(q => hyp(q[0] - h[0], q[1] - h[1]) < 1));
      // 다른 후보의 새 홀드와 붙지 않게
      if (nh.some(h => picked.some(p => newHolds(p).some(q => hyp(q[0] - h[0], q[1] - h[1]) > 1 && FAR(q[0] - h[0], q[1] - h[1]) < 1)))) continue;
      if (picked.some(p => { const a = newHolds(p), b = newHolds(c.s); return a.length === b.length && a.every((q, j) => hyp(q[0] - b[j][0], q[1] - b[j][1]) < 1) })) continue;
      const w2 = wallWith(w, c.s);
      if (!canReachBase(advance(st, c.s), w2, 7, { n: 400 })) continue;
      picked.push(c.s); w = w2; if (picked.length >= n) break;
    }
    // 보인 홀드가 모두 벽에 남은 상태에서 다시 확인
    return picked.filter(s => canReachBase(advance(st, s), w, 7, { n: 400 }));
  }
  function start() {
    const k = 'N-arm5-arm5', t = P[k].tips;
    const st = { pose: k, off: [0, 0], holds: t.map(p => [p[0], p[1]]), hist: [k] };
    return { st, wall: st.holds.map(h => h.slice()) };
  }
  const api = { P, KEYS, start, steps, choices, advance, wallWith, FAR, label, isBase, img: D.img, holdImgs: D.holds };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
