const C = require('/home/claude/hires/v3/climb3.js');
let stuck = 0, turns = 0, reach = [], h0;
for (let g = 1; g <= 4; g++) {
  let { Wl, st } = C.start(g * 7); h0 = st.torso[1]; const rnd = (() => { let s = g * 13; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } })();
  for (let i = 0; i < 80; i++) {
    C.extendWall(Wl, st.torso[1] - 500);
    const r = C.reachableHolds(st, Wl); turns++; reach.push(r.length);
    if (!r.length) { stuck++; break }
    // 사람처럼: 가장 낮은 손발을 위로 올리는 수를 즐겨 고른다
    const cands = r.map(h => C.moves(st, h)[0]); const low = [0, 1, 2, 3].sort((a, b) => st.c[b][1] - st.c[a][1]);
    cands.sort((A, Bm) => (A.st.c[A.m][1] - st.c[A.m][1]) - (Bm.st.c[Bm.m][1] - st.c[Bm.m][1]) + (low.indexOf(A.m) - low.indexOf(Bm.m)) * 6);
    st = (rnd() < 0.7 ? cands[0] : cands[Math.floor(rnd() * cands.length)]).st;
  }
  console.log('game', g, 'rise', h0 - st.torso[1]);
}
console.log({ turns, stuck, avgReach: (reach.reduce((a, b) => a + b, 0) / reach.length).toFixed(1), min: Math.min(...reach) });
