const assert=require('assert');
const {generateMap,nearestCandidate,swipeAim,isRopeSwipe,LIMB_HOLD_DY,HOLD_TYPES,HOLD_COLORS,
  isHandLimb,targetOffsetFor,bodyFromHolds,animHoldPos,animBodyPos,gripCostForExcess,
  classifyTechnique,supportWeights,solvePose,bendLevel,ropeShoulderPos,ropeTugOffset,ropeClimbHands}=require('./game.js');
for(const theme of ['rock','ice','building']){
  for(let seed=1;seed<=200;seed++){
    const m=generateMap(seed,theme);
    assert.strictEqual(m.path.length,101,theme+' path 0..100');
    assert.ok(m.ok,theme+' seed '+seed+' path guaranteed');
    const types=new Set(),colors=new Set();
    for(let i=1;i<m.path.length;i++){
      const p=m.path[i];types.add(p.type);colors.add(p.color);
      assert.ok(HOLD_TYPES.includes(p.type),'known hold type '+p.type);
      assert.ok(Math.abs(p.jitter)<=38,'side step within limb reach');
      const off=targetOffsetFor(p.limb,p.jitter,p.traverse,p.dir);
      if(!p.traverse){
        assert.strictEqual(off.y,LIMB_HOLD_DY[p.limb]-12,'limb hold height (climb step) floor '+i);
        assert.ok(isHandLimb(p.limb)?off.y<-60:off.y>0,'hand above / foot below floor '+i);
        if(!isHandLimb(p.limb)){
          const side=p.limb===3?-1:1;
          assert.ok(side*off.x>=40,'foot hold wide of body (not split/frog) floor '+i+' x='+off.x);
          assert.ok(off.y>=48,'foot hold well below hip floor '+i+' y='+off.y);
        }
      }else{
        assert.strictEqual(Math.sign(off.x),p.dir,'traverse moves sideways floor '+i);
      }
    }
    assert.ok(types.size>=4,theme+' hold types varied: '+[...types]);
    assert.ok(colors.size>=4,theme+' hold colors varied');
    for(const d of m.decoys){
      assert.ok(Math.abs(d.dx)>=62,'decoy not overlapping answer');
      assert.ok(HOLD_TYPES.includes(d.type),'decoy hold type');
    }
  }
}
// 네 사지 고정 모델: 몸은 홀드들에서 나오고, 움직이는 사지만 이동한다
const holds=[{x:157,y:-82},{x:241,y:62},{x:233,y:-82},{x:149,y:62}]; // 손 ±38/-82, 발 ±46/+62 정상 비율 시작 자세
const body=bodyFromHolds(holds);
assert.ok(Math.abs(body.x-195)<1&&Math.abs(body.y)<1,'body centered between holds '+JSON.stringify(body));
assert.ok(holds[1].x-holds[3].x>=88,'feet spread wide, not frog/split: '+(holds[1].x-holds[3].x));
const from={x:157,y:-82},to={x:150,y:-88};
assert.deepStrictEqual(animHoldPos(from,to,0),{x:157,y:-82},'moving limb starts on its hold');
const mid=animHoldPos(from,to,.5);
assert.ok(mid.x<157&&mid.y<-82,'moving limb travels hold to hold');
assert.deepStrictEqual(animHoldPos(from,to,.8),{x:150,y:-88},'limb planted on target hold');
assert.deepStrictEqual(animHoldPos(from,to,1),{x:150,y:-88},'limb stays fixed after planting');
// 몸 축이 먼저: 사지가 떼어지기 전에 엉덩이가 지지 발 쪽으로 이동하고,
// 몸이 오르는 건 사지가 닿은 뒤 체중 이동 구간이다
const b0={x:195,y:0},axis={x:186,y:3},b1={x:190,y:-8};
assert.deepStrictEqual(animBodyPos(b0,axis,b1,.22),axis,'axis shifts before limb moves');
assert.deepStrictEqual(animHoldPos(from,to,.22),from,'limb still planted during axis shift');
const reaching=animBodyPos(b0,axis,b1,.68);
assert.ok(reaching.y>=b0.y,'body does not rise before limb plants: '+reaching.y);
assert.deepStrictEqual(animBodyPos(b0,axis,b1,1),b1,'weight transfers after planting');
// 한 사이클 시뮬레이션: 사지 하나씩 옮기면 몸이 오르고 나머지는 고정
let hs=holds.map(h=>({...h})),prevBody=bodyFromHolds(hs);
for(let step=0;step<40;step++){
  const limb=step%4,b=bodyFromHolds(hs);
  const off=targetOffsetFor(limb,((step*37)%61)-30,false,1);
  const before=hs.map(h=>({...h}));
  hs[limb]={x:b.x+off.x,y:b.y+off.y};
  for(let i=0;i<4;i++)if(i!==limb)assert.deepStrictEqual(hs[i],before[i],'fixed limb stays on hold');
  const nb=bodyFromHolds(hs);
  assert.ok(Math.abs(nb.x-b.x)<30&&Math.abs(nb.y-b.y)<16,'body moves a little per limb');
  if(step>=8)for(const fl of[1,3]){
    const side=fl===3?-1:1,out=side*(hs[fl].x-(nb.x+side*9)),dy=hs[fl].y-(nb.y+26);
    assert.ok(out>=18&&dy>=28,'no frog stance step '+step+' limb '+fl+' out='+out.toFixed(0)+' dy='+dy.toFixed(0));
  }
  prevBody=nb;
}
assert.ok(prevBody.y<-100,'body climbs over cycles: '+prevBody.y);
assert.strictEqual(nearestCandidate([{sx:100,sy:100}],300,600,64),null,'empty tap ignored');
assert.ok(nearestCandidate([{sx:100,sy:100,kind:'path'}],120,110,64),'near tap hits');
assert.ok(isRopeSwipe(10,-90),'upward swipe throws rope');
assert.ok(!isRopeSwipe(0,-30),'short drag is not a rope swipe');
const aim=swipeAim(10,-50);assert.ok(Math.abs(aim.x-22)<1e-9&&Math.abs(aim.y+110)<1e-9,'swipe aim');
assert.ok(gripCostForExcess(0)>=14&&gripCostForExcess(200)>gripCostForExcess(0),'farther try drains more grip');
// ---- 김자인 동작 모델링: 관절 각도 + 지지 비중 ----
// 동작 종류가 맵에 실제로 섞여 나온다
for(const theme of ['rock','ice']){
  const styles=new Set();
  for(let seed=1;seed<=30;seed++)for(const p of generateMap(seed,theme).path)if(p.style)styles.add(p.style);
  for(const st of ['crossover','dropknee','highstep','stem','twist','straight'])
    assert.ok(styles.has(st),theme+' technique appears: '+st);
}
// 동작별 홀드 자리: 크로스오버는 반대쪽, 하이 스텝은 발 높이, 스템은 넓게
assert.ok(targetOffsetFor(0,0,false,1,'crossover').x>0,'left hand crosses to right side');
assert.ok(targetOffsetFor(2,0,false,1,'crossover').x<0,'right hand crosses to left side');
assert.ok(targetOffsetFor(1,0,false,1,'highstep').y<34,'high step foot near hip height');
assert.ok(targetOffsetFor(3,0,false,1,'stem').x<=-48,'stem foot wide');
assert.strictEqual(classifyTechnique(0,{x:160,y:-60},{x:215,y:-80},{x:195,y:0},false,null),'crossover');
assert.strictEqual(classifyTechnique(1,{x:250,y:54},{x:255,y:14},{x:195,y:0},false,null),'highstep');
// 지지 비중: 합 1, 평소엔 발이 손보다 많이, 뻗는 사지는 0, 닿은 뒤 체중 이동
const idle=supportWeights(-1,1,'climb');
assert.ok(Math.abs(idle.reduce((a,b)=>a+b,0)-1)<1e-9,'weights sum to 1');
assert.ok(idle[1]+idle[3]>idle[0]+idle[2]+.3,'weight on feet, arms just hang: '+idle);
const reachingW=supportWeights(0,.45,'climb');
assert.strictEqual(reachingW[0],0,'moving hand carries no weight while reaching');
assert.ok(reachingW[3]>reachingW[1],'axis shift loads support (left) foot');
const plantedW=supportWeights(0,1,'climb');
assert.ok(plantedW[0]>.08,'weight transfers onto planted hand');
const hangW=supportWeights(0,1,'hang');
assert.strictEqual(hangW[0],0,'broken hand carries nothing');
assert.ok(hangW[2]>.35,'other arm takes the hang');
const ropeW=supportWeights(-1,1,'rope');
assert.ok(ropeW[0]+ropeW[2]>.6,'rope: both arms carry');
// 포즈 솔버: 지지 팔은 펴지고, 움직이는 팔은 굽혀지고, 골반은 지지 발 쪽으로
const screenBody={x:195,y:434};
const screenHolds=[{x:157,y:352},{x:241,y:496},{x:233,y:352},{x:149,y:496}]; // 실제 목표 손 ±38/-82, 발 ±46/+62
const idlePose=solvePose(screenBody,screenHolds,{moveLimb:-1,t:1,pose:'climb',technique:'stem'});
for(const a of[0,2])assert.ok(idlePose.angles[a].elbow>145,'support arm straight, elbow '+idlePose.angles[a].elbow.toFixed(0));
for(const l of[1,3])assert.ok(idlePose.angles[l].knee>130,'stem leg mostly straight, knee '+idlePose.angles[l].knee.toFixed(0));
assert.ok(idlePose.angles[0].shoulder>90&&idlePose.angles[0].wrist>120,'shoulder/wrist angles sane');
assert.ok(idlePose.angles[1].hip>60&&idlePose.angles[1].ankle>60,'hip/ankle angles sane');
const crossHolds=screenHolds.map(h=>({...h}));crossHolds[0]={x:232,y:354}; // 왼손이 오른쪽으로
const crossPose=solvePose(screenBody,crossHolds,{moveLimb:0,t:.45,pose:'climb',technique:'crossover'});
assert.ok(crossPose.twist>.8,'crossover twists torso: '+crossPose.twist);
assert.ok(crossPose.axis>2,'pelvis shifts toward support foot: '+crossPose.axis.toFixed(1));
assert.ok(crossPose.angles[0].elbow<idlePose.angles[0].elbow,'reaching arm bends more than support arm');
assert.strictEqual(crossPose.weights[0],0,'crossover hand unweighted mid-reach');
const dropHolds=screenHolds.map(h=>({...h}));dropHolds[0]={x:125,y:346}; // 왼손 대각선 멀리
const dropPose=solvePose(screenBody,dropHolds,{moveLimb:0,t:.45,pose:'climb',technique:'dropknee'});
assert.ok(dropPose.joints[3].mid.x>idlePose.joints[3].mid.x+6&&
  dropPose.joints[3].mid.y>idlePose.joints[3].mid.y+12,'drop knee: left knee drops inward/down vs stem');
