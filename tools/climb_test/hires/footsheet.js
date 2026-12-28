// 발 확대 검사표: movecheck와 같은 수 순서로 모든 프레임(사이·밀림·내려앉음)을 그려, 발마다 신발 둘레를 잘라 (자세, 발, 발목길이, 옆옮김) 겹치지 않는 것만 크게 모은다. node footsheet.js <dir> <out.png> [수]
const dir = process.argv[2], out = process.argv[3], N = +(process.argv[4] || 150), fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  for (const k in D.img) img.pose[k] = await loadImage(D.img[k]);
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  let st = s.st, moves = 0; const seen = new Map();
  const warm = createCanvas(Dr.W, Dr.H); Dr.draw(warm.getContext('2d'), { st, wall: F.holds, cand: [], cam: [0, 0] }, img, 100000); await new Promise(r => setTimeout(r, 300));
  const render = (S, tag) => { global.CLIMB_DBG = []; const cv = createCanvas(Dr.W, Dr.H); Dr.draw(cv.getContext('2d'), S, img, 100000); const dbg = global.CLIMB_DBG; global.CLIMB_DBG = null;
    for (const d of dbg) { const key = `${d.pose} m${d.m} n${d.n} dx${d.dx}`; if (seen.has(key)) continue;
      const c = createCanvas(80, 80), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, d.x - 20, d.y - 50, 80, 80, 0, 0, 80, 80); seen.set(key, { c, d, tag }) } };
  while (moves < N) {
    const r = C.reachable(st, F.holds); if (!r.length) break; const c = r[Math.floor(rnd() * r.length)];
    const fr = C.betweenFrames(st, c), st2 = C.advance(st, c), cam = [c.off[0] + Dr.PEL[0], c.off[1] + Dr.PEL[1] - 40];
    for (const f of fr) { const hs = st2.holds.slice(); if (f.free != null) hs[f.free] = null; render({ st: Object.assign({}, st2, { pose: f.pose, off: f.off, holds: hs }), wall: F.holds, cand: [], cam, snapOff: f.off }, '사이') }
    if (!fr.length) for (const a of [0, 0.5, 1]) render({ st: st2, wall: F.holds, cand: [], cam, tween: { from: st.off, to: c.off, a } }, '밀림');
    for (const dy of [2, 4]) render({ st: Object.assign({}, st2, { off: [st2.off[0], st2.off[1] + dy] }), wall: F.holds, cand: [], cam, snapOff: st2.off }, '앉음');
    st = st2; moves++;
  }
  const L = [...seen.values()].sort((a, b) => Math.abs(b.d.n - 5) - Math.abs(a.d.n - 5));
  const S = 3, cell = 80 * S, cols = 8, rows = Math.ceil(L.length / cols);
  const big = createCanvas(cols * cell, rows * (cell + 16)), b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.fillStyle = '#000'; b.fillRect(0, 0, big.width, big.height);
  b.font = '13px sans-serif';
  L.forEach((e, i) => { const x = (i % cols) * cell, y = Math.floor(i / cols) * (cell + 16); b.drawImage(e.c, 0, 0, 80, 80, x, y + 16, cell, cell); b.fillStyle = '#fff'; b.fillText(`${i} ${e.d.pose.replace('+', ' ')} m${e.d.m} n${e.d.n} dx${e.d.dx} dy${e.d.dy} ${e.tag}`.slice(0, 40), x + 2, y + 12) });
  fs.writeFileSync(out, big.toBuffer('image/png'));
  console.log(L.length, 'unique feet', rows, 'rows');
})();
