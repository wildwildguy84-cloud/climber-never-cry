// 팔·다리 길이 안에 있는데 못 가는 홀드가 얼마나 되나 (사용자 '발이 닿는데 왜 못가나').
// 몸 기준점(골반)에서 손·발 끝까지 거리의 자세들 최댓값을 팔·다리 길이로 보고, 그 안의 홀드 중 그 손·발로 갈 수 있는 비율을 센다. node reachgap.js <dir>
const dir = process.argv[2];
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), PEL = [102.6, 99.75];
const L = [0, 0, 0, 0];   // 팔·다리 길이: 자세 그림들에서 골반→손·발 끝 거리 최댓값
for (const k in D.poses) D.poses[k].tips.forEach((t, m) => { if (t) L[m] = Math.max(L[m], Math.hypot(t[0] - PEL[0], t[1] - PEL[1])) });
let inReach = [0, 0, 0, 0], can = [0, 0, 0, 0];
for (let sd = 1; sd <= +(process.env.GAMES || 20); sd++) {
  let seed = sd; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  let st = s.st;
  for (let i = 0; i < 25; i++) {
    const r = C.reachable(st, F.holds); const got = new Set(r.map(c => c.moved[0] + ':' + Math.round(c.holds[c.moved[0]][0]) + ',' + Math.round(c.holds[c.moved[0]][1])));
    const pc = [st.off[0] + PEL[0], st.off[1] + PEL[1]];
    for (const h of F.holds) { if (st.holds.some(q => q && Math.hypot(q[0] - h[0], q[1] - h[1]) < 1)) continue;
      for (let m = 0; m < 4; m++) { if (!st.holds[m]) continue; const d = process.env.NEAR ? Math.hypot(h[0] - st.holds[m][0], h[1] - st.holds[m][1]) : Math.hypot(h[0] - pc[0], h[1] - pc[1]); if (d > (process.env.NEAR ? +process.env.NEAR : L[m] * 0.95)) continue;
        if (h[1] > st.holds[m][1] + 12) continue;   // 손발을 아래로 내리는 건 빼고 (DOWN)
        inReach[m]++; if (got.has(m + ':' + Math.round(h[0]) + ',' + Math.round(h[1]))) can[m]++ } }
    if (!r.length) break; st = C.advance(st, r[Math.floor(rnd() * r.length)]);
  }
}
console.log(JSON.stringify({ L: L.map(Math.round), inReach, can, pct: can.map((c, i) => Math.round(100 * c / Math.max(1, inReach[i]))) }));
