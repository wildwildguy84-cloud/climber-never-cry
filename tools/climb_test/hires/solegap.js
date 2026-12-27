// 놀이 중 밑창과 홀드 윗면 사이 줄 수 (0 = 딱 붙음, 양수 = 뜸, 음수 = 파고듦), 신발 옆 어긋남. node solegap.js <dir>
const dir = process.argv[2];
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, C = require(dir + '/climb.js');
const { PNG } = (() => { try { return require('/home/claude/headless/node_modules/@napi-rs/canvas') } catch (e) { return {} } })();
function holdIndex(h, n) { const k = (Math.round(h[0]) * 73856093) ^ (Math.round(h[1]) * 19349663); return ((k % n) + n) % n }
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas');
(async () => {
  const tops = []; for (const u of D.holds) { const im = await NC.loadImage(u); const c = NC.createCanvas(30, 30); c.getContext('2d').drawImage(im, 0, 0); const d = c.getContext('2d').getImageData(0, 0, 30, 30).data; let t = 30; for (let y = 0; y < 30 && t === 30; y++) for (let x = 0; x < 30; x++) if (d[(y * 30 + x) * 4 + 3]) { t = y; break } tops.push(t) }
  const gap = {}, side = {}; let n = 0, ok = 0;
  for (let seed0 = 1; seed0 <= 30; seed0++) {
    let seed = seed0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
    const s = C.start(); C.setFixed(false); const F = C.makeField(s.st, s.wall, rnd); C.extendField(F, -500, 3000, 1500); C.setFixed(true);
    let st = s.st;
    for (let i = 0; i < 30; i++) {
      const r = C.reachable(st, F.holds); if (!r.length) break; st = C.advance(st, r[Math.floor(rnd() * r.length)]);
      const P = D.poses[st.pose];
      for (const m of [1, 3]) { const h = st.holds[m], tp = P.tips[m], sh = P.shoes[m]; if (!h || !tp || !sh) continue;
        const hi = holdIndex(h, D.holds.length), ht = D.holdTop && D.holdTop[hi], top = ht ? ht[1] - 11 : 0;
        let dx = Math.round(h[0] - (tp[0] + st.off[0])), dy = Math.round(h[1] + top - (tp[1] - (D.footLift || 0) + st.off[1])); if (Math.abs(dx) > 12 || Math.abs(dy) > 12) { dx = 0; dy = 0 }
        const V = sh[3], vdy = (V === 'tip' || V === 'smear') ? -1 : 0, rowsN = (V === 'tip' || V === 'smear') ? 12 : 11;
        const lc = P.legcut && P.legcut[m]; if (process.env.NEW) { dx = Math.max(-6, Math.min(6, dx)); if (lc) dy = Math.max(dy, lc[0] + 1 - (sh[1] + 1) - vdy) }
        const soleBot = Math.round(st.off[1]) + sh[1] + dy + vdy + rowsN - 1;
        const holdTop = Math.round(h[1]) - 15 + 4 + tops[hi];
        const g = holdTop - soleBot - 1; gap[g] = (gap[g] || 0) + 1; n++; if (g >= -1 && g <= 0) ok++;
        const sx = Math.round(h[0] - (tp[0] + st.off[0])) - dx; side[sx] = (side[sx] || 0) + 1 }
    }
  }
  console.log(JSON.stringify({ n, flush: ok, gap, sideMiss: side }));
})();
