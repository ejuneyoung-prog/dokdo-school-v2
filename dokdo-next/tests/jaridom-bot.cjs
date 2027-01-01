// 자리돔 난이도 재기: node tests/jaridom-bot.cjs [판 수]. 바다마다 따로 시작해 150초 안에 지나간 비율을 적는다.
const J=require('../assets/jaridom.js');
const TAU=Math.PI*2,wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;};
function rng(s){return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function bad(g,x,y,slack){ if(x<30||y<30||x>J.W-30||y>J.H-30)return 2;for(const j of g.junk)if(Math.hypot(j.x-x,j.y-y)<j.r+14+slack)return 3;for(const s of g.rivals)if(!s.wait&&(Math.hypot(s.x-x,s.y-y)<26||J.touches(s,x,y,8,0)))return 3;for(const c of g.caves)for(const r of c.rocks)if(Math.hypot(r.x-x,r.y-y)<r.r+12)return 1.5;if(J.touches(g.me,x,y,0,150))return 1;return 0;}
// 잘하는 쪽: 앞을 살피고, 숨고, 물살을 탄다. 서툰 쪽: 늦게 알아채고 지형을 모른다.
function brain(kind,R){let plan=null,t=0,boost=false;return(g,dt)=>{t-=dt;if(t>0)return{want:plan,boost};const me=g.me;
 if(kind==='circle'){plan=(g.t*1.6)%TAU;t=0;return{want:plan,boost:false}}
 if(kind==='mash'){plan=R()*TAU;t=.35;return{want:plan,boost:true}}
 if(kind==='idle')return{want:null,boost:false};
 if(kind==='ride'){const a=Math.atan2(me.y-J.H/2,me.x-J.W/2);plan=a+Math.PI/2;t=.1;return{want:plan,boost:true}}
 const good=kind==='good';t=good?.07:.3+R()*.15;
 const h=g.hunters.find(h=>h.mode==='hunt');let tx=null,ty=null;boost=false;
 if(good&&h&&!J.hidden(g)){let b=null,bd=520;for(const k of g.kelp){const d=Math.hypot(k.x-me.x,k.y-me.y);if(d<bd){bd=d;b=k}}if(b){tx=b.x;ty=b.y}else if(g.talent){boost=g.me.n>12;}}
 if(good&&tx==null)for(const c of g.caves){const d=Math.hypot(c.x-me.x,c.y-me.y);if(c.inside){const s=-c.from;tx=c.x+Math.cos(c.a)*s*(c.r+60);ty=c.y+Math.sin(c.a)*s*(c.r+60)}else if(!c.cool&&d<520&&tx==null){const s=Math.cos(Math.atan2(me.y-c.y,me.x-c.x)-c.a)>0?1:-1;const mx=c.x+Math.cos(c.a)*s*(c.r+50),my=c.y+Math.sin(c.a)*s*(c.r+50);if(Math.hypot(mx-me.x,my-me.y)<45||(d<c.r+70&&Math.abs(Math.sin(Math.atan2(me.y-c.y,me.x-c.x)-c.a))<.3)){tx=c.x;ty=c.y}else{tx=mx;ty=my}}}
 if(tx==null){let b=-1;for(const f of g.food){const d=Math.hypot(f.x-me.x,f.y-me.y);if(d<20)continue;if(!good&&J.inCave(g,f.x,f.y))continue;const turn=Math.abs(wrap(Math.atan2(f.y-me.y,f.x-me.x)-me.a));const fl=good&&J.flowAt(g,f.x,f.y);const v=(f.big?1.3:1)/(d+40+turn*45)*(fl?1.3:1);if(v>b){b=v;tx=f.x;ty=f.y}}
  for(const s of g.shrimp){const d=Math.hypot(s.x-me.x,s.y-me.y);if(d<260){tx=s.x;ty=s.y;break}}}
 let want=Math.atan2(ty-me.y,tx-me.x);if(!good)want+=(R()-.5)*.5;
 const look=good?[18,36,56,80]:[45],sl=good?8:0;let best=want,bs=1e9;
 for(let k=0;k<15;k++){const a=want+(k%2?1:-1)*Math.ceil(k/2)*.38;let p=Math.ceil(k/2)*.12;for(const d of look){const turn=Math.abs(wrap(a-me.a));p+=bad(g,me.x+Math.cos(a)*d,me.y+Math.sin(a)*d,sl)*(good?1:.8);if(good&&d<40&&turn>1)p+=bad(g,me.x+Math.cos(me.a)*d,me.y+Math.sin(me.a)*d,0)*.3}if(p<bs){bs=p;best=a}}
 plan=best;return{want:plan,boost}}}
function play(kind,seed,sea,pq,opt={}){const R=rng(seed*7+3),g=J.create(seed,sea),b=brain(kind,R);let out=0,hits={};const t0=g.t;
 while(g.t<(opt.max||240)){if(g.pick)J.choose(g,opt.talent||['dash','wide','hide'][seed%3]);if(g.state==='crash'){hits[g.hit]=(hits[g.hit]||0)+1;J.rescue(g,R()<pq);}if(g.state==='over'||(opt.one&&g.sea>sea))break;J.step(g,1/30,b(g,1/30));g.events.length=0;}
 return{clear:opt.one?g.won||g.sea>sea:g.won,t:g.t,peak:g.peak,sea:g.sea,hits,tails:g.tails,scares:g.scares,res:g.rescues,n:g.me.n};}
module.exports={play,brain};
if(require.main===module){const N=+process.argv[2]||18;
 for(const[k,pq]of[['good',.9],['poor',.6],['circle',.6],['mash',.6],['ride',.6]]){const row=[];for(let sea=0;sea<5;sea++){let c=0,t=0,h=0,ta=0,sc=0,tt=0;for(let i=1;i<=N;i++){const r=play(k,i*13+sea,sea,pq,{one:true,max:150});c+=r.clear;if(r.clear)t+=r.t;tt+=r.t;h+=r.res+(!r.clear&&r.t<150);ta+=r.tails;sc+=r.scares}row.push(`${Math.round(c/N*100)}% ${c?Math.round(t/c):'-'}s 충돌${(h/tt*60).toFixed(1)}/분 꼬리${(ta/N).toFixed(1)} 물림${(sc/N).toFixed(1)}`)}console.log(k,row.join(' | '))}
}
