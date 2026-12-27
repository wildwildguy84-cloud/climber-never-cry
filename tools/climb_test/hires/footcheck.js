// 올리기 전 확인: 딛은 발마다 신발을 다리에서 몇 도트 옮겨야 그려진 홀드 윗면에 밑창이 닿는지 (0이면 다리 그림 그대로 딱 붙음)
const dir = process.argv[2]; global.CLIMB_DATA = require(dir + '/data_node.js'); const C = require(dir + '/climb.js');
const D = CLIMB_DATA, lift = D.footLift || 0, n = D.holds.length;
function holdIndex(h, n) { const k = (Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663); return ((k % n) + n) % n }
const hist = {}; let far = 0, tot = 0;
for (let seed0 = 1; seed0 <= 6; seed0++) {
  let seed = seed0 * 977; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  let st = s.st;
  for (let i = 0; i < 25; i++) {
    const P = D.poses[st.pose];
    for (const m of [1, 3]) { const h = st.holds[m], tp = P.tips[m]; if (!h || !tp || !P.shoes || !P.shoes[m]) continue;
      const ht = D.holdTop[holdIndex(h, n)], top = process.env.OLD ? 0 : (ht ? ht[1] - 11 : 0); const dy = Math.round(h[1] + top - (tp[1] - lift + st.off[1]));
      tot++; if (Math.abs(dy) > 12) far++; else hist[dy] = (hist[dy] || 0) + 1 }
    const r = C.reachable(st, F.holds); if (!r.length) break; st = C.advance(st, r[Math.floor(rnd() * r.length)]);
  }
}
const up = Object.entries(hist).filter(([k]) => +k < 0).reduce((a, [, v]) => a + v, 0);
console.log(JSON.stringify({ feet: tot, shoeShift: hist, tooFar: far, shoeUpOntoShin: up }));
