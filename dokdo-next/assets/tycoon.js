/* 독도 타이쿤 · 고양이 해양 구조대. 화면은 tycoon.html 에 있습니다.
   퀴즈의 사실과 출처는 game.js 의 notes 와 SRC 표에 함께 둡니다.
   원본은 모듈 6개(world/sprites/buildings/music/ui/game)를 이어 붙인 것입니다. */
'use strict';
(()=>{
const cvs=document.querySelector('canvas'),out=cvs.getContext('2d',{alpha:false})
let g, W,H,X,Y,S, compact, scene,waves=[],clouds=[],sam,night,fp,peaks,peaks0
const R=Math.round,F=Math.floor,A=Math.abs,M=Math.min,B=Math.max,pi=Math.PI, sin=Math.sin,cos=Math.cos,rand=Math.random,lim=(a,x,b)=>M(b,B(a,x)),D=(x,y)=>Math.hypot(x,y)
function rng(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
let rs=rng(132)
function roll(a,b){return a+F(rs()*(b-a+1))}
function of(a){return a[F(rs()*a.length)]}
const ink='#243552',iv='#fff9df',wood='#aa5942',sun='#ffcd41',sky='#62d9fb'
function box(x,y,w,h,c){if(c)g.fillStyle=c;g.fillRect(R(x),R(y),R(w),R(h))}
function path(x,y,u,v,c,w=1){
 let n=B(1,A(R(u-x)),A(R(v-y)))
 for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c)
}
function oval(x,y,w,h,c){
 for(let i=-h;i<=h;i++){let a=R(w*Math.sqrt(1-i*i/(h+.25)**2));box(x-a,y+i,2*a+1,1,c)}
}
function poly(a,c,n=0){
 let ys=a.map(p=>R(p[1]))
 for(let y=M(...ys);y<B(...ys);y++){
 let k=[]
 for(let j=0;j<a.length;j++){
 let [x1,y1]=a[j],[x2,y2]=a[(j+1)%a.length]
 if((y1<=y&&y2>y)||(y1>y&&y2<=y))k.push(R(x1+(y-y1)*(x2-x1)/(y2-y1)))
 }
 k.sort((a,b)=>a-b)
 for(let j=0;j<k.length;j+=2){let z=n?roll(-n,n):0;box(k[j]+z,y,B(1,k[j+1]-k[j]-z+(n?roll(-n,n):0)),1,c)}
 }
}
function png(w,h){let b=document.createElement('canvas');b.width=w;b.height=h;return b}
function ramp(y,h,arr,s=3){
 for(let i=0;i<h;i+=s){
 let f=i/h*(arr.length-1),a=arr[F(f)],b=arr[F(f)+1]
 let c=a.map((v,j)=>R(v+(b[j]-v)*(f%1)))
 box(-X,y+i,W,M(s,h-i),'rgb('+c+')')
 }
}
function cloud(x,y,w,h){
 let l=R(w*.5)
 for(let [dy,c] of [[3,'#94e5fc'],[1,'#d3f6ff'],[0,'#fffff5']]){
 box(x-l,y+dy-2,w,3,c)
 for(let [a,b] of [[-.38,.22],[-.2,.56],[-.03,1],[.14,.73],[.28,.38],[.4,.16]]){
 let r=R(h*b);for(let j=0;j<r;j+=2)box(x+R(a*w)-R(Math.sqrt(r*r-j*j)*1.17),y+dy-j-2,R(2.34*Math.sqrt(r*r-j*j)),2,c)
 }
 }
 box(x-l+9,y+6,w*.4,1,'#e5faff');box(x-l-5,y,6,1,'white')
}
function foam(x,y,w,h){
 for(let [i,col] of [[8,'#21c6db'],[5,'#53e4df'],[2,'#a1f6e6'],[0,'#fffde9']]){
 oval(x,y,w+i,h+F(i/2),col)
 for(let j=0;j<w*.45;j++){
 let z=rs()*pi*2;box(x+cos(z)*(w+i)+roll(-3,3)-3,y+sin(z)*(h+i/2),roll(2,8),1,col)
 }}
 oval(x,y,w-2,B(1,h-2),'#228eb1')
}
function sea(){
 ramp(-Y,82+Y,[[75,178,255],[109,210,255],[186,246,255],[255,254,214]],1)
 let sx=366,sy=59
 if(Y>62){cloud(105,16,94,16);cloud(356,-Y+R(Y*.69),106,23);cloud(210,-Y+R(Y*.77),65,11)}
 for(let i=34;i>=0;i-=4)oval(sx,sy,i,i,'#fffcb11e')
 oval(sx,sy,16,16,'#fffeee');oval(sx,sy,14,14,'#fff495')
 for(let i=0;i<27;i++)box(roll(-X,480+X),roll(51,79),roll(4,29),1,'#ffffff85')
 for(let x=-X-12;x<480+X+48;x+=roll(40,96))cloud(x,roll(73,82),roll(66,108),roll(5,14))
 for(let [x,y,w,h] of [[-5,47,90,19],[66,63,83,15],[205,39,77,14],[270,60,63,11],[443,56,99,22],[520,27,64,9],[-89,24,82,13]])cloud(x,y,w,h)
 box(-X,81,W,2,'#faffd9')
 ramp(83,H-83-Y,[[38,158,217],[29,184,224],[45,209,224],[39,190,223],[36,153,214]],1)
 for(let i=0;i<W*1.85;i++){
 let y=roll(84,H-Y),x=roll(-X,480+X),q=roll(2,16)
 box(x,y,q,1,of(['#7cfcff60','#6bf2fe6b','#0385cb40','#117dc52b','#cdfdfc71']))
 if(i%6==0)box(x+q-3,y+1,5,1,'#affbf95c')
 }
 for(let i=0;i<50;i++)box(sx+roll(-26,23),roll(83,119),roll(3,16),1,'#fffee277')
 waves=[];for(let i=0;i<W/3;i++)waves.push([roll(-X,480+X),roll(85,H-Y),rs()*20])
}
function bush(x,y,r=6,berry=0){
 const p=['#145e59','#1b895d','#4eba59','#9bdd55','#d0ed65']
 let a=[[-.56,.25,.55],[.46,.32,.69],[-.14,0,.8]]
 for(let i=0;i<3;i++)for(let [u,v,f] of a)oval(R(x+u*r),R(y+v*r),B(1,R(f*r)-i),B(1,R(f*r)-i),p[i])
 for(let i=0;i<r;i++){
 let u=roll(-r*.8,r*.8),v=roll(-r*.44,r*.45)
 box(x+u,y+v,2,1,of(p.slice(2)));if(i%3==1)box(x+u,y+v-1,1,1,p[3])
 if(berry&&i%4==1){box(x+u,y+v,2,2,'#ef5759');box(x+u,y+v,1,1,'#ffdb80')}
 }
}
function pine(x,y,h=22){
 box(x-2,y-7,5,7,'#4b4041');box(x-1,y-7,2,6,'#c57a4c')
 for(let i=0;i<3;i++){
 let r=R(h*(.4-.06*i)),b=y-4-i*R(h*.195)
 for(let j=r;j>=0;j--){
 let w=F((r-j)*.85)
 box(x-w-1,b-j,2*w+3,2,'#185659');box(x-w,b-j-1,w*2+1,2,'#168060')
 box(x-w,b-j-1,w+1,1,'#4bb350')
 if(j>r*.45)box(x-w,b-j-1,1,1,'#b1dd57')
 }
 }
}
function flowers(x,y,k){
 let c=['#fffded','#ffc6e3','#fff05a','#c9aeff'][k%4]
 box(x,y-2,1,3,'#368b47');box(x-1,y-1,3,1,'#59aa43')
 box(x-1,y-3,3,1,c);box(x,y-4,1,3,c);box(x,y-3,1,1,k==2?'#e9833b':'#ffb12c')
}
function turf(x,y,w,h,n,keep){
 for(let i=0;i<n;i++){
 let dx=roll(-w,w),dy=roll(-h,h)
 if(dx*dx/w/w+dy*dy/h/h>.94)continue
 let u=x+dx,v=y+dy
 if(keep&&!(inside(keep,u,v-2)&&inside(keep,u+3,v)))continue
 let c=of(['#80c64f','#c4e76a','#aee25b','#6fba4c','#d4eb71'])
 box(u,v,roll(1,4),1,c)
 if(i%3===0){box(u,v-1,1,1,c);box(u+2,v-2,1,2,c)}
 if(i%21==0)flowers(u,v,roll(0,3))
 }
}
function rock(x,y,w,h,m=0){
 let r=R(w/2),l=x-r,b=x+r,k=roll(-2,2),a=y-h
 let p=['#254561','#3d5b78','#536d87','#788c96','#a7aea3','#c7c2a7']
 let tilt=roll(-2,3),f=R(r*.56)
 poly([[l-1,y-3],[l+1,a+h*.51],[x-f+tilt,a+1],[x+1+tilt,a-1],[x+f,a+h*.13],[b,a+h*.59],[b+2,y-1],[x,y+2],[l-1,y]],p[0],0)
 poly([[l,y-4],[l+2,a+h*.5],[x-f+tilt,a+1],[x+2+tilt,a],[x+f,a+h*.16],[b-1,a+h*.6],[b,y-2],[x-1,y],[l,y-1]],p[2],0)
 poly([[x+k,a+1],[x+f,a+h*.18],[b-1,a+h*.63],[b,y-2],[x+k,y-1],[x+1,a+h*.44]],p[1])
 poly([[l+1,y-5],[l+2,a+h*.46],[x-f+tilt,a],[x+tilt,a],[x-1,a+h*.32],[l+f,a+h*.57]],p[3])
 for(let i=0;i<w*.47;i++){
 let u=roll(l+2,b-1),v=roll(a+R(A(u-x)*h/w*1.15)+2,y-3)
 if(v>y-2)continue
 path(u,v,u+roll(-1,1),M(y-2,v+roll(1,F(h*.26))),p[roll(u>x?0:1,u>x?2:4)])
 }
 path(x-f+tilt,a+1,x+tilt,a,p[5])
 if(m){
 oval(x+tilt,a+2,f+2,3,'#226149');oval(x+tilt,a+1,f+1,2,'#5f9f41');oval(x+tilt-1,a,f,1,'#a1d94e')
 for(let i=0;i<f;i++)box(x+tilt+roll(-f,f),a+roll(-1,3),2,roll(1,3),of(['#80bc45','#badb4b','#4b8a41']))
 }
}
function outcrop(x,y,w,h,m=0){
 foam(x,y,w,5)
 rock(x+4,y,w*.94,h*.75,m);rock(x-3,y+1,w*1.15,h,m)
 if(w>9)rock(x+R(w*.57),y+1,w*.61,h*.4)
}
// 독도는 섬 하나가 아니라 동도와 서도 두 섬입니다. 서도를 위로 올리고 동도의
// 북서쪽 해안을 깎아, 둘 사이에 바닷길이 보이게 합니다.
const SDX=-4,SDY=-10
function seodo(){
 g.save();g.translate(SDX,SDY)
 foam(119,134,72,14)
 poly([[56,132],[69,98],[87,87],[97,66],[116,50],[127,55],[142,79],[165,99],[185,127],[137,139]],'#304961',1)
 for(let p of [[148,128,35,41],[96,129,44,56],[124,123,33,60],[111,112,24,53],[120,97,20,44],[132,108,16,40],[89,124,17,42],[78,124,16,29],[100,114,18,45],[111,120,19,42],[145,124,22,38],[156,123,17,24],[169,130,18,25],[127,126,25,28],[66,132,13,22],[87,134,19,24],[105,137,21,29],[153,136,13,21],[130,139,21,18],[75,134,16,15],[177,130,9,15]])rock(...p,1)
 for(let [u,v,w] of [[118,65,7],[101,85,6],[144,104,8],[93,113,7],[75,120,6],[114,111,10],[128,125,10],[160,121,7]])bush(u,v,w)
 for(let j=0;j<13;j++)rock(58+j*10,roll(135,139),roll(6,14),roll(6,14),j%2)
 g.restore()
}
function walkway(x,y,w,l){
 box(x-w-1,y,2*w+2,l+3,'#215673')
 for(let v=0;v<l;v+=4){
 box(x-w,y+v,w*2,4,'#874735');box(x-w,y+v,w*2-1,3,of(['#cf7947','#d88a4e','#de9551']));box(x-w,y+v,w*2-2,1,'#ffc070')
 box(x-4+roll(-4,1),y+v+1,8,1,'#ebaa57')
 box(x-w+2,y+v+1,1,1,'#924c37');box(x+w-4,y+v+1,1,1)
 }
 for(let i=0;i<l+1;i+=11)for(let u of [x-w,x+w-2]){
 box(u-2,y+i-6,5,10,'#663f38');box(u-1,y+i-5,3,8,'#b76946');box(u-1,y+i-5,1,7,'#f8af63');box(u-1,y+i-5,3,2,'#ffda86')
 }
}
function hill(){
 foam(310,147,85,19)
 for(let p of [[364,142,32,31],[344,143,37,53],[312,146,49,50],[283,136,42,30],[267,139,25,23],[377,148,27,23],[357,153,28,23],[295,147,32,28]])rock(...p,1)
 oval(323,110,40,12,'#325957');oval(323,107,40,11,'#619747');oval(323,105,39,10,'#9dd450')
 turf(323,105,39,10,80)
 oval(300,130,26,11,"#64756b");oval(300,127,23,10,"#92c85a");for(let i=0;i<11;i++){
 let y=112+i*3,x=317-i*2
 box(x-9,y,19,4,'#674b46');box(x-9,y,18,2,'#dc9d59');box(x-9,y,17,1,'#ffdb8e')
 for(let dx of [-10,9])if(i%2===0)box(x+dx,y-4,2,7,'#744734')
 }
 for(let p of [[277,125,9],[296,115,6],[340,115,7],[353,115,7],[361,137,9],[322,136,7],[293,132,6]])bush(...p)
}
function inside(a,x,y){let c=false;for(let i=0,j=a.length-1;i<a.length;j=i++){let [p,q]=a[i],[u,v]=a[j];if((q>y)!=(v>y)&&x<(u-p)*(y-q)/(v-q)+p)c=!c}return c}
const island=[[89,181],[104,172],[126,167],[146,160],[186,154],[208,140],[244,129],[269,133],[314,132],[344,141],[371,146],[389,165],[383,180],[398,191],[387,207],[359,212],[339,224],[298,224],[276,231],[230,230],[204,225],[178,227],[148,218],[119,216],[102,206],[84,200],[80,188]]
// 동도를 모래톱이 아니라 물 위로 솟은 바위섬으로 보이게, 남쪽 가장자리 아래에
// 벼랑을 그립니다. 윗면(건물·길·쓰레기 자리)은 그대로이고 높이만 생깁니다.
// 장면의 다른 무늬가 바뀌지 않도록 난수는 따로 씁니다.
const CLIFF=14
function cliff(){
 const keep=rs;rs=rng(98)
 const p=['#254561','#2f4d6a','#3d5b78','#46627f','#536d87','#788c96']
 let foot=[],shade=2,run=0
 for(let x=78;x<=400;x++){
 let y=-1;for(let v=240;v>120;v--)if(inside(island,x,v)){y=v;break}
 if(y<0)continue
 let h=M(CLIFF,2+(x-78)*2,2+(400-x)*2)+roll(-1,1),top=y+4
 if(run--<=0){shade=roll(1,4);run=roll(1,5)}
 box(x,top,1,h,p[shade])
 box(x,top,1,2,p[M(5,shade+1)]);box(x,top+h-3,1,3,p[B(0,shade-1)]);box(x,top+h-1,1,1,p[0])
 if(roll(0,6)===0)box(x,top+roll(2,5),1,roll(3,h-5),p[0])
 if(roll(0,9)===0)box(x,top+roll(1,4),1,roll(2,4),p[5])
 if(roll(0,2))box(x-1,top+h,roll(2,4),1,roll(0,3)?'#fffde9':'#a1f6e6')
 foot.push([x,top+h])
 }
 for(let i=6;i<foot.length-6;i+=roll(17,34)){let [x,y]=foot[i];rock(x,y+2,roll(7,12),roll(5,9))}
 rs=keep
}
function plateau(){
 function layer(arr,p,q,d,c,n=1){poly(arr.map(([x,y])=>[240+(x-240)*p,180+(y-180)*q+d]),c,n)}
 const shore=[[1.13,1.31,5,'#20c2cb'],[1.10,1.22,4,'#54e7da'],[1.06,1.15,4,'#8cf5dc'],[1.03,1.09,4,'#d3fff0'],[1.016,1.06,4,'#fffde3']]
 for(let [a,b,d,c] of shore){layer(island,a,b,d,c,2);layer(island,a,b,d+CLIFF,c,2)}
 cliff()
 for(let [a,b,d,c] of [[1,1,5,'#db8c50'],[1,1,3,'#ffc365'],[1,1,0,'#ffdd89'],[.96,.95,-1,'#ffeaac']])layer(island,a,b,d,c,2)
 for(let i=0;i<630;i++){
 let u=roll(-146,146),v=roll(-39,43);if((u/148)**2+(v/46)**2>1||!inside(island,240+u,178+v))continue
 box(240+u,180+v,roll(1,3),1,of(['#f7cf79','#fff5c2','#f7c371']))
 }
 for(let [x,y,w,h] of [[98,186,17,14],[110,182,20,13],[121,178,16,12],[164,170,22,14],[192,164,18,14],[214,152,26,18],[236,142,30,27],[256,140,18,23],[270,149,22,24],[364,168,24,21],[379,177,16,16],[368,185,13,14]])rock(x,y,w,h,1)
 let a=[[106,178],[130,170],[160,163],[192,158],[216,146],[243,139],[277,128],[302,134],[337,133],[358,149],[373,169],[355,184],[324,183],[310,199],[269,193],[245,201],[207,194],[176,200],[154,193],[118,192]]
 for(let [d,c] of [[6,'#bf814d'],[4,'#678341'],[2,'#76b847'],[0,'#a4da55']])layer(a,1,1,d,c)
 turf(238,165,127,33,560,a)
 function lane(a,b,u,v,w){
 let n=R(D(u-a,v-b)/2)
 for(let i=0;i<=n;i++){let x=a+i*(u-a)/n,y=b+i*(v-b)/n;oval(x,y,w+roll(-1,1),R(w*.63),'#f5cd7e');oval(x,y,w-2,R(w*.55),'#ffdf95');box(x+roll(-w,w),y+roll(-2,2),2,1,'#eeb978')}
 }
 lane(130,183,185,173,8);lane(185,173,251,181,9);lane(247,181,310,164,8);lane(305,165,346,175,7);lane(243,182,231,207,12);lane(276,173,297,141,6)
 for(let [x,y,w] of [[112,178,7],[124,172,7],[150,166,9],[166,163,7],[188,160,8],[203,154,7],[220,148,8],[238,140,8],[259,139,8],[271,139,7],[313,139,7],[334,138,10],[346,145,8],[353,147,6],[363,167,9],[354,176,6],[104,183,6],[142,194,6],[150,194,4],[310,195,5],[302,196,4]])bush(x,y,w,x%3===0)
 for(let [x,y,n] of [[140,168,22],[178,162,20],[202,158,26],[218,150,22],[337,146,27],[350,149,18],[271,141,21]])pine(x,y,n)
 for(let [x,y] of [[128,189],[154,193],[210,160],[258,193],[344,182],[279,149],[178,196],[112,176],[310,148]])for(let i=0;i<6;i++)flowers(x+roll(-6,6),y+roll(-2,3),i%4)
 for(let p of [[85,194,11,13],[95,203,12,8],[114,215,10,7],[142,220,7,6],[197,226,8,5],[330,221,8,5],[390,200,19,12],[382,208,10,8],[360,216,12,7],[400,190,10,9],[275,229,6,5]])rock(...p)
 walkway(236,221,12,32)
}
function flag(x,y,t){
 box(x-1,y-36,3,36,ink);box(x,y-36,1,36,'#ffe4a9');box(x-2,y-38,5,4,ink);box(x-1,y-38,3,3,sun)
 for(let i=0;i<27;i++){
 let v=y-34+R(sin(i*.23-t*3)*1.15)
 box(x+2+i,v-1,1,20,'#55667a');box(x+2+i,v,1,18,i>16&&i<21?'#e3eef6':'#fffef3')
 let dx=i-13
 for(let dy=-4;dy<=4;dy++){
 if(dx*dx+dy*dy<=21)box(x+2+i,v+9+dy,1,1,dy<-sin(dx*.68)*2?'#ed334d':'#204e9c')
 }
 for(let j=0;j<3;j++){
 for(let k=0;k<5;k++)for(let side=0;side<=1;side++)for(let bot=0;bot<=1;bot++){
 let u=1+F(k*.77)+j*2
 if(i!=(side?26-u:u)||k===2&&((side&&bot)||(!side&&bot&&j===1)||(side&&!bot&&j!==1)))continue
 let y1=5-k+R(j*1.14)
 box(x+2+i,v+(bot?17-y1:y1),1,1,ink)
 }
 }
 }
}
function drawScene(){
 scene=png(W,H);g=scene.getContext('2d');g.save();g.translate(X,Y)
 rs=rng(136);sea()
 for(let p of [[26,114,11,16],[40,112,6,7],[225,107,12,21],[242,106,7,13],[421,123,15,24],[438,121,7,9],[456,181,13,13],[459,188,6,6],[-17,229,17,16],[515,150,12,21]])outcrop(...p,1)
 // 서도는 따로 한 장에 그려 둡니다. 노을·밤 하늘을 덧칠한 뒤, 수평선 위로 솟은
 // 봉우리를 같은 색조로 다시 올리기 위해서입니다.
 let main=g;peaks=['','#ff856128','#1e1b6585'].map(tint=>{
 let c=png(W,H);g=c.getContext('2d')
 if(tint){g.drawImage(peaks0,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=tint;g.fillRect(0,0,W,H)}
 else{g.save();g.translate(X,Y);seodo();g.restore();peaks0=c}
 return c})
 g=main;g.drawImage(peaks[0],-X,-Y)
 hill();plateau()
 for(let i=0;i<11;i++){let x=311-i,y=113+i*2;box(x-10,y,21,2,'#774937');box(x-9,y,19,1,'#ffc768');box(x-9,y+1,19,1,'#c37d4c');if(!(i%3))for(let d of [-10,9]){box(x+d,y-4,2,6,'#7b4230');box(x+d,y-4,2,1,'#ffdf89')}}
 for(let p of [[49,214,13,19],[34,218,6,8],[102,242,11,9],[90,244,5,5],[394,239,15,15],[409,243,7,7],[303,259,7,6],[427,160,6,8],[71,166,9,11]])outcrop(...p,1)
 g.restore()
}
;
var sprite=(function(){
  // Each glyph represents a single pixel in the original palette.
  const inks={
   k:'#233450',i:'#395377',s:'#92b2cb',v:'#bfd7e2',a:'#e0eff5',w:'#fffdf1',W:'#ffffff',
   p:'#ff9999',h:'#ffbcaa',P:'#d35c71',r:'#ee4f52',R:'#af394b',m:'#ff7971',
   y:'#ffd85e',Y:'#fff28a',u:'#f7ac42',o:'#da733e',O:'#984139',n:'#633949',
   c:'#84ecf9',C:'#39c7ed',B:'#398fda',b:'#2465ac',l:'#153e77',
   e:'#51dfbd',g:'#29bb9f',d:'#118282',G:'#1a5860',j:'#bffa85',z:'#66bf77',
   t:'#5d7894',T:'#7392b2',q:'#897ba2',A:'#ffdad6'
  };
  const art={};
  function add(name,rows){
    const a=art[name]=[];
    rows.trim().split('\n').forEach((r,y)=>{
      r=r.trim();
      for(let x=0;x<r.length;){
        let z=x+1;
        while(z<r.length&&r[z]===r[x])z++;
        if(inks[r[x]])a.push([inks[r[x]],x,y,z-x]);
        x=z;
      }
    });
  }
  add('head',`
..........kkkkkk
...kk..kkkyYYYyykkk..kk
..kwwkkyYYYYyyyyyyukkwwk
..kwpkyYYyyyyyyyyyyukpwk
.kwppkyyyuyyyyuyyyuukppwk
.kwpPkeeeegggggggggdkPpwk
.kwwwkggggddddddddddkwwwk
.kkkkkyyyyyyyyyyyyyukkkkk
kyYYYYYYYYYYYYYYYYyyyyyyuk
kuuuuuuuuuuuuuuuuuuuuuuuuk
.kkkooooooooooooooooookkk
..kaaaawwwwwwwwwwwwaaaak
..kawwwWWwwwWWwwwWWwwwak
.kawwwwwwwwwwwwwwwwwwwwak
.kwwwwwwwwwwwwwwwwwwwwwwk
.kwwwwwwwwwwPPwwwwwwwwwwk
.kawhhhwwwwwnnwwwwwhhhwak
..kwpppwwwnnwwnnwwwpppwk
..kvaawwwwwwwwwwwwwwaavk
...kkvaaaaaaaaaaaaaavkk
.....kkkkrrrrrrrrkkkk
`);
  add('eye',`
kW
kk
kk
`);
  add('smile',`
.kk.
k..k
`);
  add('chest',`
.kkkrrrrrrRkkk
.kaakRRRrRkwwak
.kwwkCBkkCBkwwk
kawwkyBccBykwwak
kavkBCBBBBBCkvak
.kkkBBbCCCBBkkk
...kbbbbbbbbk
....kkkllkkk
`);
  add('foot',`
kwwak
kavvk
.kkk
`);
  add('tail',`
.kkk
kwwwk
kawwk
.kvwak
.kaawwk
..kkavk
....kkk
`);
  add('paw',`
.kkk
kwwwk
kwwwk
.kawk
.kvak
..kk
`);
  add('gull',`
.......kkkk
......kwwwwk
.....kwWwwwwk
.....kwwwwkwkkk
.....kawwhwwyuk
k...kwwwwwwwkk
kikkavvvwwwwk
.kaistsswaawk
..kvvvvaaaak
...kkkkkkkk
.....o..o
.....uu.uu
`);
  add('bird',`
.iii.........ii
kwwai.......iwk
..kwwi....iaak
...kwwi.iwaik
....kawwwak
.....ikaak
.......ii
`);
  add('glide',`
......iiii
...iiiwwwwiii
iivwwwvaavwwwvii
...iiiivviiii
......ikak
.......ii
`);
  add('seal',`
............kkkkkkk
..........kkawwwwwwkk
.........kaawwwwwwwwak
........kawwwwWWwwwwwwk
........kaawwwwwwwwwwwk
.kkk...kvawwkwwwwwwwkwk
kaavk.kkvawwkwawkkwwkwk
.kavvkavvaahhwwwnwwwhhk
kvavvaTsvvawwwnnwnnwwak
.kkvvavvTvaawwwwwwwaak
...kkvvvvvaaaawwwaavkk
....kssvvvvvaaavvvvkk
.....kkkkkvaavkkkkk
.........kavvk
..........kkk
`);
  add('crab',`
.k.k......k.k
kmkmk....kmkmk
krrrkkkkkkrrrk
.kkmwwwwwwmkk
..kmwkwwkwmk
.krmrkrrkrmrk
kkkrrrRRRrrkkk
.k.rRRRRRRr.k
k.k.kkkkkk.k.k
`);
  add('bottle',`
.........kk
........kCBk
.......kkBBbk
......kcwkkk
.....kcWccBk
....kcWcCcBk
...kkwcCCBk
..kwwkCCBk
.kccwwkBk
kWccBwwk
kcCBbbk
.kBbbk
..kkk
`);
  add('can',`
...kkkkkk
.kkavvvssk
ksaawwkkvk
kvssvvvvvk
kmrrrrrrRk
kpmrrWWRRk
kmrWWWrRRk
krrWrWrRRk
krWWWWRRRk
krbrrRRiik
kaiissvakk
.kvvaaakk
..kkkkk
`);
  add('carton',`
..kkkkkkk
..kwppppk
.kaWwwwhpk
kawWwwwhppk
kpppppppPPk
kwwwwwwwphk
kawwzwwwppk
kawgrjwwppk
kawrrmwwppk
kawRrwwappk
kaaaaaaappk
khppppppPPk
kkkkkkkkkkk
`);
  add('net',`
.......kkkk
....kkkrymuk
...kegkryyyk
..kgdgGkrrk
.kedgeegkkk
kdgGegGegdk
kGGegdGdegGk
kgegGeggGggGk
kegGgeGdgGegk
.kkggGgGdGGkk
...kkk.kkk
`);
  add('tire',`
....kkkkkk
..kktstttikk
.kiistiiittik
.ktsikkkkitik
kitskk..kkiik
kttik....kiik
kitik....kiik
kittkk..kkiik
kitiikkkkiikk
.kitiiiiitikk
.kiititiiikk
..kkiiiikk
....kkkk
`);
  add('hull',`
   .................kkkkkk
   .................kRRRRk
   .................kwwwwk
   .................kavvvk
   .................kRRRRk
   .................krrrRk
   .................krrrRk
   .................kRRRRk
   .........kkkkkkkkkkkkkkkkkkkkkkkkkk
   ........kmmrrrrrrrrrrrrrrrrrrrrrrrrk
   .......krrrrrrrrrrrrrrrrrrrrrrrrrrRRk
   ........kkkkkkkkkkkkkkkkkkkkkkkkkkkk
   .........kwwwwwwwwwwwwwwwwwwwwwwwwk
   .........kwkkkkwkkkkwkkkkwkkkkwkkkwk
   .........kwkccBwkcCBwkcCBwkcCBwkCBwk
   .........kwkCCBwkcBBwkCBBwkCBBwkBBwk
   .........kwkiibwkiibwkiibwkiibwkibwk
   .kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
   kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk
   .kwwwwwiiwwwwwwwwwwwwwwwwwwwwwwwwwiiwwwwiiwwk
   .kawaawiiwwwwwwwwwwwwwwwwwwwwwwwwwiiwwwwiiwk
   ..kvaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaak
   ...kCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCk
   ....kBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBk
   .....kbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbk
   ......kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
`);
  add('ring',`
..kkkkk
.krwwwrk
krrwwwrrk
kwRkkkRwk
kwk...kwk
kwRkkkRwk
krrwvvrrk
.kRvvvRk
..kkkkk
`);
  add('flag',`
kkkkkk
kmmmrrkk
kmmrrrrrk
krrrRkkk
kkkkk
k
k
k
k
`);
  return function sprite(c,id,x,y,t=0,dir=1){
    c.save();c.translate(Math.round(x),Math.round(y));if(dir<0)c.scale(-1,1);
    function draw(tag,dx,dy){
      for(const [ink,i,j,w] of art[tag]){
        c.fillStyle=ink;c.fillRect(dx+i,dy+j,w,1)
      }
    }
    const blink=t%4.1>3.94;
    switch(id){
      case 'cat':case 'walk':case 'happy':{
        const cheer=id==='happy', step=id==='walk'?Math.floor(t*10)%4:0;
        const y=cheer?-Math.round(3*Math.abs(Math.sin(7*t))):-(step%2);
        draw('tail',-12,y-9+Math.round(Math.sin(4*t)));
        draw('foot',-5,y-3-(step===1?1:0));draw('foot',1,y-3-(step===3?1:0));
        draw('chest',-7,y-11);
        draw('head',-13,y-30);
        if(cheer){
          draw('smile',-8,y-16);draw('smile',4,y-16);
          draw('paw',-11,y-12);draw('paw',7,y-12);
        }else if(blink){
          c.fillStyle=inks.k;c.fillRect(-7,y-15,2,1);c.fillRect(5,y-15,2,1);
        }else{
          draw('eye',-7,y-17);draw('eye',5,y-17)
        }
        break;
      }
      case 'boat':draw('hull',-23,-26);draw('ring',-8,-11);draw('flag',6,-25);break;
      case 'bird':draw(Math.sin(t*10)>0?'bird':'glide',-8,-7);break;
      case 'gull':draw(id,-7,-12);break;
      case 'seal':draw(id,-11,-15);break;
      case 'crab':draw(id,-7,-9);break;
      case 'carton':case 'can':draw(id,-5,-13);break;
      case 'net':draw(id,-6,-11);break;
      case 'bottle':case 'tire':draw(id,-6,-13);break;
    }
    c.restore();
  };
})();
;
// Hand-plotted pixel buildings. The origin is the centre of the bottom edge.
function structure(c,id,x,y,t=0,level=1){
 const I='#283c58',D='#415479',B='#617e9e',M='#95b5c8',S='#bdd9de',P='#e3f3eb',W='#fffef0',C='#ffe3a1',Y='#ffbe45',O='#ef8438',A='#a64a3b',H='#6d3a41',R='#db3b36',F='#ff6148',J='#ff9960',G='#225f59',g='#329766',u='#7ac84d',l='#d6ee5f',a='#275777',b='#1e89ab',e='#43c8d3',i='#acffeb',wood='#ac663e',oak='#de9653',tim='#ffc972';
 const w={lighthouse:46,camp:level>1?40:38,recycle:38,dock:28,garden:34,lab:36,wind:32}[id],h={lighthouse:64,camp:level>1?38:28,recycle:31,dock:26,garden:25,lab:34,wind:46}[id];
 if(!w)return;
 c.save();c.translate(Math.round(x)-w/2,Math.round(y)-h);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},p=(x,y,col)=>r(x,y,1,1,col),
 box=(x,y,w,h,col,k=I)=>{r(x,y,w,h,k);r(x+1,y+1,w-2,h-2,col)},
 line=(x,y,X,Y,col,size=1)=>{let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let j=0;j<=n;j++)r(Math.round(x+(X-x)*j/n),Math.round(y+(Y-y)*j/n),size,size,col)},
 oval=(x,y,rx,ry,col)=>{for(let j=-ry;j<=ry;j++){let k=Math.floor((rx+.28)*Math.sqrt(1-j*j/(ry+.25)**2));r(x-k,y+j,2*k+1,1,col)}};
 function flower(x,y,color=F){
   r(x,y,1,3,G);p(x-1,y+1,u);p(x+1,y,u);
   r(x-1,y-1,3,1,color);r(x,y-2,1,3,color);p(x,y-1,Y)
 }
 function bush(x,y,n=7){
   for(let q=0;q<n;q++){
     let d=[1,2,3,2,2,1,2,3,2,3][q%10];r(x+q,y-d,1,d+1,G);r(x+q,y-d,1,d,g);p(x+q,y-d,[u,l,u,u,g][q%5]);
   }
   flower(x+2,y-3,Y);if(n>5)flower(x+n-2,y-2,W)
 }
 function win(x,y,w=6,h=7){
   box(x,y,w,h,b);r(x+1,y+1,w-2,1,a);r(x+1,y+h-2,w-2,1,e);
   p(x+1,y+2,W);p(x+2,y+1,i);if(w>5){p(x+3,y+3,e);p(x+2,y+4,e);r(x+Math.floor(w/2),y+1,1,h-2,I)}
   r(x-1,y+h,w+2,1,D);
 }
 function shingle(x,y,w,h,pal=[H,A,R,F,J]){
   let [v,d,m,f,b]=pal;
   for(let j=0;j<h;j++){
     const k=Math.floor((h-j-1)*.54),q=x+k,len=w-2*k;
     r(q,y+j,len,1,I);if(j===0)continue;
     r(q+1,y+j,len-2,1,j%3==0?d:m);
     if(j%3===1)r(q+2,y+j,len-5,1,f);
     if(j%3!==0)for(let z=q+3;z<q+len-2;z+=5){p(z,y+j,d);p(z+1,y+j,j%3===2?f:b)}
     r(q+len-3,y+j,2,1,d);p(q+1,y+j,b)
   }
   r(x,y+h,w,2,I);r(x+1,y+h,w-2,1,v);
   r(x+1,y+h-1,w-2,1,m);r(x+1,y+h-1,w-4,1,f)
 }
 function flag(x,y){
   r(x,y,1,10,I);p(x,y,Y);let off=Math.round(Math.sin(t*2));
   r(x+1,y+1,4,5,H);r(x+4,y+1+off,3,4,H);r(x+7,y+2+off,2,2,H);
   r(x+1,y+1,3,4,F);r(x+1,y+1,3,1,J);r(x+4,y+1+off,2,3,R);r(x+6,y+2+off,2,1,F)
 }
 function ring(x,y){
   oval(x,y,4,4,I);oval(x,y,3,3,W);r(x-1,y-3,3,7,F);r(x-3,y-1,7,3,F);oval(x,y,1,1,I);p(x,y,a);p(x-2,y-2,W)
 }
 function towerDoor(x,y){
   r(x+1,y,5,1,I);r(x,y+1,7,9,I);r(x+1,y+2,5,8,a);r(x+2,y+1,3,1,a);r(x+1,y+3,1,7,b);r(x+2,y+3,3,2,e);r(x+2,y+3,2,1,i);p(x+4,y+7,Y)
 }
 if(id==='lighthouse'){
   // Gardener's cottage and chimney
   box(37,43,4,9,S);r(37,44,4,1,D);box(36,41,6,4,R);r(37,42,4,1,J);
   box(21,51,21,12,W);r(22,52,19,3,S);r(38,54,3,8,M);r(23,60,17,2,B);r(23,60,17,1,S);
   win(30,55,6,5);shingle(20,45,24,7);
   // Tapered tower with shaded round walls
   for(let j=23;j<61;j++){
     let d=6+Math.floor((j-22)/10),x=16-d,len=d*2+1;
     let band=j>=31&&j<=38,shade=j<28;
     r(x,j,len,1,I);r(x+1,j,len-2,1,band?F:shade?S:W);r(x+1,j,1,1,band?R:S);
     let right=x+len-1;
     r(right-6,j,6,1,band?R:shade?M:P);r(right-4,j,4,1,band?A:shade?B:S);r(right-2,j,2,1,band?H:shade?D:M)
   }
   r(11,31,9,1,J);r(10,38,13,1,A);r(11,39,11,1,M);
   [[10,42],[19,50],[10,53],[12,49],[9,57],[17,29],[21,42]].forEach(([x,y])=>r(x,y,2,1,S));
   for(let [x,y] of [[13,41],[17,32]]){box(x,y,4,6,a);r(x+1,y+1,2,2,e);p(x+1,y+1,W);r(x-1,y+6,6,1,D)}
   towerDoor(13,50);box(5,59,23,5,B);r(6,60,21,1,S);r(7,61,17,1,M);r(13,60,7,1,W);r(12,61,9,1,B);r(11,62,11,1,P);
   // Lantern, roof and finial
   r(16,0,1,6,I);r(15,1,3,2,H);p(16,1,Y);
   for(let j=0;j<6;j++){let d=[2,4,6,7,8,9][j];r(16-d,j+4,2*d+1,1,I);if(j){r(17-d,j+4,2*d-1,1,F);r(18,j+4,d-2,1,R);r(15+d,j+4,1,1,A);r(18-d,j+4,2,1,J)}}
   r(7,10,19,1,I);box(9,11,15,10,a);r(10,12,13,7,level>1?Y:e);r(10,12,13,1,level>1?O:b);
   r(11,13,1,5,level>1?C:i);r(21,13,1,5,level>1?C:i);
   for(let k of [12,19])r(k,11,1,9,I);
   r(13,12,6,7,level>1?C:b);r(14,14,4,4,level>1?W:Y);r(15,13,2,5,level>1?W:C);p(15,14,W);r(14,18,4,1,D);
   if(level>1){
     let d=2+Math.round(Math.sin(t*2));
     for(let x of [6,26]){r(x-d,15,2*d+1,1,Y);r(x,14,1,3,W);r(x,15,1,1,W)}
   }
   r(5,18,23,1,I);for(let k=6;k<=26;k+=4)r(k,18,1,5,I);
   box(4,22,25,4,D);r(5,23,23,1,P);r(7,26,19,1,I);r(9,27,2,1,I);r(22,27,2,1,I);
   bush(0,63,9);bush(23,63,7);bush(37,63,9)
 }else if(id==='camp'&&level<=1){
   // Field tent, guide ropes, canvas folds and kit
   line(11,7,0,23,I);line(27,7,36,23,I);r(0,22,2,4,H);r(36,22,2,4,H);
   for(let j=0;j<20;j++){
     let l=15-Math.floor(j*.69),d=15+Math.floor(j*.61),q=25+Math.floor(j*.5);
     r(l,j+5,q-l+1,1,I);if(j==0)continue;
     r(l+1,j+5,q-l-1,1,O);r(d,j+5,q-d-1,1,oak);r(d+2,j+5,Math.max(1,q-d-4),1,Y);
     r(l+1,j+5,d-l,1,j<3?C:Y);p(l+1,j+5,C);p(d,j+5,A);
     if(j>4){
       let o=Math.floor((j-4)*.49);
       r(15-o,5+j,o*2+1,1,H);if(o>0)r(16-o,5+j,2*o-1,1,I);
       p(14-o,j+5,O);p(16+o,j+5,C);
     }
   }
   r(2,25,33,1,I);r(6,24,19,1,H);r(9,24,12,1,a);
   r(15,0,1,6,I);r(16,0,4,4,G);r(16,0,4,3,e);p(17,1,W);r(20,Math.sin(t*2)>0?0:1,2,2,b);
   line(22,7,30,23,C);line(8,17,13,10,W);line(17,10,24,22,J);
   box(7,17,5,7,H);r(8,18,3,4,Y);r(9,19,1,3,W);r(8,16,3,1,I);
   box(11,24,10,4,oak);r(12,25,8,1,tim);
   box(25,19,10,8,wood);r(26,20,8,1,tim);r(26,22,8,1,oak);r(26,24,8,1,oak);r(27,20,1,6,tim);r(32,20,1,6,oak);
   box(26,16,7,4,b);r(27,17,5,1,e);
   bush(1,27,8);bush(32,27,6)
 }else if(id==='camp'){
   flag(20,0);box(29,4,5,12,wood);r(30,5,2,8,oak);box(28,4,7,4,H);r(29,5,5,1,tim);
   box(4,17,32,20,C);r(5,20,30,5,oak);r(5,24,30,1,tim);r(5,25,27,8,W);
   for(let j of [5,33])r(j,22,2,13,wood);
   r(5,33,30,3,oak);r(5,34,30,1,wood);
   shingle(1,9,38,11);
   win(8,25,6,6);win(26,25,6,6);
   box(14,23,12,14,oak,H);towerDoor(16,25);r(22,27,1,8,I);r(17,28,4,2,e);p(17,28,W);
   for(let j=0;j<10;j++){
     let k=19-j;
     r(k,14+j,2*j+2,1,H);r(k,13+j,2,1,I);r(20+j,13+j,2,1,I);
     if(j>=2){r(k+2,14+j,2*j-2,1,j<4?tim:C);p(k+1,14+j,F);p(20+j,14+j,R)}
   }
   r(17,18,6,2,F);p(19,18,C);p(20,18,C);r(18,20,4,1,R);r(19,21,2,1,R);
   box(12,35,16,3,wood);r(13,35,14,1,tim);
   bush(0,37,10);bush(29,37,10);flower(5,33,W);flower(32,33,F)
 }else if(id==='recycle'){
   box(27,1,6,15,M);r(28,2,2,13,P);r(28,5,4,1,B);box(26,0,8,4,D);r(27,1,6,1,P);
   box(3,12,31,18,C);r(4,13,29,4,M);r(4,17,26,10,W);r(29,17,4,11,S);r(5,27,26,2,B);
   box(6,17,12,13,D);r(7,18,10,7,S);for(let j of [19,21,23])r(7,j,10,1,M);
   r(7,25,10,4,I);box(9,26,6,4,wood,H);r(10,27,4,1,tim);
   win(23,17,6,6);
   shingle(0,4,37,9,['#224656',G,g,u,l]);
   oval(16,12,6,5,I);oval(16,12,5,4,W);r(15,9,3,1,g);r(13,11,2,3,g);r(14,10,1,2,g);
   r(14,14,5,1,g);r(18,12,2,2,g);r(17,10,2,2,g);r(15,13,1,3,G);p(16,14,G);p(17,11,G);
   for(let j=0;j<2;j++){
     let x=21+j*8;box(x,23,8,8,j?b:g);r(x+1,24,6,1,j?e:u);r(x+2,26,4,2,W);p(x+2,30,I);p(x+5,30,I)
   }
   if(level>1){r(3,16,1,8,D);box(1,15,5,5,Y);r(2,16,3,1,W);p(3,17,W)}
   bush(0,30,6)
 }else if(id==='dock'){
   r(11,0,1,8,I);r(12,0,5,4,I);r(12,1,4,2,F);p(16,1,J);
   box(3,11,21,14,W);r(4,14,19,3,S);r(4,20,19,4,e);r(4,23,19,1,b);
   r(5,15,1,9,wood);r(21,15,1,9,A);win(7,13,12,7);
   r(6,20,15,2,H);r(7,20,13,1,tim);box(1,23,25,3,oak);
   shingle(0,4,27,8,[I,a,b,e,i]);
   for(let j=0;j<6;j++){let x=2+j*4;r(x,11,4,3,j%2===0?P:e);r(x,13,4,1,j%2===0?M:b);r(x,14,4,1,I)}
   ring(22,20);p(4,18,Y);p(4,17,C);
   if(level>1){r(9,7,9,4,I);r(10,8,7,2,C);p(13,9,O)}
 }else if(id==='garden'){
   for(let j=0;j<8;j++){
     let k=[9,7,5,4,3,2,2,1][j];
     r(k,j+1,34-2*k,1,I);
     if(j){
       r(k+1,j+1,32-2*k,1,j<4?i:e);
       for(let q=0;q<3;q++){p(k+1+q*7,j+1,W);p(k+2+q*7,j+1,i)}
       r(30-k,j+1,2,1,b)
     }
   }
   box(1,8,32,16,e);r(2,9,30,1,b);r(2,10,30,4,i);r(2,17,30,6,G);
   for(let j=0;j<4;j++){let k=4+j*7;line(k+2,10,k,12,W);p(k+3,12,W);p(k+2,13,W)}
   for(let j=0;j<7;j++){let k=4+j*4;let v=14+j%3;r(k,v,1,6,g);p(k-1,v+1,u);p(k+1,v+1,l);flower(k,v+1,[Y,'#fb7497',F,W][j%4])}
   for(let q of [2,9,17,25,31]){r(q,8,1,13,D);r(q-1,9,1,10,P);line(q,8,Math.round(17+(q-17)/2),2,D)}
   r(1,8,32,1,D);r(2,8,30,1,P);r(10,1,14,1,I);r(10,2,14,1,W);
   box(1,20,32,4,wood);r(2,21,30,1,tim);box(12,11,10,13,G);r(13,12,8,1,u);r(14,13,6,5,b);r(14,13,6,3,i);line(17,13,14,16,W);p(20,19,Y);r(11,23,12,1,I);
   if(level>1){for(let x of [5,27]){r(x,9,1,4,G);r(x-1,12,4,2,H);r(x,13,2,1,O);flower(x,10,'#fb7497')}}
   bush(0,24,11);bush(24,24,10);flower(7,20,'#ff6097');flower(28,20,Y)
 }else if(id==='lab'){
   const d='#534483',v='#8261b6',f='#ae8ce0',n='#deb9ff';
   box(4,16,26,17,P);
   c.save();c.beginPath();c.rect(0,0,36,18);c.clip();oval(16,18,14,14,I);oval(16,18,13,13,d);oval(14,17,11,12,v);oval(12,15,8,9,f);c.restore();
   r(4,20,26,13,I);r(5,22,24,10,M);r(6,23,20,9,P);r(8,24,14,8,W);r(2,18,30,4,I);r(3,19,28,1,n);r(3,20,28,1,v);
   for(let j=0;j<14;j++){let q=Math.floor((1-Math.sqrt(1-((13-j)/13)**2))*5);r(11+q,5+j,1,1,d);r(12+q,6+j,1,1,n)}
   r(7,11,1,3,n);p(8,10,W);p(9,9,W);
   // Long telescope and lens
   oval(20,13,4,4,I);
   for(let x=17;x<36;x++)for(let y=0;y<17;y++){
     const v=x-y-7,z=x+y-33;
     if(v<1||v>24||Math.abs(z)>(v>=16?6:5))continue;
     let col=z>=3?B:z>=1?M:z===0?S:z===-2?W:P;
     if(v>=16||v===15||v===10||Math.abs(z)>=5)col=I;
     else if(v===11||v===12)col=z>=1?O:Y;
     if(v>=20&&v<=22&&Math.abs(z)<5)col=v===20?b:z<=-2?W:e;
     p(x,y,col);
   }
   if(level>1){p(9,9,W);r(6,11,5,1,W);r(8,9,1,5,W);p(8,11,Y);r(18,1,1,3,Y);r(17,2,3,1,W)}
   box(3,30,28,4,D);r(4,31,26,1,M);win(7,24,5,5);win(22,24,5,5);
   box(13,24,8,8,d);r(14,25,6,2,e);r(15,25,4,1,i);p(19,29,Y);r(12,32,10,1,W);
   bush(1,33,7);bush(26,33,9)
 }else if(id==='wind'){
   for(let j=0;j<30;j++){
     let d=j<12?2:j<24?3:4;
     r(15-d,15+j,2*d+1,1,I);r(16-d,15+j,2*d-1,1,W);r(14+d,15+j,1,1,M)
   }
   r(13,33,5,2,F);box(9,42,13,4,B);r(10,43,11,1,P);
   box(19,35,11,11,M);r(20,36,7,8,P);r(19,35,11,1,I);r(20,36,9,1,b);r(23,39,3,1,O);r(22,40,3,1,O);r(24,41,2,1,O);p(23,42,O);
   bush(4,45,8);bush(27,45,5);
   let dots=[];
   for(let j=0;j<3;j++){
     let a=t*.95+j*Math.PI*2/3-.33,co=Math.cos(a),si=Math.sin(a);
     for(let x=1;x<=29;x++)for(let y=1;y<=29;y++){
       let v=(x-15)*co+(y-15)*si,z=-(x-15)*si+(y-15)*co;
       if(v<2||v>14.2||z< -1.05||z>Math.min(1.9,v*.28,3.3-.21*v))continue;
       dots.push([x,y,v>11&&v<13.3?F:z>.74?M:v>13.3?S:W]);r(x-1,y,3,1,I);r(x,y-1,1,3,I);
       if(level>1&&z<-.1&&v>5&&v<10)dots[dots.length-1][2]=i
     }
   }
   for(let [x,y,col] of dots)p(x,y,col);
   oval(15,15,3,3,I);oval(15,15,2,2,S);oval(15,15,1,1,F);p(14,14,W)
 }
 c.restore()
}
;
// Tidepool Stroll • original score and sound cues for the island
const music = (() => {
  let a, volume, reed;
  let on = false, paused = false;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const recent = new Map();

  // A rounded pulse with a handful of harmonics. All envelopes start and end silent.
  function note(shape, key, at, seconds, peak, attack = .009, bend = 0) {
    const o = a.createOscillator(), g = a.createGain();
    if (shape === 'reed') o.setPeriodicWave(reed);
    else o.type = shape;
    o.frequency.setValueAtTime(hz(key), at);
    if (bend) o.frequency.exponentialRampToValueAtTime(hz(key + bend), at + seconds * .86);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(peak * .34, at + seconds * .54);
    g.gain.exponentialRampToValueAtTime(.00004, at + seconds);
    o.connect(g);
    g.connect(volume);
    o.start(at);
    o.stop(at + seconds + .01);
    o.onended = () => { o.disconnect(); g.disconnect(); };
  }

  // 배경 음악은 이 놀이를 위해 만든 연주곡 두 곡입니다. 효과음만 합성합니다.
  // 곡을 바꾸려면 이 목록만 고치면 됩니다. 내력은 docs/GAMES-GANGCHI-TYCOON.ko.md 에 있습니다.
  const songs = ['./assets/music/bgm6.mp3', './assets/music/bgm5.mp3', './assets/music/bgm7.mp3'];
  let tune = null, track = 0, misses = 0;
  function load() { tune.src = songs[track]; }
  function song(playing) {
    try {
      if (!playing) { if (tune) tune.pause(); return; }
      if (!tune) {
        tune = new Audio();
        tune.preload = 'none';
        tune.volume = .32;
        tune.addEventListener('ended', () => { track = (track + 1) % songs.length; load(); song(on && !paused); });
        tune.addEventListener('playing', () => { misses = 0; });
        tune.addEventListener('error', () => {
          if (++misses >= songs.length) return;
          track = (track + 1) % songs.length; load(); song(on && !paused);
        });
        load();
      }
      const p = tune.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }
  function sync() {
    try {
      const playing = on && !paused;
      if (!a && playing) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { song(true); return; }
        a = new AC();
        volume = a.createGain();
        volume.gain.value = 0;
        volume.connect(a.destination);
        reed = a.createPeriodicWave(new Float32Array(8), new Float32Array([0,1,0,.19,0,.055,0,.02]));
      }
      if (!a) { song(playing); return; }
      if (playing) {
        if (a.state !== 'running') a.resume().catch(() => {});
        volume.gain.setTargetAtTime(.84, a.currentTime, .019);
        song(true);
      } else {
        song(false);
        volume.gain.setTargetAtTime(0, a.currentTime, .006);
        setTimeout(() => { if ((!on || paused) && a.state === 'running') a.suspend().catch(() => {}); }, 50);
      }
    } catch (_) {}
  }
  const cues = {
    pick: [76,81], coin: [83,88], build: [60,64,67,72],
    unlock: [67,72,76,79,84], win: [72,76,79,81,79,84,88,91]
  };
  function fx(id) {
    if (!on || paused || !a) return;
    try {
      if (a.state !== 'running') a.resume().catch(() => {});
      const t = a.currentTime + .004;
      if (t - (recent.get(id) ?? -1) < .055) return;
      recent.set(id,t);
      if (id === 'tap') note('sine', 76, t, .072, .048, .003, -6);
      else if (id === 'pop') note('sine', 60, t, .14, .071, .004, 14);
      else if (id === 'bad') note('triangle', 58, t, .26, .056, .01, -6);
      else if (id === 'sail') {
        for (const start of [0,.26]) {
          note('reed', 65, t + start, .22 + start, .04, .03, .3);
          note('sine', 72, t + start, .19 + start, .019, .025);
        }
      } else if (Array.isArray(cues[id])) {
        const long = cues[id].length > 2;
        cues[id].forEach((key,i) => {
          const at = t + i * (id === 'win' ? .139 : long ? .091 : .073);
          note('triangle', key, at, long ? .48 : .23, .051);
          note('sine', key + 12, at, .13, .01, .006);
        });
      }
    } catch (_) {}
  }
  return {enable(value) { on = !!value; sync(); }, pause(value) { paused = !!value; sync(); }, fx};
})();
;
let labels=[],hits=[],hover=null,pressed='',U=1,hx,hy,ux,uy
function frame(x,y,w,h,c,r=3){
 for(let i=0;i<r;i++){
 let q=i===0?r:i===1&&r>=4?2:1
 box(x+q,y+i,w-q*2,1,c);box(x+q,y+h-1-i,w-q*2,1,c)
 }
 box(x,y+r,w,h-2*r,c)
}
function panel(x,y,w,h,c=iv,sh='#e6b576',r=4){
 frame(x,y+2,w,h,'#15336966',r)
 frame(x,y,w,h,ink,r)
 frame(x+1,y+1,w-2,h-3,sh,r-1)
 frame(x+2,y+2,w-4,h-6,c,B(1,r-2))
 box(x+4,y+2,w-8,1,'#ffffff99')
}
function words(s,x,y,z=9,c=ink,a='center',w=300,b=900,stroke=''){
 labels.push({s:String(s),x:x*U+hx,y:y*U+hy,z:z*U,c,a,w:w*U,b,stroke})
}
function write(){
 out.save()
 out.textBaseline='middle';out.lineJoin='round'
 for(let {s,x,y,z,c,a,w,b,stroke} of labels){
 out.font=b+' '+R(z*S)+'px "Island", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
 out.textAlign=a;out.fillStyle=c
 let u=R(x*S),v=R(y*S)
 if(stroke){out.lineWidth=B(2,R(z*S*.27));out.strokeStyle=stroke;out.strokeText(s,u,v,w*S)}
 out.fillText(s,u,v,w*S)
 }
 out.restore()
}
function area(id,x,y,w,h,fn){
 let a={id,x:x*U+hx,y:y*U+hy,w:w*U,h:h*U,fn};hits.push(a);return hover==id
}
function zone(x=0,y=0,u=1){
 g.restore();g.save();g.translate(R(x),R(y));g.scale(u,u);hx=R(x);hy=R(y);U=u
}
function sparkle(x,y,k=2,c='#fffedb'){
 box(x,y-k,1,2*k+1,c);box(x-k,y,2*k+1,1,c)
 if(k>2)box(x-1,y-1,3,3,c)
}
const glyphs={
 '독':['011111110','011000000','011111110','000110000','111111111','000000000','011111110','000000110','000000110'],
 '도':['011111110','011111110','011000000','011111110','011111110','000110000','000110000','111111111','111111111'],
 '타':['111110110','110000110','110000110','111110111','111110111','110000110','110000110','111110110','111110110'],
 '이':['011100110','110110110','110110110','110110110','110110110','110110110','110110110','011100110','000000110'],
 '쿤':['011111110','000000110','011111110','000000110','111111111','000011000','011011000','011000000','011111110']
}
function logo(x,y){
 let a=Array.from('독도타이쿤'),pts=[]
 a.forEach((k,i)=>glyphs[k].forEach((row,j)=>[...row].forEach((p,u)=>{if(p=='1')pts.push([x+i*21+(i>1?6:0)+2*u,y+2*j+(i==1?-1:0),i,j])})))
 for(let [u,v] of pts)box(u-2,v-2,6,9,ink)
 for(let [u,v,i,j] of pts)box(u,v,2,4,i<2?'#66bee6':'#e77a32')
 for(let [u,v,i,j] of pts)box(u,v,2,2,i<2?'#ffffef':j<3?'#ffeb6e':'#ffd547')
 sparkle(x+44,y-1,2,'#fffff8');sparkle(x+113,y+11,2)
}
const pal={k:ink,w:'#fffdeb',d:'#405376',b:'#46b1e5',B:'#2876bb',l:'#a7f1ff',o:'#e08430',O:'#954836',t:'#ba643b',y:'#ffc738',u:'#ffef7d',s:'#fee5a4',r:'#ed4b54',p:'#ff9f89',g:'#62db74',G:'#188962',v:'#d3fc84',a:'#92a5c6',n:'#685679',m:'#bd83e5',f:'#ffd1d5'}
const icons={
 coin:['....kkkkkk....','..kkooooookk..','.koyuuuuuuyok.','.kyuuyyyyouyk.','koyuyoooyyuyok','kyuyyoouyyuyok','kyuyyoouyyuyok','kyuyyoouyyuyok','kyuyyooooyyyok','koyuyyyyyyyook','.kyyyyyyyyoOk.','.koyyyyyyoOok.','..kkoooooOkk..','....kkkkkk....'],
 leaf:['..........kkk','.......kkkvvk','....kkkvvvvgk','...kvvvvggggk','..kvvggggggGk','.kvvggggkggGk','.kvggggkgggGk','kvggggkgggGk.','kggggkgggGGk.','kgggkggGGGk..','kGGkGGGGkk...','.kkGkkkk.....','kk...........'],
 music:['.....kkkkkkk','....kwwwwwlk','....kwlkkkkk','....kwk...wk','....kwk...wk','....kwk...wk','..kkkwk.kkwk','.kwwwlk.kwwk','kwwwllk.kllk','kwwwlk...kk.','.kkkk.......'],
 pause:['kkkkk..kkkkk','kwwwk..kwwwk','kwwwk..kwwwk','kwwwk..kwwwk','kwwwk..kwwwk','kwwwk..kwwwk','kwwwk..kwwwk','kwwwk..kwwwk','klllk..klllk','kkkkk..kkkkk'],
 hammer:['.......kkkk.....','......kwwwak....','.....kwwwawak...','.....kwwaaawak..','......kaadddwak.','.....ktkadkkwwak','....ksotkk.kwaak','...ksook....kakk','..ksook......k..','.ksook..........','ksook...........','kook............','.kk.............'],
 bag:['.....kkkkk.....','....ktssstk....','...kkkkkkkkk...','..kpppppppprk..','.kprrrrrrrrrtk.','.krkkkkkkkkrtk.','kkkrssssssrkkk.','kokrrrrrrrrkokk','kokktkkkkktkokk','ktkkyyyyyyyktk.','ktkyooooooyktk.','.kkyyysyyoykk..','..kttttttttk...','...kkkkkkkk....'],
 book:['...kkk....kkk...','.kkwwwkkkkwwwkk.','kwwssswkkwssswwk','kwssssswwssssswk','kwsOOOswwsOOOswk','kwssssswwssssswk','kwsOOOswwsOOOswk','kwssssswwssssswk','kwssssswwssssswk','kwwwwwwkkwwwwwwk','kbbbbbbkkbbbbbbk','.kkkkkkbbkkkkkk.','.......kk.......'],
 star:['......kk......','.....kyyk.....','.....kuok.....','....kuyyok....','kkkkuyyyyokkkk','kuyyyyyyyyyyyk','.kuyyyyyyyyok.','..kuyyyyyyok..','...kyyyyyyk...','..kyyyyyyook..','..kyyokkyook..','..kykk..kkok..','..kk......kk..'],
 heart:['.kkk..kkk.','kpppkkpppk','kwprrrrprk','kprrrrrrrk','krrrrrrrrk','.krrrrrrk.','..ktrrrk..','...ktrk...','....kk....'],
 shell:['....kkkk....','..kkfwffkk..','.kfpfwffpfk.','kfwpfwfppfwk','kfppfwfppffk','kpfrpwppfrpk','.kpfpppfppk.','..kprpprpk..','...kffffk...','..kppppppk..','...kkkkkk...'],
 mail:['kkkkkkkkkkkkkk','kywwwwwwwwwwyk','ksywwwwwwwwysk','ksskywwwwykssk','kssskyyyyksssk','ksssskrrkssssk','kssskyrryksssk','kssyssssssyssk','ksyssssssssysk','kkkkkkkkkkkkkk'],
 x:['kk.....kk','kkk...kkk','.kkk.kkk.','..kkkkk..','...kkk...','..kkkkk..','.kkk.kkk.','kkk...kkk','kk.....kk'],
 plus:['..kkk..','..kwk..','kkkwkkk','kwwwwwk','kkkwkkk','..kwk..','..kkk..']
}
function icon(id,x,y,z=1){
 let a=icons[id]
 a.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(pal[row[i]])box(x+F((i-a[0].length/2)*z),y+F((j-a.length/2)*z),z,z,pal[row[i]])})
}
const gold=['#ffda58','#dc8130'],aqua=['#69e5c4','#249891'],blue=['#80dbff','#3b89cc'],peach=['#ffab86','#dc5948'],paper=['#fff7d7','#eabb78'],gray=['#d8e1e5','#8596ad']
function button(id,x,y,w,h,txt,fn,colors=gold,size=8){
 const hot=area(id,x,y,w,h,fn)
 y+=pressed==id?2:hot?-1:0
 panel(x,y,w,h,colors[0],colors[1])
 if(hot)frame(x+2,y+2,w-4,h-6,'#ffffff35',2)
 if(txt)words(txt,x+w/2,y+h/2-1,size,ink,'center',w-6)
 return y
}
function progress(x,y,w,h,k){
 frame(x,y,w,h,ink,2);frame(x+1,y+1,w-2,h-2,'#ceb896',1)
 let l=R(lim(0,k,1)*(w-2))
 if(l){box(x+1,y+1,l,h-2,'#2eab65');box(x+1,y+1,l,h-4,'#61df78');box(x+1,y+1,l,1,'#bbf984')}
}
function bobble(x,y,type){
 oval(x,y,9,9,ink);oval(x,y,8,8,'#fffce7');oval(x,y,7,7,type=='plus'?'#ffb535':'#fb6a62');icon(type,x+1,y+1)
}
;
const sites=[
 ['recycle','재활용장',322,170,[45,335,835],[2,4,6],0],
 ['dock','여객선 부두',202,209,[95,460,940],[2,5,7],1],
 ['camp','고양이 본부',178,172,[0,155,630],[0,3,6],1],
 ['garden','해국 온실',134,184,[185,585,1150],[4,6,9],2],
 ['wind','바람 발전소',376,157,[240,765,1350],[5,7,10],3],
 ['lab','관측소',247,148,[345,915,1680],[6,9,13],4],
 ['lighthouse','독도 등대',324,107,[0,1025,2200],[0,12,0],6]]