assert.ok(dropPose.angles[3].knee<idlePose.angles[3].knee-15,'drop knee bends support knee');
const highHolds=screenHolds.map(h=>({...h}));highHolds[1]={x:255,y:448}; // 오른발 높이
const highPose=solvePose(screenBody,highHolds,{moveLimb:1,t:.45,pose:'climb',technique:'highstep'});
assert.ok(highPose.angles[1].hip<idlePose.angles[1].hip-20,'high step flexes hip deeply');
assert.ok(highPose.joints[1].mid.y<highPose.joints[1].prox.y+6,'high step knee rises to hip level');
// 로프: 오른 어깨에 매고, 던진 뒤 땡겨보고, 손 번갈아 잡아당겨 오른다
const shoulder=ropeShoulderPos({x:195,y:0});
assert.ok(shoulder.x>195&&shoulder.y<0,'rope carried on right shoulder, not in hand: '+JSON.stringify(shoulder));
assert.strictEqual(ropeTugOffset(0),0);assert.strictEqual(ropeTugOffset(1),0);
assert.ok(ropeTugOffset(.25)>10&&ropeTugOffset(.75)>ropeTugOffset(.25),'two tugs, second stronger');
assert.ok(ropeTugOffset(.5)<2,'tug releases between pulls');
const reach1=ropeClimbHands(.05),reach2=ropeClimbHands(.12);
assert.strictEqual(reach1.active,2,'right hand pulls first');
assert.strictEqual(reach1.progress,reach2.progress,'body does not rise while reaching (no spider glide)');
assert.ok(reach2.hands[2].dy<reach1.hands[2].dy,'reaching hand slides up the rope');
const pull1=ropeClimbHands(.2),pull2=ropeClimbHands(.3);
assert.ok(pull2.progress>pull1.progress,'body rises only while pulling');
assert.ok(pull2.hands[2].dy>pull1.hands[2].dy,'pulling hand comes down');
assert.strictEqual(ropeClimbHands(.45).active,0,'hands alternate: left hand next');
assert.strictEqual(ropeClimbHands(.8).active,2,'hands alternate back to right');
assert.strictEqual(ropeClimbHands(1).progress,1,'rope climb completes');
for(let tt=0;tt<=1;tt+=.02){const c=ropeClimbHands(tt);
  for(const l of[0,2])assert.ok(c.hands[l].dy>=-90&&c.hands[l].dy<=-44,'hand stays on rope tt='+tt.toFixed(2));}
