// 페이지를 가짜 화면에서 돌려 아무 홀드나 찍어 본다: 찾아간 수, 못 간 수, 오류
const { createCanvas } = require('/home/claude/headless/node_modules/@napi-rs/canvas');
global.CLIMB_DATA = require(process.argv[2] + '/data_node.js');
global.window = global; global.CLIMB = require(process.argv[2] + '/climb.js'); global.CLIMB_DRAW = require(process.argv[2] + '/draw.js');
global.WALL_SRC = 'x';
const cv = createCanvas(390, 700); let handler = null; const els = {};
cv.addEventListener = (n, f) => { handler = f }; cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 700 });
global.document = { getElementById: id => id === 'cv' ? cv : (els[id] = els[id] || { style: {}, textContent: '' }) };
global.Image = class { set src(v) { this.width = 30; this.height = 30; setTimeout(() => this.onload(), 0) } };
CLIMB_DRAW.draw = () => {};
let now = 0; global.performance = { now: () => now }; const rafs = []; global.requestAnimationFrame = f => rafs.push(f);
require(process.argv[2] + '/page.js');
const tick = ms => { now += ms; const fs = rafs.splice(0); fs.forEach(f => f(now)) };
const run = async (n) => { for (let i = 0; i < n; i++) { tick(16); await new Promise(r => setTimeout(r, 1)) } };
(async () => {
  await new Promise(r => setTimeout(r, 300)); await run(10);
  let reached = 0, partial = 0, denied = 0, taps = 0, moves = 0, msgs = {};
  let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  for (let k = 0; k < 20; k++) {
    const S = window.__climbTest.S, Dr = CLIMB_DRAW;
    const cx = Dr.ev(Math.round(S.cam[0])), cy = Dr.ev(Math.round(S.cam[1]));
    // 화면 안 홀드 중 몸 위쪽 아무거나
    const vis = S.wall.filter(q => { const x = q[0] - cx + Dr.W / 2, y = q[1] + 4 - cy + Dr.H * 0.6; return x > 20 && x < 370 && y > 80 && y < 520 && q[1] < S.st.off[1] + 60 });
    if (!vis.length) break; let q = vis[Math.floor(rnd() * vis.length)];
    if (k % 2 === 0) { const r = CLIMB.reachable(S.st, S.wall); if (r.length) q = r[0].holds[r[0].moved[0]] }   // 반은 닿는 홀드를 찍는다
    const before = S.st.holds.map(h => h.join(','));
    handler({ clientX: q[0] - cx + Dr.W / 2, clientY: q[1] + 4 - cy + Dr.H * 0.6 }); taps++;
    await run(80);
    const msg = els.toast ? els.toast.textContent : ''; msgs[msg] = (msgs[msg] || 0) + 1;
    const S2 = window.__climbTest.S;
    if (S2.st.holds.some(h => Math.hypot(h[0] - q[0], h[1] - q[1]) < 1)) reached++; else if (S2.st.holds.map(h => h.join(',')).join() !== before.join()) partial++; else denied++;
  }
  const S = window.__climbTest.S;
  console.log({ taps, reached, partial, denied, height: (-S.st.off[1] / 30).toFixed(1) + 'm', moves: els.n && els.n.textContent, msgs });
})();
