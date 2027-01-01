'use strict';
/* 돌아온 강치를 화면 없이 돌리는 틀. tests/gangchi.test.cjs가 씁니다.
   직접 실행하면 난이도 표가 나옵니다: node tests/gangchi-headless.cjs [판 수] */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const CODE=new vm.Script(fs.readFileSync(path.join(ROOT,'assets/gangchi.js'),'utf8'),{filename:'gangchi.js'});
const FACTS=fs.readFileSync(path.join(ROOT,'gangchi.html'),'utf8').match(/id="facts">([\s\S]*?)<\/script>/)[1];
function load(store={}){
 const ctx2d=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:60}):/Gradient$/.test(String(k))?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}});
 const mk=()=>({style:{},dataset:{},children:[],classList:{toggle(){}},hidden:false,innerHTML:'',textContent:'',width:0,height:0,clientWidth:390,clientHeight:844,
  get firstChild(){return this.children[0]},appendChild(c){this.children.push(c)},addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],getContext:()=>ctx2d,focus(){},blur(){},offsetWidth:1});
 const els={};
 const document={querySelector:s=>s==='#facts'?{textContent:FACTS}:els[s]||(els[s]=mk()),createElement:mk,addEventListener(){},hidden:false,activeElement:null,body:null};
 const localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}};
 const window={addEventListener(){},devicePixelRatio:1};
 const box={window,document,localStorage,screen:{width:390,height:844},location:{hash:''},requestAnimationFrame(){},Path2D:function(){},console};
 CODE.runInContext(vm.createContext(box));
 return {g:window.__game,store,els};
}
/* 시험용 손. 모두 사람이 아니라 정해진 대로 누르는 프로그램입니다.
   잘하는 쪽 good: 자동 조종(앞 1.4초를 보고 고름, 어둠도 봄) · mid: 0.2초마다 보고 조금 빗나감 · weak: 늦게 보고(0.6초마다) 크게 빗나가며 가까운 물고기와 구멍만 좇음, 불빛이 비춘 것만 봄
   hold·idle·mash: 꾹 누르기, 가만히 있기, 마구 누르기 */