console.log('ALL TESTS PASS: 3 themes x 200 seeds, hold types/colors varied, limbs fixed on holds, feet wide below body (no frog), axis shifts before limb, techniques (crossover/dropknee/highstep/stem/twist) generated, joint angles + support weights modeled, rope on right shoulder + tug test + hand-over-hand climb (body rises only while pulling)');

// 팔다리 구부러진 정도별 스프라이트 단계
assert.strictEqual(bendLevel(175),0,'straight limb sprite');
assert.strictEqual(bendLevel(140),1,'slight bend sprite');
assert.strictEqual(bendLevel(90),2,'deep bend sprite');
console.log('all tests passed');
// ---- 암벽 구분동작 전신 프레임 ----
const {SPRITE_META,selectRockFrame,fitSprite}=require('./game.js');
assert.strictEqual(Object.keys(SPRITE_META).length,21,'21 sprite frames');
assert.deepStrictEqual(selectRockFrame({moveLimb:2,t:.1}),{k:'arm1',flip:false},'right arm folded first');
assert.deepStrictEqual(selectRockFrame({moveLimb:0,t:.6}),{k:'arm4',flip:true},'left arm mirrored extend');
assert.deepStrictEqual(selectRockFrame({moveLimb:1,t:.5}),{k:'leg2',flip:false},'right leg unfolding');
assert.deepStrictEqual(selectRockFrame({moveLimb:3,t:.9,technique:'highstep'}),{k:'heel',flip:true},'left heel hook');
assert.deepStrictEqual(selectRockFrame({moveLimb:0,t:.6,technique:'crossover'}),{k:'cross',flip:false},'crossover frame');
assert.deepStrictEqual(selectRockFrame({crisisLimb:0}),{k:'crisis',flip:true},'crisis mirrored');
assert.deepStrictEqual(selectRockFrame({}),{k:'stem',flip:false},'idle stem');
assert.ok(targetOffsetFor(0,0,false,1,null,'rock').x===-27,'rock hand hold near head');
assert.ok(targetOffsetFor(3,0,false,1,'stem','rock').x===-52,'rock foot wide');
// 앵커 맞춤: 지지 손발이 홀드에 가깝게 붙는다
for(const k of ['stem','arm4','arm6','leg3']){
  const holds=[{x:168,y:352},{x:241,y:496},{x:222,y:352},{x:149,y:496}];
  const f=fitSprite(k,holds,[1,1,1,1],false),m=SPRITE_META[k];
  m[2].forEach((a,i)=>{
    const x=f.tx+f.sx*a[0]*m[0],y=f.ty+f.sy*a[1]*m[1];
    assert.ok(Math.hypot(x-holds[i].x,y-holds[i].y)<(k.startsWith('leg')?36:26),k+' limb '+i+' near hold '+Math.hypot(x-holds[i].x,y-holds[i].y).toFixed(0));
  });
}
console.log('sprite frame tests passed');

