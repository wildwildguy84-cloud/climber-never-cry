// 실제로 그려진 픽셀로 밑창이 홀드에 붙었는지 본다 (공식이 아니라 그림으로). 멈춘 자세(후)마다 딛은 발: 신발 밑줄 바로 아래 1~2px 안에 홀드 픽셀이 있어야 붙음.
// node solepix.js <dir> <out.png> [수]
const dir = process.argv[2], out = process.argv[3], N = +(process.argv[4] || 300), fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const blank = createCanvas(4, 4); const holdsImg = []; for (const [i, u] of D.holds.entries()) holdsImg[i] = await loadImage(u);
  const pose = {}; for (const k in D.img) pose[k] = await loadImage(D.img[k]); const wall0 = createCanvas(Dr.W, Dr.H);
  const imgP = { pose, holds: D.holds.map(() => blank), holdTop: D.holdTop, wall: wall0 }, imgH = { pose: new Proxy({}, { get: () => blank }), holds: holdsImg, holdTop: D.holdTop, wall: wall0 };
  const W = Dr.W, H = Dr.H;
  let seed = +(process.env.SEED || 11); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  Dr.draw(createCanvas(W, H).getContext('2d'), { st: s.st, wall: F.holds, cand: [], cam: [0, 0] }, imgP, 100000); await new Promise(r => setTimeout(r, 300));
  const SEEDMODE = process.env.STARTS; let st = s.st; const stat = { feet: 0, ok: 0, gap: {}, overlap: 0 }, bad = [];
  const states = []; if (SEEDMODE) { const r1 = C.reachable(s.st, F.holds); for (const c of r1) { const st1 = C.advance(s.st, c); states.push(st1); for (const c2 of C.reachable(st1, F.holds)) states.push(C.advance(st1, c2)) } }
  for (let i = 0; i < (SEEDMODE ? states.length : N); i++) { if (SEEDMODE) st = states[i]; else { const r = C.reachable(st, F.holds); if (!r.length) break; const c = r[Math.floor(rnd() * r.length)]; st = C.advance(st, c) }
    const cam = [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1] - 40];
    global.CLIMB_DBG = []; const cp = createCanvas(W, H), gp = cp.getContext('2d'); Dr.draw(gp, { st, wall: F.holds, cand: [], cam }, imgP, 100000); const dbg = global.CLIMB_DBG; global.CLIMB_DBG = null;
    const st0 = Object.assign({}, st, { pose: '__none' }); const ch = createCanvas(W, H), gh = ch.getContext('2d'); Dr.draw(gh, { st: st0, wall: st.holds.filter(Boolean), cand: [], cam }, imgH, 100000);
    const A = gh.getImageData(0, 0, W, H).data, Pp = gp.getImageData(0, 0, W, H).data;
    for (const d of dbg) { if (!d.held || d.sw == null) continue; stat.feet++;
      // 신발 밑 가장 아래 그려진 줄
      let by = -1; for (let y = Math.min(H - 1, d.y + d.shh + 4); y >= d.y; y--) { let any = false; for (let x = d.x; x < d.x + d.sw; x++) if (x >= 0 && x < W && Pp[(y * W + x) * 4 + 3] > 0) { any = true; break } if (any) { by = y; break } }
      if (by < 0) continue;
      let g = 99; for (let dy = -6; dy <= 12; dy++) { const y = by + 1 + dy; if (y < 0 || y >= H) continue; let any = false; for (let x = d.x + 2; x < d.x + d.sw - 2; x++) if (A[(y * W + x) * 4 + 3] > 0) { any = true; break } if (any) { g = dy; break } }
      let cont = 0; for (let x = d.x; x < d.x + d.sw; x++) { if (x < 0 || x >= W) continue; if (Pp[(by * W + x) * 4 + 3] > 0 && (A[((by + 1) * W + x) * 4 + 3] > 0 || A[((by + 2) * W + x) * 4 + 3] > 0)) cont++ }
      cont = Math.floor(cont / 2); stat.cont = stat.cont || {}; stat.cont[Math.min(cont, 8)] = (stat.cont[Math.min(cont, 8)] || 0) + 1; if (cont < 3) g = 50 + cont;
      stat.gap[g] = (stat.gap[g] || 0) + 1; if (g >= -4 && g <= 0) stat.ok++; else if (bad.length < 12) bad.push({ cv: (() => { const c2 = createCanvas(W, H), g2 = c2.getContext('2d'); g2.drawImage(ch, 0, 0); g2.drawImage(cp, 0, 0); return c2 })(), d, g, pose: st.pose }) }
  }
  console.log(JSON.stringify(stat), bad.map(b => b.pose + ' m' + b.d.m + ' g' + b.g).join(' | '));
  if (bad.length) { const big = createCanvas(6 * 200, Math.ceil(bad.length / 6) * 200), b = big.getContext('2d'); b.imageSmoothingEnabled = false;
    bad.forEach((v, i) => b.drawImage(v.cv, v.d.x - 30, v.d.y - 40, 100, 100, (i % 6) * 200, Math.floor(i / 6) * 200, 200, 200)); if (process.env.BIG) { const bb = createCanvas(400, 400), q = bb.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(bad[0].cv, bad[0].d.x - 20, bad[0].d.y - 30, 100, 100, 0, 0, 400, 400); fs.writeFileSync(process.env.BIG, bb.toBuffer('image/png')) } fs.writeFileSync(out, big.toBuffer('image/png')) }
})();
