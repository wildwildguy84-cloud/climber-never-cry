// 등산왕 새 오르기 방식 (시험판): 홀드는 벽에 고정, 사람이 자세를 바꿔 손발을 홀드에 댄다.
// 한 번 누르면 손이나 발 하나만 움직이고, 나머지는 잡고 있는 홀드에 그대로 닿아야 한다.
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
  const isMid = k => /h[RL]/.test(k.split('+')[0]);   // 사이 자세 (스테밍·한 발 서기에서 다리 한쪽만 기본 다리)
  const W = (typeof process !== 'undefined' && process.env && process.env.WTS) ? JSON.parse(process.env.WTS) : { rise: 0.4, fresh: 3, varied: 2, rare: 6, hy: 14, up: 30, effort: 6 };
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
  function fits(tb, holds, held) {
    let mx = 0, my = 0;
    for (const i of held) { mx += holds[i][0] - tb[i][0]; my += holds[i][1] - tb[i][1] }
    mx /= held.length; my /= held.length;
    const bx = 2 * Math.round(mx / 2), by = 2 * Math.round(my / 2), out = [];
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
      const ox = bx + 2 * dx, oy = by + 2 * dy; let e = 0;
      for (const i of held) { e = Math.max(e, hyp(tb[i][0] + ox - holds[i][0], tb[i][1] + oy - holds[i][1]) / TOL[i]); if (e > 1) break }
      if (e <= 1) out.push([e, ox, oy]);
    }
    return out.sort((a, b) => a[0] - b[0]);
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
  // 한 번에 손이나 발 하나만 움직인다. 나머지 셋은 지금 잡은 홀드에 그대로 닿아 있어야 한다(손 5px, 발 8px).
  // (예전엔 '두 발 다시 딛기'가 있어서 발 하나를 눌렀는데 두 발이 같이 옮겨 갔다. 이제 없다)
  const DOWN = [6, 12, 6, 12];         // 옮기는 손발이 아래로 내려가도 되는 한도
  function steps(st, wall) {
    const out = [], k = st.pose, holds = st.holds;
    for (const kb of KEYS) {
      if (!runOk(st.hist, kb)) continue;
      const tb = P[kb].tips;
      for (let m = 0; m < 4; m++) {
        if (tb[m] === null) continue;
        let bad = false;
        for (let i = 0; i < 4; i++) if (i !== m && ((holds[i] === null) !== (tb[i] === null))) bad = true;
        if (bad) continue;
        const held = [0, 1, 2, 3].filter(i => i !== m && holds[i] !== null);
        if (held.length < 2) continue;
        const old = holds[m];
        for (const [e, ox, oy] of fits(tb, holds, held)) {   // 가장 잘 맞는 몸 위치부터, 새 홀드를 놓을 수 있는 첫 위치
          let nh = [tb[m][0] + ox, tb[m][1] + oy];
          if (old) {
            const dx = nh[0] - old[0], dy = nh[1] - old[1];
            if (hyp(dx, dy) < 10 || dy > DOWN[m] || FAR(dx, dy) < 1) continue;
          }
          nh = placeNew(nh, m, old, wall); if (!nh) continue;
          const h2 = holds.slice(); h2[m] = nh;
          out.push({ pose: kb, off: [ox, oy], holds: h2, moved: [m], err: e });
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
      if (best) { out.push(best); used.add(best.pose) }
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
      const rare = /^(stem|leg\d)$/.test(label(s.pose)) ? 1 : 0;   // 스테밍·한 발 서기는 나올 수 있을 때 앞에 둔다
      const hy = isMid(s.pose) && isMid(st.pose) ? 1 : 0;           // 사이 자세에서 사이 자세로 옆걸음만 하지 않게
      scored.push({ s, score: rise * W.rise + fresh * W.fresh + varied * W.varied + rare * W.rare - hy * W.hy + effort(s.pose) * W.effort - s.err * 3 + rnd() * 4 });
    }
    // 손이 위로 올라갈 길이 1~2수 안에 있는 쪽을 앞에 둔다 (발만 옆으로 옮겨 다니다 안 오르는 것을 막는다)
    scored.sort((a, b) => b.score - a.score);
    for (const c of scored.slice(0, 8)) {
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
  const api = { betweenFrames, newHolds, P, KEYS, start, steps, choices, advance, wallWith, FAR, label, isBase, img: D.img, holdImgs: D.holds };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
