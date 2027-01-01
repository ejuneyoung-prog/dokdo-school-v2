/* Original vector artwork. The scene and characters are illustrative, not a survey or current wildlife record. */
window.DokdoGameArt=(function(){
'use strict';
function path(c,d,fill,stroke,width=2){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}}
function ellipse(c,x,y,rx,ry,color,angle=0){c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=color;c.fill();}
function line(c,x1,y1,x2,y2,color,w=2){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke();}
function round(c,x,y,w,h,r,color){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();}
function star(c,x,y,r,color){c.save();c.translate(x,y);c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fillStyle=color;c.fill();c.restore();}
function cloud(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);ellipse(c,0,0,38,10,'#f9fcf0');ellipse(c,-16,-8,17,15,'#f9fcf0');ellipse(c,10,-14,21,19,'#f9fcf0');ellipse(c,31,-5,15,11,'#f9fcf0');c.restore();}
function flower(c){line(c,0,-8,0,-32,'#598662',4);ellipse(c,-9,-13,11,5,'#668e69',.35);ellipse(c,9,-20,11,5,'#7ca071',-.3);for(let i=0;i<13;i++){c.save();c.translate(0,-36);c.rotate(i*Math.PI*2/13);ellipse(c,0,-10,3.1,10,'#b49acb');c.restore();}ellipse(c,0,-36,6,6,'#e8bf5e');}
function shrimp(c){c.save();c.rotate(-.12);for(let i=0;i<7;i++){const a=.5+i*.36,x=-18+Math.cos(a)*25,y=-27+Math.sin(a)*20;ellipse(c,x,y,7-i*.35,6,'#e88c66',a);ellipse(c,x-2,y-1,1.7,1.2,'#b74e46');}ellipse(c,8,-30,17,11,'#ec9c76',-.3);path(c,'M17 -37 29 -48 25 -32Z','#e98f67');ellipse(c,20,-32,2.1,2.1,'#263e37');path(c,'M20 -30Q47 -54 54 -30M19 -28Q47 -38 54 -18',null,'#b66c51',1.2);path(c,'M-15 -10 -30 -7 -27 -17Z','#c76e59');for(let i=0;i<4;i++)line(c,1+i*5,-21,7+i*5,-7,'#d07758',1.2);c.restore();}
function gull(c,phase=0){ellipse(c,0,-18,22,13,'#fffdf0');path(c,'M-17 -23Q-3 -43 19 -22L-8 -16Z','#9faeaa');path(c,'M-14 -16 -31 -10 -29 -23Z','#f5f6e9');path(c,'M-27 -11 -31 -10 -29 -23 -25 -22Z','#2f4341');ellipse(c,17,-30,11,11,'#fffdf0');path(c,'M24 -32 41 -29 25 -25Z','#e8bc58');line(c,33,-31,34,-27,'#2b3c36',2.3);ellipse(c,37,-28,1.7,1.3,'#cb6554');ellipse(c,20,-32,1.7,1.7,'#2a4038');line(c,-2,-7,-4,0,'#c19e59',2);line(c,8,-6,10,0,'#c19e59',2);if(phase)path(c,'M-2 -24Q-27 -61 -48 -42Q-23 -38 -8 -18Z','#a4b3ad');}
function seal(c){ellipse(c,0,-9,30,10,'#c5ad84');path(c,'M-21 -4Q-11 -16 -9 -36Q-11 -58 3 -62Q22 -65 20 -42L16 -15Q31 -9 35 -2Z','#9c8161');ellipse(c,5,-46,12,10,'#b49b77');ellipse(c,13,-45,8,5,'#d7c3a0');ellipse(c,19,-47,3,2,'#34483e');ellipse(c,9,-52,1.8,1.8,'#2a3c34');ellipse(c,-8,-51,3,4,'#82694f');path(c,'M-7 -25Q-28 -22 -30 -7Q-19 -6 -5 -15Z','#7c6955');path(c,'M24 -3 41 -9 37 1 23 2Z','#89735b');for(let y=-47;y<=-41;y+=3)line(c,16,y,30,y-2,'#655d4c',.8);}
function dog(c,phase=0){
 const leg=Math.sin(phase)*5;
 path(c,'M-33 -21Q-60 -50 -51 -60Q-38 -60 -38 -37Z','#bda277');
 ellipse(c,-8,-27,33,19,'#d2b88a');
 for(let i=0;i<8;i++)ellipse(c,-35+i*8,-17+(i%2)*5,7,9,'#d8c299');
 round(c,-28+leg,-18,10,19,5,'#b69b73');round(c,8-leg,-17,11,18,5,'#c1a77e');
 ellipse(c,23,-41,20,23,'#dcc8a0');ellipse(c,8,-37,9,20,'#b89b72',-.22);ellipse(c,35,-37,8,18,'#c2a77e',.2);
 for(let i=0;i<7;i++)ellipse(c,7+i*5,-53-(i%2)*4,7,9,'#e2cfaa');
 ellipse(c,29,-32,14,10,'#ecddbe');ellipse(c,38,-35,5,4,'#344438');ellipse(c,27,-43,2,2,'#3d4838');
 path(c,'M14 -51 18 -37 23 -49 27 -37 31 -49Z','#e6d5b1');line(c,36,-27,31,-25,'#78634f',1.2);
}
function guard(c){
 round(c,-11,-28,8,28,3,'#324c57');round(c,3,-28,8,28,3,'#324c57');round(c,-13,-56,27,32,5,'#6e97ac');line(c,0,-53,0,-27,'#dde6df',1.2);
 ellipse(c,0,-66,13,14,'#e0bd95');path(c,'M-14 -69Q-15 -82 0 -82Q16 -82 14 -69Z','#466a7b');round(c,-17,-71,36,5,2,'#2e4b5a');
 ellipse(c,-4,-65,1.2,1.5,'#35483c');ellipse(c,5,-65,1.2,1.5,'#35483c');path(c,'M-4 -59Q1 -55 6 -59',null,'#936b50',1);
 line(c,-12,-48,-20,-31,'#6e97ac',8);line(c,12,-48,23,-62,'#6e97ac',7);ellipse(c,24,-66,4,6,'#e0bd95');round(c,-13,-3,14,5,2,'#273f42');round(c,2,-3,14,5,2,'#273f42');
}
function flag(c){line(c,0,0,0,-68,'#658578',3);round(c,1,-67,43,29,1,'#fffdf5');c.save();c.translate(23,-53);ellipse(c,0,0,7,7,'#cd4b4b');path(c,'M-7 0A7 7 0 0 0 7 0Q3.5 7 0 0Q-3.5 -7 -7 0','#3476a2');c.restore();for(const[x,y,a,pattern]of[[10,-60,-.55,'111'],[35,-60,.55,'010'],[10,-46,.55,'101'],[35,-46,-.55,'000']]){c.save();c.translate(x,y);c.rotate(a);for(let i=0;i<3;i++){const yy=-3+i*2.4;if(pattern[i]==='1')line(c,-3,yy,3,yy,'#263d36',1.2);else{line(c,-3,yy,-.9,yy,'#263d36',1.2);line(c,.9,yy,3,yy,'#263d36',1.2);}}c.restore();}}
function sprite(c,id,x,y,s=1,phase=0){c.save();c.translate(x,y);c.scale(s,s);({flower,shrimp,gull,seal,dog,guard,flag,tree}[id]||flower)(c,phase);c.restore();}
function seaSwell(c,time){
 c.save();
 for(let row=0;row<4;row++){
  const depth=row/3, baseline=249+row*54;
  c.beginPath();
  for(let x=-16;x<=1136;x+=12){
   const y=baseline+(3+depth*3)*Math.sin(x/79-time*.65+row)+(1+depth)*Math.sin(x/143-time*.34);
   if(x===-16)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.strokeStyle='#d8f4ef';c.globalAlpha=.15+depth*.10;c.lineWidth=1+depth*1.5;c.stroke();
 }
 c.restore();
}
function waves(c,w,h,time=0){c.strokeStyle='#daf2e272';c.lineWidth=1.4;for(let i=0;i<32;i++){const x=(i*113+time*4)%(w+100)-40,y=h*.52+(i*37)%(h*.44);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y+3,x+27,y);c.stroke();}}
function rock(c,x,y,s,west){c.save();c.translate(x,y);c.scale(s,s);ellipse(c,0,8,west?132:143,28,'#b4e0d0');ellipse(c,0,8,west?111:122,17,'#ecf7df');if(west){path(c,'M-111 0 -85 -43 -67 -92 -48 -111 -24 -178 -5 -191 10 -150 34 -127 42 -87 71 -59 108 1 39 23 -46 20Z','#83917b');path(c,'M-111 0 -67 -92 -48 -111 -24 -178 -5 -191 -14 -105 9 -70 -4 18 -46 20Z','#a9b399');path(c,'M-68 -89 -48 -110 -25 -175 -5 -187 9 -151 33 -127 39 -91 13 -99 -10 -128 -27 -119 -44 -73Z','#668d68');path(c,'M-23 -157 -14 -106 9 -69 -3 6M42 -84 30 -35 45 13M-73 -41 -39 -25 -49 8',null,'#657c69',3);}else{path(c,'M-126 0 -105 -39 -73 -65 -65 -106 -44 -119 46 -118 69 -97 86 -61 110 -45 130 4 71 26 -27 24Z','#a0aa90');path(c,'M-65 -106 -43 -119 46 -118 69 -97 54 -84 -32 -82Z','#77976f');path(c,'M-126 0 -105 -39 -72 -65 -64 -106 -31 -82 -23 -29 7 22 -27 24Z','#b8bea2');path(c,'M-74 -64 -31 -32 -39 16M65 -91 54 -49 85 7M-6 -81 12 -47 19 -5',null,'#7d8e75',3);}c.restore();}
function tree(c){line(c,0,0,0,-29,'#786c4e',4);for(const[x,y,r]of[[-15,-24,13],[12,-25,14],[0,-35,16],[-23,-16,9],[23,-16,9]]){ellipse(c,x,y,r,r*.7,'#447956');for(let i=0;i<3;i++)ellipse(c,x-6+i*5,y-3+(i%2)*5,5,2.5,'#80a26d',i*.6);}}
function mix(a,b,t){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');}
function islandSky(now){const d=new Date(now),hour=(d.getUTCHours()+9)%24+d.getUTCMinutes()/60;const night=['#20354e','#45677d','#487f8c'],dawn=['#e9c9b3','#d9d8c1','#83b3af'],day=['#e3ede0','#d2e7dd','#65b3a5'];const stops=[[0,night],[5,night],[7,day],[16.5,day],[18.5,dawn],[20,night],[24,night]];for(let i=1;i<stops.length;i++)if(hour<=stops[i][0]){const t=(hour-stops[i-1][0])/(stops[i][0]-stops[i-1][0]);return stops[i][1].map((v,k)=>mix(stops[i-1][1][k],v,t));}return night;}
function inside(x,y,polygon){let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const[a,b]=polygon[i],[u,v]=polygon[j];if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)yes=!yes;}return yes;}
const meadowRegions=[[[215,300],[248,232],[281,190],[307,124],[330,104],[349,168],[387,201],[404,246],[441,293],[398,312],[269,313]],[[632,315],[665,263],[687,230],[705,186],[810,181],[846,219],[868,265],[901,302],[875,326],[678,331]]];
const meadowSites=(()=>{const halves=meadowRegions.map((polygon,side)=>{const points=[];for(let y=146;y<319;y+=14)for(let x=side?641:224;x<(side?898:439);x+=14){const px=x+(Math.floor(y/14)%2)*5;if(inside(px,y,polygon))points.push([px,y]);}points.sort((a,b)=>((a[0]*37+a[1]*19)%101)-((b[0]*37+b[1]*19)%101));return points.slice(0,50);});return Array.from({length:100},(_,i)=>halves[i%2][Math.floor(i/2)]);})();
// Feet follow the illustrated slopes, not surveyed real-world coordinates.
// Cross the channel above the fictional Gangchi resting rock, never through it.
const dogRoute=[
 [0,850,322,0],[6,820,267,0],[12,773,206,0],[16,760,168,0],[19,760,168,0],
 [25,715,236,0],[31,650,326,0],[34,610,331,.7],[39,575,326,1],[44,510,325,1],
 [47,477,325,1],[49,450,310,.4],[51,430,307,0],[57,396,275,0],[63,364,202,0],
 [69,329,82,0],[72,329,82,0],[78,292,202,0],[84,260,300,0],[89,330,317,0],
 [94,430,307,0],[96,450,310,.4],[99,477,325,1],[104,575,326,1],[108,610,331,.7],
 [112,647,326,0],[116,724,327,0],[122,850,322,0]
];
function dogWalk(time){
 const t=Number.isFinite(time)&&time>0?time:0,period=dogRoute.at(-1)[0],reverse=Math.floor(t/period)%2===1,local=t%period,at=reverse?period-local:local;
 let i=1;while(i<dogRoute.length-1&&dogRoute[i][0]<at)i++;
 const a=dogRoute[i-1],b=dogRoute[i],u=Math.max(0,Math.min(1,(at-a[0])/(b[0]-a[0]))),ease=u*u*(3-2*u),swim=a[3]+(b[3]-a[3])*ease,moving=a[1]!==b[1]||a[2]!==b[2];
 const dx=b[1]-a[1]||dogRoute[Math.min(i+1,dogRoute.length-1)][1]-a[1]||1;
 return{x:a[1]+(b[1]-a[1])*ease,y:a[2]+(b[2]-a[2])*ease,swim,direction:Math.sign(dx)*(reverse?-1:1),phase:moving?t*(swim>.5?5:3):0};
}
function roamingDog(c,time){
 const p=dogWalk(time),swim=p.swim;
 c.save();c.translate(p.x,p.y+Math.sin(time*3)*swim);c.scale(p.direction*.45,.45);
 if(swim){ellipse(c,-5,-10*swim,27*swim,3,'#d7f3eb91');line(c,-35*swim,-8*swim,-22*swim,-9*swim,'#dbf4e5',1.5);}
 c.save();if(swim){c.beginPath();c.rect(-65,-85,130,85-12*swim);c.clip();}
 const size=.58-Math.max(0,140-p.y)*.001;
 sprite(c,'dog',0,0,size,p.phase);c.restore();
 if(swim){line(c,-20,-12*swim,12,-12*swim,'#ccecdf',1.5);line(c,-10,-8*swim,24,-8*swim,'#8dc6bd',1);}
 c.restore();
}
function island(canvas,state,time=0,now=Date.now()){
 const garden=window.DokdoGarden?.view(state)||{flowers:0,grass:0,trees:0,shrimp:0,gulls:0,complete:false};
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,G=window.DokdoGames,p=islandSky(now),eq=state.equipped||[],count=id=>G.population(state,id),hour=(new Date(now).getUTCHours()+9)%24,night=hour<6||hour>=19;
 c.clearRect(0,0,w,h);c.save();c.scale(w/1120,h/430);const sky=c.createLinearGradient(0,0,0,430);sky.addColorStop(0,p[0]);sky.addColorStop(.47,p[1]);sky.addColorStop(.48,mix(p[1],p[2],.5));sky.addColorStop(1,p[2]);c.fillStyle=sky;c.fillRect(0,0,1120,430);
 ellipse(c,959,62,21,21,night?'#f3e9c5':'#f8ecc9');if(night){for(let i=0;i<12;i++){c.globalAlpha=.28;ellipse(c,55+(i*173)%1010,25+(i*37)%103,1.1,1.1,'#f7edd3');}c.globalAlpha=1;ellipse(c,954,345,43,3,'#fff0c52a');}
 if(count('star'))for(let i=0;i<20;i++){const x=90+(i*149)%930,y=24+(i*29)%95;c.globalAlpha=.6+Math.sin(time*.7+i)*.22;ellipse(c,x,y,5,5,'#fff4ba24');star(c,x,y,i===19?5:2.4,'#fff3bc');}c.globalAlpha=1;
 if(!night){cloud(c,128+Math.sin(time*.018)*15,68,.7);cloud(c,704+Math.sin(time*.015)*13,44,.5);cloud(c,1042,115,.4);}seaSwell(c,time);waves(c,1120,430,time);
 // Two main islands dominate. Surrounding rocks are illustrative, not labelled real islets.
 ellipse(c,557,310,441,60,'#c4e5d138');rock(c,335,300,1.23,true);rock(c,770,315,1.25,false);
 for(const[x,y,rx,ry]of[[113,340,29,8],[183,365,16,6],[984,336,30,9],[1030,362,15,6]]){ellipse(c,x,y+4,rx+9,ry+3,'#d2edda55');ellipse(c,x,y,rx,ry,'#8d9d89');}
 // Flat fictional resting rock, shared by the collected Gangchi.
 ellipse(c,550,369,102,14,'#d9e9cc66');path(c,'M448 365Q480 346 514 352Q561 340 607 352L653 365Q564 381 448 365Z','#8d9c89');line(c,469,357,618,356,'#b7c0a4',3);
 if(eq.includes('flag'))sprite(c,'flag',812,170,.7);
 if(count('guard'))sprite(c,'guard',800,170,.4);
 // Legacy lamps stay on Dongdo's shore; learning no longer paints dots over water.
 if(count('lights'))for(let i=0;i<8;i++){const x=688+i*20,y=322+Math.sin(i*.7)*3;ellipse(c,x,y,5,5,'#ffeab126');ellipse(c,x,y,1.5,1.5,'#fff1bb');}
 for(let i=0;i<garden.grass;i++){const[x,y]=meadowSites[i];const sway=Math.sin(time*.65+i)*1.2;line(c,x,y,x-3+sway,y-8,'#477e4e',1.6);line(c,x,y,x+1+sway,y-10,'#6d9b58',1.8);line(c,x,y,x+5+sway,y-5,'#5c8c4e',1.6);}
 const flowers=eq.includes('flower')?Math.max(count('flower'),garden.flowers):0;
 for(let i=0;i<flowers;i++){const[x,y]=meadowSites[i];c.save();c.translate(x,y);c.rotate(Math.sin(time*.8+i)*.035);sprite(c,'flower',0,0,flowers>30?.29:.42);c.restore();}
 const trees=Math.max(count('tree'),eq.includes('tree')?garden.trees:0);
 for(let i=0;i<trees;i++){const x=i<5?273+i*17:701+(i-5)*18,y=i<5?276-i%2*5:239+i%2*5;c.save();c.translate(x,y);c.rotate(Math.sin(time*.45+i)*.018);sprite(c,'tree',0,0,.42);c.restore();}
 for(let i=0;i<Math.max(count('shrimp'),eq.includes('shrimp')?garden.shrimp:0);i++)sprite(c,'shrimp',716+(i%5)*34,370+Math.floor(i/5)*24+Math.sin(time*.6+i)*1.5,.43);
 for(let i=0;i<Math.max(count('gull'),eq.includes('gull')?garden.gulls:0);i++){const airborne=i%3===0,x=airborne?210+(i*67+time*(4+i))%710:400+(i%5)*28,y=airborne?87+(i%3)*21+Math.sin(time*.5+i)*6:278+Math.floor(i/5)*15;sprite(c,'gull',x,y,.43,airborne?Math.sin(time*1.8+i)>0:0);}
 for(let i=0;i<count('seal');i++){
  const cycle=(time*.025+i*.13)%1,slotX=470+(i%5)*34,slotY=358+Math.floor(i/5)*11;
  let x=slotX,y=slotY,swim=0;
  if(cycle>.55){const q=(cycle-.55)/.45,arc=Math.sin(q*Math.PI);x=slotX+Math.sin(q*Math.PI*2)*70;y=slotY+arc*(39+(i%2)*5);swim=Math.min(1,arc*3);}
  c.save();c.translate(x,y);if(swim){ellipse(c,0,4,21,3,'#d6eadc80');c.scale(1,1-swim*.37);c.rotate(-.65*swim);}sprite(c,'seal',0,0,.45);c.restore();
 }
 if(count('dog'))roamingDog(c,time);
 c.fillStyle=night?'#d4e4d9':'#456b5d';c.font='500 11px Gmarket, sans-serif';c.textAlign='center';c.fillText(window.DokdoLanguage?.lang==='en'?'Seodo (West)': '서도',333,334);c.fillText(window.DokdoLanguage?.lang==='en'?'Dongdo (East)':'동도',778,349);if(count('seal')){c.font='10px Gmarket, sans-serif';c.fillText(window.DokdoLanguage?.lang==='en'?'Gangchi Rock · imaginary resting place':'강치바위 · 상상 쉼터',550,416);}c.restore();
}
// One shared, visibility-aware animation clock. Repainting a hub updates its job,
// never creates another loop. Reduced-motion users receive a still scene.
const islandJobs=new Map();let islandFrame=0,lastIslandFrame=0;
const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('motion-reduced');
function paintIslands(now){islandFrame=0;if(document.hidden||reduced())return;if(now-lastIslandFrame>=80){lastIslandFrame=now;for(const[canvas,job]of islandJobs){if(!canvas.isConnected){islandJobs.delete(canvas);continue;}const r=canvas.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||!r.width)continue;island(canvas,job.state(),now/1000);job.after?.();}}if(islandJobs.size)islandFrame=requestAnimationFrame(paintIslands);}
function animateIsland(canvas,state,after){islandJobs.set(canvas,{state,after});island(canvas,state(),reduced()?0:performance.now()/1000);after?.();if(!islandFrame&&!document.hidden&&!reduced())islandFrame=requestAnimationFrame(paintIslands);}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(islandFrame);islandFrame=0;}else if(islandJobs.size&&!islandFrame&&!reduced())islandFrame=requestAnimationFrame(paintIslands);});
function motionPreferenceChanged(){if(reduced()){cancelAnimationFrame(islandFrame);islandFrame=0;for(const[canvas,job]of islandJobs){island(canvas,job.state());job.after?.();}}else if(islandJobs.size&&!islandFrame&&!document.hidden)islandFrame=requestAnimationFrame(paintIslands);}
window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener('change',motionPreferenceChanged);
new MutationObserver(motionPreferenceChanged).observe(document.body,{attributes:true,attributeFilter:['class']});
function trash(c,id,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
 if(id===1){path(c,'M-5 -22 -5 -17 -9 -12 -8 8Q0 12 8 8L9 -12 5 -17 5 -22Z','#e8f5ed','#527d88',1.8);round(c,-5,-26,10,5,1,'#4e8a9d');round(c,-8,-8,16,9,1,'#89bbbe');line(c,-4,-14,-3,4,'#fff',2);}
 else if(id===2){path(c,'M-11 -17 -10 -25 -5 -25 -5 -16 5 -16 5 -25 10 -25 11 -17 14 9Q1 15 -13 9Z','#e9ece3','#7e9f99',1.8);line(c,-8,-11,-6,6,'#bfd0c8',1);line(c,7,-10,8,5,'#bfd0c8',1);}
 else if(id===3){path(c,'M-12 10 1 -15 12 -21',null,'#f5e0cf',7);path(c,'M-12 10 1 -15 12 -21',null,'#b86860',3);line(c,-5,-4,-1,-2,'#fff7e9',2);line(c,0,-14,4,-12,'#fff7e9',2);}
 else if(id===4){path(c,'M-12 -17 12 -17 8 10 0 8 -7 12Z','#e8e1cf','#8b7660',1.8);round(c,-14,-23,28,6,2,'#68594f');path(c,'M-10 -6 9 -8 7 3 -8 5Z','#bd8c68');line(c,-1,-16,-5,-3,'#a68e73',1.5);line(c,0,5,4,9,'#a68e73',1.5);}
 else if(id===5){ellipse(c,0,-5,17,20,'#3d5358',-.25);ellipse(c,0,-5,9,12,'#d7e3d3',-.25);c.strokeStyle='#78908d';c.lineWidth=1.5;for(let i=0;i<8;i++){const a=i*Math.PI/4;line(c,Math.cos(a)*13,Math.sin(a)*16-5,Math.cos(a+.15)*16,Math.sin(a+.15)*18-5,'#7a918c',1.5);}}
 else{path(c,'M-18 -19Q-4 -24 17 -16L13 10 -12 13Z','#79a69b22','#527f75',1.8);for(let i=-12;i<=12;i+=6){line(c,i,-18,i+2,11,'#527f75',1.1);line(c,-15,i,14,i-3,'#527f75',1.1);}path(c,'M-19 -20Q-9 -30 0 -22T19 -20',null,'#a08962',2);}
 c.restore();}
