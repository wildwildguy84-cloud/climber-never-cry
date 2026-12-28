// 사람만 그려(벽·홀드 투명) 떨어진 조각을 센다: 몸 덩어리에서 떨어진 신발·다리 조각·자투리 점. node personcheck.js <dir> <out.png> [수]
// 12-28 사용자 '검수안했어?' 뒤: 숫자(발목 길이)만 보지 않고, 실제로 그려진 픽셀이 한 덩어리인지 본다.
const dir = process.argv[2], out = process.argv[3], N = +(process.argv[4] || 300), fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const blank = createCanvas(4, 4); const img = { pose: {}, holds: [], holdTop: D.holdTop, wall: createCanvas(Dr.W, Dr.H) };
  for (const [i] of D.holds.entries()) img.holds[i] = blank;
  for (const k in D.img) img.pose[k] = await loadImage(D.img[k]);
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  let st = s.st, moves = 0, stuck = 0; const bad = new Map(); let frames = 0;
  const warm = createCanvas(Dr.W, Dr.H); Dr.draw(warm.getContext('2d'), { st, wall: F.holds, cand: [], cam: [0, 0] }, img, 100000); await new Promise(r => setTimeout(r, 300));
  const check = (S, tag) => {
    const cv = createCanvas(Dr.W, Dr.H), g = cv.getContext('2d'); Dr.draw(g, S, img, 100000); frames++;
    const A = g.getImageData(0, 0, Dr.W, Dr.H).data, W = Dr.W, H = Dr.H, lab = new Int32Array(W * H).fill(-1); const comps = [];
    for (let i = 0; i < W * H; i++) { if (A[i * 4 + 3] < 128 || lab[i] >= 0) continue; const q = [i]; lab[i] = comps.length; let n = 0, x0 = 1e9, y0 = 1e9;
      while (q.length) { const p = q.pop(); n++; const x = p % W, y = (p / W) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx; if (lab[j] < 0 && A[j * 4 + 3] >= 128) { lab[j] = comps.length; q.push(j) } } }
      comps.push({ n, x0, y0 }) }
    comps.sort((a, b) => b.n - a.n); const extra = comps.slice(1).filter(c => c.n >= 4);
    if (extra.length) { const key = S.st.pose + ' ' + extra.map(c => c.n).join(','); if (!bad.has(key)) bad.set(key, { cv, tag, extra }) }
  };
  while (moves < N) {
    let r = C.reachable(st, F.holds); if (!r.length) { stuck = (stuck || 0) + 1; const s2 = C.start(); st = s2.st; r = C.reachable(st, F.holds); if (!r.length || stuck > 20) break } const c = r[Math.floor(rnd() * r.length)];
    const fr = C.betweenFrames(st, c), st2 = C.advance(st, c), cam = [c.off[0] + Dr.PEL[0], c.off[1] + Dr.PEL[1] - 40];
    for (const f of fr) { const hs = st2.holds.slice(); if (f.free != null) hs[f.free] = null; check({ st: Object.assign({}, st2, { pose: f.pose, off: f.off, holds: hs }), wall: F.holds, cand: [], cam, snapOff: f.off }, 'between') }
    if (!fr.length) for (const a of [0, 0.5]) check({ st: st2, wall: F.holds, cand: [], cam, tween: { from: st.off, to: c.off, a } }, 'tween' + a);
    check({ st: Object.assign({}, st2, { off: [st2.off[0], st2.off[1] + 4] }), wall: F.holds, cand: [], cam, snapOff: st2.off }, 'settle');
    check({ st: st2, wall: F.holds, cand: [], cam }, 'rest');
    st = st2; moves++;
  }
  console.log(JSON.stringify({ moves, stuck, frames, badKinds: bad.size, list: [...bad.entries()].slice(0, 40).map(([k, v]) => k + ' ' + v.tag + ' @' + v.extra.map(c => c.x0 + ',' + c.y0).join(' ')) }));
  const L = [...bad.values()].slice(0, 24); if (!L.length) return;
  const big = createCanvas(6 * 260, Math.ceil(L.length / 6) * 260), b = big.getContext('2d'); b.fillStyle = '#556'; b.fillRect(0, 0, big.width, big.height);
  L.forEach((v, i) => { const e = v.extra[0]; b.drawImage(v.cv, e.x0 - 65, e.y0 - 65, 130, 130, (i % 6) * 260, Math.floor(i / 6) * 260, 260, 260) });
  fs.writeFileSync(out, big.toBuffer('image/png'));
})();
