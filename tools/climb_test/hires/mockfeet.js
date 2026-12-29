// 정강이만 굽히기 + 홀드 모양별 딛기 시안. shinbend.py 결과에서 모양마다 정강이 하나를 골라, 그 모양의 발 자리에 맞는 신발로 딛는다. 게임엔 안 씀.
// node mockfeet.js <dir> <mockdir> <out.png>
const dir = process.argv[2], md = process.argv[3], out = process.argv[4], base = 'N-arm5-arm5', fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, Dr = require((process.env.DRAWDIR || dir) + '/draw.js'); D.shoeSole.TOE = { h: 13, w: 14, cols: [7, 8, 9, 10] };
const M = JSON.parse(fs.readFileSync(md + '/mock.json', 'utf8'));
const HN = D.holds.length, hIdx = h => (((Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663)) % HN + HN) % HN;
// 모양: 그림 번호 묶음(8개씩), 발 자리 열, 신발, 쓸 정강이
const F = [
  { g: 0, fx: 16, V: undefined, sole: 'SHOE', shin: 'mock-m3-a-10-s1.00' },
  { g: 1, fx: 15, V: 'toe', sole: 'TOE', shin: 'mock-m3-a-25-s0.88' },   // 12-29: 발끝을 벽 쪽으로 홀드 윗면에, 뒤꿈치 들어 밑창 보이게, 정강이는 발끝 바로 위로 세움, 종아리 힘
  { g: 2, fx: 15, V: 'toe', sole: 'TOE', shin: 'mock-m3-a-25-s0.92' },
  { g: 3, fx: 17, V: 'smear', sole: 'SMEAR', shin: 'mock-m3-a+0-s0.94' },
  { g: 4, fx: 16, V: 'smear', sole: 'SMEAR', shin: 'mock-m3-a-10-s0.94' },
];
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  img.pose[base] = await loadImage(D.img[base]);
  const keys = [base]; const B = D.poses[base];
  for (const [j, f] of F.entries()) {
    const v = M[f.shin], P = JSON.parse(JSON.stringify(B)), m = 3; P.legcut[m] = v.legcut; P.label = 'base';
    const sh = v.shoe.slice(0, 3); if (f.V) sh[3] = f.V; P.shoes[m] = sh;
    const so = D.shoeSole[f.sole], mc = so.cols.reduce((a, c) => a + c, 0) / so.cols.length, vdx = f.V === 'tip' ? (sh[2] ? -1 : 1) : 0, vdy = f.V ? -1 : 0;
    const tx = sh[0] + vdx + mc + 15 - f.fx;
    // 홀드: 이 모양 그림이 나오는 자리, 신발 밑창이 윗면에 딱 닿는 높이
    let best = null;
    for (let r = 0; r <= 6 && !best; r++) for (let ax = -r; ax <= r && !best; ax++) for (let ay = -r; ay <= r; ay++) {
      const hx = Math.round(tx) + (ax > 1 ? 99 : ax);  if (hx > 900) continue;
      const y = Math.round(v.tip[1]) + ay, h = [hx, y], k = hIdx(h); if (Math.floor(k / 8) !== f.g) continue;
      const pr = D.holdProf[k], tops = so.cols.map(c => pr[Math.round(f.fx - mc + c)]).filter(q => q != null).sort((a, b) => a - b); if (tops.length < so.cols.length / 2) continue;
      const K = Math.min(tops.length, Math.min(4, Math.max(3, so.cols.length - 1))), top = h[1] - 11 + tops[K - 1];
      const dy = top - 1 - (sh[1] + vdy + so.h - 1), lc = P.legcut[m], nb = sh[1] + 2 + vdy - lc[0];
      if (dy < -1 || dy > Math.max(3, 9 - nb)) continue;
      best = h; break;
    }
    if (!best) { console.log('no hold for', f.g); continue }
    P.tips[m] = [best[0], best[1]];   // 홀드 발 자리가 신발 밑창 아래 (신발은 정강이 끝 제자리)
    const key = 'foot-' + f.g; D.poses[key] = P; img.pose[key] = await loadImage(fs.readFileSync(md + '/' + f.shin + '.png')); keys.push(key); f.h = best;
  }
  const warm = createCanvas(Dr.W, Dr.H); Dr.draw(warm.getContext('2d'), { st: { pose: base, off: [0, 0], holds: B.tips.map(t => t && t.slice()), hist: [] }, wall: [], cand: [], cam: [0, 0] }, img, 1000); await new Promise(r => setTimeout(r, 300));
  const cw = 260, ch = 460, Zm = 2, big = createCanvas(keys.length * cw * Zm, ch * Zm + 600), b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.fillStyle = '#1a1626'; b.fillRect(0, 0, big.width, big.height);
  keys.forEach((k, i) => { const P = D.poses[k]; const holds = P.tips.map(t => t && t.slice()); const f = F[i - 1]; if (f) holds[3] = f.h;
    const st = { pose: k, off: [0, 0], holds, hist: [k] };
    const cv = createCanvas(Dr.W, Dr.H); global.CLIMB_DBG = []; Dr.draw(cv.getContext('2d'), { st, wall: holds.filter(Boolean), cand: [], cam: [Dr.PEL[0], Dr.PEL[1] - 20] }, img, 1000); if (process.env.DBG) console.log(k, JSON.stringify(P.shoes[3]), JSON.stringify(holds[3]), hIdx(holds[3]), JSON.stringify(global.CLIMB_DBG.filter(d => d.m === 3))); global.CLIMB_DBG = null;
    b.drawImage(cv, (Dr.W - cw) / 2, 215, cw, ch, i * cw * Zm, 0, cw * Zm, ch * Zm);
    b.drawImage(cv, Dr.W / 2 - 110, 500, 150, 150, i * cw * Zm, ch * Zm, 150 * 4, 150 * 4) });
  fs.writeFileSync(out, big.toBuffer('image/png'));
})();
