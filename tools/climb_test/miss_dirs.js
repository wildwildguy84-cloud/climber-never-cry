// 손 근처(R px 안) 홀드 중 그 손으로 못 가는 것의 방향 (손 기준, 왼손은 좌우 뒤집어 '바깥/안쪽')
const C = (global.CLIMB_DATA = require('/home/claude/ctest2/data_node.js'), require('/home/claude/ctest2/climb.js'));
const R = +(process.env.R || 45), B = {}, H = {};
const dir = (dx, dy) => { const a = Math.atan2(-dy, dx) * 180 / Math.PI; return ['바깥', '바깥위', '위', '안쪽위', '안쪽', '안쪽아래', '아래', '바깥아래'][((Math.round(a / 45) % 8) + 8) % 8] };
const near = d => d < 20 ? '가까움' : d < 32 ? '중간' : '멂';
for (let g = 0; g < 3; g++) {
  let seed = g * 41 + 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  let { st, wall } = C.start(); const F = C.makeField(st, wall, rnd); C.extendField(F, -700, 3000); C.setFixed(true);
  for (let i = 0; i < 50; i++) {
    if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) C.extendField(F, st.off[1] - 1300, 300);
    const r = C.reachable(st, F.holds);
    for (const m of [0, 2]) {
      const h = st.holds[m]; if (!h) continue;
      const ok = new Set(r.filter(s => s.moved[0] === m).map(s => s.holds[m].join(',')));
      for (const q of F.holds) {
        const dx = (q[0] - h[0]) * (m === 0 ? -1 : 1), dy = q[1] - h[1], d = Math.hypot(dx, dy);
        if (d < 8 || d > R || st.holds.some(x => x && x[0] === q[0] && x[1] === q[1])) continue;
        const k = dir(dx, dy) + ' ' + near(d); (ok.has(q.join(',')) ? H : B)[k] = ((ok.has(q.join(',')) ? H : B)[k] || 0) + 1;
      }
    }
    if (!r.length) { const q = C.rescue(st, F.holds, rnd); if (!q.cand.length) break; st = C.advance(st, q.cand[0]); continue }
    st = C.advance(st, r[Math.floor(rnd() * r.length)]);
  }
}
const ks = [...new Set([...Object.keys(B), ...Object.keys(H)])].sort((a, b) => (B[b] || 0) - (B[a] || 0));
for (const k of ks) console.log(k.padEnd(10), '못감', String(B[k] || 0).padStart(4), '감', String(H[k] || 0).padStart(4), ((100 * (H[k] || 0)) / ((H[k] || 0) + (B[k] || 0))).toFixed(0) + '%');
