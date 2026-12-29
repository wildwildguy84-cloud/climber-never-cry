// 게임과 같은 흐름(시작 1.5초 깔기, 한 수마다 위로 이어 깔기, 갈 곳 없으면 rescue)으로 놀아 보며 센다. node gamesim.js <dir>
// 센 것: 손·발 근처(NEAR px) 홀드 중 갈 수 있는 비율, rescue(못 가서 길 열어 준) 횟수, 한 수 계산 시간
const dir = process.argv[2], NEAR = +(process.env.NEAR || 45);
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js');
let inReach = [0, 0, 0, 0], can = [0, 0, 0, 0], rescues = 0, moves = 0, ms = 0, maxMs = 0; const top = [];
for (let sd = +(process.env.SEED0 || 1); sd < +(process.env.SEED0 || 1) + +(process.env.GAMES || 10); sd++) {
  let seed = sd; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  let st = s.st;
  for (let i = 0; i < +(process.env.MOVES || 40); i++) {
    const t = Date.now(); globalThis.TM = globalThis.TM || { ext: 0, reach: 0, resc: 0, mext: 0, mreach: 0, mresc: 0 };
    F.keep = st.holds; F.view = [st.off[1] + 100 - 210, st.off[1] + 100 + 140]; if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) { if (process.env.BG) { F.bg = true; C.extendField(F, st.off[1] - 1300, +process.env.BG, 1e9); F.bg = false; if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 300) C.extendField(F, st.off[1] - 1300, 150, 120) } else if (0) C.extendField(F, st.off[1] - 1300, +process.env.BG, 1e9); else C.extendField(F, st.off[1] - 1300, 150, 120) }   // BG=n: 쉬는 동안 길잡이 n수 (폰에서 뒤에서 계속 깔 때)
    if (process.env.UPH) C.upHolds(st, F.holds, rnd);
    const t1 = Date.now(); TM.ext += t1 - t; TM.mext = Math.max(TM.mext, t1 - t);
    let r = C.reachable(st, F.holds); TM.reach += Date.now() - t1; TM.mreach = Math.max(TM.mreach, Date.now() - t1);
    const dt = Date.now() - t; ms += dt; maxMs = Math.max(maxMs, dt); moves++;
    const got = new Set(r.map(c => c.moved[0] + ':' + Math.round(c.holds[c.moved[0]][0]) + ',' + Math.round(c.holds[c.moved[0]][1])));
    for (const h of F.holds) { if (st.holds.some(q => q && Math.hypot(q[0] - h[0], q[1] - h[1]) < 1)) continue;
      for (let m = 0; m < 4; m++) { if (!st.holds[m]) continue; if (Math.hypot(h[0] - st.holds[m][0], h[1] - st.holds[m][1]) > NEAR) continue;
        if (h[1] > st.holds[m][1] + 12) continue;
        inReach[m]++; if (got.has(m + ':' + Math.round(h[0]) + ',' + Math.round(h[1]))) can[m]++ } }
    if (!r.length) { rescues++; const t2 = Date.now(); r = C.rescue(st, F.holds, rnd).cand; TM.resc += Date.now() - t2; TM.mresc = Math.max(TM.mresc, Date.now() - t2); if (!r.length) break }
    const pick = process.env.UP && rnd() < 0.7 ? r.slice().sort((a, b) => a.off[1] - b.off[1])[0] : r[Math.floor(rnd() * r.length)];   // UP=1: 사람처럼 주로 위로
    st = C.advance(st, pick);
  }
  top.push(Math.round(-st.off[1] / 30 * 10) / 10);
}
console.log(JSON.stringify(TM)); console.log(JSON.stringify({ pct: can.map((c, i) => Math.round(100 * c / Math.max(1, inReach[i]))), inReach, rescues, moves, msAvg: Math.round(ms / moves), maxMs, heights: top }));
