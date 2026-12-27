// 고치기 전·후 비교 GIF: 같은 길을 왼쪽은 지금 방식(새 자세 그림을 미끄러뜨림), 오른쪽은 사이 프레임으로.
const { createCanvas, loadImage } = require('/home/claude/headless/node_modules/@napi-rs/canvas');
global.CLIMB_DATA = require('./data_node.js'); const C = require('./climb.js'); const Dr = require('./draw.js'); const fs = require('fs');
const OUT = process.argv[2] || '/tmp/g2', N = +(process.argv[3] || 24), SEED = +(process.argv[4] || 37);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const img = { pose: {}, holds: [], wall: await loadImage('/home/claude/climber-never-cry/prototype/assets/holds-pixel/wall.png') };
  for (const k of C.KEYS) img.pose[k] = await loadImage(Buffer.from(C.img[k].split(',')[1], 'base64'));
  for (const u of C.holdImgs) img.holds.push(await loadImage(Buffer.from(u.split(',')[1], 'base64')));
  let { st, wall } = C.start(); let seed = SEED; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const recent = []; let f = 0, cam = [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1] - 40]; const durs = [];
  const panel = (ctx, x0, S, title) => {
    const cv = createCanvas(390, 700), c2 = cv.getContext('2d'); Dr.draw(c2, S, img, 300);
    ctx.drawImage(cv, 60, 180, 270, 470, x0, 30, 270, 470);
    ctx.fillStyle = '#f5e7d3'; ctx.font = 'bold 15px "WenQuanYi Zen Hei", sans-serif'; ctx.fillText(title, x0 + 8, 21);
  };
  const shot = (L, R, label, ms) => {
    const cv = createCanvas(550, 530), ctx = cv.getContext('2d'); ctx.fillStyle = '#14101f'; ctx.fillRect(0, 0, 550, 530);
    panel(ctx, 0, L, '지금'); panel(ctx, 280, R, '고친 뒤');
    ctx.fillStyle = '#cfbfb4'; ctx.font = '13px "WenQuanYi Zen Hei", sans-serif'; ctx.fillText(label, 8, 520);
    fs.writeFileSync(`${OUT}/f${String(f++).padStart(4, '0')}.png`, cv.toBuffer('image/png')); durs.push(ms);
  };
  let stand = 0;
  for (let i = 0; i < N; i++) {
    const cand = C.choices(st, wall, 3, rnd); if (!cand.length) break; for (const c of cand) wall = C.wallWith(wall, c);
    const lab = c => C.label(c.pose); const cnt = {}; for (const r of recent) cnt[r] = (cnt[r] || 0) + 1;
    // 올라서는 수를 자주 보이도록, 몸이 많이 올라가는 수를 앞에 둔다
    const val = c => -(c.off[1] - st.off[1]) * 2 + (recent.slice(-3).includes(lab(c)) ? -6 : 0) - (cnt[lab(c)] || 0);
    const pick = cand.slice().sort((a, b) => val(b) - val(a))[0];
    const fr = C.betweenFrames(st, pick), up = pick.off[1] - st.off[1] <= -14; if (up) stand++;
    const nst = C.advance(st, pick), ncam = [nst.off[0] + Dr.PEL[0], nst.off[1] + Dr.PEL[1] - 40];
    const tag = (i + 1) + '번 ' + ['왼손', '오른발', '오른손', '왼발'][pick.moved[0]] + ' → ' + C.P[pick.pose].name + (up ? '  (올라서기, 사이 프레임 ' + fr.length + '장)' : '');
    shot({ st, wall, cand, tween: null, cam }, { st, wall, cand, tween: null, cam }, tag, up ? 500 : 350);
    const slots = 3;
    for (let j = 1; j <= slots; j++) {
      const a = j / slots, cc = [cam[0] + (ncam[0] - cam[0]) * a, cam[1] + (ncam[1] - cam[1]) * a];
      const L = { st: nst, wall, cand: [], tween: { from: st.off, to: nst.off, a: j === slots ? 1 : a }, cam: cc };
      let R;
      if (fr.length && j < slots) { const k = Math.min(fr.length - 1, Math.floor((j - 1) * fr.length / (slots - 1))); R = { st: { pose: fr[k].pose, off: fr[k].off }, wall, cand: [], tween: null, cam: cc } }
      else R = (fr.length ? { st: nst, wall, cand: [], tween: null, cam: cc } : L);
      shot(L, R, tag, up ? 160 : 80);
    }
    cam = ncam; st = nst; recent.push(lab(pick));
  }
  fs.writeFileSync(OUT + '/durs.json', JSON.stringify(durs));
  console.log(f, 'frames, stand-ups', stand);
})();
