// 실제 game.js 그리기 코드를 헤드리스 캔버스(@napi-rs/canvas)로 돌려 화면을 찍는다.
const {createCanvas,Image}=require('@napi-rs/canvas');const fs=require('fs'),vm=require('vm');
const SRC=process.argv[2],OUT=process.argv[3]||'/tmp/shots',SEED=+(process.argv[4]||7);
fs.mkdirSync(OUT,{recursive:true});
const listeners={};
function el(id){const o={id,style:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},dataset:{},textContent:'',
  set innerHTML(v){},addEventListener(){},setPointerCapture(){},querySelectorAll(){return[]}};return o}
const els={};
const cv=createCanvas(390,700);cv.addEventListener=(t,f)=>{(listeners[t]=listeners[t]||[]).push(f)};
cv.getBoundingClientRect=()=>({left:0,top:0,width:390,height:700});cv.setPointerCapture=()=>{};
const document={getElementById:id=>id==='game'?cv:(els[id]=els[id]||el(id)),createElement:t=>createCanvas(1,1),
  querySelectorAll:()=>[],addEventListener(){},visibilityState:'visible',body:el('body')};
let rafFn=null;
const ctx={document,Image:class extends Image{set src(v){super.src=Buffer.from(v.split(',')[1],'base64');}get src(){return''}},
  requestAnimationFrame:f=>{rafFn=f},setTimeout:(f,ms)=>0,clearTimeout(){},localStorage:{getItem:k=>k==='cnc-mute'?'1':null,setItem(){}},
  navigator:{},console,Math,Date:{now:()=>SEED*1000},performance:{now:()=>0},module:undefined,window:{},
  getComputedStyle:()=>({})};
ctx.globalThis=ctx;vm.createContext(ctx);
let code=fs.readFileSync(SRC,'utf8');
code=code.replace('requestAnimationFrame(loop);\n\n/* menu wiring */',`requestAnimationFrame(loop);
globalThis.__G={candidates,sx,sy,start,get state(){return state},get anim(){return anim},get limbHolds(){return limbHolds},
 get rockPlace(){return rockPlace},get idx(){return idx},get crisis(){return crisis},set theme(v){theme=v},get camY(){return camY},startCrisis,get saveIdx(){return saveIdx},get bodyY(){return bodyLogical().y},get map(){return map},respawn,gripAt:i=>rockPlace&&rockPlace.grip?rockPlace.grip[i]:null};
/* menu wiring */`);
if(!code.includes('globalThis.__G'))throw new Error('hook failed');
vm.runInContext(code,ctx,{filename:'game.js'});
const G=ctx.__G;let T=1000;
function frame(n=1){for(let i=0;i<n;i++){T+=16.7;rafFn(T);}}
function tap(x,y){const e={clientX:x,clientY:y,pointerId:1};(listeners.pointerdown||[]).forEach(f=>f(e));(listeners.pointerup||[]).forEach(f=>f(e));}
module.exports={G,frame,tap,cv,OUT,save:(name)=>fs.writeFileSync(OUT+'/'+name+'.png',cv.toBuffer('image/png'))};
