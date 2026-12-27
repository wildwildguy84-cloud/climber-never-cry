// 놀이 중 발 어긋남: 신발을 홀드 윗면에 맞추려고 옮기는 칸(dx, dy) 분포. node footerr.js <dir>
const dir = process.argv[2];
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
function holdIndex(h, n) { const k = (Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663); return ((k % n) + n) % n }
const hx = {}, hy = {}; let n = 0, far = 0, reach = 0, steps = 0, stuck = 0;
for (let seed0 = 1; seed0 <= 30; seed0++) {
  let seed = seed0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  let st = s.st;
  for (let i = 0; i < 30; i++) {
    const r = C.reachable(st, F.holds); steps++; reach += r.length; if (!r.length) { stuck++; break }
    st = C.advance(st, r[Math.floor(rnd() * r.length)]);
    const P = D.poses[st.pose];
    for (const m of [1, 3]) { const h = st.holds[m], tp = P.tips[m]; if (!h || !tp || !P.shoes[m]) continue;
      const ht = D.holdTop && D.holdTop[holdIndex(h, D.holds.length)], top = ht ? ht[1] - 11 : 0;
      const dx = Math.round(h[0] - (tp[0] + st.off[0])), dy = Math.round(h[1] + top - (tp[1] - (D.footLift || 0) + st.off[1]));
      hx[dx] = (hx[dx] || 0) + 1; hy[dy] = (hy[dy] || 0) + 1; n++; if (Math.abs(dx) > 3 || dy < -1 || dy > 4) far++ }
  }
}
console.log(JSON.stringify({ n, far, avgReach: +(reach / steps).toFixed(2), stuck, hx, hy }));
