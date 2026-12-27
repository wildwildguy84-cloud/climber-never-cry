// 3판 페이지를 가짜 화면에서 돌려 보기: 닿는 홀드를 찍어 오르고, 화면을 그림으로 남긴다
const { createCanvas, loadImage } = require('/home/claude/headless/node_modules/@napi-rs/canvas');
const fs = require('fs'), html = fs.readFileSync('/home/claude/hires/v3/climb-hires-test.html', 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const cv = createCanvas(390, 700); let handler = null; const els = {};
cv.addEventListener = (n, f) => { handler = f }; cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 700 });
global.window = global; global.location = { search: '', replace() {} }; global.fetch = () => Promise.resolve({ ok: false });
global.document = { getElementById: id => id === 'cv' ? cv : (els[id] = els[id] || { style: {}, textContent: '', addEventListener() {} }), createElement: () => createCanvas(10, 10) };
global.Image = class { set src(v) { loadImage(v).then(im => { this.im = im; this.width = im.width; this.height = im.height; this.onload() }) } };
const C2 = cv.getContext('2d'); const od = C2.drawImage.bind(C2); C2.drawImage = (im, ...a) => od(im.im || im, ...a);
let now = 0; global.performance = { now: () => now }; const rafs = []; global.requestAnimationFrame = f => rafs.push(f);
const origCreate = global.document.createElement; global.document.createElement = () => { const c = createCanvas(10, 10); const g = c.getContext('2d'); const d0 = g.drawImage.bind(g); g.drawImage = (im, ...a) => d0(im.im || im, ...a); return c };
for (const s of scripts.slice(1)) (new Function("module", "require", s))(undefined, undefined);
const tick = ms => { now += ms; rafs.splice(0).forEach(f => f(now)) };
(async () => {
  await new Promise(r => setTimeout(r, 800)); for (let i = 0; i < 5; i++) tick(16);
  const G = () => window.__c3.G; let taps = 0, ok = 0;
  for (let k = 0; k < 14; k++) {
    const r = CLIMB3.reachableHolds(G().st, G().Wl); if (!r.length) break;
    const st = G().st; const low = [0, 1, 2, 3].sort((a, b) => st.c[b][1] - st.c[a][1]);
    const best = r.map(h => [h, CLIMB3.moves(st, h)[0]]).sort((A, B) => (A[1].st.c[A[1].m][1] - st.c[A[1].m][1]) - (B[1].st.c[B[1].m][1] - st.c[B[1].m][1]) + (low.indexOf(A[1].m) - low.indexOf(B[1].m)) * 6)[0][0];
    // 화면 좌표로 바꿔 찍기
    for (let i = 0; i < 40; i++) tick(16);
    const camx = 0; const tw = (h) => { const r2 = cv.getBoundingClientRect(); return h };
    const [wx, wy] = best; const W = 390, H = 700, Z = 2;
    // page3의 toWorld 역변환: 카메라는 page 안에서만 알 수 있어 찍을 자리를 직접 계산한다
    const camP = (() => { const s = G().st; return [s.torso[0] + 24, s.torso[1] + 70] })();
    handler({ clientX: (wx - Math.round(camP[0])) * Z + W / 2, clientY: (wy + 4 - Math.round(camP[1])) * Z + H * 0.55 }); taps++;
    for (let i = 0; i < 30; i++) tick(30);
    if (els.toast) ok += (els.toast.textContent === '' || !/닿지|이미/.test(els.toast.textContent)) ? 1 : 0;
  }
  for (let i = 0; i < 60; i++) tick(16);
  fs.writeFileSync('/tmp/v3_shot.png', cv.toBuffer('image/png'));
  console.log({ taps, ok, height: els.h && els.h.textContent, moves: els.n && els.n.textContent, toast: els.toast && els.toast.textContent });
})();
setTimeout(() => {
  const st = window.__c3.G.st; const cam = [st.torso[0] + 24, st.torso[1] + 70];
  const pts = st.c.map(h => [Math.round((h[0] - Math.round(cam[0])) * 2 + 195), Math.round((h[1] - Math.round(cam[1])) * 2 + 385)]);
  fs.writeFileSync('/tmp/v3_pts.json', JSON.stringify(pts));
}, 3000);
