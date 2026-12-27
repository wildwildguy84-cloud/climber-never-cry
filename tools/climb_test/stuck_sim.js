// 사람처럼 아무 닿는 수나 고르며 오를 때, 닿는 홀드도 없고 길 열어 주기도 비는 경우가 있는지
global.CLIMB_DATA = require('/home/claude/ctest2/data_node.js'); const C = require('/home/claude/ctest2/climb.js');
let empty = 0, rescueEmpty = 0, turns = 0, low = 0;
for (let g = 0; g < 8; g++) {
  let seed = g * 97 + 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  let { st, wall } = C.start(); const F = C.makeField(st, wall, rnd); C.extendField(F, -700, 3000); C.setFixed(true);
  for (let i = 0; i < 80; i++) {
    if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) C.extendField(F, st.off[1] - 1300, 300);
    let r = C.reachable(st, F.holds); turns++; if (r.length === 1) low++;
    if (!r.length) { empty++; r = C.rescue(st, F.holds, rnd).cand; if (!r.length) { rescueEmpty++; break } }
    st = C.advance(st, r[Math.floor(rnd() * r.length)]);
  }
}
console.log({ turns, noReach: empty, oneOnly: low, rescueEmpty });
