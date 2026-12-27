// 다리 자세(label)마다 한 장면씩 골라, 지금 게임에서 발이 어떻게 그려지는지 크게 찍는다. node footshot.js <dir> <outdir>
const dir = process.argv[2], outd = process.argv[3], fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  const got = {}, info = [];
  for (let seed0 = 1; seed0 < 60 && Object.keys(got).length < 12; seed0++) {
    let seed = seed0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
    const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
    let st = s.st;
    for (let i = 0; i < 40; i++) {
      const r = C.reachable(st, F.holds); if (!r.length) break; st = C.advance(st, r[Math.floor(rnd() * r.length)]);
      const lab = D.poses[st.pose].label; if (!got[lab]) got[lab] = [st, F];
    }
  }
  for (const lab in got) {
    const [st, F] = got[lab]; img.pose[st.pose] = await loadImage(D.img[st.pose]);
    const cv = createCanvas(Dr.W, Dr.H), ctx = cv.getContext('2d'); const S = { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1]] };
    Dr.draw(ctx, S, img, 1000);
    for (const m of [1, 3]) { const h = st.holds[m]; if (!h) continue;
      const x = Math.round((h[0] - S.cam[0]) * 2 + Dr.W / 2), y = Math.round((h[1] - S.cam[1]) * 2 + Dr.H * 0.6);
      const c = createCanvas(80, 90); c.getContext('2d').drawImage(cv, x - 40, y - 70, 80, 90, 0, 0, 80, 90);
      fs.writeFileSync(`${outd}/foot-${lab}-m${m}.png`, c.toBuffer('image/png')); info.push([lab, m, st.pose, h.slice(0, 2)]) }
  }
  console.log(JSON.stringify(info));
})();
