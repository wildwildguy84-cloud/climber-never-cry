// 놀이 장면 전체를 몇 장 찍는다. node fullshot.js <dir> <out.png>
const dir = process.argv[2], out = process.argv[3], fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  const shots = []; const warm = createCanvas(Dr.W, Dr.H);
  for (const [seed0, n] of [[3, 3], [3, 4], [5, 30], [8, 12], [11, 20], [13, 7]]) {
    let seed = seed0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
    const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
    let st = s.st; for (let i = 0; i < n; i++) { const r = C.reachable(st, F.holds); if (!r.length) break; st = C.advance(st, r[Math.floor(rnd() * r.length)]) }
    img.pose[st.pose] = await loadImage(D.img[st.pose]); shots.push([st, F]);
    Dr.draw(warm.getContext('2d'), { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1]] }, img, 1000);
  }
  await new Promise(r => setTimeout(r, 300));
  const SC = +(process.env.SC || 0.5), big = createCanvas(shots.length * Dr.W * SC, Dr.H * SC * 0.62), b = big.getContext("2d");
  shots.forEach(([st, F], i) => { const cv = createCanvas(Dr.W, Dr.H); Dr.draw(cv.getContext('2d'), { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1]] }, img, 1000);
    b.drawImage(cv, 0, Dr.H * 0.25, Dr.W, Dr.H * 0.62, i * Dr.W * SC, 0, Dr.W * SC, Dr.H * SC * 0.62); console.log(st.pose) });
  fs.writeFileSync(out, big.toBuffer('image/png'));
})();
