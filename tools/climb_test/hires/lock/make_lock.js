// 잠근 부분의 기준 만들기 / 비교하기. node make_lock.js save|check <dir>
// 잠근 부분: 신발 그림·색, 확정된 발 3가지(뒤꿈치 든·낮춘 신발, 바깥 모서리), 홀드 그림과 놓는 자리(처음 고해상도 샘플), 손 그림(새 손 7단계), 자세 칸·골반 자리, 정해진 장면 두 개의 발·손 확대 픽셀
const mode = process.argv[2], dir = process.argv[3] || '/home/claude/hires', fs = require('fs'), crypto = require('crypto');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js'), Dr = require(dir + '/draw.js');
const md5 = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 12);
const src = fs.readFileSync(dir + '/draw.js', 'utf8');
const shoeLine = (src.match(/const SHOE = .*;/) || [''])[0] + (src.match(/const SHOE_C = .*;/) || [''])[0];
const shoeV = (src.match(/const SHOE_TIP = .*;/) || [''])[0] + (src.match(/const SHOE_SMEAR = .*;/) || [''])[0];
const holdLine = (src.match(/ctx\.drawImage\(hi, sx\(h\[0\]\) - 15, sy\(h\[1\]\) - 15 \+ dy\)/) || [''])[0];
const hands = Object.keys(D.handImg || {}).sort().map(k => D.handImg[k].join(','));   // 손 그림: 새 손 7단계 (12-27 사용자 확정)
const facts = { shoe: md5(shoeLine), shoe3: md5(shoeV), holds: md5(D.holds.join('')), holdPlace: holdLine ? 'first-sample' : 'changed', hands7: md5(hands.join('|')), PEL: JSON.stringify(Dr.PEL), footLift: D.footLift || 0 };
(async () => {
  const img = { pose: {}, holds: [], holdTop: D.holdTop }; img.wall = await loadImage(fs.readFileSync('/tmp/wall_src.txt', 'utf8'));
  for (const [i, u] of D.holds.entries()) img.holds[i] = await loadImage(u);
  const crops = {};
  for (const [seed0, n] of [[7, 3], [7, 9]]) {
    let seed = seed0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
    const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
    let st = s.st; for (let i = 0; i < n; i++) { const r = C.reachable(st, F.holds); if (!r.length) break; st = C.advance(st, r.sort((a, b) => a.off[1] - b.off[1])[0]) }
    img.pose[st.pose] = await loadImage(D.img[st.pose]);
    const cv = createCanvas(Dr.W, Dr.H), ctx = cv.getContext('2d'); const S = { st, wall: F.holds, cand: [], cam: [st.off[0] + Dr.PEL[0], st.off[1] + Dr.PEL[1]] };
    Dr.draw(ctx, S, img, 1000);
    st.holds.forEach((h, m) => { if (!h) return; const x = Math.round((h[0] - S.cam[0]) * 2 + Dr.W / 2), y = Math.round((h[1] - S.cam[1]) * 2 + Dr.H * 0.6);
      const c = createCanvas(56, 52); c.getContext('2d').drawImage(cv, x - 28, y - 34, 56, 52, 0, 0, 56, 52); crops[`s${n}-m${m}`] = c });
  }
  // 확정된 발 3가지(12-27): 사용자가 본 그림의 자세를, 닿는 자리에 홀드를 두고 그린다 (무작위 없음)
  for (const [pose, m] of [['leg1hR+arm5-arm5', 3], ['stem', 1], ['stem', 3], ['leg2hL+arm2-arm2', 1]]) {
    const P = D.poses[pose]; img.pose[pose] = await loadImage(D.img[pose]);
    const st = { pose, off: [0, 0], holds: P.tips.map(t => t && t.slice()), hist: [pose] };
    const cv = createCanvas(Dr.W, Dr.H), ctx = cv.getContext('2d'); const S = { st, wall: st.holds.filter(Boolean), cand: [], cam: [Dr.PEL[0], Dr.PEL[1]] };
    Dr.draw(ctx, S, img, 1000); const h = st.holds[m];
    const x = Math.round((h[0] - S.cam[0]) * 2 + Dr.W / 2), y = Math.round((h[1] - S.cam[1]) * 2 + Dr.H * 0.6);
    const c = createCanvas(56, 52); c.getContext('2d').drawImage(cv, x - 28, y - 34, 56, 52, 0, 0, 56, 52); crops[`v-${P.label}-m${m}`] = c;
  }
  const L = dir + '/lock/';
  if (mode === 'save') {
    fs.writeFileSync(L + 'facts.json', JSON.stringify(facts, null, 1));
    for (const k in crops) fs.writeFileSync(L + k + '.png', crops[k].toBuffer('image/png'));
    console.log('저장', facts); return;
  }
  const ref = JSON.parse(fs.readFileSync(L + 'facts.json', 'utf8')); let bad = 0;
  for (const k in ref) { const same = ref[k] === facts[k]; if (!same) bad++; console.log((same ? '같음' : '달라짐') + ' · ' + k) }
  for (const k in crops) {
    const a = crops[k].getContext('2d').getImageData(0, 0, 56, 52).data; const im = await loadImage(fs.readFileSync(L + k + '.png'));
    const c = createCanvas(56, 52); c.getContext('2d').drawImage(im, 0, 0); const b = c.getContext('2d').getImageData(0, 0, 56, 52).data;
    let diff = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) diff++;
    if (diff) bad++; console.log((diff ? `달라짐(${diff}픽셀)` : '같음') + ' · 손발 확대 ' + k);
  }
  if (bad) { console.log('잠근 부분이 달라졌어요. 올리지 마세요.'); process.exit(1) }
  console.log('잠근 부분 모두 같음');
})();
