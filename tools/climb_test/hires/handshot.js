// 새 손 확인 그림: 정해진 장면에서 손이 편 손 → 접힌 손으로 바뀌는 단계를 크게 찍는다. node handshot.js <dir> <out.png>
const dir = process.argv[2], out = process.argv[3], fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  // 손 그림 미리 읽기 (한 번 그려 캐시를 채운 뒤 기다림)
  const scenes = []; const steps = [-1, 0, 40, 80, 120, 200];
  for (const n of [0, 3, 6, 9, 14]) {
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
    const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
    let st = s.st; for (let i = 0; i < n; i++) { const r = C.reachable(st, F.holds); if (!r.length) break; st = C.advance(st, r.sort((a, b) => a.off[1] - b.off[1])[0]) }
    img.pose[st.pose] = await loadImage(D.img[st.pose]); scenes.push([st, F]);
  }
  const warm = createCanvas(Dr.W, Dr.H);
  for (const [st, F] of scenes) for (const e of steps) Dr.draw(warm.getContext('2d'), { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1]], grab: { 0: 1000 - e, 2: 1000 - e } }, img, 1000);
  await new Promise(r => setTimeout(r, 300));
  const cw = 70, ch = 60, Z = 5, big = createCanvas(steps.length * cw * Z * 2 + 20, scenes.length * ch * Z + 10), b = big.getContext('2d'); b.imageSmoothingEnabled = false;
  b.fillStyle = '#464248'; b.fillRect(0, 0, big.width, big.height);
  scenes.forEach(([st, F], r) => steps.forEach((e, c) => {
    const cv = createCanvas(Dr.W, Dr.H), ctx = cv.getContext('2d'); const S = { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1]], grab: { 0: 1000 - e, 2: 1000 - e } };
    Dr.draw(ctx, S, img, 1000);
    [0, 2].forEach((m, j) => { const h = st.holds[m]; if (!h) return;
      const x = Math.round((h[0] - S.cam[0]) * 2 + Dr.W / 2), y = Math.round((h[1] - S.cam[1]) * 2 + Dr.H * 0.6);
      b.drawImage(cv, x - cw / 2, y - 24, cw, ch, (c * 2 + j) * cw * Z + (j ? 0 : 10), r * ch * Z + 5, cw * Z, ch * Z) });
  }));
  fs.writeFileSync(out, big.toBuffer('image/png')); console.log('ok', scenes.map(s => s[0].pose).join(' '));
})();
