// 놀이 중 손발과 홀드 윗면의 위아래 어긋남(도트): +는 홀드 위에 얹힘(밑창이 윗면 아래), -는 뜸
global.CLIMB_DATA = require('/home/claude/hires/data2_node.js'); const C = require('/home/claude/hires/climb.js');
const P = CLIMB_DATA.poses; const hist = { hand: {}, foot: {} }; let turns = 0, noReach = 0, rs = [];
for (let g = 0; g < 5; g++) {
  let seed = g * 97 + 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  let { st, wall } = C.start(); const F = C.makeField(st, wall, rnd); C.extendField(F, -700, 3000, 6000); C.setFixed(true);
  for (let i = 0; i < 60; i++) {
    if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) C.extendField(F, st.off[1] - 1300, 300, 3000);
    let r = C.reachable(st, F.holds); turns++; rs.push(r.length);
    if (!r.length) { noReach++; r = C.rescue(st, F.holds, rnd).cand; if (!r.length) break }
    st = C.advance(st, r[Math.floor(rnd() * r.length)]);
    const tb = P[st.pose].tips;
    for (let m = 0; m < 4; m++) { if (!tb[m] || !st.holds[m]) continue; const vy = Math.round(tb[m][1] + st.off[1] - st.holds[m][1]); const k = (m % 2 ? 'foot' : 'hand'); hist[k][vy] = (hist[k][vy] || 0) + 1 }
  }
}
console.log({ turns, noReach, avgReach: (rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(1) }); console.log('foot', JSON.stringify(hist.foot)); console.log('hand', JSON.stringify(hist.hand));