function trashIcon(canvas,id){const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);trash(c,id,canvas.width/2,canvas.height*.71,canvas.height/48);}
function piece(canvas,shape,color=0,trashId=0){const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);if(!shape)return;const mx=Math.max(...shape.map(p=>p[0]))+1,my=Math.max(...shape.map(p=>p[1]))+1,cell=Math.min(27,(w-24)/mx,(h-16)/my),left=(w-mx*cell)/2,top=(h-my*cell)/2;const colors=['#e8b16b','#91b49a','#d58b71'];for(const[x,y]of shape){round(c,left+x*cell,top+y*cell,cell-3,cell-3,3,colors[color%3]);if(trashId)trash(c,trashId,left+(x+.46)*cell,top+(y+.69)*cell,cell/53);else line(c,left+x*cell+4,top+y*cell+3,left+x*cell+cell-7,top+y*cell+3,'#ffefcb88',2);}}
function habitatName(mission,lang){return(lang==='en'?['Below Dokdo’s surface','Under the rocks','Deep blue sea']:['독도 수면 아래','바위 아래 쉼터','깊고 푸른 독도 바다'])[(Math.max(1,mission||1)-1)%3];}
function habitatProgress(g){return g.phase==='mission-clear'?1:Math.min(1,(g.missionCleared||0)/window.DokdoGames.missionPlan(g.mission||1,g.missionVersion).target);}
function blockHabitat(canvas,g){
 const c=canvas.getContext('2d'),theme=(Math.max(1,g.mission||1)-1)%3,clean=habitatProgress(g);
 c.clearRect(0,0,canvas.width,canvas.height);c.save();c.scale(canvas.width/640,canvas.height/640);
 c.fillStyle='#dfeee5';c.fillRect(0,0,640,640);rock(c,245,93,.34,true);rock(c,405,95,.34,false);sprite(c,'flag',416,57,.22);
 const palettes=[['#2a7e92','#123f62'],['#287b82','#163b51'],['#24577f','#101f48']],p=palettes[theme];
 const water=c.createLinearGradient(0,90,0,640);water.addColorStop(0,mix(p[0],'#72d5d4',clean*.8));water.addColorStop(1,mix(p[1],'#3eabb8',clean*.7));c.fillStyle=water;c.fillRect(0,100,640,540);
 c.globalAlpha=.05+clean*.12;for(let i=0;i<5;i++)path(c,`M${90+i*130} 102 ${120+i*130} 102 ${300+i*90} 640 ${100+i*90} 640Z`,'#e8fff0');c.globalAlpha=1;
 if(theme===1){path(c,'M0 210Q110 165 154 283L95 438 0 470Z','#4b7170');path(c,'M640 300Q540 255 488 406L540 590 640 610Z','#557e78');}
 else if(theme===2){path(c,'M0 550 50 459 109 545 154 478 204 640 0 640Z','#2d4a65');path(c,'M640 640 640 464 583 508 546 459 498 640Z','#2b4865');}
 path(c,'M0 602Q140 555 270 599T640 590L640 640 0 640Z',theme===2?'#48637a':'#779d90');
 for(let i=0;i<12;i++){const x=35+i*52,y=593+(i%3)*9;path(c,`M${x} ${y}Q${x-18} ${y-24} ${x-7} ${y-43}M${x} ${y}Q${x+17} ${y-29} ${x+8} ${y-54}`,null,theme===2?'#5b989c':'#639e7f',3);}
 c.globalAlpha=(1-clean)*.28;c.fillStyle='#515f4d';c.fillRect(0,100,640,540);c.globalAlpha=1;
 for(let i=0;i<7;i++){const x=46+i*92,y=190+(i*71)%347;c.strokeStyle='#d1f4e8aa';c.lineWidth=1.5;c.beginPath();c.arc(x,y,3+i%3,0,Math.PI*2);c.stroke();}
 if(clean===1){for(let i=0;i<9;i++)star(c,40+i*69,164+(i%3)*132,5,'#e8ffe7');}
 c.restore();
}
function blockSea(canvas,g){blockHabitat(canvas,g);}
const runnerDogFrames=new Map();
function runnerDog(c,g,floor=0){const phase=floor===null||Math.abs(g.y-floor)>6?0:Math.floor(g.elapsed*17*3)%20,key=String(phase);let pair=runnerDogFrames.get(key);if(!pair){const original=document.createElement('canvas');original.width=150;original.height=100;sprite(original.getContext('2d'),'dog',75,90,1,phase/3);const outline=document.createElement('canvas');outline.width=150;outline.height=100;const o=outline.getContext('2d');o.drawImage(original,0,0);o.globalCompositeOperation='source-in';o.fillStyle='#173b4b';o.fillRect(0,0,150,100);pair={original,outline};runnerDogFrames.set(key,pair);}c.save();c.shadowColor='#fff9e9';c.shadowBlur=7;for(const[x,y]of[[-2,0],[2,0],[0,-2],[0,2],[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]])c.drawImage(pair.outline,126-75+x,288-g.y-90+y);c.shadowBlur=0;c.drawImage(pair.original,126-75,288-g.y-90);c.restore();}
function runnerBackground(c,w,h,g,theme){const stage={index:theme==='chronicle'?0:theme==='voyage'?1:2};const palettes={chronicle:['#f0e2bb','#d4d2aa','#a9b9a2','#9a9e7d'],voyage:['#ddebf2','#c6dfe3','#70afbc','#91a9a0'],today:['#eaf0de','#d5e7d8','#86c3b0','#a1b397'],sunset:['#f1d0b9','#e9b49c','#b8aeb1','#9e927e'],night:['#263c58','#45677a','#537d8c','#657b7c']},p=palettes[theme];const sky=c.createLinearGradient(0,0,0,360);sky.addColorStop(0,p[0]);sky.addColorStop(.6,p[1]);sky.addColorStop(.61,p[2]);sky.addColorStop(1,p[2]);c.fillStyle=sky;c.fillRect(0,0,w,h);ellipse(c,w-85,60,25,25,theme==='night'?'#fff2cc':'#f9e9bd');if(theme==='night'){for(let i=0;i<24;i++)star(c,(i*137)%w,22+(i*31)%130,2,'#d8e4de');}else{cloud(c,155-(g.distance*.06)%(w+200),65,.75);cloud(c,w-150-(g.distance*.025)%(w+150),98,.5);}c.save();c.translate(w*.67,219);c.scale(.48,.48);rock(c,-100,0,.7,true);rock(c,180,9,.7,false);if(stage.index>=2){sprite(c,'flag',183,-74,.55);round(c,155,-104,12,25,1,'#f6f1d9');round(c,152,-110,18,7,1,'#dcaa77');}c.restore();waves(c,w,270,g.distance*.03);
 if(theme==='chronicle'){c.save();c.translate(w*.35,134);path(c,'M-63 -10Q-30 -23 0 -9Q30 -23 63 -10L63 46Q28 32 0 46Q-28 32 -63 46Z','#f8edca','#b2a179',2);line(c,0,-9,0,45,'#b2a179',2);c.fillStyle='#7c8063';c.textAlign='center';c.textBaseline='middle';const en=window.DokdoLanguage?.lang==='en',page=(lines,x)=>{const ys=lines.length>1?[8,26]:[17];lines.forEach((t,i)=>{c.font='13px serif';const tw=c.measureText(t).width;if(tw>48)c.font=Math.max(9,Math.floor(13*48/tw))+'px serif';c.fillText(t,x,ys[i]);});};page(en?['Samguk','Sagi']:['삼국사기'],-31);page(en?['Usan','record']:['우산국','기록'],31);c.restore();}
 if(theme==='voyage'){c.save();c.translate(w*.34,225);path(c,'M-67 -8 65 -8 43 12 -43 12Z','#7e6a53');line(c,-3,-8,-3,-106,'#7e6a53',3);path(c,'M-7 -99 -57 -19 -7 -19Z','#f6efda');path(c,'M2 -98 47 -25 2 -25Z','#e4dac2');c.restore();}
 path(c,'M0 295Q120 267 240 285T480 286T720 283T960 290L960 360 0 360Z','#284c5a');path(c,'M0 290Q120 263 240 281T480 282T720 279T960 286',null,'#b9d6cc',9);for(let i=0;i<14;i++){const x=(i*89-g.distance*.55)%(w+100);line(c,x,329+(i%3)*10,x+13,327+(i%3)*10,'#6f897b',2);}}
