// 모든 자세를 닿는 자리에 홀드를 두고 사람만 그려, 몸에서 떨어진 조각(팔·손·신발·자투리)이 있는 자세를 찾는다. node restcheck.js <dir> [out.json]
const dir = process.argv[2], fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, Dr = require(dir + '/draw.js');
(async () => {
  const blank = createCanvas(4, 4); const img = { pose: {}, holds: D.holds.map(() => blank), holdTop: D.holdTop, wall: createCanvas(Dr.W, Dr.H) };
  for (const k in D.img) img.pose[k] = await loadImage(D.img[k]);
  const k0 = Object.keys(D.poses)[0]; Dr.draw(createCanvas(Dr.W, Dr.H).getContext('2d'), { st: { pose: k0, off: [0, 0], holds: D.poses[k0].tips.map(t => t && t.slice()), hist: [] }, wall: [], cand: [], cam: [0, 0] }, img, 1000); await new Promise(r => setTimeout(r, 300));
  const res = {};
  for (const pose in D.poses) {
    const P = D.poses[pose]; const st = { pose, off: [0, 0], holds: P.tips.map(t => t && t.slice()), hist: [pose] };
    const cv = createCanvas(Dr.W, Dr.H), g = cv.getContext('2d'); Dr.draw(g, { st, wall: [], cand: [], cam: [Dr.PEL[0], Dr.PEL[1]] }, img, 1000);
    const A = g.getImageData(0, 0, Dr.W, Dr.H).data, W = Dr.W, H = Dr.H, lab = new Int32Array(W * H).fill(-1), comps = [];
    for (let i = 0; i < W * H; i++) { if (A[i * 4 + 3] < 128 || lab[i] >= 0) continue; const q = [i]; lab[i] = comps.length; let n = 0, sx = 0, sy = 0;
      while (q.length) { const p = q.pop(); n++; const x = p % W, y = (p / W) | 0; sx += x; sy += y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx; if (lab[j] < 0 && A[j * 4 + 3] >= 128) { lab[j] = comps.length; q.push(j) } } }
      comps.push({ n, x: Math.round(sx / n), y: Math.round(sy / n) }) }
    comps.sort((a, b) => b.n - a.n); const extra = comps.slice(1).filter(c => c.n >= 4); if (extra.length) res[pose] = extra;
  }
  const by = {}; for (const k in res) { const b = k.replace(/-f$/, ''); by[b] = res[k].map(c => c.n).join(',') }
  console.log(Object.keys(res).length, 'poses with pieces'); console.log(JSON.stringify(by).slice(0, 3000));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(res));
})();
