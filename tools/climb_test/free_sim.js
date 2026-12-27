// 사람이 닿는 홀드 중 아무거나(가끔은 위쪽 위주) 고른다고 치고: 고를 수 있는 홀드 수, 막힘, 오르는 높이
global.CLIMB_DATA = require('./data_node.js');
const C = require('./climb.js');
const G = +(process.env.G || 4), M = +(process.env.M || 200);
let newHold = 0, turns = 0, one = 0, dead = 0, rise = 0, cnt = [], ms = 0, fb = 0;
for (let g = 0; g < G; g++) {
  let seed = g * 31 + 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  let { st, wall } = C.start(); const F = C.makeField(st, wall, rnd); C.extendField(F, -900, 3000); C.setFixed(true);
  for (let i = 0; i < M; i++) {
    if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) C.extendField(F, st.off[1] - 1300, 150);
    let t = Date.now(); let ch = C.reachable(st, F.holds); ms += Date.now() - t;
    if (!ch.length) { fb++; const r = C.rescue(st, F.holds, rnd); ch = r.cand; if (r.added && r.added.length) newHold++ }
    if (!ch.length) { dead++; break }
    turns++; cnt.push(ch.length); if (ch.length === 1) one++;
    const s = rnd() < 0.5 ? ch.slice().sort((a, b) => a.off[1] - b.off[1])[0] : ch[Math.floor(rnd() * ch.length)];
    st = C.advance(st, s);
  }
  rise += -st.off[1];
}
const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
console.log({ turns, avgReachable: avg(cnt), maxReachable: Math.max(...cnt), oneChoicePct: (100 * one / turns).toFixed(0), fallbacks: fb, newHoldRescues: newHold, dead, avgHeightM: (rise / G / 30).toFixed(1), msPerTurn: (ms / turns).toFixed(0) });