const GROUND=288;
function gapSea(c,o,g){const l=o.x,r=o.x+o.w;c.save();c.beginPath();c.moveTo(l-6,278);c.lineTo(l+10,360);c.lineTo(r-10,360);c.lineTo(r+6,278);c.closePath();c.fillStyle='#4fb3c6';c.fill();c.clip();for(let k=0;k<3;k++){c.beginPath();for(let x=l-10;x<=r+10;x+=10){const y=300+k*17+4*Math.sin(x/17+g.elapsed*2.4+k);x<l?c.moveTo(x,y):c.lineTo(x,y);}c.strokeStyle='#dff6f3';c.lineWidth=3;c.stroke();}c.restore();line(c,l-6,280,l+10,360,'#17313b',5);line(c,r+6,280,r-10,360,'#17313b',5);}
function raft(c,o,g){const y=GROUND-window.DokdoGames.deck(g,o);for(let x=o.x+16;x<o.x+o.w-8;x+=30)ellipse(c,x,y+19,13,10,'#f0802e');round(c,o.x,y,o.w,14,5,'#8a5a30');round(c,o.x+3,y,o.w-6,6,3,'#d9a266');for(let x=o.x+24;x<o.x+o.w-6;x+=24)line(c,x,y+2,x,y+12,'#6b4423',2);}
function ledge(c,o){const y=GROUND-o.y;path(c,`M${o.x} ${y}L${o.x+o.w} ${y}L${o.x+o.w-14} ${y+17}L${o.x+o.w*.6} ${y+25}L${o.x+o.w*.3} ${y+18}L${o.x+12} ${y+24}Z`,'#7d8a72','#3d4b40',2);round(c,o.x,y-3,o.w,8,4,'#7fae4e');}
// 나뭇가지는 위에서 내려온다. 아래 끝이 곧 닿는 높이다.
function branch(c,o){const low=GROUND-o.y,mid=o.x+o.w/2;path(c,`M${o.x+o.w+4} -4Q${mid+o.w*.3} ${low-44} ${o.x+6} ${low-15}L${o.x+10} ${low-8}Q${mid+o.w*.36} ${low-30} ${o.x+o.w+26} -4Z`,'#6d4f33');const n=Math.max(4,Math.round(o.w/22));for(let i=0;i<n;i++){const x=o.x+8+(o.w-16)*i/(n-1);ellipse(c,x,low-26-(i%2)*9,20,15,'#2f6b46');ellipse(c,x-3,low-31-(i%2)*9,11,7,'#5f9a5c');}line(c,o.x+4,low-7,o.x+o.w-4,low-7,'#2f6b46',13);line(c,o.x+6,low-2,o.x+o.w-6,low-2,'#e9ffb0',3);}
function pile(c,o){const x=o.x+o.w/2;trash(c,5,x-10,GROUND-8,.95);trash(c,5,x+11,GROUND-9,.9);trash(c,6,x,GROUND-30,1);trash(c,4,x+2,GROUND-44,.95);}
function windSign(c,w,g){const G=window.DokdoGames,now=G.windAt(g.round||1,g.roundElapsed||0),soon=now||G.windAt(g.round||1,(g.roundElapsed||0)+1.4);if(!soon)return;
 const en=window.DokdoLanguage?.lang==='en';if(now){c.save();c.globalAlpha=.75;for(let i=0;i<12;i++){const span=w+160,x=((i*137+g.elapsed*now*520)%span+span)%span-80,y=66+(i*53)%190;line(c,x,y,x+54,y,'#ffffff',3);}c.restore();}
 c.save();c.globalAlpha=now?1:.55+.35*Math.sin(g.elapsed*12);const x=w-112;round(c,x-92,52,184,46,12,now<0||!now&&soon<0?'#f0802e':'#2f6fa8');c.fillStyle='#fff';c.font='700 27px Gmarket, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(soon<0?(en?'← Headwind':'← 맞바람'):(en?'Tailwind →':'뒷바람 →'),x,77);c.restore();
 const fx=w-64;line(c,fx,GROUND-4,fx,GROUND-92,'#5b4a38',5);const wave=Math.sin(g.elapsed*11)*5;path(c,`M${fx} ${GROUND-92}Q${fx+soon*24} ${GROUND-98+wave} ${fx+soon*50} ${GROUND-82+wave}L${fx} ${GROUND-64}Z`,soon<0?'#f0802e':'#2f6fa8','#fff',2);}
