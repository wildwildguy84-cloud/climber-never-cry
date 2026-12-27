// 고해상도 오르기 3판 화면: 벽의 아무 홀드나 찍으면, 손발이 닿을 때 그 손이나 발 하나가 옮겨 간다.
(function () {
  const B = window.BODY, C = window.CLIMB3, T = window.TORSO;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d'); const W = 390, H = 700, Z = 2;
  const img = { wall: null, holds: [], torso: null }; let loading = 3 + HOLDS.length;
  const load = (u, f) => { const im = new Image(); im.onload = () => { f(im); loading-- }; im.src = u };
  load(window.WALL_SRC, im => img.wall = im);
  HOLDS.forEach((u, i) => load(u, im => img.holds[i] = im));
  load(T.img, im => { const c = document.createElement('canvas'); c.width = T.size[0]; c.height = T.size[1]; const x = c.getContext('2d'); x.drawImage(im, 0, 0); img.torso = x.getImageData(0, 0, T.size[0], T.size[1]).data; loading-- });
  loading--;
  let G = null, anim = null, cand = [], deny = null, denyN = 0, moves = 0, toastMsg = '', toastT = 0;
  const say = m => { toastMsg = m; toastT = performance.now() };
  function holdIndex(h) { const k = (Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663); return ((k % HOLDS.length) + HOLDS.length) % HOLDS.length }
  const pb = document.createElement('canvas'); pb.width = 260; pb.height = 300; const pctx = pb.getContext('2d');
  function personAt(s) {   // 사람 그림 (월드 좌표 그대로)
    const ox = s.torso[0] - 106, oy = s.torso[1] - 110;
    const buf = B.render(T, img.torso, s, ox, oy, pb.width, pb.height);
    const id = pctx.createImageData(pb.width, pb.height); id.data.set(buf); pctx.putImageData(id, 0, 0); return [ox, oy];
  }
  function cam() { const s = anim ? anim.frames[Math.min(anim.i, anim.frames.length - 1)] : G.st; return [s.torso[0] + 24, s.torso[1] + 70] }
  let camP = null;
  function frame(t) {
    requestAnimationFrame(frame); if (!G) return;
    const s = anim ? anim.frames[Math.min(anim.i, anim.frames.length - 1)] : G.st;
    if (anim && t - anim.t > 28) { anim.i++; anim.t = t; if (anim.i >= anim.frames.length) { G.st = anim.end; anim = null; after() } }
    const target = cam(); camP = camP ? [camP[0] + (target[0] - camP[0]) * 0.15, camP[1] + (target[1] - camP[1]) * 0.15] : target;
    const cx = Math.round(camP[0]), cy = Math.round(camP[1]);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#3c3a40'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(Z, 0, 0, Z, W / 2 - cx * Z, H * 0.55 - cy * Z);
    const tw = img.wall.width; const x0 = Math.floor((cx - W / Z) / tw) * tw, y0 = Math.floor((cy - H / Z) / tw) * tw;
    for (let y = y0; y < cy + H / Z; y += tw) for (let x = x0; x < cx + W / Z; x += tw) ctx.drawImage(img.wall, x, y);
    for (const h of G.Wl.holds) { if (Math.abs(h[1] - cy) > H / Z) continue; const k = holdIndex(h), ht = HOLD_TOP[k]; ctx.drawImage(img.holds[k], Math.round(h[0] - ht[0]), Math.round(h[1] - ht[1])) }
    const blink = Math.floor(t / 260) % 2 === 0;
    ctx.fillStyle = blink ? '#f5e7d3' : '#cfbfb4';
    for (const h of cand) for (let a = 0; a < 18; a++) { const th = a / 18 * Math.PI * 2; ctx.fillRect(Math.round(h[0] + Math.cos(th) * 11), Math.round(h[1] + 4 + Math.sin(th) * 8), 1, 1) }
    if (deny && t - deny.t0 < 500 && Math.floor((t - deny.t0) / 125) % 2 === 0) { ctx.fillStyle = '#d0463c'; for (let a = 0; a < 18; a++) { const th = a / 18 * Math.PI * 2; ctx.fillRect(Math.round(deny.h[0] + Math.cos(th) * 11), Math.round(deny.h[1] + 4 + Math.sin(th) * 8), 1, 1) } }
    const [ox, oy] = personAt(s); ctx.drawImage(pb, ox, oy);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const el = document.getElementById('toast'); el.textContent = toastMsg; el.style.opacity = t - toastT < 1100 ? 1 : 0;
  }
  function hud() { document.getElementById('h').textContent = ((G.y0 - G.st.torso[1]) / 30).toFixed(1) + 'm'; document.getElementById('n').textContent = moves + '번' }
  function after() { C.extendWall(G.Wl, G.st.torso[1] - 500); cand = []; hud() }
  function reset() { G = C.start(Math.floor(Math.random() * 1e6) + 1); G.y0 = G.st.torso[1]; anim = null; cand = []; moves = 0; camP = null; hud() }
  function toWorld(px, py) {
    const r = cv.getBoundingClientRect(), x = (px - r.left) / r.width * W, y = (py - r.top) / r.height * H; const [cx, cy] = camP;
    return [(x - W / 2) / Z + Math.round(cx), (y - H * 0.55) / Z + Math.round(cy)];
  }
  cv.addEventListener('pointerdown', e => {
    if (!G || anim) return;
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    let hold = null, hd = 16; for (const q of G.Wl.holds) { const d = Math.hypot(q[0] - wx, q[1] + 4 - wy); if (d < hd) { hd = d; hold = q } }
    if (!hold) return;
    if (G.st.c.some(p => p && p[0] === hold[0] && p[1] === hold[1])) { say('이미 잡고 있는 홀드예요'); return }
    const mv = C.moves(G.st, hold);
    if (!mv.length) {
      deny = { h: hold, t0: performance.now() }; denyN++;
      if (denyN >= 2) { cand = C.reachableHolds(G.st, G.Wl); say('손발이 닿는 홀드가 반짝여요') } else say('손이나 발이 닿지 않아요');
      return;
    }
    denyN = 0; moves++; cand = [];
    anim = { frames: C.frames(G.st, mv[0], 10), i: 0, t: performance.now(), end: mv[0].st };
  });
  document.getElementById('again').addEventListener('click', reset);
  const wait = setInterval(() => { if (loading <= 0) { clearInterval(wait); reset(); requestAnimationFrame(frame) } }, 30);
  window.__c3 = { get G() { return G } };
})();
