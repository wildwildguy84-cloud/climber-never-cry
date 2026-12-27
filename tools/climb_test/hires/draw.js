// 시험판 그리기 (브라우저와 노드 둘 다에서 쓴다). 2픽셀 = 1도트라 그림 위치는 늘 짝수 픽셀에 맞춘다.
(function (root) {
  const W = 390, H = 700;
  const ev = v => Math.round(v);   // 고해상도 샘플: 1픽셀 = 1도트
  const Z = 2;   // 화면을 두 배로 당겨 보여 준다
  function holdIndex(h, n) { const k = (Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663); return ((k % n) + n) % n }
  const PEL = [102.6, 99.75];   // 자세 그림 안의 골반 자리
  function draw(ctx, S, img, t) {
    // S: {st, wall, cand, tween:{from:[x,y], to:[x,y], a:0..1}, cam:[x,y]}
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(Z, 0, 0, Z, W / 2 * (1 - Z), H * 0.6 * (1 - Z));
    const cx = ev(Math.round(S.cam[0])), cy = ev(Math.round(S.cam[1]));
    const sx = x => ev(Math.round(x - cx + W / 2)), sy = y => ev(Math.round(y - cy + H * 0.6));
    // 벽
    const wall = img.wall, tw = wall.width;
    const ox = ((sx(0) % tw) + tw) % tw - tw, oy = ((sy(0) % tw) + tw) % tw - tw;
    for (let y = oy; y < H; y += tw) for (let x = ox; x < W; x += tw) ctx.drawImage(wall, x, y);
    // 홀드 (자리로 모양·색이 정해진다)
    for (const h of S.wall) {
      const hx = sx(h[0]), hy = sy(h[1]); if (hx < -40 || hx > W + 40 || hy < -40 || hy > H + 40) continue;   // 화면 밖 홀드는 안 그린다
      const hi = img.holds[holdIndex(h, img.holds.length)];
      const isHand = h.hand; const dy = 4;
      const ht = img.holdTop && img.holdTop[holdIndex(h, img.holds.length)];   // 홀드 윗면 가운데를 홀드 자리에 맞춘다 (손발이 윗면에 닿게)
      if (ht) ctx.drawImage(hi, sx(h[0]) - Math.round(ht[0]), sy(h[1]) - ht[1]); else ctx.drawImage(hi, sx(h[0]) - 15, sy(h[1]) - 15 + dy);
    }
    // 고를 수 있는 홀드: 은색 테두리가 깜빡인다 (2픽셀 도트)
    const blink = (Math.floor(t / 260) % 2) === 0;
    for (const c of S.cand) for (const m of c.moved) {
      const h = c.holds[m], x = sx(h[0]), y = sy(h[1]) + 4;
      ctx.fillStyle = blink ? '#f5e7d3' : '#cfbfb4';
      for (let a = 0; a < 20; a++) {
        const th = a / 20 * Math.PI * 2, rx = 16, ry = 12;
        ctx.fillRect(ev(Math.round(x + Math.cos(th) * rx)), ev(Math.round(y + Math.sin(th) * ry)), 2, 2);
      }
    }
    // 찍은 홀드(가는 중): 금색 테두리
    if (S.target) {
      const h = S.target, x = sx(h[0]), y = sy(h[1]) + 4; ctx.fillStyle = (Math.floor(t / 200) % 2) ? '#f2c14e' : '#c99a2e';
      for (let a = 0; a < 24; a++) { const th = a / 24 * Math.PI * 2; ctx.fillRect(ev(Math.round(x + Math.cos(th) * 18)), ev(Math.round(y + Math.sin(th) * 14)), 2, 2) }
    }
    // 안 닿는 홀드를 눌렀을 때: 빨간 테두리가 잠깐 깜빡인다
    if (S.deny && t - S.deny.t0 < 500 && (Math.floor((t - S.deny.t0) / 125) % 2) === 0) {
      const h = S.deny.h, x = sx(h[0]), y = sy(h[1]) + 4; ctx.fillStyle = '#d0463c';
      for (let a = 0; a < 20; a++) { const th = a / 20 * Math.PI * 2; ctx.fillRect(ev(Math.round(x + Math.cos(th) * 16)), ev(Math.round(y + Math.sin(th) * 12)), 2, 2) }
    }
    // 사람
    const tw2 = S.tween; let off = S.st.off;
    if (tw2 && tw2.a < 1) { const e = tw2.a * tw2.a * (3 - 2 * tw2.a); off = [tw2.from[0] + (tw2.to[0] - tw2.from[0]) * e, tw2.from[1] + (tw2.to[1] - tw2.from[1]) * e] }
    const sp = img.pose[S.st.pose];
    ctx.drawImage(sp, sx(off[0]), sy(off[1]));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  const api = { draw, W, H, PEL, ev, Z };
  if (typeof module !== 'undefined') module.exports = api; else root.CLIMB_DRAW = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
