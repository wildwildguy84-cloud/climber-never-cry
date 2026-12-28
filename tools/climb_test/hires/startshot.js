// 시작 자세와 첫 두 수에 갈 수 있는 모든 자리를 게임 화면 그대로(폰 크기) 그려 모은다. node startshot.js <dir> <out.png> [seed]
const dir = process.argv[2], out = process.argv[3], SEED = +(process.argv[4] || 11), fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u); for (const k in D.img) img.pose[k] = await loadImage(D.img[k]);
  let seed = SEED; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
  Dr.draw(createCanvas(Dr.W, Dr.H).getContext('2d'), { st: s.st, wall: F.holds, cand: [], cam: [0, 0] }, img, 100000); await new Promise(r => setTimeout(r, 300));
  const shots = []; const shot = (st) => { const cv = createCanvas(Dr.W, Dr.H); Dr.draw(cv.getContext('2d'), { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1] - 40] }, img, 100000); shots.push([st.pose, cv]) };
  shot(s.st); const r1 = C.reachable(s.st, F.holds);
  for (const c of r1) { const st1 = C.advance(s.st, c); shot(st1); for (const c2 of C.reachable(st1, F.holds).slice(0, 2)) shot(C.advance(st1, c2)) }
  const cw = 260, ch = 300, cols = 6, big = createCanvas(cols * cw, Math.ceil(shots.length / cols) * ch), b = big.getContext('2d');
  shots.forEach(([p, cv], i) => b.drawImage(cv, (Dr.W - cw) / 2, 400, cw, ch, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch));
  fs.writeFileSync(out, big.toBuffer('image/png')); console.log(shots.length, shots.map(x => x[0]).join(' '));
})();