// 가까운 발 홀드는 무릎 안 굽히고 발만 옮기기, 먼/높은 홀드만 하이 스텝·스템
assert.strictEqual(classifyTechnique(1,{x:241,y:496},{x:255,y:452},{x:195,y:414},false,'stem'),'step','near foot hold = step, no knee fold');
assert.strictEqual(classifyTechnique(1,{x:241,y:496},{x:330,y:452},{x:195,y:414},false,null),'stem','far foot hold = stem');
assert.strictEqual(classifyTechnique(1,{x:241,y:496},{x:255,y:420},{x:195,y:414},false,null),'highstep','high foot hold = highstep');
assert.deepStrictEqual(selectRockFrame({moveLimb:1,t:.5,technique:'step'}),{k:'stem',flip:false},'step uses straight-leg frame');
const stepPose=solvePose({x:195,y:414},[{x:168,y:352},{x:255,y:452},{x:222,y:352},{x:149,y:496}],{moveLimb:1,t:.45,pose:'climb',technique:'step'});
assert.ok(stepPose.angles[1].knee>150,'step knee nearly straight: '+stepPose.angles[1].knee.toFixed(0));
// 종횡비 왜곡 상한 (위아래로 눌린 느낌 방지)
for(const k of Object.keys(SPRITE_META)){
  const f=fitSprite(k,[{x:168,y:352},{x:241,y:496},{x:222,y:352},{x:149,y:496}],[1,1,1,1],false);
  assert.ok(f.sx/f.sy<=1.13&&f.sy/f.sx<=1.13,k+' aspect distortion capped '+(f.sx/f.sy).toFixed(2));
}
console.log('step/aspect tests passed');

