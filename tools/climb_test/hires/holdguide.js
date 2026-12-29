// 홀드 모양별 손 잡는 자리·발 딛는 자리 시안 (12-29 사용자 '홀드 모양에 따라서도', '딛는 위치 잡는 위치가 다르잖아'). 게임엔 안 씀. node holdguide.js <dir> <out.png>
const dir = process.argv[2], out = process.argv[3], fs = require('fs');
const NC = require('/home/claude/headless/node_modules/@napi-rs/canvas'); const { createCanvas, loadImage } = NC; global.Image = NC.Image;
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA;
const src = fs.readFileSync(dir + '/draw.js', 'utf8'); const grab = n => JSON.parse(src.match(new RegExp('const ' + n + ' = (\\[.*?\\]|\\{.*?\\});'))[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":'));
const SHOE = grab('SHOE'), TIP = grab('SHOE_TIP'), SMEAR = grab('SHOE_SMEAR'), SC = grab('SHOE_C');
// 모양 5가지 (홀드 그림 0, 8, 16, 24, 32번이 각 모양의 첫 색)
// hand: 손끝이 닿는 칸 [x, y], 손 그림(편 손 0 / 감싼 손 5), 기울기. foot: 신발 종류, 밑창 닿는 줄 [x0, x1, y]
const S = [
  { i: 0, name: 'jug', hand: { at: [16, 10], f: 5, lean: 0 }, foot: { shoe: SHOE, at: [16, 10] } },
  { i: 8, name: 'edge', hand: { at: [15, 9], f: 5, lean: 0 }, foot: { shoe: TIP, at: [10, 9] } },
  { i: 16, name: 'side', hand: { at: [10, 15], f: 5, lean: -3 }, foot: { shoe: TIP, at: [15, 8] } },
  { i: 24, name: 'rail', hand: { at: [11, 9], f: 5, lean: 0 }, foot: { shoe: SMEAR, at: [17, 10] } },
  { i: 32, name: 'round', hand: { at: [16, 8], f: 0, lean: 0 }, foot: { shoe: SMEAR, at: [16, 8] } },
];
(async () => {
  const Z = 6, cell = 46, big = createCanvas(cell * 3 * Z, cell * S.length * Z), b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.fillStyle = '#4a4752'; b.fillRect(0, 0, big.width, big.height);
  for (const [r, s] of S.entries()) {
    const hi = await loadImage(D.holds[s.i]);
    for (let col = 0; col < 3; col++) {
      const c = createCanvas(cell, cell), g = c.getContext('2d'); g.imageSmoothingEnabled = false; const ox = 8, oy = 12;
      g.drawImage(hi, ox, oy);
      if (col === 0) {   // 표시: 손 자리(흰 테두리 네모), 발 자리(초록 줄)
        const [hx, hy] = s.hand.at; g.fillStyle = '#ffffff'; for (const [a, bb] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) g.fillRect(ox + hx + a, oy + hy + bb, 1, 1);
        const pr = D.holdProf[s.i], [fx] = s.foot.at; g.fillStyle = '#4cd964';
        for (let x = fx - 5; x <= fx + 5; x++) if (pr[x] != null) g.fillRect(ox + x, oy + pr[x] - 1, 1, 1);
      }
      if (col === 1) {   // 손: 손끝을 손 자리에
        const key = (s.hand.lean >= 0 ? 'R' : 'L') + Math.abs(s.hand.lean) * (s.hand.lean < 0 ? -1 : 1); const hk = D.handImg[(s.hand.lean < 0 ? 'R' : 'R') + s.hand.lean] ? 'R' + s.hand.lean : 'R0';
        const him = await loadImage(D.handImg[hk][s.hand.f]); const tc = createCanvas(him.width, him.height), tg = tc.getContext('2d'); tg.drawImage(him, 0, 0); const d = tg.getImageData(0, 0, him.width, him.height).data;
        let x0 = 99, x1 = -1, y0 = 99; for (let y = 0; y < him.height; y++) for (let x = 0; x < him.width; x++) if (d[(y * him.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y) }
        const [hx, hy] = s.hand.at; g.drawImage(him, ox + hx - Math.round((x0 + x1) / 2), oy + hy - y0 - (s.name === 'side' ? 3 : 1));
      }
      if (col === 2) {   // 발: 밑창을 홀드 윗면에 (신발 가운데를 발 자리에)
        const rows = s.foot.shoe, w = rows[0].length, h = rows.length, pr = D.holdProf[s.i], [fx] = s.foot.at;
        const so = D.shoeSole[rows === TIP ? 'TIP' : rows === SMEAR ? 'SMEAR' : 'SHOE'], mc = so.cols.reduce((a, c) => a + c, 0) / so.cols.length;
        // 밑창 닿는 칸 아래 홀드 윗면 (게임과 같게: K번째로 높은 칸)
        const tops = so.cols.map(c => pr[Math.round(fx - mc + c)]).filter(v => v != null).sort((a, b) => a - b); const K = Math.min(tops.length, Math.min(4, Math.max(3, so.cols.length - 1))); const top = tops[K - 1];
        const x0 = ox + Math.round(fx - mc), y0 = oy + top - so.h;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const ch = rows[j][i]; if (ch === '.') continue; g.fillStyle = SC[ch]; g.fillRect(x0 + i, y0 + j, 1, 1) }
      }
      b.drawImage(c, 0, 0, cell, cell, col * cell * Z, r * cell * Z, cell * Z, cell * Z);
    }
  }
  fs.writeFileSync(out, big.toBuffer('image/png'));
})();
