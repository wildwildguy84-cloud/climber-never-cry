const { createCanvas, loadImage } = require('/home/claude/headless/node_modules/@napi-rs/canvas');
global.CLIMB_DATA = require('./data_node.js'); const C = require('./climb.js'); const Dr = require('./draw.js'); const fs = require('fs');
(async () => {
  const img = { pose: {}, holds: [], wall: await loadImage('/home/claude/climber-never-cry/prototype/assets/holds-pixel/wall.png') };
  for (const k of C.KEYS) img.pose[k] = await loadImage(Buffer.from(C.img[k].split(',')[1], 'base64'));
  for (const u of C.holdImgs) img.holds.push(await loadImage(Buffer.from(u.split(',')[1], 'base64')));
  let s = C.start(); let st = s.st, wall = s.wall; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const shots = [5, 14, 26, 40]; const out = [];
  for (let i = 0; i <= 40; i++) {
    const cand = C.choices(st, wall, 3, rnd); for (const c of cand) wall = C.wallWith(wall, c);
    if (shots.includes(i)) {
      const cv = createCanvas(390, 700), ctx = cv.getContext('2d');
      Dr.draw(ctx, { st, wall, cand, tween: null, cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1] - 40] }, img, 0);
      ctx.fillStyle = '#f5e7d3'; ctx.font = 'bold 16px sans-serif'; ctx.fillText((-st.off[1] / 30).toFixed(1) + 'm   ' + i + '번   ' + C.P[st.pose].name, 12, 24);
      out.push(cv);
    }
    const c = cand[Math.floor(rnd() * cand.length)]; st = C.advance(st, c);
  }
  const sheet = createCanvas(390 * out.length + 10 * (out.length - 1), 700), sc = sheet.getContext('2d'); sc.fillStyle = '#14101f'; sc.fillRect(0, 0, sheet.width, 700);
  out.forEach((c, i) => sc.drawImage(c, i * 400, 0));
  fs.writeFileSync('/mnt/project-files/등산왕/climb-test/phone-390x700.png', sheet.toBuffer('image/png'));
  fs.writeFileSync('/home/claude/scripts/phone.png', sheet.toBuffer('image/png'));
})();