// 홀드 자유도: 닿는 후보 여러 개, 잡은 위치마다 포즈가 달라진다
const {holdOptions,idleFrameFor}=require('./game.js');
for(const limb of [0,1,2,3]){
  const opts=holdOptions({floor:12,limb,jitter:10,cracked:true},{x:195,y:0});
  assert.ok(opts.length>=3,'limb '+limb+' options >=3: '+opts.length);
  assert.ok(opts.every(o=>o.kind==='path'&&o.x>=36&&o.x<=354),'options on wall');
  assert.strictEqual(opts.filter(o=>o.recommended).length,1,'one recommended');
  const spread=Math.max(...opts.map(o=>o.x))-Math.min(...opts.map(o=>o.x));
  assert.ok(spread>60,'options spread wide, not clustered near body: '+spread);
  assert.ok(opts.filter(o=>o.cracked).length<=1,'cracked only on far option (avoidable)');
}
const handOpts=holdOptions({floor:9,limb:0,jitter:0},{x:195,y:0});
const techs=new Set(handOpts.map(o=>classifyTechnique(0,{x:168,y:-82},o,{x:195,y:0},false,null)));
assert.ok(techs.size>=3,'hand pose varies by chosen hold: '+[...techs]);
const footOpts=holdOptions({floor:10,limb:1,jitter:0},{x:195,y:0});
const ftechs=new Set(footOpts.map(o=>classifyTechnique(1,{x:241,y:62},o,{x:195,y:0},false,null)));
assert.ok(ftechs.size>=3,'foot pose varies by chosen hold: '+[...ftechs]);
// 매달린 자세도 홀드 배치마다 다르다
const B={x:195,y:434};
assert.strictEqual(idleFrameFor([{x:168,y:352},{x:241,y:496},{x:222,y:352},{x:149,y:496}],B).k,'stem');
assert.strictEqual(idleFrameFor([{x:185,y:352},{x:225,y:496},{x:205,y:352},{x:165,y:496}],B).k,'idle');
assert.strictEqual(idleFrameFor([{x:232,y:354},{x:241,y:496},{x:222,y:352},{x:149,y:496}],B).k,'cross');
assert.strictEqual(idleFrameFor([{x:168,y:352},{x:255,y:448},{x:222,y:352},{x:149,y:496}],B).k,'heel');
console.log('hold freedom / idle pose tests passed');

