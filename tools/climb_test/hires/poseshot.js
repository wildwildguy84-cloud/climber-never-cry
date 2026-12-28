// 자세를 홀드(닿는 자리)와 함께 게임 화면 그대로 그려 폰 크기로 모은다. node poseshot.js <dir> <out.png> pose1 pose2 ...
const dir = process.argv[2], out = process.argv[3], poses = process.argv.slice(4), fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  for (const k of poses) img.pose[k] = await loadImage(D.img[k]);
  const warm = createCanvas(Dr.W, Dr.H); const P0 = D.poses[poses[0]];
  Dr.draw(warm.getContext('2d'), { st: { pose: poses[0], off: [0, 0], holds: P0.tips.map(t => t && t.slice()), hist: [] }, wall: [], cand: [], cam: [0, 0] }, img, 1000); await new Promise(r => setTimeout(r, 300));
  const cw = 300, ch = 420, big = createCanvas(poses.length * cw * 2, ch * 2), b = big.getContext('2d'); b.imageSmoothingEnabled = false;
  poses.forEach((pose, i) => { const P = D.poses[pose]; const st = { pose, off: [0, 0], holds: P.tips.map(t => t && t.slice()), hist: [pose] };
    const cv = createCanvas(Dr.W, Dr.H); Dr.draw(cv.getContext('2d'), { st, wall: st.holds.filter(Boolean), cand: [], cam: [Dr.PEL[0], Dr.PEL[1] - 20] }, img, 1000);
    b.drawImage(cv, (Dr.W - cw) / 2, 160, cw, ch, i * cw * 2, 0, cw * 2, ch * 2) });
  fs.writeFileSync(out, big.toBuffer('image/png'));
})();
