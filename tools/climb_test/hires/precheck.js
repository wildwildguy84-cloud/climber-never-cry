// 올리기 전 확인: 사용자가 이미 괜찮다고 한 것과 캐릭터 기준(칸·골반 자리)이 그대로인지. 하나라도 어긋나면 실패.
const dir = process.argv[2] || '/home/claude/hires'; const fs = require('fs'); const { execSync } = require('child_process');
global.CLIMB_DATA = require(dir + '/data_node.js'); const D = CLIMB_DATA, Dr = require(dir + '/draw.js');
const res = []; const ok = (name, pass, info) => res.push([pass ? '통과' : '실패', name, info]);
// 1) 캐릭터 기준: 자세 그림 칸 205×194, 골반 자리 그대로
const sz = new Set(Object.values(D.img).map(u => { const b = Buffer.from(u.split(',')[1], 'base64'); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20) }));
ok('자세 그림 칸 크기', sz.size === 1 && sz.has('205x194'), [...sz].join(','));
ok('골반 기준점', JSON.stringify(Dr.PEL) === '[102.6,99.75]', JSON.stringify(Dr.PEL));
// 2) 홀드: 처음 고해상도 샘플처럼 가운데에 그림
ok('홀드 자리(처음 샘플)', fs.readFileSync(dir + '/draw.js', 'utf8').includes('ctx.drawImage(hi, sx(h[0]) - 15, sy(h[1]) - 15 + dy)'), '');
// 3) 손: 사용자가 고른 새 손 7단계(12-27 "이대로 넣어")가 모든 손에 있음
let nh = 0, no = 0; for (const k in D.poses) for (const h of (D.poses[k].hands || [])) if (h) { nh++; const f = D.handImg && D.handImg[(h[2] ? 'L' : 'R') + h[3]]; if (f && f.length === 6) no++ }
ok('새 손 7단계 그림', nh > 0 && nh === no, `${no}/${nh}`);
// 4) 발: 신발을 다리에서 위로 끌어올리는 경우가 사용자가 괜찮다고 한 판(152/300) 이하
const fc = JSON.parse(execSync(`node /home/claude/hires/footcheck.js ${dir}`).toString());
ok('발: 신발이 정강이로 올라가는 경우', fc.shoeUpOntoShin <= 152 && fc.tooFar === 0, `${fc.shoeUpOntoShin}/${fc.feet} (괜찮다고 한 판 152/300)`);
for (const r of res) console.log(r.join(' · ')); if (res.some(r => r[0] === '실패')) process.exit(1);
