// 어드민 패널 (고해상도 샘플): 멈추고 크게 보기, 고칠 곳 표시+메모, 손잡이로 팔다리 각도 고치기, 그립 고르기, 글로 복사.
// 도트를 직접 찍지 않는다. 팔다리는 원본 그림 픽셀을 관절에서 돌려 옮긴다(음영·근육 결 유지). 홀드는 옮기지 않는다.
(function () {
  if (typeof document === 'undefined' || !window.CLIMB_RIG) return;
  const RG = window.CLIMB_RIG, Dr = window.CLIMB_DRAW, CD = typeof CLIMB_DATA !== 'undefined' ? CLIMB_DATA : window.CLIMB_DATA;
  const KEY = 'climbAdmin.v1';
  const st = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } })();
  st.edits = st.edits || {}; st.marks = st.marks || []; st.grip = st.grip || 'auto';
  const A = window.CLIMB_ADMIN = { paused: false, open: false };
  window.CLIMB_GRIP = st.grip;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)) } catch (e) { } };
  const NAMES = ['왼팔', '오른다리', '오른팔', '왼다리'];
  const JN = m => RG.ARM(m) ? ['어깨', '팔꿈치', '손목'] : ['엉덩이', '무릎', '발목'];
  const GRIPS = [['auto', '자동(홀드에 맞춤)'], ['half', '하프크림프'], ['pocket', '포켓'], ['claw', '클로'], ['pinch', '핀치'], ['open', '그립 없음']];

  // ---------- 자세 그림 고치기 (원본 픽셀을 관절에서 돌림) ----------
  const orig = {}, joints = {}, built = {};
  function img() { return window.__climbImg }
  function srcPixels(k) {
    if (orig[k]) return orig[k];
    const im = img() && img().pose[k]; if (!im || !(im.complete || im.width)) return null;
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height); orig[k] = { im, w: c.width, h: c.height, data: d.data }; return orig[k];
  }
  function jointsOf(k) {
    if (joints[k]) return joints[k]; const o = srcPixels(k); if (!o) return null;
    const M = new Uint8Array(o.w * o.h); for (let i = 0; i < M.length; i++) M[i] = o.data[i * 4 + 3] > 0 ? 1 : 0;
    return joints[k] = RG.joints(k, CD.poses[k], M, o.w, o.h);
  }
  function rebuild(k) {
    const o = srcPixels(k), J = jointsOf(k); if (!o || !J) return;
    const E = st.edits[k]; const any = E && Object.keys(E).some(m => E[m] && (E[m].r || E[m].b));
    if (!any) { img().pose[k] = o.im; delete built[k]; return }
    const out = RG.apply(k, CD.poses[k], o.data, o.w, o.h, J, E);
    const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; c.getContext('2d').putImageData(new ImageData(out, o.w, o.h), 0, 0);
    img().pose[k] = c; built[k] = true;
  }
  // 그리기 쪽에 넘기는 값: 고친 팔다리 끝(손·발목)이 얼마나 옮겨졌는지, 신발을 몇 도 돌렸는지
  window.CLIMB_EDITOFF = function (k) {
    const E = st.edits[k]; if (!E) return null; const J = jointsOf(k); if (!J) return null; const out = {};
    for (const m of [0, 1, 2, 3]) {
      const e0 = E[m], j = J[m]; if (!e0 || !j) continue; const e = RG.clampEdit(j, e0);
      const p = RG.moveP(j, e, j.T, true); out[m] = { dx: p[0] - j.T[0], dy: p[1] - j.T[1], a: e.a || 0 };
    }
    return out;
  };
  function applyAll() { for (const k in st.edits) rebuild(k) }
  const waitImgs = setInterval(() => { const I = img(); if (!I) return; const ks = Object.keys(st.edits); if (ks.every(k => I.pose[k] && I.pose[k].complete)) { clearInterval(waitImgs); applyAll() } }, 200);

  // ---------- 화면 ----------
  const css = document.createElement('style');
  css.textContent = `#admBtn{position:absolute;top:8px;left:10px;z-index:20;background:#261f37;color:#f5e7d3;border:2px solid #cfbfb4;padding:4px 10px;font-weight:700}
#adm{position:fixed;left:0;right:0;bottom:0;z-index:30;max-height:64vh;overflow-y:auto;background:#1a1626f2;border-top:2px solid #cfbfb4;color:#f5e7d3;font:14px system-ui,sans-serif;padding:8px;display:none;touch-action:pan-y}
#adm button,#adm select{background:#261f37;color:#f5e7d3;border:1px solid #cfbfb4;padding:6px 8px;margin:2px;font-weight:700;font-size:14px}
#adm button.on{background:#f2c14e;color:#1a1626}
#admZoom{width:100%;height:44vh;display:block;image-rendering:pixelated;background:#3a3642;touch-action:none;margin:4px 0}
#admInfo{font-size:13px;opacity:.9;margin:2px 4px}
#admMarks input{width:60%;background:#261f37;color:#f5e7d3;border:1px solid #6a6867;padding:4px}
#admMarks div{margin:3px 0}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'admBtn'; btn.textContent = '관리'; document.getElementById('wrap').appendChild(btn);
  const pan = document.createElement('div'); pan.id = 'adm';
  pan.innerHTML = `<div><button id="admPause">멈춤</button><button id="admMode">손잡이</button><button id="admUndo">되돌리기</button><button id="admReset">이 자세 원래대로</button><button id="admCopy">글 복사</button><button id="admSize">크기: 전체</button><button id="admWhere">보는 곳: 가운데</button><button id="admClose">닫기</button></div>
