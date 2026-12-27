// page.js를 가짜 화면에서 돌려 본다: 반짝이 홀드를 눌러 40번 오르며 오류·사이 프레임 재생을 확인
const { createCanvas } = require('/home/claude/headless/node_modules/@napi-rs/canvas');
global.CLIMB_DATA = require('./data_node.js');
global.window = global; global.CLIMB = require('./climb.js'); global.CLIMB_DRAW = require('./draw.js');
global.WALL_SRC = 'x';
const cv = createCanvas(390, 700); let handler = null; const els = {};
cv.addEventListener = (n, f) => { handler = f }; cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 700 });
global.document = { getElementById: id => id === 'cv' ? cv : (els[id] = els[id] || { style: {}, textContent: '' }) };
global.Image = class { set src(v) { this.width = 30; this.height = 30; this._c = createCanvas(30, 30); setTimeout(() => this.onload(), 0) } };
const realDraw = CLIMB_DRAW.draw; let drawn = []; CLIMB_DRAW.draw = (ctx, S, img, t) => { drawn.push(S.st.pose) };
let now = 0; global.performance = { now: () => now }; const rafs = []; global.requestAnimationFrame = f => rafs.push(f);
require('./page.js');
const tick = ms => { now += ms; const fs = rafs.splice(0); fs.forEach(f => f(now)) };
(async () => {
  await new Promise(r => setTimeout(r, 300)); for (let i = 0; i < 5; i++) tick(16);
  await new Promise(r => setTimeout(r, 50));
  let anims = 0, taps = 0, btw = 0, errs = 0, denied = 0, denyMoved = 0;
  for (let k = 0; k < 40; k++) {
    for (let i = 0; i < 40; i++) { tick(16); await new Promise(r => setTimeout(r, 2)) }
    const S = window.__climbTest.S; if (!S.cand.length) { console.log('후보 없음', k); break }
    const Dr = CLIMB_DRAW;
    if (k % 5 === 4) {   // 안 닿는 홀드를 눌러 본다: 움직이지 않고 빨간 테두리만
      const cx0 = Dr.ev(Math.round(S.cam[0])), cy0 = Dr.ev(Math.round(S.cam[1]));
      const candH = S.cand.map(c => c.holds[c.moved[0]]);
      const far = S.wall.find(q => !candH.some(h => Math.hypot(h[0] - q[0], h[1] - q[1]) < 40) && Math.abs(q[1] - S.st.off[1] - 100) < 250 && Math.abs(q[0] - S.st.off[0] - 100) < 180);
      if (far) { const p0 = S.st.pose, o0 = S.st.off; handler({ clientX: far[0] - cx0 + Dr.W / 2, clientY: far[1] + 4 - cy0 + Dr.H * 0.6 }); if (S.st.pose !== p0 || S.st.off !== o0) denyMoved++; else if (S.deny) denied++ }
      for (let i = 0; i < 10; i++) { tick(16); await new Promise(r => setTimeout(r, 2)) }
    }
    const c = S.cand[k % S.cand.length], h = c.holds[c.moved[0]];
    const cx = Dr.ev(Math.round(S.cam[0])), cy = Dr.ev(Math.round(S.cam[1]));
    const before = S.st.pose; drawn = [];
    handler({ clientX: h[0] - cx + Dr.W / 2, clientY: h[1] + 4 - cy + Dr.H * 0.6 });
    if (S.st.pose === before && S.st.off === c.off) errs++;
    taps++; if (S.anim) { anims++; btw += S.anim.frames.length }
  }
  console.log({ denied, denyMoved, taps, anims, btwFrames: btw, notMoved: errs, finalPose: window.__climbTest.S.st.pose, height: (-window.__climbTest.S.st.off[1] / 30).toFixed(1) + 'm' });
  console.log('ran');
})();
