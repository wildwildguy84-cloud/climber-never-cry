global.CLIMB_DATA=require("/home/claude/hires/data_node.js"); const C=require("/home/claude/hires/climb.js"); const fs=require('fs');
const scc=JSON.parse(fs.readFileSync(process.argv[2])); const out=[...new Set(scc.map(k=>C.holdsKey(k.split('|').map(s=>s==='-'?null:s.split(',').map(Number)))))];
fs.writeFileSync(process.argv[3],out.join(',')); console.log(out.length, 'bytes', out.join(',').length);