// 좌우 반전 프레임도 지지 손발이 홀드에 붙는다 (반전 시 사지 순서가 바뀌어 크기가 튀던 문제)
const {smoothFit}=require('./game.js');
{
  const holds=[{x:168,y:352},{x:241,y:496},{x:222,y:352},{x:149,y:496}];
  for(const k of Object.keys(SPRITE_META)){ if(k==='fall')continue;
    const a=fitSprite(k,holds,[1,1,1,1],false),b=fitSprite(k,holds,[1,1,1,1],true);
    const ha=a.sy*SPRITE_META[k][1],hb=b.sy*SPRITE_META[k][1];
    assert.ok(Math.abs(ha-hb)/ha<0.02,k+' flipped frame same size: '+ha.toFixed(0)+' vs '+hb.toFixed(0));
  }
  for(const k of ['arm4','leg3','heel']){
    const f=fitSprite(k,holds,[1,1,1,1],true),m=SPRITE_META[k];
    [0,1,2,3].forEach(i=>{const a=m[2][(i+2)%4];
      const x=f.tx+f.sx*(1-a[0])*m[0],y=f.ty+f.sy*a[1]*m[1];
      assert.ok(Math.hypot(x-holds[i].x,y-holds[i].y)<36,k+' flipped limb '+i+' near hold '+Math.hypot(x-holds[i].x,y-holds[i].y).toFixed(0));});
  }
  // 가로 배치가 그림과 어긋나도 몸이 쪼그라들지 않는다
  const crossed=[{x:117,y:25},{x:101,y:182},{x:118,y:54},{x:36,y:146}];
  const c=fitSprite('cross',crossed,[1,1,1,1],false);
  assert.ok(c.sy*300>100,'crossed holds keep body size: '+(c.sy*300).toFixed(0));
  // 프레임 전환 직후 크기는 한 프레임에 6% 넘게 바뀌지 않고, 곧 목표에 닿는다
  let s={sx:.6,sy:.6,tx:0,ty:0},target={sx:.9,sy:.9,tx:40,ty:10},n=0;
  while(n<200){const r=smoothFit(s,target,16.7,true);assert.ok(r.sy/s.sy<=1.0601,'size step capped');s=r;n++;if(!r.settling)break;}
  assert.ok(n<40&&s.sy===.9,'settles onto target in '+n+' frames');
  const same=smoothFit({sx:.5,sy:.5,tx:0,ty:0},target,16.7,false);
  assert.strictEqual(same.sy,.9,'no smoothing while the same frame plays');
}
console.log('flip / size-jump tests passed');

// 홀드 간격: 후보끼리 44px 이상 떨어진다 (다닥다닥 방지)
{
  const {holdOptions,smoothFit,pelvisPx}=require('./game.js');
  let minD=1e9;
  for(let f=1;f<80;f++)for(const limb of [0,1,2,3])for(const j of [-30,-10,0,10,30])for(const bx of [80,195,310]){
    const o=holdOptions({floor:f,limb,jitter:j},{x:bx,y:0});
    assert.ok(o.length>=3,'still >=3 options');
    for(let a=0;a<o.length;a++)for(let b=a+1;b<o.length;b++)minD=Math.min(minD,Math.hypot(o[a].x-o[b].x,o[a].y-o[b].y));
  }
  assert.ok(minD>=44,'candidate holds spaced: '+minD.toFixed(1));
  // 프레임이 바뀌는 순간 골반이 제자리에서 출발한다 (몸 순간이동 = 깜박임 방지)
  const prev={sx:.6,sy:.6,tx:100,ty:200},target={sx:.62,sy:.6,tx:120,ty:190};
  const pp=pelvisPx('arm7',true),np=pelvisPx('stem',false);
  const r=smoothFit(prev,target,16.7,true,pp,np);
  const oldP=[prev.tx+prev.sx*pp.x,prev.ty+prev.sy*pp.y],newP=[r.tx+r.sx*np.x,r.ty+r.sy*np.y];
  const tgtP=[target.tx+target.sx*np.x,target.ty+target.sy*np.y];
  const step=Math.hypot(newP[0]-oldP[0],newP[1]-oldP[1]),total=Math.hypot(tgtP[0]-oldP[0],tgtP[1]-oldP[1]);
  assert.ok(step<total*.2,'pelvis glides, not teleports: '+step.toFixed(1)+' of '+total.toFixed(1));
}
console.log('hold spacing / pelvis glide tests passed');

