// 시작 장면(곧게 선 기본 자세)의 발을 찍는다. node startfoot.js <dir> <out.png> <m>
const dir = process.argv[2], out = process.argv[3], m = +process.argv[4], fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  const st = s.st; img.pose[st.pose] = await loadImage(D.img[st.pose]);
  const cv = createCanvas(Dr.W, Dr.H), ctx = cv.getContext('2d'); const S = { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1]] };
  Dr.draw(ctx, S, img, 1000); const h = st.holds[m];
  const x = Math.round((h[0] - S.cam[0]) * 2 + Dr.W / 2), y = Math.round((h[1] - S.cam[1]) * 2 + Dr.H * 0.6);
  const c = createCanvas(80, 90); c.getContext('2d').drawImage(cv, x - 40, y - 70, 80, 90, 0, 0, 80, 90); fs.writeFileSync(out, c.toBuffer('image/png')); console.log(st.pose);
})();
