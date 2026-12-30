// 움직임 검사 (12-28 사용자: "다리 올릴 때 이미지 깨짐, 너가 검수하고 올려").
// 게임 화면과 같은 순서로 수마다 사이 프레임·밀려가는 프레임·내려앉는 프레임을 그려,
// 발목 길이(끊은 줄~신발), 신발 옮김을 모으고, 발을 움직인 수의 프레임을 크게 모아 찍는다. node movecheck.js <dir> <out.png> [수]
const dir = process.argv[2], out = process.argv[3], N = +(process.argv[4] || 120), fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image; global.CLIMB_MKCANVAS = (w, h) => createCanvas(w, h);
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  for (const k in D.img) img.pose[k] = await loadImage(D.img[k]);
  const warm = createCanvas(Dr.W, Dr.H); const shots = []; const stat = { frames: 0, ankleLen: {}, bad: [] };
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(true); const F = { holds: s.wall };   // 12-30 넓은 벽 (TRAVWALL)
  let st = s.st; let moves = 0;
  const render = (S, tag) => { global.CLIMB_DBG = []; const cv = createCanvas(Dr.W, Dr.H); Dr.draw(cv.getContext('2d'), S, img, 100000); const dbg = global.CLIMB_DBG; global.CLIMB_DBG = null; stat.frames++;
    for (const d of dbg) { stat.ankleLen[d.n] = (stat.ankleLen[d.n] || 0) + 1; if (d.n > 10 || d.n < 1) { stat.bad.push([tag, d.pose, d.m, d.n, d.dx, d.dy]); if (process.env.BADPNG && (global.__bad = global.__bad || []).length < 8 && !global.__bad.some(b => b[0] === d.pose)) global.__bad.push([d.pose + ' n' + d.n, cv, d]) } } return cv };
  // 손 그림이 다 읽히게 한 번 그려 둔다
  Dr.draw(warm.getContext('2d'), { st, wall: F.holds, cand: [], cam: [0, 0] }, img, 100000); await new Promise(r => setTimeout(r, 300));
  while (moves < N) {
    const R0 = C.reachable(Object.assign({}, st, { past: [] }), F.holds), d0 = C.travDist(st.holds, st.pose);
    let r = R0.filter(c => { if (!C.inScc(c.holds, c.pose)) return false; if (!d0) return true; const d1 = C.travDist(c.holds, c.pose); if (!d1) return false; c.go = [0, 1, 2].map(k => d0[k] > 0 && d1[k] >= 0 && d1[k] < d0[k]); const m = c.moved[0], dx = c.holds[m][0] - st.holds[m][0], dy = c.holds[m][1] - st.holds[m][1]; const k = (Math.abs(dx) >= Math.abs(dy)) ? (dx < -10 ? 0 : dx > 10 ? 1 : -1) : (dy < -10 ? 2 : -1); return k < 0 || d0[k] <= 0 || c.go.some(Boolean) });
    if (!r.length) { stat.empty = (stat.empty || 0) + 1; break }
    const plan = (process.env.PLAN || '0:60,1:120,2:60,0:60').split(',').map(p => p.split(':').map(Number)); let acc = 0, K = -1; for (const [k, n] of plan) { acc += n; if (moves < acc) { K = k; break } }
    const ar = K >= 0 ? r.filter(x => x.go && x.go[K]) : []; const c = (ar.length ? ar : r)[Math.floor(rnd() * (ar.length ? ar : r).length)];
    const fr = C.betweenFrames(st, c), st2 = C.advance(st, c), cam = [c.off[0] + Dr.PEL[0], c.off[1] + Dr.PEL[1] - 40], foot = c.moved.some(m => m === 1 || m === 3);
    const seq = [['전', { st, wall: F.holds, cand: [], cam }]];
    for (const f of fr) { const hs = st2.holds.slice(); if (f.free != null) hs[f.free] = null; seq.push(['사이' + (f.free != null ? '(발' + f.free + ' 공중)' : ''), { st: Object.assign({}, st2, { pose: f.pose, off: f.off, holds: hs }), wall: F.holds, cand: [], cam, snapOff: f.off }]) }
    if (!fr.length) for (const a of [0, 0.5, 1]) seq.push(['밀림' + a, { st: st2, wall: F.holds, cand: [], cam, tween: { from: st.off, to: c.off, a } }]);
    for (const dy of [4, 2]) seq.push(['내려앉음' + dy, { st: Object.assign({}, st2, { off: [st2.off[0], st2.off[1] + dy] }), wall: F.holds, cand: [], cam, snapOff: st2.off }]); seq.push(['후', { st: st2, wall: F.holds, cand: [], cam }]);
    const cvs = seq.map(([tag, S]) => [tag, render(S, `${moves}:${tag}`)]);
    if ((foot || process.env.ALL) && (moves % +(process.env.EVERY || 1) === 0) && shots.length < +(process.env.ROWS || 6) && (!process.env.FILTER || new RegExp(process.env.FILTER).test(st.pose + ' ' + st2.pose + ' ' + fr.map(f => f.pose).join(' ')))) shots.push(cvs);
    st = st2; moves++;
  }
  // 발을 움직인 수(사이 프레임 있는 것) 6개: 줄마다 한 수, 칸마다 한 프레임 (아래 몸 쪽)
  const cw = 390, ch = 470, Zs = 1, cols = Math.max(...shots.map(r => r.length), 1);
  const big = createCanvas(cols * cw * Zs, shots.length * ch * Zs), b = big.getContext('2d'); b.imageSmoothingEnabled = false;
  shots.forEach((row, i) => row.forEach(([tag, cv], j) => b.drawImage(cv, 0, 230, cw, ch, j * cw * Zs, i * ch * Zs, cw * Zs, ch * Zs)));
  fs.writeFileSync(out, big.toBuffer('image/png'));
  if (process.env.BADPNG && global.__bad) { const B = global.__bad, o = createCanvas(B.length * 200, 220), ob = o.getContext('2d'); ob.imageSmoothingEnabled = false;
    B.forEach(([t, cv, d], i) => { const x = Math.max(0, Math.min(Dr.W - 100, d.x - 30)), y = Math.max(0, Math.min(Dr.H - 100, d.y - 60)); ob.drawImage(cv, x, y, 100, 100, i * 200, 20, 200, 200); ob.fillStyle = '#fff'; ob.font = '10px sans-serif'; ob.fillText(t, i * 200 + 2, 12) });
    fs.writeFileSync(process.env.BADPNG, o.toBuffer('image/png')) }
  console.log(JSON.stringify({ empty: stat.empty || 0, end: st.off, moves, frames: stat.frames, ankleLen: stat.ankleLen, bad: stat.bad.length, badEx: Object.entries(stat.bad.reduce((a,b)=>{const k=b[1]+" m"+b[2]+" n"+b[3];a[k]=(a[k]||0)+1;return a},{})), rows: shots.map(r => r.map(x => x[0]).join(' / ')) }));
})();
