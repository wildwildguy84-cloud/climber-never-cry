global.CLIMB_DATA = require('./data_node.js');
const C = require('./climb.js');
const G = +(process.env.G || 6), M = +(process.env.M || 200); const T0 = Date.now();
let one = 0, turns = 0, stalls = 0, longest = 0, back = 0, dead = 0, rise = 0, extMs = 0, chMs = 0, perView = [], nch = [];
for (let g = 0; g < G; g++) {
  let seed = g * 101 + 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  let { st, wall } = C.start(); C.setFixed(false);
  const F = C.makeField(st, wall, rnd); let t = Date.now(); C.extendField(F, -900, 2000); extMs += Date.now() - t;
  C.setFixed(true);
  let best = 0, since = 0; const prevH = [];
  for (let i = 0; i < M && Date.now() - T0 < +(process.env.TL || 1e9); i++) {
    if (Math.min(...F.walkers.map(w => w.st.off[1])) > st.off[1] - 900) { t = Date.now(); C.extendField(F, st.off[1] - 1300, 2000); extMs += Date.now() - t }
    t = Date.now(); let ch = C.choices(st, F.holds, 4, rnd); chMs += Date.now() - t;
    if (!ch.length) { dead++; break }
    turns++; nch.push(ch.length); if (ch.length === 1) one++;
    if (i % 25 === 0) perView.push(F.holds.filter(q => Math.abs(q[1] - (st.off[1] + 60)) < 350 && Math.abs(q[0] - (st.off[0] + 100)) < 195).length);
    const s = ch[Math.floor(rnd() * ch.length)];
    const m = s.moved[0], nh = s.holds[m];
    if (prevH.slice(-3).some(h => h[m] && Math.hypot(h[m][0] - nh[0], h[m][1] - nh[1]) < 1)) back++;
    prevH.push(st.holds); st = C.advance(st, s);
    const hgt = -st.off[1]; if (hgt > best + 20) { best = hgt; since = 0 } else { since++; if (since === 10) stalls++; longest = Math.max(longest, since) }
  }
  rise += -st.off[1];
}
const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
console.log({ turns, avgChoices: avg(nch), oneChoicePct: (100 * one / turns).toFixed(0), backToOldHold: back, stallsOver10: stalls, longestStall: longest, dead, avgHeightM: (rise / G / 30).toFixed(1), holdsPerScreen: avg(perView), extendMsTotal: extMs, choiceMsAvg: (chMs / turns).toFixed(0) });
