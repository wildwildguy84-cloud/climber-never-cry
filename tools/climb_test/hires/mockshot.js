// 무릎 아래 굽히기 시안 그리기: shinbend.py가 만든 그림을 기본 자세에 넣어 홀드와 함께 게임 화면 그대로 그린다. node mockshot.js <dir> <mockdir> <out.png> [base]
const dir = process.argv[2], md = process.argv[3], out = process.argv[4], base = process.argv[5] || 'N-arm5-arm5', fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, Dr = require(dir + '/draw.js'); let C = null; try { C = require(dir + '/climb.js') } catch (e) {}
const M = JSON.parse(fs.readFileSync(md + '/mock.json', 'utf8')); const keys = [base, ...Object.keys(M)];
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  img.pose[base] = await loadImage(D.img[base]);
  for (const k in M) { const P = JSON.parse(JSON.stringify(D.poses[base])); const v = M[k]; P.legcut[v.m] = v.legcut; P.shoes[v.m] = v.shoe; P.tips[v.m] = v.tip; P.label = 'base'; D.poses[k] = P;
    // 시안 홀드: 밑창이 실제로 붙는 홀드 모양이 나오는 자리로 (게임 규칙 soleOk 그대로)
    if (C) { let best = null; for (let r = 0; r <= 4 && !best; r++) for (let ax = -r; ax <= r && !best; ax++) for (const ay of [-r, r, 0]) { const h = [P.tips[v.m][0] + ax, P.tips[v.m][1] + ay]; const pr = D.holdProf && D.holdProf[(((Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663)) % D.holds.length + D.holds.length) % D.holds.length]; if (C.soleOk(P, v.m, h, 0, 0) && (!pr || pr.filter(x => x != null).length >= 14)) { best = h; break } } if (best) P.tips[v.m] = best } img.pose[k] = await loadImage(fs.readFileSync(md + '/' + k + '.png')) }
  const warm = createCanvas(Dr.W, Dr.H); Dr.draw(warm.getContext('2d'), { st: { pose: base, off: [0, 0], holds: D.poses[base].tips.map(t => t && t.slice()), hist: [] }, wall: [], cand: [], cam: [0, 0] }, img, 1000); await new Promise(r => setTimeout(r, 300));
  const cw = 260, ch = 460, Zm = 2, big = createCanvas(keys.length * cw * Zm, ch * Zm + 200 * 3), b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.fillStyle = '#1a1626'; b.fillRect(0, 0, big.width, big.height);
  keys.forEach((k, i) => { const P = D.poses[k]; const st = { pose: k, off: [0, 0], holds: P.tips.map(t => t && t.slice()), hist: [k] };
    const cv = createCanvas(Dr.W, Dr.H); Dr.draw(cv.getContext('2d'), { st, wall: st.holds.filter(Boolean), cand: [], cam: [Dr.PEL[0], Dr.PEL[1] - 20] }, img, 1000);
    b.drawImage(cv, (Dr.W - cw) / 2, 215, cw, ch, i * cw * Zm, 0, cw * Zm, ch * Zm);
    // 다리 확대 (3배)
    b.drawImage(cv, Dr.W / 2 - 100, 470, 200, 200, i * cw * Zm, ch * Zm, 200 * 3, 200 * 3) });
  fs.writeFileSync(out, big.toBuffer('image/png'));
})();