const gear=[['bottle','분리수거 집게','수거 보상 +2 코인'],['walk','조개 장화','이동 속도 +35%'],['coin','행운의 동전','자동 수입 +10%']]
const litter=['bottle','can','carton','net','tire'],names=['페트병','음료 캔','우유팩','폐그물','폐타이어'],base=[9,10,11,14,16]
const spots=[[111,203],[157,219],[172,191],[242,214],[285,194],[313,217],[359,202],[127,210],[150,194],[214,182],[266,187],[283,222],[344,189],[343,213],[226,201],[297,209],[143,202],[254,203],[321,190],[177,216]]
const notes=[
 ['독도의 두 큰 섬은?',['동도와 서도','북도와 남도','제주도와 울릉도'],0,'독도는 동도, 서도와 작은 바위섬들로 이루어져 있어요.',[0]],
 ['독도에서 무리 지어 번식하는 새는?',['펭귄','괭이갈매기','홍학'],1,'독도에서 번식하는 바닷새예요. 이름은 고양이 울음소리를 닮아 붙었어요.',[1,5]],
 ['독도 등대가 있는 곳은?',['서도','울릉도','동도'],2,'동도에는 등대와 배를 댈 수 있는 접안 시설이 있어요.',[2]],
 ['동도와 서도 중 높이가 더 높은 섬은?',['동도','서도','두 섬은 높이가 같아요'],1,'서도는 동도보다 더 높고 면적도 더 넓어요.',[0,3]],
 ['독도에 처음으로 등대가 세워진 해는?',['1954년','1988년','2002년'],0,'1954년에 불을 밝힌 등대가 뱃길을 안내해요.',[2,4]]
]
// 출처. 문항마다 근거를 밝히려고 둔 표입니다. 여기 없는 사실은 게임에 쓰지 않습니다.
// 0~4는 정부·공공기관 1차 자료, 5는 백과사전입니다. 확인일 2026-12-17.
const SRC=[
 ['외교부 구성·위치','대한민국 외교부 · 독도의 구성 및 위치','https://dokdo.mofa.go.kr/kor/introduce/location.jsp'],
 ['국가유산청','대한민국 국가유산청 · 독도 천연보호구역','https://www.heritage.go.kr/heri/cul/culSelectDetail.do?VdkVgwKey=16%2C03360000%2C37&pageNo=1_1_2_0'],
 ['외교부 주요시설물','대한민국 외교부 · 독도 주요시설물','https://dokdo.mofa.go.kr/kor/introduce/facility.jsp'],
 ['해양과학기술원','대한민국 한국해양과학기술원 · 독도 위치 및 규모','https://www.dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=64'],
 ['동북아역사재단','동북아역사재단 · 독도','https://www.nahf.or.kr'],
 ['한국민족문화대백과사전','한국민족문화대백과사전 · 괭이갈매기','https://encykorea.aks.ac.kr/Article/E0007240']
]
// 출처는 눌러서 열 수 있어야 뜻이 있습니다. 캔버스에 그린 글씨로는 주소를 누를 수도
// 복사할 수도 없어서, 진짜 링크를 올린 겹판을 띄웁니다.
function showSources(){
 let el=document.getElementById('srcbox')
 if(!el){el=document.createElement('div');el.id='srcbox';el.setAttribute('role','dialog');el.setAttribute('aria-label','출처');document.body.appendChild(el)}
 el.textContent=''
 let h=document.createElement('h2');h.textContent='출처';el.appendChild(h)
 let n=document.createElement('p');n.className='note'
 n.textContent='이 게임이 말하는 독도 사실은 아래 자료에서 확인한 것입니다. 확인일 2026-12-17.'
 el.appendChild(n)
 let ul=document.createElement('ul')
 SRC.forEach((x,i)=>{
  let li=document.createElement('li')
  let a=document.createElement('a');a.href=x[2];a.target='_blank';a.rel='noopener noreferrer';a.textContent=x[1]
  li.appendChild(a)
  let used=notes.map((q,k)=>(q[4]||[]).indexOf(i)>=0?k+1:0).filter(Boolean)
  if(used.length){let sm=document.createElement('small');sm.textContent='갈매기의 편지 '+used.join(', ')+'번';li.appendChild(sm)}
  ul.appendChild(li)
 })
 el.appendChild(ul)
 let b=document.createElement('button');b.type='button';b.textContent='닫기'
 b.onclick=()=>{el.hidden=true;let c=document.querySelector('canvas');if(c)c.focus()}
 el.appendChild(b)
 el.hidden=false;b.focus()
}
const V=window.DokdoVillage,key='dokdo.paw.island.1'
function fresh(){return {lv:[0,0,1,0,0,0,1],tools:[0,0,0],bag:[0,0,0,0,0],coins:0,shells:0,sec:0,best:0,ended:0,quiz:0,items:[0,1,2,3,4,5,6].map((k,i)=>({k,i:[0,1,0,2,1,0,2][i]})),sound:true,spawn:0,pay:0,gifts:0,helper:0}}
let s=fresh(),saves=true
try{let a=JSON.parse(localStorage.getItem(key));if(a&&a.items&&a.lv?.length==7)s=a}catch(e){saves=false}
let v=V.clean(s.v,s,Date.now()|0)
function save(){s.v=v;try{localStorage.setItem(key,JSON.stringify(s));saves=true}catch(e){saves=false}}
const sum=a=>a.reduce((v,u)=>v+u,0),count=()=>sum(s.bag),level=()=>sum(s.lv)-2,clock=t=>F(t/60)+':'+String(F(t)%60).padStart(2,'0')
function rate(){return F(sum(sites.map((a,i)=>sum(a[5].slice(0,s.lv[i]))))*(1+s.tools[2]*.1))}
function pct(){return V.bloom(v)}
const dark=()=>!!s.ended&&(boost>0||mode==='end'||v.plan!==''&&v.left>0&&v.left<12),pos=q=>q.wp||spots[q.k],real=()=>queue.filter(q=>!q.wp).length,full=()=>v.rank>=1&&v.hold.length+real()>=V.cap(s.lv)
s.gifts=s.gifts||0;s.helper=s.helper||0
function coast(){return s.items.map(q=>spots[q.k])}
function price(i){return sites[i][4][s.lv[i]]}
function lock(i){
 if(s.lv[i]===3)return '최고 단계'
 if(count()<5)return '쓰레기 5개 수거'
 let n=level()
 if(i===6&&s.lv[i]===2)return n<18?'다른 시설 모두 완성':count()<100?'100개 수거':''
 if(n<sites[i][6])return '건설 '+sites[i][6]+'회 필요'
 if(s.lv[i]===1&&i!==2&&n<4)return '건설 4회 필요'
 if(s.lv[i]===2&&n<9)return '건설 9회 필요'
 return ''
}
function suggest(){return sites.map((_,i)=>i).filter(i=>!lock(i)).sort((i,j)=>price(i)-price(j))[0]}
function ready(){return s.quiz<5&&count()>=[8,25,45,70,100][s.quiz]}
function need(i){return [3,6,10][s.tools[i]]}
let t=0,last=0,cat=[236,184],dir=1,queue=[],free=null,happy=0,mode='',page=0,tm=0,toast='',bubbles=[],stars=[],auto=0,lastSave=0,focus=0,answer=false,started=false,active=!!count(),swim=0,small=false,boost=0,tipT=0
function show(m,p=0){mode=m;page=p;hover=null;tm=0;pressed='';music.pause(document.hidden||['pause','reset','help','end'].includes(mode))}
function say(msg){toast=msg;tm=2.25}
function burst(x,y,n=10){
 for(let i=0;i<n;i++)stars.push({x,y,a:(rand()-.5)*46,b:-rand()*36-10,c:['#ffffed','#ffb338','#ff7895','#6ee3fa','#fbfd6b'][i%5],l:.55+rand()*.55})
}
function love(x,y){music.fx('pop');bubbles.push({x,y,text:'♥',a:1});happy=.75}
function order(q){
 if(queue.includes(q))return
 if(!q.wp&&full()){say(v.hold.length>=V.cap(s.lv)?'손이 가득 찼어요. 먼저 나눠요!':'손이 곧 가득 차요');music.fx('bad');return}
 if(zoneNow&&!safe(q)){say(q.wp?'그 길은 쉼터를 지나요':'쉼터를 돌아가요. 빈 땅을 눌러 길을 내요');music.fx('bad');return}
 queue.push(q);free=null;happy=0;music.fx('tap');focus=0
}
const tail=()=>queue.length?pos(queue[queue.length-1]):cat,safe=q=>!zoneNow||!V.crosses(zoneNow.z,tail(),pos(q))
function near(){
 if(full()){if(!queue.length)openSort();return}
 let from=tail()
 let distance=q=>D(spots[q.k][0]-from[0],spots[q.k][1]-from[1])
 let left=s.items.filter(q=>!queue.includes(q)),q=left.filter(q=>!zoneNow||!V.inside(zoneNow.z,spots[q.k])).sort((a,b)=>distance(a)-distance(b))[0]
 if(q&&!safe(q)){if(!queue.length)say('쉼터에 막혔어요. 빈 땅을 눌러 돌아가요')}
 else if(q)order(q);else if(left.length&&zoneNow){if(!queue.length)say('쉼터 밖의 쓰레기를 기다려요')}else if(!queue.length)say('파도가 곧 새 물건을 데려와요')
}
function collect(q){
 let [x,y]=spots[q.k],inc=base[q.i]+s.tools[0]*2
 s.items.splice(s.items.indexOf(q),1)
 s.bag[q.i]++;s.coins+=inc;v.care++
 if(v.rank>=1)v.hold.push(q.i<3&&rand()<.35?q.i+10:q.i)
 if(zoneNow)zoneNow.got++
 if(v.plan==='clean'||v.plan==='life')v.got++
 let shell=count()%5==0
 if(shell)s.shells++
 bubbles.push({x,y:y-30,text:'+'+inc+(shell?'   +1':'') ,a:1,shell})
 burst(x,y-14,7);happy=.46;music.fx(shell?'coin':'pick')
 if(count()==5)say('건설을 눌러 재활용장을 지어요!')
 else if(count()==8)say('갈매기가 퀴즈 편지를 가져왔어요!')
 else if(count()==15)say('가방에서 조개로 장비를 강화해요!')
 save()
}
function spawn(){
 if(s.items.length>=(v.rank>=2?10:8))return
 let slots=spots.map((_,i)=>i).filter(k=>coast().concat([cat]).every(([x,y])=>D(x-spots[k][0],y-spots[k][1])>=23)&&!(zoneNow&&V.inside(zoneNow.z,spots[k],6)))
 if(!slots.length)return
 let k=slots[F(rand()*slots.length)]
 s.items.push({k,i:F(rand()*(3+(level()>=2)+(level()>=5)))})
}
function build(i){
 let l=s.lv[i]
 if(lock(i)){say(lock(i));return}
 if(s.coins<price(i)){say((price(i)-s.coins)+' 코인이 더 필요해요');music.fx('bad');return}
 s.coins-=price(i);s.lv[i]++;show('');happy=1.6
 let a=sites[i];burst(a[2],a[3]-15,34)
 say(a[1]+(l?' 업그레이드!':' 완성!')+'   ·   5초마다 '+rate()+' 코인')
 if(level()==19){
 s.ended=B(1,R(s.sec));s.helper=0;queue=[];free=[234,187];s.best=M(s.best||Infinity,s.ended);boost=2.5;music.fx('win')
 }else music.fx('build')
 save()
}
function train(i){
 if(!need(i))return
 if(s.shells<need(i)){say('조개 '+(need(i)-s.shells)+'개가 더 필요해요');music.fx('bad');return}
 s.shells-=need(i);s.tools[i]++;music.fx('unlock');say(gear[i][1]+' 강화 성공!');save()
}
function quiz(i){
 if(answer)return
 if(i!==notes[s.quiz][2]){say('한 번 더 생각해 봐요!');music.fx('bad');return}
 answer=true;s.quiz++;v.care+=3;s.shells+=3;music.fx('unlock');tm=0;save()
}
function step(dt){
 if(document.hidden)return
 tm-=dt
 if(['pause','reset','help','end'].includes(mode))return
 t+=dt
 if(boost>0){boost-=dt;if(boost<=0){show('end');return}}
 if(!active)return
 if(!tend(dt))return
 if(!s.ended)s.sec+=dt
 if(s.helper>0){
 s.helper=B(0,s.helper-dt)
 if(!queue.length&&!free&&s.items.length&&!full())near()
 }

 if(t>lastSave+4){save();lastSave=t}
 happy-=dt;focus-=dt;swim-=dt;tipT-=dt
 s.spawn+=dt;if(s.spawn>=(zoneNow||v.plan==='clean'?1.5:v.rank>=1?2.7:s.helper>0?3.1:3.35)){spawn();s.spawn=0}
 s.pay+=dt
 if(s.pay>=5){s.pay-=5;if(payOff<=0){s.coins+=rate();auto=rate() ? .95 : 0}}
 auto-=dt
 let to=queue.length?pos(queue[0]):free
 if(to){
 let dx=to[0]-cat[0],dy=to[1]-cat[1],len=D(dx,dy),go=(65+s.tools[1]*23)*dt
 if(A(dx)>1)dir=dx>0?1:-1
 if(len<=go){cat=to.slice();if(queue.length){let q=queue.shift();if(!q.wp)collect(q)}else free=null}
 else {cat[0]+=dx*go/len;cat[1]+=dy*go/len}
 }
 for(let q of bubbles){q.y-=14*dt;q.a-=dt}
 for(let q of stars){q.x+=q.a*dt;q.y+=q.b*dt;q.b+=65*dt;q.l-=dt}
 stars=stars.filter(q=>q.l>0);bubbles=bubbles.filter(q=>q.a>0)
}
function shadow(x,y,w=8){oval(x,y-1,w,2,'#58454150')}
function boat(x,y){
 let a=R(sin(t*2))+(swim>0?R(2*sin(t*9)):0)
 oval(x,y+1,23,3,'#1483ad');box(x-20,y+3,39,1,'#b6f7ee')
 sprite(g,'boat',x,y+a,t)
 for(let i=0;i<3;i++){let s=(t+i*1.1)%3;oval(x-9-s*3,y-25-s*5,1+F(s*.72),1+F(s*.72),'#ffffeb88')}
 area('boat',x-23,y-25,46,26,()=>{swim=4;music.fx('sail');say(s.lv[1]?'독도에 오신 걸 환영해요!':'여객선 부두를 세워 손님을 맞아 봐요')})
}
function giftReady(){return !s.ended&&level()>=1&&s.sec>=65+135*s.gifts&&s.gifts<6}
function gift(i){
 if(!giftReady())return
 s.gifts++;show('');music.fx('unlock')
 if(i===0){s.shells+=4;say('반짝이는 조개 4개를 얻었어요!')}
 else {s.helper=30;say('30초 동안 갈매기가 수거를 도와줘요!')}
 save()
}
function treasure(x,y){
 let yy=y+R(2*sin(3*t))
 oval(x,y+2,16,3,'#147da9')
 box(x-16,y+2,32,1,'#c9fff9')
 frame(x-12,yy-16,24,17,ink,3);frame(x-10,yy-15,20,15,'#a64c32',2)
 box(x-10,yy-14,20,4,'#f19248')
 for(let u of [x-9,x+6]){box(u,yy-15,3,15,sun);box(u,yy-14,2,2,'#fff6ad')}
 box(x-11,yy-9,22,2,ink);box(x-2,yy-10,5,5,ink);box(x-1,yy-9,3,3,sun)
 sparkle(x-13,yy-15,2);sparkle(x+13,yy-16,3)
 oval(x,yy-25,6,6,ink);oval(x,yy-25,5,5,'#ff524e');words('!',x,yy-25,8,'#fffbe8')
 area('chest',x-17,yy-33,34,38,()=>show('gift'))
}
function drawMap(){
 zone(X,Y)
 if(level()>=11){
 let amount=lim(0,(level()-10)/8,1)
 g.globalAlpha=amount
 box(-X,-Y,W,Y+83,'#ff819075');box(-X,83,W,H-Y-83,'#ff856128')
 g.globalAlpha=1
 if(!dark()){g.drawImage(peaks[0],0,0,W,Y+83,-X,-Y,W,Y+83);g.globalAlpha=amount;g.drawImage(peaks[1],0,0,W,Y+83,-X,-Y,W,Y+83);g.globalAlpha=1}
 }
 if(dark()){
 box(-X,-Y,W,H,'#1e1b6585')
 ramp(-Y,Y+82,[[27,29,85],[64,51,133],[150,89,158],[255,149,126]],2)
 for(let i=0;i<80;i++){
 let x=F(-X+W*((i*.618)%1)),y=F(-Y+(Y+81)*((i*.261)%1))
 if(i%6==1&&sin(t*3+i)>0)sparkle(x,y,2)
 else box(x,y,1,1,'#ffeecf')
 }
 oval(378,51,12,12,'#fff5af')
 oval(383,48,10,10,'#855593')
 g.drawImage(peaks[2],0,0,W,Y+83,-X,-Y,W,Y+83)
 for(let i=0;i<4;i++){
 let a=((t*.52+i*.55)%2),x=[179,257,81,357][i],y=[61,42,47,87][i]
 if(a>1.2)continue
 for(let j=0;j<17;j++){
 let v=2*pi*j/17,r=(22+i*1.7)*a
 box(x+cos(v)*r,y+sin(v)*r+a*a*6,2,2,['#ffe469','#fc98c0','#93f5fc','#a4f489'][i])
 }
 }
 }
 for(let [x,y,a] of waves){
 let f=sin(t*2+a)
 if(f>.55&& (y<126&&x>176&&x<264||y>262||x<73||x>403||y>145&&y<166&&x<104||y>133&&y<147&&x>104&&x<196)){
 x+=R(cos(t+a)*4)
 if(f>.92)sparkle(x,y,2);else box(x-2,y,5,1,'#dcffff')
 }}
 for(let j=0;j<3+F(V.bloom(v)/25);j++){
 let x=R((t*(8+j*.35)+W*.53+j*21)%W)-X,y=50+R(5*sin(t+j)+j*6)
 sprite(g,'bird',x,y,t+j*.24)
 }
 if(v.rank>=2)seaDraw()
 else if(s.lv[1]){
 let bx=R(150+sin(t*.094)*53),by=249+R(6*sin(t*.12));boat(bx,by)
 }else boat(compact?110+R(6*sin(t*.28)):40+R(6*sin(t*.24)),compact?259:174)
 flag(270,132,t)
 if(dark()){
 let x=318,y=57
 g.globalAlpha=.45
 poly([[x,y-2],[x+180,y-8+25*sin(t)],[x+180,y+16+25*sin(t)],[x,y+2]],'#ffff94')
 g.globalAlpha=1
 }
 if(giftReady())treasure(compact?v.rank>=2?66:336:424,compact?v.rank>=2?168:256:v.rank>=2?128:202)
 bloomDraw()
 let people=[]
 sites.forEach(([id,n,x,y],i)=>{
 if(!s.lv[i])return
 people.push([y,()=>{
 shadow(x,y,16);structure(g,id,x,y,t,s.lv[i])
 if(s.lv[i]>=2&&i!==6){
 let bx=x+(i===4?-14:16)
 box(bx-1,y-12,3,12,'#5b3b43');box(bx,y-10,1,9,'#c2814c')
 box(bx-2,y-13,5,6,ink);box(bx-1,y-12,3,4,'#ffef85')
 if(s.lv[i]===3){icon('star',bx,y-11);if(sin(t*3+i)>0)sparkle(bx+6,y-16,2)}
 }
 let hot=area('site'+i,x-18,y-(i==6?61:27),36,i==6?61:27,()=>show('build',i))
 if(hot&&!mode){words(n,x,y-(i==6?69:36),8,iv,'center',68,900,ink)}
 }])
 })
 let i=suggest()
 if(i!=null&&!s.lv[i]){
 let x=sites[i][2],y=sites[i][3]
 box(x-2,y-9,4,9,'#8c5438')
 bobble(x,y-12+R(sin(t*3)),'plus')
 area('plot',x-12,y-26,24,28,()=>show('build',i))
 }
 let cr=274+R(8*sin(t*1.2)),sx=compact?380:389
 for(let [id,x,y] of [['gull',236,246],['gull',s.lv[3]?114:139,s.lv[3]?183:179],['crab',cr,231],['seal',sx,222+R(sin(t*2))]]){
 shadow(x,y);sprite(g,id,x,y,t,x>240?-1:1)
 area('pet'+id+x,x-10,y-14,20,16,()=>love(x,y-13))
 }
 for(let q of s.items){
 let [x,y]=spots[q.k],i=queue.indexOf(q),hot=hover=='item'+q.k&&!mode
 people.push([y,()=>{
 shadow(x,y,6)
 if(focus>0||hot||i>=0){oval(x,y-6,10,10,i>=0?'#ffc024':'#ffffae');oval(x,y-6,9,9,'#fffdda')}
 sprite(g,litter[q.i],x,y-(hot?3:0),t)
 let a=sin(t*4+q.k*2.1)
 if(i>=0){oval(x+6,y-14,5,5,ink);words(i+1,x+6,y-14,7,'#fff8b6')}
 else if(a>.25)sparkle(x-7,y-12,a>.85?3:2)
 if(hot)words(names[q.i]+' +'+(base[q.i]+2*s.tools[0]),x,y-22,8,iv,'center',50,900,ink)
 }])
 }
 let [x,y]=cat.map(R),walk=queue.length||free
 people.push([y+.5,()=>{shadow(x,y,11);sprite(g,walk?'walk':happy>0?'happy':'cat',x,y,t,dir)}])
 if(s.helper>0){
 sprite(g,'bird',x-dir*20,y-24+R(3*sin(t*6)),t,dir)
 words(Math.ceil(s.helper)+'초',x-dir*20,y-39,8,iv,'center',28,900,ink)
 }
 for(let q of queue)if(q.wp){let [x,y]=q.wp;oval(x,y,5,3,ink);oval(x,y,4,2,sun)}
 people.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]())
 for(let q of s.items){let [a,b]=spots[q.k];area('item'+q.k,a-(compact?14:10),b-(compact?21:17),compact?29:21,compact?29:21,()=>order(q))}
 if(!count()&&!walk&&!mode){
 let w=87,v=y-57+R(sin(t*3)),u=lim(122,x,356)
 frame(u-44,v,w,19,ink,4);frame(u-43,v+1,w-2,17,'#fffde7',3)
 for(let j=0;j<5;j++){box(u-5+j,v+18+j,11-j*2,1,ink);box(u-4+j,v+17+j,9-j*2,1,'#fffde7')}
 words('쓰레기를 눌러 줘!',u,v+9,9,ink,'center',78)
 }else if(!mode&&happy>0&&!walk)icon('heart',x,y-40)
 if(ready()){
 let yy=130+R(sin(t*2))
 sprite(g,'bird',193,yy-9,t);icon('mail',193,yy-5)
 area('post',181,yy-23,26,29,()=>{answer=false;show('quiz')})
 }
 if(!mode)for(let [n,x,y] of [['서도',164+SDX,70+SDY],['동도',compact?392:404,137]]){
 frame(x-14,y-7,28,13,ink,4);frame(x-13,y-6,26,11,'#fffde7',3)
 words(n,x,y,8,ink,'center',24)
 }
 for(let a of stars)sparkle(R(a.x),R(a.y),a.l>.5?2:1,a.c)
 for(let a of bubbles){
 words(a.text,a.x,a.y,11,a.text=='♥'?'#ff89a0':'#ffe960','center',74,900,ink)
 if(a.shell)icon('shell',a.x+25,a.y)
 }
}
/* ───────── 이장 이야기: 나누기, 그물, 쉼터, 큰 파도, 이장의 하루 ───────── */
let zoneNow=null,zoneGap=3,nets=[],netGap=3,wb=null,wbTo=null,boatOff=0,payOff=0,wave=null,waveGap=6,wavesLeft=0,shipsLeft=0,shipAt=0,later=false,jobT=0,vm='',vclose=null,ticks=null
function calmDown(){zoneNow=null;zoneGap=3;nets=[];netGap=3;wb=wbTo=null;boatOff=payOff=0;wave=null;waveGap=6;wavesLeft=0;shipsLeft=0;shipAt=0;casting=null}
const lane=i=>compact?i?[[398,276],[352,230]]:[[74,276],[124,230]]:i?[[456,214],[398,194]]:[[16,212],[84,194]],base0=()=>compact?[236,264]:[238,246]
const netAt=q=>{let [a,b]=lane(q.side),k=q.t/q.life;return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
let casting=null
const shipsIn=()=>nets.some(q=>q.ship)
function addShip(){let side=rand()<.5?0:1;nets=nets.filter(q=>q.side!==side||q===wbTo);nets.push({side,life:B(13,19-v.day),t:compact?1:0,ship:true});say('일본 배가 나타났어요! 배를 눌러 나가요');music.fx('unlock')}
function addNet(side,life){nets.push({side,life,t:0})}
function moreNets(){
 if(v.plan==='sea'||v.rank===2&&v.n>=2){let i=rand()<.5?0:1,k=v.plan==='sea'?B(.8,1-.03*(v.day-1)):1;addNet(i,9*k);addNet(1-i,14.5*k);if(v.rank===2&&v.n===2)say('둘이 함께 와요. 빠른 것부터!')}
 else addNet(rand()<.5?0:1,16)
}
function sendBoat(q){if(boatOff>0){say('배를 고치는 중이에요 · '+Math.ceil(boatOff)+'초');music.fx('bad');return}if(wbTo===q)return;wbTo=q;swim=2;music.fx('sail')}
function landNet(q){
 nets.splice(nets.indexOf(q),1);if(wbTo===q)wbTo=null
 if(q.ship){say('너무 늦었어요. 다음엔 더 빨리 나가요');music.fx('bad');return}
 let near=spots.map((_,i)=>i).filter(k=>s.items.every(a=>a.k!==k)).sort((a,b)=>(q.side?-1:1)*(spots[a][0]-spots[b][0])).slice(0,3)
 for(let k of near)if(s.items.length<12)s.items.push({k,i:3})
 say('그물이 밀려와 흩어졌어요');music.fx('bad')
}
/* 시간을 흘려보낸다. 겹판이 떠 있어 놀이를 멈춰야 하면 false */
function tend(dt){
 boatOff=B(0,boatOff-dt);payOff=B(0,payOff-dt)
 if(vm==='wave'&&wave&&!wave.done){wave.left-=dt;let c=document.getElementById('v-time');if(c)c.textContent=Math.ceil(B(0,wave.left))+'초';if(wave.left<=0)waveEnd()}
 if(vm==='cast'&&casting&&!casting.done){casting.left-=dt;let c=document.getElementById('v-time');if(c)c.textContent=Math.ceil(B(0,casting.left))+'초';if(casting.left<=0)castEnd(false)}
 if(vm&&!(vm==='sort'&&v.plan==='sort'))return false
 if(vm)ticks()
 if(!vm&&!mode&&boost<=0){
 if(v.told<v.rank){openRank();return false}
 if(V.ready(v,s)){V.promote(v,s);calmDown();queue=[];free=null;music.fx('win');save();openRank();return false}
 if(v.rank===5&&!v.plan&&!later){openCouncil();return false}
 }
 if(v.plan){
 if(V.PLANS[v.plan].time){v.left=B(0,v.left-dt);if(v.got>=V.target(v,v.plan)||v.left<=0||v.plan==='sort'&&!v.hold.length){if(!mode){dayEnd();return false}}}
 else if(v.plan==='ship'?!shipsLeft&&!shipsIn():!wavesLeft&&!wave&&waveGap===Infinity){dayEnd();return false}
 }
 if(v.rank>=2){
 let base=base0(),sp=V.boatSpeed(s.lv)*(compact?1:1.5)*dt;wb=wb||base.slice()
 for(let q of nets.slice()){q.t+=dt;if(q.t>=q.life)landNet(q)}
 if(v.job===3&&v.rank>=4&&v.plan!=='sea'&&!wbTo&&nets.some(q=>!q.ship)&&boatOff<=0)wbTo=nets.filter(q=>!q.ship).sort((a,b)=>(a.life-a.t)-(b.life-b.t))[0]
 let to=wbTo?netAt(wbTo):base,d=D(to[0]-wb[0],to[1]-wb[1]),go=sp*(v.job===3&&v.rank>=4&&v.plan!=='sea'?V.friendSpeed(s.lv):1)
 if(d<=B(go,wbTo?wbTo.ship?26:7:0)){if(wbTo&&wbTo.ship){openCast(wbTo);return false}else if(wbTo){let [x,y]=netAt(wbTo);nets.splice(nets.indexOf(wbTo),1);wbTo=null;v.care+=2;s.coins+=15;burst(x,y-8,12);bubbles.push({x,y:y-20,text:'+15',a:1});music.fx('coin');if(v.rank===2)v.n++;if(v.plan==='sea')v.got++;save()}else wb=base.slice()}
 else{wb[0]+=(to[0]-wb[0])*go/d;wb[1]+=(to[1]-wb[1])*go/d}
 if(v.rank===5&&v.plan){
 if(v.plan==='ship'){if(shipsLeft&&!shipsIn()){shipAt-=dt;if(shipAt<=0){shipsLeft--;shipAt=3;addShip()}}}
 else if(V.PLANS[v.plan].time&&v.plan!=='sort'&&shipAt>=0&&v.day>=2){shipAt+=dt;if(shipAt>16&&v.left>24){shipAt=-1;addShip()}}}
 if(!nets.length&&!(v.rank===3&&zoneNow)&&v.plan!=='ship'){netGap-=dt;if(netGap<=0){moreNets();netGap=v.plan==='sea'?1.2:v.rank===2?2.5:20}}
 }
 if(v.rank===3||v.plan==='life'){
 if(!zoneNow){zoneGap-=dt;if(zoneGap<=0){let z=V.pickShelter(v,cat).slice(),p=V.shelterPlan(v.n,s.lv);if(v.plan==='life'){z[2]+=6;z[3]+=1}
 zoneNow={z,left:v.plan==='life'?20:p.time,got:0,need:v.plan==='life'?99:p.need};queue=[];free=null;for(let i=0;i<12&&s.items.filter(q=>!V.inside(z,spots[q.k])).length<4;i++)spawn();say('바닷새가 내려왔어요. 비켜서 가요!');music.fx('unlock')}}
 else{zoneNow.left-=dt
 if(zoneNow.got>=zoneNow.need){zoneNow=null;zoneGap=4;v.n++;v.care+=5;say('새들이 편히 쉬었어요! 쉼터 성공');music.fx('win');queue=[];save()}
 else if(zoneNow.left<=0){let life=v.plan==='life';zoneNow=null;zoneGap=life?1:4;queue=[];say(life?'새들이 자리를 옮겨요':'조금 모자랐어요. 다시 해 봐요')}}
 }else zoneNow=null
 if(v.rank===4||v.plan==='wave'&&wavesLeft){waveGap-=dt;if(waveGap<=0&&!mode){openWave();return false}}
 if(v.rank>=4&&v.job){jobT+=dt*V.friendSpeed(s.lv)
 if(v.job===1&&jobT>2.2){jobT=0;if(!queue.length&&!full()&&!free)near()}
 if(v.job===2&&jobT>1.7){jobT=0;if(v.hold.length&&v.plan!=='sort'){v.hold.shift();s.coins+=V.sortPay(s.lv);v.care++}}}
 return true
}
function seaDraw(){
 if(boatOff>0&&wb){g.globalAlpha=.55}
 if(wb){let [x,y]=wb.map(R);oval(x,y+1,23,3,'#1483ad');sprite(g,'boat',x,y+R(sin(t*2)),t,wbTo&&netAt(wbTo)[0]<x?-1:1)}
 g.globalAlpha=1
 for(let q of nets){let [x,y]=netAt(q).map(R),k=q.t/q.life,hot=wbTo===q
 if(q.ship){shipDraw(x,y-4+R(sin(t*2)),q.side?-1:1,hot);frame(x-17,y+7,34,5,ink,1);box(x-16,y+8,R(32*(1-k)),3,k>.6?'#ff6a4d':'#b9e04a');area('ship'+q.side,x-28,y-34,56,54,()=>sendBoat(q));continue}
 oval(x,y+1,13,4,'#0f6f9c');oval(x,y-6,12,11,hot?'#ffc024':k>.6?'#ff8d6b':'#fffdda');oval(x,y-6,10,9,'#2b86b5');sprite(g,'net',x,y+R(sin(t*3+q.side)),t)
 frame(x-13,y+7,26,5,ink,1);box(x-12,y+8,R(24*(1-k)),3,k>.6?'#ff6a4d':'#b9e04a')
 area('net'+q.side,x-24,y-28,48,46,()=>sendBoat(q))}
 if(zoneNow===null)return
}
// 일본 배: 흰 고깃배에 일장기. 사람은 그리지 않는다.
function shipDraw(x,y,d,hot){
 oval(x,y+5,24,3,'#0f6f9c');if(hot)oval(x,y-7,25,17,'#ffc02466')
 poly([[x-22,y-5],[x+22,y-5],[x+15,y+5],[x-15,y+5]],ink);poly([[x-19,y-4],[x+19,y-4],[x+13,y+3],[x-13,y+3]],'#e9eef2');box(x-17,y-1,34,2,'#3c6f9c')
 box(x-5*d-6,y-17,14,13,ink);box(x-5*d-5,y-16,12,11,'#fffdf2');box(x-5*d-3,y-14,3,4,'#4b86ad');box(x-5*d+2,y-14,3,4,'#4b86ad')
 box(x+11*d,y-25,2,21,ink);frame(x+11*d-(d>0?13:-1),y-26,14,10,ink,1);box(x+11*d-(d>0?12:-2),y-25,12,8,'#fff');oval(x+11*d+(d>0?-6:8),y-21,2,2,'#d5303e')
}
const meadow=[[120,181],[146,173],[168,171],[196,164],[214,160],[232,153],[262,146],[286,137],[300,141],[330,145],[348,153],[362,170],[340,176],[322,178],[296,190],[276,188],[258,186],[238,190],[214,188],[196,190],[178,190],[160,186],[134,186],[204,176],[224,170],[268,172],[290,180],[350,164],[308,185],[152,181]]
function bloomDraw(){
 let n=F(V.bloom(v)*meadow.length/100)
 for(let i=0;i<n;i++){let [x,y]=meadow[i*7%meadow.length]
 oval(x,y,7,2,'#2c8a4a');oval(x,y-1,6,2,'#55b552')
 for(let [a,b] of [[-5,-2],[0,-4],[5,-2],[-2,0],[3,1]]){let c=i%4===3?'#fffdf2':'#a77bec';box(x+a-1,y+b-2,3,1,c);box(x+a-2,y+b-1,5,1,c);box(x+a-1,y+b,3,1,i%4===3?'#d9dfe8':'#7f55c9');box(x+a,y+b-1,1,1,'#ffd44a')}}
 if(!zoneNow)return
 let [x,y,w,h]=zoneNow.z
 g.globalAlpha=.72;oval(x,y,w,h,'#fff3b0');g.globalAlpha=1
 for(let i=0;i<24;i++){let a=pi*2*i/24+t*.15;box(x+cos(a)*w-1,y+sin(a)*h-1,3,2,i%2?'#fffdf0':'#e2603f')}
 for(let i=0;i<3;i++)sprite(g,i%2?'gull':'bird',x-16+i*16,y+(i%2?5:0),i%2?t:0,i%2?1:-1)
 words('쉼터 '+Math.ceil(zoneNow.left)+'초',x,y-h-20,11,iv,'center',80,900,ink)
}
/* ── 겹판과 단추. 글자를 읽고 누르는 일은 진짜 단추로 둔다. ── */
const el=(k,c,x)=>{let e=document.createElement(k);if(c)e.className=c;if(x!=null)e.textContent=x;return e},tapBtn=(c,x,fn)=>{let b=el('button',c,x);b.type='button';b.onclick=fn;return b}
const pic=(id,z=2)=>{let big=id==='cat'||id==='happy',c=big?png(34,36):id==='boat'?png(48,30):png(24,18);c.style.width=c.width*z+'px';c.style.height=c.height*z+'px';c.className='v-pic';c.setAttribute('aria-hidden','true');sprite(c.getContext('2d'),id,big?17:id==='boat'?24:12,big?34:id==='boat'?27:id==='bird'?12:16,1);return c}
const vbar=el('div','');vbar.id='vbar';const vtop=el('p','v-chip'),bPick=tapBtn('v-act','',()=>{start();focus=2;near()}),bSort=tapBtn('v-act','',()=>{start();openSort()}),bJob=tapBtn('v-act','',()=>{start();openJob()});bPick.id='v-pick';bSort.id='v-sort';bJob.id='v-job';vbar.append(vtop,bPick,bSort,bJob);document.body.append(vbar)
const vbox=el('div','');vbox.id='vbox';vbox.hidden=true;document.body.append(vbox)
const put=(e,x)=>{if(e.textContent!==x)e.textContent=x}
function placeBar(thin,yp,u){
 let k=innerHeight/H;vbar.className=thin?'thin':'wide';vbar.hidden=!!mode||!!vm
 if(thin){vbar.style.top=R(M((Y+296+yp)/2*k+24,yp*k-7))+'px';vbar.style.left='0'}else{vbar.style.top=R(53*u*k)+'px';vbar.style.left='10px'}
 put(bPick,v.rank>=4?'줍기':real()?'줍기 · '+real()+'개 가는 중':'가까운 쓰레기 줍기');bSort.hidden=v.rank<1;put(bSort,'담기 '+v.hold.length+'/'+V.cap(s.lv));bSort.classList.toggle('hot',v.hold.length>=V.cap(s.lv))
 bJob.hidden=v.rank<4;put(bJob,'맡긴 일 · '+['없음','줍기','담기','그물'][v.job])
 vtop.hidden=!v.plan;if(v.plan)put(vtop,v.day+'일째 · '+(v.left?'남은 '+Math.ceil(v.left)+'초':v.plan==='ship'?'바다를 살펴요':'파도 '+wavesLeft+'번 남음'))
}
function vopen(name,title,kids,close,cls){
 vm=name;vclose=close||null;let c=el('div','v-card '+(cls||'')),h=el('h2','',title);h.id='v-h';h.tabIndex=-1;c.append(h,...kids);if(close){let x=tapBtn('v-close','✕',close);x.setAttribute('aria-label','닫기');c.append(x)}
 vbox.setAttribute('role','dialog');vbox.setAttribute('aria-modal','true');vbox.setAttribute('aria-labelledby','v-h');vbox.replaceChildren(c);vbox.hidden=false;vbox.scrollTop=0;h.focus({preventScroll:true});if(window.DokdoTapGuard)window.DokdoTapGuard.mark(380)
}
function vshut(){vm='';vclose=null;vbox.hidden=true;vbox.replaceChildren();cvs.focus({preventScroll:true});if(window.DokdoTapGuard)window.DokdoTapGuard.mark(250);save()}
function ladder(){let o=el('ol','v-ladder');V.RANKS.forEach((a,i)=>{let l=el('li',i<v.rank?'done':i===v.rank?'now':'');l.append(el('b','',a.name),el('span','',a.job));o.append(l)});return o}
function openRank(){
 let r=V.RANKS[v.rank],first=v.told<v.rank,brand=v.told<0,ok=()=>{v.told=v.rank;start();vshut()}
 let top=el('div','v-hero');top.append(pic(v.rank===5?'happy':'cat',3));let w=el('div');w.append(el('strong','',brand?'내가 바로 독도 이장':first?r.name+(v.rank?'이 되었어요!':'이에요'):'지금은 '+r.name),el('p','',brand?'독도를 가꾸면 꽃이 피고 새가 돌아와요. 여섯 가지 일을 차례로 맡아 독도 이장이 되어 봐요.':r.rule));top.append(w)
 let kids=[top];if(brand)kids.push(el('p','v-rule',r.name+' · '+r.rule));kids.push(ladder(),tapBtn('v-go',brand?'섬 가꾸러 가기':first?'시작하기':'계속하기',ok));vopen('rank',brand?'독도 타이쿤':first?'새로 맡은 일':'내가 맡은 일',kids,first?null:ok)
}
const kinds=['bottle','can','carton','net','tire']
function openSort(){
 if(!v.hold.length){say('아직 든 것이 없어요. 먼저 주워요');return}
 let missed=false,now=el('div','v-now'),msg=el('p','v-msg','어느 통에 담을까요?'),row=el('div','v-bins'),left=el('p','v-left');msg.setAttribute('role','status')
 let say1=()=>put(left,v.plan==='sort'?'바르게 '+v.got+'/'+V.target(v,'sort')+' · 남은 '+Math.ceil(v.left)+'초':'남은 것 '+v.hold.length+'개'+(v.run>1?' · 이어서 '+v.run+'번 바르게!':''))
 let draw=()=>{let i=v.hold[0];if(i==null){vshut();return}say1();now.replaceChildren(pic(kinds[i%10],5),el('b','',names[i%10]+(V.wet(i)?' · 안에 물이 남았어요':'')));now.classList.toggle('wet',V.wet(i));}
 let pick=b=>{let o=V.sortTry(v,b,missed);if(o==='right'||o==='late'){s.coins+=V.sortPay(s.lv);if(o==='right'){if(v.rank===1)v.n++;if(v.plan==='sort')v.got++;if(v.run%5===0){s.shells++;put(msg,'다섯 번 이어서! 조개 1개를 얻었어요')}else put(msg,'딱 맞아요!')}else put(msg,'이번엔 맞았어요!');missed=false;music.fx('pick')}
 else if(o==='poured'){put(msg,'비웠어요. 이제 담아요!');music.fx('tap')}else{missed=true;put(msg,o==='wet'?'안에 물이 남았어요. 먼저 비워요':'그 통이 아니에요. 다시 골라요');music.fx('bad')}draw()}
 V.BINS.forEach((n,i)=>row.append(tapBtn('v-bin b'+i,n,()=>pick(i))));row.append(tapBtn('v-bin pour','물 비우기',()=>pick('pour')))
 draw();vopen('sort',v.plan==='sort'?'분리배출 하는 날':'나눠 담기',[left,now,msg,row],vshut);ticks=say1
}
function openJob(){
 let box=el('div','v-list');['맡기지 않기','가까운 쓰레기 줍기','든 것 나눠 담기','떠내려오는 그물 건지기'].forEach((n,i)=>{let b=tapBtn('v-opt'+(v.job===i?' on':''),n,()=>{v.job=i;jobT=0;vshut();say(i?'친구가 일을 맡았어요':'이제 내가 다 해요')});b.setAttribute('aria-pressed',String(v.job===i));box.append(b)})
 vopen('job','친구에게 맡길 일 하나',[el('p','v-rule','나머지는 내가 해요. 바꾸고 싶으면 언제든 다시 골라요.'),box],vshut)
}
function openWave(){wave={...V.makeWave(v),at:[-1,-1,-1],left:V.waveTime(s.lv),done:false};music.fx('unlock');drawWave(true)}
function drawWave(first){
 let w=wave,p=V.force(w.at,w.home),ok=V.held(w,w.at),places=el('div','v-places')
 V.PLACES.forEach((n,i)=>{let d=el('div','v-place'+(ok[i]?' ok':''));d.append(el('b','',n),el('span','','파도 '+w.need[i]),el('span','','막을 힘 '+p[i]));d.setAttribute('aria-label',n+' 파도 '+w.need[i]+', 막을 힘 '+p[i]+(ok[i]?', 지킬 수 있어요':''));places.append(d)})
 let kids=[];if(!w.done){let c=el('p','v-left');c.append('남은 시간 ');let b=el('b','',Math.ceil(B(0,w.left))+'초');b.id='v-time';c.append(b);kids.push(c)}
 kids.push(places)
 if(!w.done){V.FRIENDS.forEach((n,i)=>{let r=el('div','v-friend'),q=el('p');q.append(el('b','',n),el('span','',V.PLACES[w.home[i]]+'에서 힘 2, 다른 곳은 1'));let bs=el('div','v-three');V.PLACES.forEach((m,j)=>{let b=tapBtn('v-opt'+(w.at[i]===j?' on':''),m,()=>{w.at[i]=w.at[i]===j?-1:j;music.fx('tap');drawWave();let f=vbox.querySelector('[data-f="'+i+j+'"]');if(f)f.focus({preventScroll:true})});b.dataset.f=''+i+j;b.setAttribute('aria-pressed',String(w.at[i]===j));bs.append(b)});r.append(pic(['crab','seal','gull'][i],2.5),q,bs);kids.push(r)});kids.push(tapBtn('v-go','이대로 지켜요',waveEnd))}
 else{let n=ok.filter(Boolean).length,lost=V.PLACES.map((m,i)=>ok[i]?'':[m+': 쓰레기가 더 밀려왔어요',m+': 배를 25초 동안 고쳐요',m+': 30초 동안 코인 수입이 쉬어요'][i]).filter(Boolean);kids.push(el('p','v-rule'+(n>=2?' good':''),n===3?'세 곳을 모두 지켰어요!':n===2?'두 곳을 지켰어요. 잘했어요!':'이번 파도는 셌어요. 다음엔 두 곳을 먼저 정해 봐요.'));if(lost.length){let u=el('ul','v-lost');lost.forEach(x=>u.append(el('li','',x)));kids.push(u)}kids.push(tapBtn('v-go','섬으로 돌아가기',()=>{wave=null;vshut()}))}
 if(first||w.done)vopen('wave',w.done?'파도가 지나갔어요':'큰 파도가 와요!',kids,null,'wave');else{let c=vbox.firstChild,y=c.scrollTop;c.replaceChildren(c.firstChild,...kids);c.scrollTop=y}
}
function waveEnd(){
 let w=wave;if(!w||w.done)return;w.done=true;let ok=V.held(w,w.at),n=ok.filter(Boolean).length;V.waved(v,n);waveGap=v.plan==='wave'?5:26
 if(v.rank===4&&n>=2)v.n++
 if(v.plan==='wave'){v.got+=n;wavesLeft--;if(wavesLeft<=0){wavesLeft=0;waveGap=Infinity}}
 if(!ok[0])for(let i=0;i<4;i++)spawn();if(!ok[1])boatOff=25;if(!ok[2])payOff=30;v.care+=n*2;music.fx(n>=2?'win':'bad');save();drawWave()
}
/* 항의 방송: 근거의 빈칸을 채워 방송문을 잇고, 일본 배는 뱃머리를 돌린다. */
function openCast(q){let c=V.cast(v);casting={q,lines:c.lines,left:c.time,at:0,miss:0,done:false};music.fx('sail');drawCast()}
function drawCast(msg){
 let c=casting,kids=[],top=el('div','v-hero cast');top.append(pic('boat',2.5),el('strong','','“여기는 대한민국 독도입니다!”'))
 if(!c.done){
 let l=c.lines[c.at],P=V.PROOFS[l.i],time=el('p','v-left');time.append('근거 '+(c.at+1)+'/'+c.lines.length+' · 남은 시간 ');let b=el('b','',Math.ceil(c.left)+'초');b.id='v-time';time.append(b)
 let box=el('div','v-list');l.order.forEach(j=>box.append(tapBtn('v-opt big',P.pick[j],()=>{if(j){c.miss++;c.left-=5;music.fx('bad');drawCast('그 말은 근거와 달라요. 다시 골라요')}else{c.at++;music.fx('pick');if(c.at>=c.lines.length)castEnd(true);else drawCast('좋아요! 다음 근거도 이어 가요')}})))
 kids=[time,top,el('p','v-say',P.line.replace('___','(\u3000\u3000\u3000)')),box,el('p','v-msg',msg||'빈칸에 맞는 말을 골라 방송해요')]
 }else if(c.ok){
 kids=[top];c.lines.forEach(l=>{let P=V.PROOFS[l.i],d=el('div','v-proof'),a=el('a','',P.src[0]);a.href=P.src[1];a.target='_blank';a.rel='noopener noreferrer';d.append(el('b','',P.line.replace('___',P.pick[0])),el('span','',P.why+' '),a);kids.push(d)})
 kids.push(el('p','v-rule good','“뱃머리를 돌려 돌아가 주십시오!” 일본 배가 돌아갔어요.'),tapBtn('v-go','독도로 돌아가기',castShut),el('p','v-msg','진짜 바다에서는 어린이끼리 배를 타고 나가지 않아요.'))
 }else kids=[top,el('p','v-rule','방송을 마치기 전에 배가 지나갔어요. 근거를 익혀 다음에 다시 나가요.'),tapBtn('v-go','독도로 돌아가기',castShut)]
 vopen('cast',c.done?c.ok?'우리 바다를 지켰어요':'방송이 늦었어요':'항의 방송',kids,null,'cast')
}
function castEnd(ok){let c=casting;if(!c||c.done)return;c.done=true;c.ok=ok;nets=nets.filter(q=>q!==c.q);wbTo=null;if(ok){v.care+=6;s.coins+=40;s.shells++;if(v.plan==='ship')v.got++}music.fx(ok?'win':'bad');save();drawCast()}
function castShut(){casting=null;vshut()}
function openCouncil(){
 later=false
 let list=V.offer(v),box=el('div','v-list');list.forEach(id=>{let P=V.PLANS[id],b=tapBtn('v-plan','',()=>{if(!V.choose(v,id,s.lv))return;calmDown();queue=[];free=null;if(id==='wave'){wavesLeft=V.target(v,id)/2;waveGap=2}if(id==='ship'){shipsLeft=V.target(v,id)+1;shipAt=1}if(id==='life')zoneGap=.5;if(id==='sea')netGap=.5;vshut();if(id==='sort')openSort()}),w=el('span');b.dataset.plan=id;w.append(el('b','',P.name),el('span','',P.text),el('small','','목표 '+V.target(v,id)+P.unit+(P.time?' · '+V.dayTime(id,s.lv)+'초':'')+(V.grew(v,id)?' · 미뤄서 커졌어요':'')));b.append(pic(P.icon,P.icon==='boat'?1.25:2.5),w);box.append(b)})
 vopen('council',['첫째','둘째','셋째','넷째','다섯째','여섯째','일곱째'][v.day-1]+' 날 아침 회의',[el('p','v-rule','오늘은 어떻게 섬을 가꿀까요? 하나만 골라요.'),el('p','v-stars','★'.repeat(v.stars)+'☆'.repeat(V.DAYS-v.stars)),box],()=>{later=true;vshut();say('아래 판을 누르면 회의를 열어요')});save()
}
function dayEnd(){
 let d=v.day,o=V.closeDay(v);calmDown();queue=[];free=null;if(!o)return;music.fx(o.won?'win':'bad');happy=1.5
 let P=V.PLANS[o.id],kids=[el('p','v-rule'+(o.won?' good':''),P.name+' · '+o.got+'/'+o.need+P.unit+(o.won?' 해냈어요! 별 하나를 얻었어요.':o.end?' 이번엔 조금 모자랐어요.':' 조금 모자랐어요. 내일 또 가꿔요.'))]
 if(o.end)kids.push(el('p','v-big',o.end.name),el('p','v-rule',o.end.text),el('p','v-stars','★'.repeat(o.end.stars)+'☆'.repeat(V.DAYS-o.end.stars)),el('p','v-rule','가장 많이 모은 별 '+v.best+'개 · 다음 7일은 목표가 더 커져요.'))
 else kids.push(el('p','v-stars','★'.repeat(v.stars)+'☆'.repeat(V.DAYS-v.stars)))
 kids.push(tapBtn('v-go',o.end?'새로운 7일 시작':'다음 날 아침',vshut));vopen('day',o.end?'우리 섬 이야기':d+'일째 저녁',kids);save()
}
function target(){
 let n=v.n,go=()=>openRank()
 if(v.rank===0)return count()<8?['쓰레기 줍기',count(),8,()=>{focus=4;near()}]:['갈매기 편지',0,1,()=>{answer=false;show('quiz')}]
 if(v.rank===1)return ['바르게 담기',n,12,()=>openSort()]
 if(v.rank===2)return ['그물 건지기',n,5,go]
 if(v.rank===3)return zoneNow?['쉼터 비켜 줍기',M(zoneNow.got,zoneNow.need),zoneNow.need,go]:['쉼터 지키기',n,3,go]
 if(v.rank===4)return ['큰 파도 막기',n,3,go]
 return v.plan?[V.PLANS[v.plan].name,v.got,V.target(v,v.plan),go]:['아침 회의 열기',v.day-1,7,()=>openCouncil()]
}
function hud(){
 let u=compact?M(W/230,1.9):M(W/464,H/296,1.24)
 let thin=compact&&H/W>1.36
 zone(12*u,12*u,u)
 logo(0,2)
 let q=thin?u:M(u,(W-144*u)/197)
 zone(W-197*q,9*q,q)
 if(thin){zone(11*u,53*u,u)}
 panel(0,1,67,23);icon('coin',12,12);words(s.coins.toLocaleString('en-US'),61,12,10,ink,'right',39)
 panel(71,1,56,23);icon('leaf',83,12);words(pct()+'%',121,12,10,ink,'right',29)
 area('funds',0,1,67,23,()=>say('5초마다 '+rate()+' 코인  ·  수거 '+count()+'개'))
 area('clean',71,1,56,23,()=>show('book'))
 if(auto>0)words('+'+rate(),33,29+(1-auto)*8,9,'#ffeb81','center',48,900,ink)
 if(thin)zone(W-64*u,9*u,u);else zone(W-64*q,9*q,q)
 let y=button('music',0,1,24,23,'',()=>{s.sound=!s.sound;music.enable(s.sound);save();say(s.sound?'소리 켜짐':'소리 꺼짐')},blue)
 icon('music',12,y+11)
 if(!s.sound){path(5,y+5,17,y+16,ink,2);path(5,y+4,17,y+15,'#fa6363',2)}
 y=button('pause',28,1,24,23,'',()=>show('pause'),blue);icon('pause',40,y+11)
 let [label,n,max,fn]=target(),w=143
 let f=thin?M(W/182,H/405,2.1):M(u,(W-20)/302)
 let xp=thin?(W-w*f)/2:10*f,yp=H-(thin?107:50)*f
 zone(12*u,12*u,u);words('내가 바로 독도 이장',1,thin?30:29,thin?8.4:8,'#fffdeb','left',130,900,ink)
 placeBar(thin,yp,u)
 zone(xp,yp,f)
 let hot=area('quest',0,0,w,40,fn)
 panel(0,hot?-1:0,w,40,hot?'#fffff1':iv)
 frame(5,5,29,28,'#d6a45d',4);frame(6,6,27,26,'#8adff5',3)
 box(6,24,27,6,'#4cb5e3');box(10,26,19,1,'#b1f6ff')
 g.save();g.translate(19,30);g.scale(1.5,1.5);sprite(g,'gull',0,0,t);g.restore()
 icon('star',8,6)
 words(label,39,13,9,ink,'left',61)
 words(n+'/'+max,w-7,13,8,'#86523d','right',37)
 progress(39,22,w-46,8,n/max)
 let bx=thin?(W-145*f)/2:W-155*f
 zone(bx,H-51*f,f)
 let i=suggest()
 ;[['hammer','건설',gold,()=>show('build',i??(count()<5?0:6)),i!=null&&price(i)<=s.coins],['bag','가방',peach,()=>show('gear'),gear.some((_,k)=>need(k)<=s.shells)],['book','도감',aqua,()=>show('book'),ready()]].forEach(([key,txt,col,fn,mark],j)=>{
 let x=j*50,y=button(key,x,0,45,42,'',fn,col)
 icon(key,x+23,y+13,1)
 words(txt,x+22.5,y+29,9)
 if(mark){oval(x+41,y+3,5,5,ink);oval(x+41,y+3,4,4,'#f44549');words('!',x+41,y+3,7,'#ffffff')}
 })
}
function modal(){
 hits=[];labels=[]
 zone();box(0,0,W,H,'#10234498')
 const u=M((W-14)/248,(H-14)/228,2.1)
 zone((W-248*u)/2,(H-228*u)/2,u)
 let titles={gift:'파도가 보낸 선물',build:'거점 건설',gear:'나의 가방',book:'독도 도감',quiz:'갈매기의 편지',pause:'잠깐 쉬는 중',help:'놀이 방법',reset:'처음부터 할까요?',end:'반짝반짝, 우리 독도'}
 panel(0,0,248,228,'#fff5d9','#dc9d54',6)
 frame(2,2,244,28,'#ffd263',4)
 box(2,27,244,3,'#dda054')
 words(titles[mode],124,15,12)
 let close=()=>show(mode=='reset'||mode=='help'?'pause':'')
 let yy=button('close',221,5,20,19,'',close,peach)
 icon('x',231,yy+9)
 if(mode=='build'){
 icon('coin',16,42);words(s.coins,26,42,9,ink,'left',45)
 words('5초마다 +'+rate()+' 코인',235,42,8,'#866042','right')
 sites.forEach(([id,n,x,y],i)=>{
 let xx=8+i*33
 let a=button('siteTab'+i,xx,54,32,38,'',()=>{page=i;tm=0},page===i?gold:paper)
 g.save();g.translate(xx+16,a+25);let scale=id==='lighthouse'?.32:id==='wind'?.42:.58;g.scale(scale,scale);structure(g,id,0,0,t,B(1,s.lv[i]));g.restore()
 for(let k=0;k<3;k++)box(xx+8+k*6,a+29,4,3,s.lv[i]>k?'#23965e':'#c39753')
 if(!lock(i)&&price(i)<=s.coins)oval(xx+27,56,3,3,'#fa5147')
 })
 let i=page,l=s.lv[i],a=sites[i],cost=price(i),err=lock(i)
 frame(10,99,228,72,'#f4dfb2',4);frame(12,101,67,68,'#b6eaf5',3)
 box(12,150,67,16,'#a9d957')
 structure(g,a[0],46,163,t,M(3,l+1))
 words(a[1],87,114,11,ink,'left')
 words(l+' / 3 단계',231,114,8,'#8a5843','right')
 let effect=['폐기물을 재료로 바꿔요','관광객이 배를 타고 와요','고양이의 집을 꾸며요','해국이 잘 자라게 돌봐요','바람으로 전기를 만들어요','별과 바닷새를 관찰해요','저녁 바다의 뱃길을 밝혀요'][i]
 words(effect,87,129,8,'#614738','left',144);words('힘 · '+V.POWER[i](M(3,l+1)),87,142,8,'#8a3c1f','left',144)
 words(!cost?'시설 완성':i===6&&l==2?'마지막 목표 · 등대 점등':'5초마다 수입 +'+a[5][l]+' 코인',87,157,9,'#16775a','left',142)
 let able=!err&&cost<=s.coins
 button('buy',11,179,226,32,err||((i==6&&l==2?'등대 켜기':l?'강화하기':'건설하기')+'    '+cost+' 코인'),()=>build(i),able?gold:gray,10)
 }else if(mode==='gift'){
 sprite(g,'happy',124,76,t)
 sparkle(88,61,3,'#fbb527');sparkle(157,65,2,'#fbb527')
 words('바다에서 보물 상자가 떠밀려 왔어요!',124,94,10)
 words('둘 중 하나를 골라 주세요',124,111,8,'#876149')
 button('shells',19,128,210,33,'조개 4개 받기',()=>gift(0),gold,10)
 icon('shell',42,144)
 button('helper',19,171,210,33,'30초 동안 자동 수거',()=>gift(1),aqua,10)
 sprite(g,'gull',42,193,t)
 }else if(mode=='gear'){
 icon('shell',18,43);words('조개 '+s.shells+'개',29,43,9,ink,'left')
 words('쓰레기 5개마다 조개 1개',235,43,8,'#825440','right')
 gear.forEach(([id,n,d],i)=>{
 let y=58+45*i
 frame(10,y,228,41,'#f4e1b8',4)
 if(i==2)icon('coin',30,y+21);else sprite(g,id,30,y+(i?35:27),t)
 words(n+'  Lv.'+s.tools[i],51,y+13,9,ink,'left')
 words(d,51,y+28,8,'#7b553f','left')
 button('train'+i,170,y+7,61,27,need(i)?need(i)+'개  강화':'최고 단계',()=>train(i),need(i)<=s.shells?gold:gray)
 })
 words('쓰레기 수거 보상은 즉시 코인으로 받아요',124,206,8,'#65503e')
 }else if(mode=='book'){
 words('수거 '+count()+'개    ·    거점 '+level()+'/19    ·    가꾼 정도 '+pct()+'%',124,45,9)
 litter.forEach((id,i)=>{
 let x=33+i*46
 frame(x-21,59,42,58,'#f6e3bb',4);sprite(g,id,x,80,t)
 words(names[i],x,91,8);words(s.bag[i]+'개',x,105,8,'#9e5032')
 })
 words('갈매기의 편지  '+s.quiz+' / 5',13,133,9,ink,'left')
 button('srcs',150,124,86,18,'출처 보기',()=>showSources(),aqua,8)
 for(let i=0;i<5;i++){
 let x=12+i*46,y=button('letter'+i,x,145,40,30,'',()=>{
 if(i<=s.quiz&&(i<s.quiz||ready())){answer=i<s.quiz;show('quiz',i)}
 else say('쓰레기 '+[8,25,45,70,100][i]+'개를 모으면 열려요')
 },i<s.quiz?aqua:i===s.quiz&&ready()?gold:gray)
 icon(i<s.quiz?'star':'mail',x+20,y+14)
 }
 words(s.quiz==5?'모든 편지를 읽었어요!':ready()?'노란 편지를 눌러 퀴즈를 풀어 보세요':'다음 편지까지 수거 '+([8,25,45,70,100][s.quiz]-count())+'개',124,190,9)
 words('시설 19단계와 쓰레기 100개로 등대에 불을 켜요',124,207,8,'#876149')
 }else if(mode=='quiz'){
 let q=notes[answer?page:s.quiz]
 sprite(g,'gull',124,55,t)
 words(q[0],124,70,10,ink,'center',229)
 if(!answer){
 q[1].forEach((a,i)=>button('answer'+i,26,85+34*i,196,29,a,()=>{page=s.quiz;quiz(i)},blue,9))
 words('정답 보상  ·  조개 3개',124,201,9)
 }else{
 words(q[1][q[2]],124,100,12,'#107953')
 let words1=q[3].split(' '),j=0,txt=''
 for(let word of words1){if((txt+word).length>23){words(txt.trim(),124,124+j++*15,9);txt=''}txt+=word+' '}
 words(txt.trim(),124,124+j*15,9)
 let ids=q[4]||[]
 if(ids.length)words('출처 · '+SRC[ids[0]][0]+(ids.length>1?'  외 '+(ids.length-1)+'곳':''),124,163,8,'#7b6a57','center',229)
 button('done',26,175,196,30,'도감 보기',()=>show('book'),gold,10)
 }
 }else if(mode==='pause'){
 words('플레이 '+clock(s.sec)+'     ·     수거 '+count()+'개',124,49,10)
 button('resume',30,60,188,26,'계속하기',()=>show(''),gold,10)
 button('help',30,89,188,26,'놀이 방법',()=>show('help'),aqua,10)
 button('home',30,118,188,26,'어드벤처로 돌아가기',()=>{save();location.href='./games.html'},blue,10)
 button('again',30,147,188,26,'처음부터',()=>show('reset'),paper,10)
 words(saves?'이 브라우저에 자동 저장 중':'저장 불가 · 창을 닫으면 기록이 사라져요',124,187,8)
 words('작은 섬을 상상해 만든 가상의 독도예요',124,204,8,'#715242')
 }else if(mode==='help'){
 ;['해변의 쓰레기를 누르면 고양이가 주워요.','여러 개를 누르면 순서대로 움직여요.','코인으로 건물을 지어 자동 수입을 늘려요.','조개는 가방에서 장비 강화에 사용해요.','섬을 가꿀수록 직책이 올라 독도 이장이 돼요.','시설을 모두 키우고 100개를 주워 등대를 켜요.','스페이스 키로 가까운 쓰레기를 주울 수 있어요.'].forEach((txt,i)=>words(txt,124,50+i*19,8.5,ink,'center',224))
 button('ok',32,185,184,26,'알겠어요',()=>show(''),aqua,10)
 }else if(mode==='reset'){
 sprite(g,'cat',124,88,t)
 words('최고 기록만 남고 지금까지의 진행이 사라져요.',124,111,9)
 button('reset',28,137,192,30,'새 게임 시작',()=>{
 let f=fresh();f.best=s.best;f.sound=s.sound;let star=v.best;s=f;v=V.fresh(Date.now()|0);v.best=star;later=false;calmDown();queue=[];happy=0;free=null;active=false;boost=0;focus=0;auto=0;cat=[236,184];dir=1;stars=[];bubbles=[];show('');save();openRank()
 },peach,9)
 button('no',28,176,192,29,'취소',()=>show('pause'),paper,9)
 }else{
 sprite(g,'happy',124,76,t);icon('star',91,56);icon('star',157,56)
 words('독도 등대에 불이 켜졌어요!',124,94,11)
 words('수거 '+count()+'개   ·   시설 19/19   ·   편지 '+s.quiz+'/5',124,116,9)
 words('완주 '+clock(s.ended)+'    최고 기록 '+clock(s.best),124,134,9,'#157456')
 button('playmore',28,150,192,28,'계속 놀기',()=>show(''),aqua,9)
 button('replay',28,185,192,28,'다시 도전',()=>show('reset'),gold,9)
 }
}
// 빛은 점묘 화면 위에, 기기 해상도로 따로 얹습니다. 섬과 바다만 받고 버튼은 받지 않습니다.
// 햇무리, 흘러가는 구름 그늘, 가장자리 어둠. 점 그림은 그대로 두고 공기만 더합니다.
let lit=[],blob
function light(){
 let w=cvs.width,h=cvs.height,k=S,c=out,n=dark()?1:0
 if(!lit[n]){
 // 햇무리와 가장자리 어둠은 움직이지 않으니 한 번만 그려 두고 매 장면에는 그림 한 장만 올립니다.
 let q=(lit[n]=png(W,H)).getContext('2d')
 if(!n){
 let sx=X+366,sy=Y+59,r=q.createRadialGradient(sx,sy,6,sx,sy,140)
 r.addColorStop(0,'rgba(255,250,205,.34)');r.addColorStop(.3,'rgba(255,246,196,.12)');r.addColorStop(1,'rgba(255,246,196,0)')
 q.fillStyle=r;q.fillRect(0,0,W,H)
 }
 let v=q.createRadialGradient(W/2,H*.48,M(W,H)*.42,W/2,H*.48,B(W,H)*.78)
 v.addColorStop(0,'rgba(8,28,70,0)');v.addColorStop(1,'rgba(8,28,70,.26)')
 q.fillStyle=v;q.fillRect(0,0,W,H)
 }
 if(!blob){
 let q=(blob=png(64,64)).getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32)
 r.addColorStop(0,'rgba(14,52,110,.13)');r.addColorStop(.6,'rgba(14,52,110,.07)');r.addColorStop(1,'rgba(14,52,110,0)')
 q.fillStyle=r;q.fillRect(0,0,64,64)
 }
 c.save();c.imageSmoothingEnabled=true
 c.drawImage(lit[n],0,0,w,h)
 if(!n)for(let i=0;i<3;i++){
 let rx=(120+i*34)*k,ry=(30+i*7)*k,span=w+rx*2
 let x=((t*(5+i*1.7)*k+i*span*.37)%span)-rx,y=(Y+138+i*52)*k
 c.drawImage(blob,x-rx,y-ry,rx*2,ry*2)
 }
 c.restore()
}
function render(){
 g=fp.getContext('2d');g.imageSmoothingEnabled=false
 g.drawImage(scene,0,0);g.save();hits=[];labels=[]
 drawMap();g.restore()
 out.imageSmoothingEnabled=false;out.drawImage(fp,0,0,cvs.width,cvs.height)
 light()
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.save()
 hud();if(mode)modal()
 if(tm>0){
 let k=M(W/215,H/220,1.8),h=mode?H*.8:compact?v.rank>=2?Y+34:Y+259:Y+248
 zone((W-186*k)/2,h-9*k,k)
 frame(0,0,186,19,'#1e304cf2',4);words(toast,93,9,8,'#fffad7','center',176)
 }
 g.restore()
 out.imageSmoothingEnabled=false;out.drawImage(fp,0,0,cvs.width,cvs.height)
 write()
}
function resize(){
 compact=innerWidth/innerHeight<1.19
 let scale=compact?M(innerWidth/370,innerHeight/365):M(innerWidth/464,innerHeight/296)
 W=R(innerWidth/scale);H=R(innerHeight/scale)
 X=R((W-480)/2)+(compact?8:0);Y=R((H-300)*(compact ? .42 : .5))
 let px=M(2,devicePixelRatio||1,2360/B(innerWidth,innerHeight))
 cvs.width=R(innerWidth*px);cvs.height=R(innerHeight*px);S=cvs.width/W
 fp=png(W,H);lit=[];drawScene();render()
}
function coords(e){let a=cvs.getBoundingClientRect();return [(e.clientX-a.left)*W/a.width,(e.clientY-a.top)*H/a.height]}
function find(x,y){
 let list=hits.slice().reverse().filter(a=>a.x<=x&&x<a.x+a.w&&a.y<=y&&y<a.y+a.h)
 if(list[0]?.id.startsWith('item')){
 let range=a=>D(a.x+a.w/2-x,a.y+a.h/2-y)
 return list.filter(a=>a.id.startsWith('item')).sort((a,b)=>range(a)-range(b))[0]
 }
 return list[0]
}
function start(){
 if(!started){started=true;music.enable(s.sound)}
 active=true
}
function click(x,y){
 start();let hit=find(x,y)
 if(hit){pressed=hit.id;if(!hit.id.startsWith('item')&&hit.id!=='music')music.fx('tap');hit.fn();render();return}
 if(mode)return
 x-=X;y-=Y
 if(D(x-cat[0],y-cat[1]+15)<15){love(cat[0],cat[1]-31);return}
 if(y>154&&y<226&&x>96&&x<377){
 let to=[lim(104,x,370),lim(168,y,218)]
 if(zoneNow){order({wp:to});return}
 free=to;queue=[];happy=0;music.fx('tap')
 }
}
cvs.addEventListener('pointerdown',e=>{if(e.button===0)click(...coords(e))})
for(let ev of ['pointerup','pointercancel','blur'])window.addEventListener(ev,()=>pressed='')
cvs.addEventListener('pointermove',e=>{hover=e.pointerType=='mouse'?find(...coords(e))?.id:null;cvs.style.cursor=hover?'pointer':'default'})
cvs.addEventListener('pointerleave',()=>hover=null)
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(vm){if(e.code=='Escape'&&vclose){e.preventDefault();vclose()}return}
 if(e.target&&e.target.tagName==='BUTTON')return
 // 출처 겹판이 열려 있으면 게임 단축키를 가로채지 않습니다. 가로채면 스페이스로
 // 닫기 버튼을 누르지도, 목록을 굴려 내리지도 못하고, Esc는 뒤에 있는 도감만
 // 닫아 버립니다.
 const over=document.getElementById('srcbox')
 if(over&&!over.hidden){if(e.code=='Escape'){over.hidden=true;const c=document.querySelector('canvas');if(c)c.focus();e.preventDefault()}return}
 if(['Space','Escape','KeyB','KeyI','KeyH'].includes(e.code)){start();e.preventDefault()}
 if(e.code=='Escape')show(mode?'':'pause')
 else if(!mode){
 if(e.code=='Space')near()
 if(e.code=='KeyB')show('build',suggest()??(count()<5?0:6))
 if(e.code=='KeyI')show('gear')
 if(e.code=='KeyH')show('help')
 }
})
window.addEventListener('resize',resize)
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{save();last=0;music.pause(document.hidden||['pause','reset','help','end'].includes(mode))})
function animate(ms){
 if(!last||ms-last>=31){step(last?M(.15,(ms-last)/1000):0);last=ms;render()}
 requestAnimationFrame(animate)
}
if(v.plan==='wave'){v.got=0;wavesLeft=V.target(v,'wave')/2}
if(v.plan==='ship'){v.got=0;shipsLeft=V.target(v,'ship')+1}
resize();if(v.told<0)openRank();requestAnimationFrame(animate)
window.DokdoTycoon={get s(){return s},get v(){return v},get vm(){return vm},get zone(){return zoneNow},get nets(){return nets},get cat(){return cat},get queue(){return queue},get wave(){return wave},netAt,get boatTo(){return wbTo},addShip,get casting(){return casting},spots,step,order,near,council:openCouncil,sendBoat,tend,render,save,screen:(x,y)=>[(x+X)*innerWidth/W,(y+Y)*innerHeight/H]}

})();