function runner(canvas,g){const G=window.DokdoGames,c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,theme=G.roundPlan(g.round||3).theme;c.clearRect(0,0,w,h);if(g.transition){runnerBackground(c,w,h,g,g.transition.from);c.save();c.globalAlpha=g.transition.progress;runnerBackground(c,w,h,g,theme);c.restore();}else runnerBackground(c,w,h,g,theme);
 for(const o of g.objects)if(o.id==='gap')gapSea(c,o,g);for(const o of g.objects)if(o.id==='raft')raft(c,o,g);else if(o.id==='ledge')ledge(c,o);
 for(const o of g.objects){if(G.friend(o)){const hop=Math.abs(Math.sin((g.elapsed||0)*7))*9;c.save();c.globalAlpha=.95;sprite(c,o.kind,o.x+o.w/2,272-hop,.62);c.restore();for(const k of[-1,1])line(c,o.x+o.w/2+k*26,222-hop,o.x+o.w/2+k*35,212-hop,'#f0802e',4);}
  else if(o.id==='branch')branch(c,o);else if(o.id==='pile')pile(c,o);else if(!o.id)sprite(c,o.kind,o.x+o.w/2,GROUND-(o.y||0),o.kind==='flower'?.8:.82);}
 for(const s of g.stars)if(!s.got)star(c,s.x,s.y,11,'#f3bf55');windSign(c,w,g);
 const floor=G.footing(g);if(floor!==null)ellipse(c,126,294-floor,Math.max(8,30-(g.y-floor)*.1),6,'#436f6333');runnerDog(c,g,floor);if(g.over){ellipse(c,153,288-g.y-35,26,25,'#fff0c98a');star(c,157,288-g.y-39,13,'#dc9873');}}
