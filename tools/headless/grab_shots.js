// 사용: cd tools/headless && npm i && node grab_shots.js ../../prototype/game.js /tmp/shots 11
const H=require('./harness.js');const {G,frame,tap,save}=H;
(async()=>{await new Promise(r=>setTimeout(r,1500));
frame(30);G.start();frame(90);
const stats=[];let n=0;
for(let step=0;step<40;step++){
  const c=G.candidates().filter(c=>c.kind==='path');if(!c.length){frame(30);continue;}
  const pick=c[(step*7+3)%c.length];tap(G.sx(pick.x),G.sy(pick.y));
  let shot=false;
  for(let k=0;k<90;k++){frame(1);const a=G.anim;
    if(a&&a.kind==='limb'){
      if(!shot&&a.t>=.81&&n<12){save('p'+String(n).padStart(2,'0')+'_'+(G.rockPlace&&G.rockPlace.sel?G.rockPlace.sel.k:'x'));shot=true;n++;}
    }}
  frame(25);
}
console.log('saved',n,'state',G.state,'idx',G.idx);
})();
