// 아무 홀드나 찍는다고 치고: 길을 찾는 비율, 걸리는 수, 시간 (거리별)
global.CLIMB_DATA = require('./data_node.js');
const C = require('./climb.js');
const bins = {}; let exh = 0, cap = 0, total = 0, ok = 0, ms = 0, maxMs = 0, moves = 0;
for (let g = 0; g < 3; g++) {
  let seed = g * 17 + 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  let { st, wall } = C.start(); const F = C.makeField(st, wall, rnd); C.extendField(F, -900, 3000); C.setFixed(true);
  for (let t = 0; t < 25; t++) {
    if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) C.extendField(F, st.off[1] - 1300, 300);
    const cx = st.off[0] + 102, cy = st.off[1] + 100;
    const near = F.holds.filter(q => Math.hypot(q[0] - cx, q[1] - cy) < 320 && !st.holds.some(h => Math.hypot(h[0] - q[0], h[1] - q[1]) < 1));
    const tg = near[Math.floor(rnd() * near.length)]; const d = Math.hypot(tg[0] - cx, tg[1] - cy), b = Math.min(3, Math.floor(d / 100));
    const t0 = Date.now(); const r = C.planTo(st, F.holds, tg, +(process.env.NODES || 700)); const dt = Date.now() - t0; ms += dt; maxMs = Math.max(maxMs, dt);
    bins[b] = bins[b] || [0, 0]; bins[b][1]++; total++;
    if (!r.path) { if (r.exhausted) exh++; else cap++ }
    if (r.path) { bins[b][0]++; ok++; moves += r.path.length; for (const s of r.path) st = C.advance(st, s) }
  }
}
console.log({ exhausted: exh, hitNodeCap: cap, total, foundPct: (100 * ok / total).toFixed(0), byDistance100px: Object.fromEntries(Object.entries(bins).map(([k, v]) => [k, v[0] + '/' + v[1]])), avgMoves: (moves / ok).toFixed(1), avgMs: (ms / total).toFixed(0), maxMs });