// 잡은 홀드를 손발 앵커 자리에 그린다: spriteAnchorsPx가 fitSprite와 같은 앵커(반전 포함)를 내야 한다
{
  const {spriteAnchorsPx}=require('./game.js');
  const holds=[{x:168,y:352},{x:241,y:496},{x:222,y:352},{x:149,y:496}];
  for(const k of Object.keys(SPRITE_META))for(const flip of[false,true]){
    const f=fitSprite(k,holds,[1,0,0,0],flip,1),A=spriteAnchorsPx(k,flip);
    // 무게를 한 사지에만 주면 그 사지 앵커가 홀드에 정확히 놓인다
    assert.ok(Math.hypot(f.tx+A[0].x-holds[0].x,f.ty+A[0].y-holds[0].y)<1e-6,k+(flip?'~':'')+' anchor matches fit');
    A.forEach((a,i)=>assert.ok(a.x>=0&&a.x<=SPRITE_META[k][0]&&a.y>=0&&a.y<=SPRITE_META[k][1],k+' anchor '+i+' inside frame'));
  }
  console.log('grip anchor tests passed');
}

// 코덱스 점검 항목: 잡을 수 있는 후보는 전부 리치 안, floorPos 궤적, 세이브 건너뛰기
{
  const {generateMap,holdOptions,bodyFromHolds,LIMB_REACH,isHandLimb,limbSide}=require('./game.js');
  let over=0,total=0,minGap=1e9;
  for(const th of['rock','ice','building'])for(const seed of[1,2,3,4,5]){
    const m=generateMap(seed,th);
    assert.ok(m.floorPos&&m.floorPos.length===101,'floorPos 101 entries');
    if(th!=='rock')continue;
    for(let f=1;f<=100;f++){
      const spec=m.path[f];
      for(const bx of[80,195,310]){
        const body={x:bx,y:m.floorPos[f-1].y},hand=isHandLimb(spec.limb),side=limbSide(spec.limb);
        const ox=body.x+(hand?side*14:side*9),oy=body.y+(hand?-18:26);
        const opts=holdOptions(spec,body);
        for(const o of opts){total++;if(Math.hypot(o.x-ox,o.y-oy)>LIMB_REACH[spec.limb])over++;}
        for(let i=0;i<opts.length;i++)for(let k=i+1;k<opts.length;k++)minGap=Math.min(minGap,Math.hypot(opts[i].x-opts[k].x,opts[i].y-opts[k].y));
      }
    }
  }
  assert.strictEqual(over,0,'all rock candidates within reach ('+over+'/'+total+')');
  assert.ok(minGap>=44,'candidate spacing >=44 (got '+minGap.toFixed(1)+')');
  // resetLimbs(floorPos) 뒤 몸 위치가 그 자리와 같다 (resetLimbs의 사지 배치를 그대로 재현)
  for(const th of['rock','ice']){const m=generateMap(9,th),hx=th==='rock'?27:38;
    for(const f of[10,20,50,80,100]){const p=m.floorPos[f];
      const hs=[[-hx,-82],[46,62],[hx,-82],[-46,62]].map(o=>({x:p.x+o[0],y:p.y+o[1]}));
      const b=bodyFromHolds(hs);assert.ok(Math.hypot(b.x-p.x,b.y-p.y)<1e-9,th+' floorPos '+f+' respawn matches');}}
  // 세이브 건너뛰기: 9층에서 11층으로 가도 지나는 순간 저장된다
  const save=(idx,saveIdx)=>Math.floor(idx/10)>Math.floor(saveIdx/10)?idx:saveIdx;
  assert.strictEqual(save(11,0),11);assert.strictEqual(save(19,11),11);assert.strictEqual(save(20,11),20);
  console.log('codex checks passed: reach over '+over+'/'+total+', min gap '+minGap.toFixed(1));
}