function preview(canvas,kind){if(kind==='runner'){const buffer=document.createElement('canvas');buffer.width=540;buffer.height=360;runner(buffer,{score:1000,distance:90,elapsed:.2,y:30,objects:[{kind:'flower',x:269,w:34},{kind:'gull',id:'branch',x:210,w:150,h:0,y:156},{kind:'guard',x:430,w:54,h:0}],stars:[{x:286,y:205}]});canvas.getContext('2d').drawImage(buffer,0,50,540,280,0,0,canvas.width,canvas.height);return;}const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.fillStyle='#dce9dc';c.fillRect(0,0,w,h);cloud(c,445,65,.7);c.save();c.translate(100,27);c.rotate(-.09);round(c,0,0,190,190,13,'#2e6559');const colors=['#efba72','#b2c9a8','#dd9478'];for(let y=0;y<5;y++)for(let x=0;x<5;x++)round(c,12+x*34,12+y*34,29,29,4,(y===4||x===0||(x+y)%3===0)?colors[(x+y)%3]:'#447a68');c.restore();sprite(c,'seal',370,199,1.7);star(c,442,129,12,'#e9b853');star(c,326,83,7,'#a8ba8e');}
function icon(canvas,id){const c=canvas.getContext('2d');c.clearRect(0,0,84,74);if(id==='lights'||id==='star'){star(c,42,34,18,'#deb957');return;}sprite(c,id,42,65,id==='guard'?.7:id==='flag'?.7:id==='dog'?.8:1);}
return{island,animateIsland,islandSky,meadowSites,meadowRegions,dogWalk,piece,trash,trashIcon,runner,blockSea,blockHabitat,habitatName,habitatProgress,preview,icon,sprite};
})();