<div>그립 <select id="admGrip">${GRIPS.map(g => `<option value="${g[0]}">${g[1]}</option>`).join('')}</select> <span id="admPose"></span></div>
<canvas id="admZoom"></canvas><div id="admInfo">주황 = 어깨·엉덩이, 파랑 = 팔꿈치·무릎, 초록 = 손발 끝, 보라 = 발목. 끌면 사람 관절이 굽는 범위 안에서만 움직여요.</div>
<div id="admMarks"></div>`;
  document.body.appendChild(pan);
  const $ = id => document.getElementById(id), zc = $('admZoom'), zx = zc.getContext('2d');
  $('admGrip').value = st.grip;
  let mode = 'handle';   // 'handle' 손잡이 | 'mark' 표시
  const undo = [];
  const snap = () => { undo.push(JSON.stringify({ edits: st.edits, marks: st.marks })); if (undo.length > 50) undo.shift() };
  btn.onclick = () => { A.open = !A.open; pan.style.display = A.open ? 'block' : 'none'; if (A.open) { A.paused = true; upd() } else A.paused = false };
  $('admClose').onclick = () => { A.open = false; A.paused = false; pan.style.display = 'none' };
  $('admPause').onclick = () => { A.paused = !A.paused; upd() };
  $('admMode').onclick = () => { mode = mode === 'handle' ? 'mark' : 'handle'; upd() };
  $('admSize').onclick = () => { si = (si + 1) % SIZES.length; $('admSize').textContent = '크기: ' + SIZES[si][1] };
  $('admWhere').onclick = () => { wi = (wi + 1) % WHERE.length; $('admWhere').textContent = '보는 곳: ' + WHERE[wi][1] };
  $('admGrip').onchange = e => { st.grip = window.CLIMB_GRIP = e.target.value; save() };
  $('admUndo').onclick = () => { const u = undo.pop(); if (!u) return; const o = JSON.parse(u); st.edits = o.edits; st.marks = o.marks; save(); applyAll(); for (const k in built) if (!st.edits[k]) rebuild(k); upd() };
  $('admReset').onclick = () => { const k = cur(); if (!k || !st.edits[k]) return; snap(); delete st.edits[k]; save(); rebuild(k); upd() };
  function upd() {
    $('admPause').textContent = A.paused ? '계속' : '멈춤'; $('admPause').className = A.paused ? 'on' : '';
    $('admMode').textContent = mode === 'handle' ? '손잡이 (눌러서 표시로)' : '표시 (눌러서 손잡이로)'; $('admMode').className = 'on';
    const k = cur(); $('admPose').textContent = k ? `자세 ${k} · 판 ${window.CLIMB_BUILD || ''}` : '';
    marksUI();
  }
  function marksUI() {
    const box = $('admMarks'); box.innerHTML = '';
    st.marks.forEach((mk, i) => {
      const d = document.createElement('div');
      d.innerHTML = `<b>${i + 1}</b> ${mk.k} (${mk.x}, ${mk.y}) <input placeholder="메모" value="${(mk.memo || '').replace(/"/g, '&quot;')}"> <button>지우기</button>`;
      d.querySelector('input').oninput = e => { mk.memo = e.target.value; save() };
      d.querySelector('button').onclick = () => { snap(); st.marks.splice(i, 1); save(); marksUI() };
      box.appendChild(d);
    });
  }
  function cur() { const S = window.__climbTest && __climbTest.S; return S && S.st.pose }

  // ---------- 크게 보기: 게임 버퍼에서 사람 둘레를 잘라 정수배로 키운다 ----------
  const SIZES = [[210, '전체'], [120, '반'], [70, '크게']], WHERE = [[97, '가운데'], [35, '위(손)'], [160, '아래(발)']]; let si = 0, wi = 0;   // 세로로 보여 줄 도트 수, 보는 곳(자세 그림 y)
  let Zm = null;   // 지금 확대 화면의 기준 (pose 좌표 → 확대 화면 좌표)
  function zoomFrame() {
    requestAnimationFrame(zoomFrame);
    if (!A.open) return; const S = window.__climbTest && __climbTest.S, V = window.__climbView; if (!S || !V) return;
    const dpr = window.devicePixelRatio || 1, r = zc.getBoundingClientRect(); const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (zc.width !== w) zc.width = w; if (zc.height !== h) zc.height = h;
    const span = SIZES[si][0], k = Math.max(1, Math.floor(Math.min(w / (span * .72), h / span))), vh = Math.floor(h / k), vw = Math.floor(w / k);
    const off = S.st.off, cx = Math.round(S.cam[0]), cy = Math.round(S.cam[1]);
    const toDot = p => [Math.round(off[0] + p[0] - cx + Dr.W / 2 / Dr.Z), Math.round(off[1] + p[1] - cy + Dr.H * 0.6 / Dr.Z)];   // pose 좌표 → 버퍼 도트
    const c = toDot([Dr.PEL[0], si ? WHERE[wi][0] : 97]); const d0 = [c[0] - Math.floor(vw / 2), c[1] - Math.floor(vh / 2)];
    zx.imageSmoothingEnabled = false; zx.fillStyle = '#3a3642'; zx.fillRect(0, 0, w, h);
    zx.drawImage(V.buf, d0[0] * Dr.Z, d0[1] * Dr.Z, vw * Dr.Z, vh * Dr.Z, 0, 0, vw * k, vh * k);
    Zm = { k, d0, toDot, dpr, rect: r };
    const P = (p) => { const q = toDot(p); return [(q[0] - d0[0] + .5) * k, (q[1] - d0[1] + .5) * k] };
    // 표시
    st.marks.forEach((mk, i) => { if (mk.k !== S.st.pose) return; const q = P([mk.x, mk.y]); zx.strokeStyle = '#f2c14e'; zx.lineWidth = 2 * dpr; zx.beginPath(); zx.arc(q[0], q[1], 5 * k, 0, 7); zx.stroke(); zx.fillStyle = '#f2c14e'; zx.font = `${13 * dpr}px sans-serif`; zx.fillText(String(i + 1), q[0] + 5 * k, q[1] - 4 * k) });
    if (mode !== 'handle') return;
    for (const hd of handles(S.st.pose)) {
      const q = P(hd.p); zx.fillStyle = hd.col; zx.strokeStyle = '#1a1626'; zx.lineWidth = 2 * dpr;
      zx.beginPath(); zx.arc(q[0], q[1], 7 * dpr, 0, 7); zx.fill(); zx.stroke();
    }
    if (drag && drag.msg) { zx.fillStyle = '#000a'; zx.fillRect(0, 0, w, 22 * dpr); zx.fillStyle = '#f5e7d3'; zx.font = `${14 * dpr}px sans-serif`; zx.fillText(drag.msg, 6 * dpr, 16 * dpr) }
  }
  requestAnimationFrame(zoomFrame);
  // 손잡이 자리 (고친 뒤 위치)
  function handles(k) {
    const J = jointsOf(k); if (!J) return []; const E = st.edits[k] || {}, out = [];
    J.forEach((j, m) => {
      if (!j) return; const e = RG.clampEdit(j, E[m] || {});
      const R = j.R, Jn = RG.moveP(j, e, j.J, false), Tn = RG.moveP(j, e, j.T, true);
      out.push({ m, kind: 'r', col: '#f08a3c', p: [(R[0] + Jn[0]) / 2, (R[1] + Jn[1]) / 2] });
      out.push({ m, kind: 'b', col: '#4fb0e0', p: [(Jn[0] + Tn[0]) / 2, (Jn[1] + Tn[1]) / 2] });
      out.push({ m, kind: 't', col: '#7ed957', p: Tn });
      if (!RG.ARM(m) && CD.poses[k].shoes && CD.poses[k].shoes[m]) { const sh = CD.poses[k].shoes[m]; out.push({ m, kind: 'a', col: '#b98ce0', p: [Tn[0] + (sh[2] ? -6 : 6), Tn[1] + 7] }) }
    });
    return out;
  }
  // 확대 화면 좌표(CSS) → pose 좌표
  function toPose(ev) {
    const S = __climbTest.S; if (!Zm) return null; const r = zc.getBoundingClientRect();
    const px = (ev.clientX - r.left) * Zm.dpr, py = (ev.clientY - r.top) * Zm.dpr;
    const dx = px / Zm.k + Zm.d0[0], dy = py / Zm.k + Zm.d0[1];
    const cx = Math.round(S.cam[0]), cy = Math.round(S.cam[1]);
    return [dx - .5 - (S.st.off[0] - cx + Dr.W / 2 / Dr.Z), dy - .5 - (S.st.off[1] - cy + Dr.H * 0.6 / Dr.Z)];
  }
  const ang = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]) * 180 / Math.PI;
  const wrap = a => ((a + 540) % 360) - 180;
  let drag = null;
  zc.addEventListener('pointerdown', ev => {
    ev.preventDefault(); const k = cur(); const p = toPose(ev); if (!k || !p) return;
    if (mode === 'mark') { snap(); st.marks.push({ k, x: Math.round(p[0]), y: Math.round(p[1]), memo: '' }); save(); marksUI(); const ins = $('admMarks').querySelectorAll('input'); if (ins.length) ins[ins.length - 1].focus(); return }
    let best = null, bd = (14 / Zm.k) * Zm.dpr; for (const hd of handles(k)) { const d = Math.hypot(hd.p[0] - p[0], hd.p[1] - p[1]); if (d < bd) { bd = d; best = hd } }
    if (!best) return; snap(); const J = jointsOf(k)[best.m]; const E = st.edits[k] = st.edits[k] || {}; const e = Object.assign({ r: 0, b: 0, a: 0 }, E[best.m] || {});
    drag = { k, h: best, j: J, e0: RG.clampEdit(J, e), p0: p }; zc.setPointerCapture(ev.pointerId);
  });
  zc.addEventListener('pointermove', ev => {
    if (!drag) return; const p = toPose(ev); if (!p) return; const { k, h, j, e0 } = drag; let e = Object.assign({}, e0);
    const Jn = RG.moveP(j, e0, j.J, false);
    if (h.kind === 'r') e.r = e0.r + wrap(ang(j.R, p) - ang(j.R, drag.p0));
    if (h.kind === 'b') e.b = e0.b + wrap(ang(Jn, p) - ang(Jn, drag.p0));
    if (h.kind === 'a') { const Tn = RG.moveP(j, e0, j.T, true); e.a = e0.a + wrap(ang(Tn, p) - ang(Tn, drag.p0)) }
    if (h.kind === 't') {   // 끝을 끌면: 팔다리 길이는 그대로 두고 어깨·엉덩이와 팔꿈치·무릎을 함께 맞춘다 (원래 굽은 쪽으로)
      const l1 = Math.hypot(j.J[0] - j.R[0], j.J[1] - j.R[1]), l2 = Math.hypot(j.T[0] - j.J[0], j.T[1] - j.J[1]);
      let t = p; const dd = Math.hypot(t[0] - j.T[0], t[1] - j.T[1]); if (dd > 10) t = [j.T[0] + (t[0] - j.T[0]) * 10 / dd, j.T[1] + (t[1] - j.T[1]) * 10 / dd];   // 원래 끝에서 10도트 안으로
      let d = Math.hypot(t[0] - j.R[0], t[1] - j.R[1]); d = Math.max(Math.abs(l1 - l2) + .5, Math.min(l1 + l2 - .3, d));
      const s0 = Math.sign((j.T[0] - j.R[0]) * (j.J[1] - j.R[1]) - (j.T[1] - j.R[1]) * (j.J[0] - j.R[0])) || 1;
      const base = Math.atan2(t[1] - j.R[1], t[0] - j.R[0]), A1 = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
      const jn = [j.R[0] + Math.cos(base + s0 * A1) * l1, j.R[1] + Math.sin(base + s0 * A1) * l1];
      const tn = [j.R[0] + Math.cos(base) * d, j.R[1] + Math.sin(base) * d];
      e.r = wrap(ang(j.R, jn) - ang(j.R, j.J)); e.b = wrap(ang(jn, tn) - ang(j.J, j.T) - e.r);
    }
    e = RG.clampEdit(j, e); st.edits[k][h.m] = { r: Math.round(e.r * 10) / 10, b: Math.round(e.b * 10) / 10, a: Math.round(e.a * 10) / 10 };
    rebuild(k);
    const nm = JN(h.m), b0 = RG.bendOf(j), nb = b0 + e.b;
    drag.msg = `${NAMES[h.m]} ${nm[0]} ${fmt(e.r)}° · ${nm[1]} 굽힘 ${Math.abs(Math.round(nb))}° (0~${RG.LIM.bend})` + (RG.ARM(h.m) ? '' : ` · ${nm[2]} ${fmt(e.a)}°`);
  });
  const endDrag = () => { if (drag) { drag = null; save(); upd() } };
  zc.addEventListener('pointerup', endDrag); zc.addEventListener('pointercancel', endDrag);
  const fmt = v => (v > 0 ? '+' : '') + Math.round(v);

  // ---------- 글 복사 ----------
  $('admCopy').onclick = () => {
    const L = [`[등산왕 어드민] 판 ${window.CLIMB_BUILD || ''}`, `그립: ${(GRIPS.find(g => g[0] === st.grip) || GRIPS[0])[1]}`];
    const ks = new Set([...st.marks.map(m => m.k), ...Object.keys(st.edits)]);
    for (const k of ks) {
      L.push(`자세 ${k}`);
      st.marks.forEach((mk, i) => { if (mk.k === k) L.push(`  표시 ${i + 1}: (${mk.x}, ${mk.y}) 도트 ${mk.memo || ''}`) });
      const E = st.edits[k], J = jointsOf(k);
      if (E && J) for (const m in E) {
        const e = E[m], j = J[m]; if (!j || !e) continue; const nm = JN(+m), b0 = Math.abs(Math.round(RG.bendOf(j))), nb = Math.abs(Math.round(RG.bendOf(j) + (e.b || 0)));
        L.push(`  ${NAMES[m]}: ${nm[0]} ${fmt(e.r || 0)}°, ${nm[1]} 굽힘 ${b0}°→${nb}°` + (RG.ARM(+m) ? '' : `, ${nm[2]} ${fmt(e.a || 0)}°`));
      }
    }
    L.push('값: ' + JSON.stringify({ v: window.CLIMB_BUILD, grip: st.grip, edits: st.edits, marks: st.marks }));
    const text = L.join('\n');
    const done = () => { const b = $('admCopy'); b.textContent = '복사했어요'; setTimeout(() => b.textContent = '글 복사', 1500) };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallback(text, done)); else fallback(text, done);
  };
  function fallback(text, done) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done() } catch (e) { } t.remove() }
})();
