// 시안 GIF용 프레임: 시험판과 같은 규칙으로 한 판 오르며, 고를 수 있는 홀드 중 최근에 안 나온 동작을 고른다.
const { createCanvas, loadImage } = require('/home/claude/headless/node_modules/@napi-rs/canvas');
global.CLIMB_DATA = require('./data_node.js'); const C = require('./climb.js'); const Dr = require('./draw.js'); const fs = require('fs');
const OUT = process.argv[2] || '/tmp/gifframes', N = +(process.argv[3] || 45), SEED = +(process.argv[4] || 11);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const img = { pose: {}, holds: [], wall: await loadImage('/home/claude/climber-never-cry/prototype/assets/holds-pixel/wall.png') };
  for (const k of C.KEYS) img.pose[k] = await loadImage(Buffer.from(C.img[k].split(',')[1], 'base64'));
  for (const u of C.holdImgs) img.holds.push(await loadImage(Buffer.from(u.split(',')[1], 'base64')));
  let { st, wall } = C.start(); let seed = SEED; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const recent = [], log = []; let f = 0;
  const shot = (S, label, hold) => {
    const cv = createCanvas(390, 700), ctx = cv.getContext('2d'); Dr.draw(ctx, S, img, hold ? 0 : 300);
    ctx.fillStyle = '#14101f'; ctx.fillRect(0, 0, 390, 34); ctx.fillStyle = '#f5e7d3'; ctx.font = 'bold 14px "WenQuanYi Zen Hei", sans-serif';
    ctx.fillText((-S.st.off[1] / 30).toFixed(1) + 'm   ' + label, 12, 23);
    fs.writeFileSync(`${OUT}/f${String(f++).padStart(4, '0')}.png`, cv.toBuffer('image/png'));
  };
  let cam = [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1] - 40];
  for (let i = 0; i < N; i++) {
    const cand = C.choices(st, wall, 3, rnd); if (!cand.length) { log.push('막힘'); break }
    for (const c of cand) wall = C.wallWith(wall, c);
    const lab = c => C.label(c.pose);
    const cnt = {}; for (const r of recent) cnt[r] = (cnt[r] || 0) + 1;
    const val = c => -(c.off[1] - st.off[1]) * 0.3 + (recent.slice(-3).includes(lab(c)) ? -15 : 0) - (cnt[lab(c)] || 0) * 2;
    const pick = cand.slice().sort((a, b) => val(b) - val(a))[0];
    const name = C.P[pick.pose].name, limb = ['왼손', '오른발', '오른손', '왼발'][pick.moved[0]];
    shot({ st, wall, cand, tween: null, cam }, (i + 1) + '번  ' + limb + ' → ' + name, true);
    const from = st.off, nst = C.advance(st, pick), ncam = [nst.off[0] + Dr.PEL[0], nst.off[1] + Dr.PEL[1] - 40];
    for (const a of [0.34, 0.67]) {
      const cc = [cam[0] + (ncam[0] - cam[0]) * a, cam[1] + (ncam[1] - cam[1]) * a];
      shot({ st: nst, wall, cand: [], tween: { from, to: nst.off, a }, cam: cc }, (i + 1) + '번  ' + limb + ' → ' + name, false);
    }
    cam = ncam; st = nst; recent.push(lab(pick)); log.push(lab(pick) + ':' + pick.moved.length);
  }
  shot({ st, wall, cand: [], tween: null, cam }, '끝', true);
  console.log(f, 'frames', log.join(' '));
})();