function hand(kind,rnd){
 let on=false,next=0,aim=340,off=0;
 return g=>{
  if(kind==='hold')return g.press();
  if(kind==='idle')return g.release();
  if(g.time>=next){
   if(kind==='mash'){next=g.time+0.1+rnd()*0.35;on=!on;return on?g.press():g.release()}
   next=g.time+(kind==='mid'?0.18:0.45)+rnd()*(kind==='mid'?0.1:0.3);off=(rnd()-0.5)*(kind==='mid'?40:110);
   const see=kind==='mid'?250:150,es=g.ents.filter(e=>e.v&&e.dx+(e.t===21?e.w:0)>-10&&e.dx<see);
   const food=es.filter(e=>e.t<=3&&e.dx>15||e.t>=23&&!(e.t===23&&e.s<6)).sort((a,b)=>a.dx-b.dx)[0];if(food)aim=food.y;
   /* 막힌 곳(같은 x의 그물·바위)에서 가장 넓은 틈의 가운데로 */
   const walls=es.filter(e=>[4,5,7,20,21].includes(e.t)||e.t===12);
   if(walls.length){const x=Math.min(...walls.map(e=>e.dx)),seg=[];
    for(const e of walls)if(e.dx<=x+30){if(e.t===12){seg.push([0,240+e.w]);if(e.h<340)seg.push([240+e.h,600])}else seg.push([e.y,e.t===7?600:e.y+e.h])}
    seg.sort((a,b)=>a[0]-b[0]);let top=245,best=0;for(const q of seg.concat([[590,600]])){if(q[0]-top>best){best=q[0]-top;const lo=top+24,hi=q[0]-24;aim=best>70?Math.max(lo,Math.min(hi,aim)):(lo+hi)/2;if(aim<lo||aim>hi)aim=(lo+hi)/2}top=Math.max(top,q[1])}}
   const th=g.threats.filter(t=>t.phase<2||t.dx>0);
   for(const t of th){if(t.type==='범고래'&&t.phase>=(kind==='mid'?0:1))aim=t.y>415?300:530;if(t.type==='상어'&&!walls.some(e=>e.t===21&&g.y>e.y))aim=Math.min(aim,t.y-110)}
  }
  const d=aim+off-g.y-g.vy*(kind==='mid'?0.16:0.08);if(d>12)g.press();else if(d<-12)g.release();
 };
}
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* n스테이지 하나를 기운 70에서 시작해 끝까지 가는지 봅니다 */
function oneStage(kind,stage,seed,pick){
 const {g}=load();g.setSeed(seed);if(pick)g.setPick(pick);g.startAt(stage);
 const h=kind==='good'?null:hand(kind,rng(seed)),t0=g.time,e0=70;if(!h)g.autoplay(true);
 while(g.state==='play'&&g.time<t0+23.9){if(h)h(g);g.simulate(1/30)}
 return {ok:g.state==='play',energy:g.state==='play'?g.energy:0,stats:g.stats,t:g.time-t0,lost:e0-g.energy};
}
function run(kind,seed,max=420,pick){
 const {g,store}=load();g.setSeed(seed);if(pick)g.setPick(pick);g.startAt(1);const h=kind==='good'?null:hand(kind,rng(seed));if(!h)g.autoplay(true);
 while(g.state==='play'&&g.time<max){if(h)h(g);g.simulate(1/30)}
 return {t:g.time,stage:g.stage,score:g.score,stats:g.stats,store};
}
function dash(kind,seed,store){
 const o=load(store),g=o.g;g.startDash();const h=kind==='good'?null:hand(kind,rng(seed));if(!h)g.autoplay(true);
 let n=0;while(g.state==='play'&&n++<5000){if(h)h(g);g.simulate(1/30)}
 return {m:g.dashSave.best,stats:g.stats,store:o.store,g};
}
module.exports={load,hand,oneStage,run,dash,rng};
if(require.main===module){
 const N=+process.argv[2]||12,pc=x=>String(Math.round(x*100)).padStart(4)+'%',avg=a=>a.reduce((p,q)=>p+q,0)/a.length;
 const kinds=['good','mid','weak','mash','hold','idle'];
 console.log('스테이지 실패율(기운 70에서 시작, '+N+'판)  '+kinds.join('  '));
 const only=process.argv[3]&&process.argv[3].split(',');if(only)kinds.splice(0,9,...only);
 for(const st of [1,2,3,4,5,6,7,8,9,12,16,17,24]){
  const row=kinds.map(k=>{const r=[];for(let s=1;s<=(k==='good'?Math.ceil(N/4):N);s++)r.push(oneStage(k,st,s*97));return pc(avg(r.map(q=>q.ok?0:1)))+'/'+String(Math.round(avg(r.map(q=>q.stats.hit.reduce((a,b)=>a+b,0)+q.stats.palHit))*10)/10).padStart(3)});
  console.log(String(st).padStart(3),row.join('  '));
 }
 for(const k of kinds){const r=[];for(let s=1;s<=(k==='good'?2:N);s++)r.push(run(k,s*31,k==='good'?800:600));console.log('한 판',k,'버틴 초',Math.round(avg(r.map(q=>q.t))),'스테이지',Math.min(...r.map(q=>q.stage))+'~'+Math.max(...r.map(q=>q.stage)),'점수',Math.round(avg(r.map(q=>q.score))))}
 for(const k of kinds){const r=[];for(let s=1;s<=(k==='good'?1:N);s++)r.push(dash(k,s));console.log('질주',k,Math.round(avg(r.map(q=>q.m)))+'m','부딪힘',avg(r.map(q=>q.stats.hit[3])).toFixed(1),'고리',avg(r.map(q=>q.stats.rings)).toFixed(1))}
}
