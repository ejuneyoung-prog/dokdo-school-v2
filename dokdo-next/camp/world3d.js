// 독도 코리아 월드의 섬·배·바다·하늘 모습(2026-12-31 교수님: "블렌더로 독도 월드", "배 너무 허접해", "바다도 렌더링하고").
// - 섬과 배는 블렌더로 짓고 점마다 색과 그늘을 구운 world.bin(섬·뗏목·돛단배), fleet.bin(쌍돛 어선·수호선)을 읽는다. 만드는 법은 tools/world/build_world.py.
// - 다 받기 전에는 healing.js의 옛 모습이 보이고, 받지 못해도 놀이는 그대로 된다. 걷기·부딪힘·높이 계산은 바뀌지 않는다.
// - 파도 높이는 화면(셰이더)과 배가 같은 식(WAVES)을 쓴다. 배가 파도를 타고 오르내린다.
// 아무것도 보내지 않는다.
(function(root){
'use strict';
// 물결 넷: 길이, 높이, 가는 쪽(도), 빠르기. 선착장 윗면이 2.9라 다 더해도 1.3을 넘지 않는다.
const WAVES=[[96,.5,200,9],[57,.34,150,7.4],[33,.22,235,5.8],[19,.11,110,4.4]].map(([len,amp,deg,sp])=>{const k=2*Math.PI/len,a=deg*Math.PI/180;return{k,amp,x:Math.sin(a),z:Math.cos(a),w:k*sp}});
const swell=g=>1+.6*(g||0);
/** (x,z)의 물 높이. g는 날씨(0 맑음~1 폭풍). */
function waveAt(x,z,t,g){let y=0;for(const w of WAVES)y+=w.amp*Math.sin(w.k*(w.x*x+w.z*z)+w.w*t);return y*swell(g)}
/** 배가 기우는 정도: 앞뒤(pitch)와 옆(roll). r은 뱃머리 방향. */
function tilt(x,z,r,t,g){const d=7,fx=-Math.sin(r),fz=-Math.cos(r),h=(a,b)=>waveAt(x+a,z+b,t,g);return{y:h(0,0),pitch:Math.atan2(h(fx*d,fz*d)-h(-fx*d,-fz*d),2*d),roll:Math.atan2(h(-fz*4,fx*4)-h(fz*4,-fx*4),8)}}
const f=n=>Number.isInteger(n)?n+'.':String(+n.toFixed(6));
// 하늘색: 하늘 그림과 바다에 비친 하늘이 같은 식을 쓴다. d 노을, n 밤, g 흐림, s 해 쪽.
const SKY='uniform float d;uniform float n;uniform float g;uniform vec3 s;'+
'vec3 skyCol(vec3 r){float h=clamp(r.y,0.,1.);float m=max(dot(r,s),0.);vec2 a=normalize(r.xz+1e-5),b=normalize(s.xz+1e-5);float near=.5+.5*dot(a,b);near*=near;'+
'vec3 c=mix(vec3(.80,.87,.92),vec3(.50,.71,.91),smoothstep(0.,.2,h));c=mix(c,vec3(.20,.45,.78),smoothstep(.1,.75,h));'+
'vec3 w=mix(vec3(1.,.63,.36),vec3(.95,.58,.55),smoothstep(0.,.16,h));w=mix(w,vec3(.36,.38,.64),smoothstep(.1,.6,h));'+
'vec3 o=mix(vec3(.70,.62,.72),vec3(.46,.48,.70),smoothstep(0.,.22,h));o=mix(o,vec3(.24,.30,.56),smoothstep(.15,.7,h));'+
'vec3 k=mix(c,mix(o,w,near),d);k+=vec3(1.,.50,.18)*pow(m,7.)*.34*d*(1.-g);k+=vec3(1.,.80,.52)*(pow(m,48.)*.30*d+pow(m,220.)*.45)*(1.-n)*(1.-g);'+
'k=mix(k,mix(vec3(.13,.19,.36),vec3(.035,.06,.17),smoothstep(0.,.5,h)),n);k=mix(k,mix(vec3(.72,.75,.78),vec3(.52,.57,.63),h)*(1.-.72*n),g*.88);return k;}';
const DOME={
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 // 해: 실제보다 두 배쯤 크게(지름 약 1.1도), 일출·일몰 보기에서는 더 크게(약 3도). 낮게 걸릴수록 붉다.
 fragmentShader:SKY+'uniform float big;varying vec3 p;void main(){vec3 r=normalize(p);vec3 k=skyCol(r);float m=dot(r,s);float disc=smoothstep(mix(.99988,.99955,big),mix(.99993,.99962,big),m)*(1.-g)*step(-.02,s.y);vec3 sc=mix(vec3(1.,.42,.16),vec3(1.,.97,.86),smoothstep(0.,.22,s.y));k=mix(k,sc,disc);gl_FragColor=vec4(k,1.);}'};
// 잔물결 무늬: 이어 붙여도 자국이 없는 물결 그림 한 장(기기에서 그린다).
function ripples(T){const N=256,W=[];let sd=11;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
 for(let i=0;i<64;i++){const q=3+Math.pow(rnd(),1.5)*21,a=rnd()*6.283;const x=Math.round(Math.cos(a)*q),y=Math.round(Math.sin(a)*q),l=Math.hypot(x,y)||1;W.push([x,y,1/Math.pow(l,1.12),rnd()*6.283])}
 const cs=new Float32Array(N),d=new Uint16Array(N*N*4),hf=T.DataUtils.toHalfFloat;for(let i=0;i<N;i++)cs[i]=Math.cos(i/N*2*Math.PI);const P=W.map(w=>Math.round(w[3]/6.283*N));
 const gx=new Float32Array(N*N),gy=new Float32Array(N*N),gz=new Float32Array(N*N);let mx=0,mz=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=0,b=0,y=0;for(let k=0;k<W.length;k++){const w=W[k],q=((w[0]*i+w[1]*j+P[k])%N+N)%N,c=cs[q]*w[2];a+=c*w[0];b+=c*w[1];y+=cs[(q+N*.75)%N]*w[2]}const o=j*N+i;gx[o]=a;gy[o]=b;gz[o]=y;mx=Math.max(mx,Math.abs(a),Math.abs(b));mz=Math.max(mz,Math.abs(y))}
 for(let o=0;o<N*N;o++){d[o*4]=hf(gx[o]/mx);d[o*4+1]=hf(gy[o]/mx);d[o*4+2]=hf(gz[o]/mz);d[o*4+3]=hf(1)}
 const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
/** 바다. u: healing.js의 seaU(t 시간, f 해안 그림, d·n·g). s 해 쪽, mo 달 쪽, ml 달빛. */
function sea(T,u){
 // 가까울수록 촘촘한 둥근 그물. 카메라를 따라다닌다.
 const A=128,B=96,pos=[],idx=[];for(let j=0;j<=B;j++){const r=j===0?0:2.2*Math.pow(15000/2.2,(j-1)/(B-1));for(let i=0;i<A;i++){const a=i/A*Math.PI*2;pos.push(Math.sin(a)*r,0,Math.cos(a)*r)}}
 for(let j=0;j<B;j++)for(let i=0;i<A;i++){const p=j*A+i,q=j*A+(i+1)%A;if(j)idx.push(p,p+A,q);idx.push(q,p+A,q+A)}
 const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);u.rp={value:ripples(T)};
 const H=WAVES.map(w=>f(w.amp)+'*sin('+f(w.k)+'*('+f(w.x)+'*q.x+'+f(w.z)+'*q.y)+'+f(w.w)+'*t)').join('+');
 const G=WAVES.map(w=>'e='+f(w.amp*w.k)+'*cos('+f(w.k)+'*('+f(w.x)+'*q.x+'+f(w.z)+'*q.y)+'+f(w.w)+'*t);v+=vec2('+f(w.x)+','+f(w.z)+')*e;').join('');
 const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,
  vertexShader:'uniform float t;uniform float g;varying vec3 w;varying float hy;float wave(vec2 q){return('+H+')*(1.+.6*g);}void main(){vec4 a=modelMatrix*vec4(position,1.);float r=length(a.xz-cameraPosition.xz);hy=wave(a.xz)*(1.-smoothstep(500.,1500.,r));a.y+=hy;w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
  fragmentShader:SKY+'uniform float t;uniform sampler2D f;uniform sampler2D rp;uniform vec3 mo;uniform float ml;varying vec3 w;varying float hy;'+
  'vec2 slope(vec2 q){vec2 v=vec2(0.);float e;'+G+'return v*(1.+.6*g);}'+
  'void main(){vec3 to=cameraPosition-w;float q=length(to);vec3 V=to/q;vec2 uv=w.xz/2400.+.5;float sh=(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)?texture2D(f,uv).r:0.;'+
  'vec3 a=texture2D(rp,vec2(w.x*.83+w.z*.56,w.z*.83-w.x*.56)/46.+vec2(t*.011,t*.017)).xyz;vec3 b=texture2D(rp,vec2(w.x*.34-w.z*.94,w.z*.34+w.x*.94)/19.3+vec2(-t*.021,t*.013)).xyz;vec3 c0=texture2D(rp,(w.xz+w.zx*vec2(.6,-.6))/170.+vec2(t*.004,-t*.006)).xyz;'+
  'float far=smoothstep(60.,1800.,q);vec2 sl=slope(w.xz)*(1.-.6*far)+(a.xy*.34+b.xy*.24)*(1.-.88*smoothstep(60.,1000.,q))*(1.+.5*g)+c0.xy*.26;'+
  'vec3 N=normalize(vec3(-sl.x,1.,-sl.y));float nv=max(dot(N,V),0.);float fr=.02+.98*pow(1.-nv,5.);fr=min(fr,.86);'+
  'vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=skyCol(normalize(R));'+
  'float day=(1.-n);vec3 deep=mix(vec3(.012,.125,.215),vec3(.018,.205,.285),.5+.5*c0.x);deep=mix(deep,vec3(.035,.40,.44),smoothstep(.02,.34,sh)*.75);'+
  'deep+=vec3(.02,.20,.19)*max(hy,0.)*.34*(1.-far);deep*=mix(1.,.72,d);deep=mix(deep,deep*vec3(.24,.28,.42)+vec3(.0,.012,.03),n);deep=mix(deep,vec3(dot(deep,vec3(.4)))*vec3(.85,1.,1.08),g*.55);'+
  'vec3 col=mix(deep,sky,fr);'+
  // 해와 달의 길: 반짝임은 물결마다 켜졌다 꺼진다.
  'vec3 hs=normalize(V+s);float up=smoothstep(-.03,.03,s.y);float gl=pow(max(dot(N,hs),0.),mix(420.,150.,far));vec3 sc=mix(vec3(1.,.46,.18),vec3(1.,.95,.82),smoothstep(.0,.35,s.y));col+=sc*gl*up*(1.-g)*day*2.1;'+
  'vec3 hm=normalize(V+mo);col+=vec3(.78,.83,.95)*pow(max(dot(N,hm),0.),mix(300.,120.,far))*ml*n*(1.-g)*1.1;'+
  // 물거품: 해안을 따라 밀려오고, 높은 물마루에 조금.
  'float fn=.5+.5*(a.z*.6+b.x*.5+c0.y*.4);float edge=sh+.10*sin(t*1.1+w.x*.05+w.z*.06)+(fn-.5)*.34;float fo=smoothstep(.50,.66,edge)+.45*smoothstep(.30,.36,edge)*(1.-smoothstep(.36,.46,edge));'+
  'fo+=smoothstep(.62-.5*g,1.15-.5*g,hy*.8+a.x*.5+b.y*.35)*.5*(1.-far);vec3 white=mix(vec3(.93,.96,.97),vec3(.98,.80,.70),d)*mix(1.,.30,n);col=mix(col,white,clamp(fo,0.,.9)*(1.-.7*far));'+
  'vec3 hz=skyCol(normalize(vec3(-V.x,.015,-V.z)));col=mix(col,hz,smoothstep(1500.-g*900.,11000.-g*5000.,q));gl_FragColor=vec4(col,1.);}'}));
 m.frustumCulled=false;m.userData.follow=c=>{m.position.set(c.position.x,0,c.position.z)};return m}
/** 달: 해 쪽만 밝다. 해와 달의 자리가 맞으면 초승달·반달·보름달이 저절로 된다. */
function moon(T,s){const u={s,o:{value:0}};return{u,mesh:new T.Mesh(new T.SphereGeometry(1,40,28),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,
 vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 s;uniform float o;varying vec3 p;float b(vec3 q,vec3 c,float r){return smoothstep(r,r*.55,length(q-c));}void main(){float l=smoothstep(-.03,.10,dot(p,s));float m=0.;m=max(m,b(p,normalize(vec3(.5,.4,.75)),.42));m=max(m,b(p,normalize(vec3(-.35,.5,.8)),.36));m=max(m,b(p,normalize(vec3(-.6,-.1,.75)),.45));m=max(m,b(p,normalize(vec3(.75,-.2,-.5)),.5));m=max(m,b(p,normalize(vec3(-.4,.2,-.9)),.5));vec3 c=vec3(.97,.95,.87)*(1.-.17*m);float e=.05;gl_FragColor=vec4(c,o*max(l,e));}'}))}}
// 바위와 나무의 잔결: 구운 색 위에 가까이서만 보이는 무늬와 요철을 더한다.
const NOISE='float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
function grain(m,expr,bump,near,grey){m.onBeforeCompile=s=>{s.vertexShader='varying vec3 gp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gp=position;');
 s.fragmentShader='varying vec3 gp;\n'+NOISE+'\nfloat gr(vec3 p){return '+expr+';}\n'+s.fragmentShader
  .replace('#include <color_fragment>','#include <color_fragment>\n float gz=1.-smoothstep('+f(near)+','+f(near*6)+',length(vViewPosition));float gv=gr(gp);diffuseColor.rgb*=mix(1.,.62+.76*gv,.35+.65*gz);'+(grey?'{vec3 q=diffuseColor.rgb;float lu=dot(q,vec3(.33,.4,.27));diffuseColor.rgb=mix(q,lu*vec3(1.05,1.,.93),'+f(grey)+'*smoothstep(.02,.2,(q.r-q.g)/max(q.r,.001)));}':''))
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gd=sign(dt)*(dFdx(gv)*r1+dFdy(gv)*r2);normal=normalize(abs(dt)*normal-gd*'+f(bump)+'*gz);}')};return m}
const rock=T=>grain(new T.MeshStandardMaterial({vertexColors:true,roughness:1,color:new T.Color(2.5,2.45,2.4)}),'.5*n3(p*vec3(.34,.62,.34))+.32*n3(p*vec3(1.1,1.7,1.1)+7.)+.18*n3(p*2.4+3.)',.8,110,.6);
const timber=T=>grain(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,color:new T.Color(1.9,1.85,1.8)}),'.6*n3(p*vec3(5.,5.,.7))+.4*n3(p*vec3(13.,13.,1.9)+5.)',.05,34);
/** 건물을 받치는 바위 둔덕. 윗면은 평평하고(y=0) 아래로 갈수록 울퉁불퉁 넓어진다. rx·rz 윗면 반지름, h 높이, out 퍼지는 정도, grass 풀 덮임(0~1). */
function mound(T,rx,rz,h,out,grass){const A=56,R=11,pos=[],col=[],idx=[],n=(a,k)=>Math.sin(a*3+k*1.7)*.5+Math.sin(a*7-k*2.3+1)*.3+Math.sin(a*13+k*4.1+2)*.2,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),G=[.075,.125,.028],K=[.135,.098,.066];
 for(let j=0;j<=R;j++)for(let i=0;i<A;i++){const a=i/A*Math.PI*2,k=Math.max(0,(j-3)/(R-3)),r=j<=3?j/3:1+k*out+n(a,k*3)*.12*Math.min(1,k*4),y=j<=3?0:-h*Math.pow(k,.85)+n(a+1,k*5)*h*.05*Math.min(1,k*4);pos.push(Math.sin(a)*rx*r,y,Math.cos(a)*rz*r);const t=grass*(1-Math.min(1,Math.max(0,(k-.18-n(a,2)*.16)*2.4)));col.push(...mix(K,G,t))}
 for(let j=0;j<R;j++)for(let i=0;i<A;i++){const p=j*A+i,q=j*A+(i+1)%A;idx.push(p,p+A,q,q,p+A,q+A)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,rock(T))}
const cloth=T=>new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide});
// ── 읽기 ──
const cache={};
function parse(buf){const n=new DataView(buf).getUint32(0,true),o=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),at=4+n,m={};
 for(const e of o.meshes)m[e.name]={...e,pos:new Int16Array(buf.slice(at+e.p,at+e.p+e.n*8)),col:new Uint8Array(buf,at+e.c,e.n*4),idx:e.wide?new Uint32Array(buf.slice(at+e.t,at+e.t+e.i*4)):new Uint16Array(buf.slice(at+e.t,at+e.t+e.i*2))};return m}
function geometry(T,e){const p=new Float32Array(e.n*3);for(let i=0;i<e.n;i++)for(let k=0;k<3;k++)p[i*3+k]=e.lo[k]+(e.pos[i*4+k]+32768)/65535*e.size[k];
 const c=new Float32Array(e.n*3);for(let i=0;i<e.n;i++)for(let k=0;k<3;k++){const v=e.col[i*4+k]/255;c[i*3+k]=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(new T.BufferAttribute(e.idx,1));g.computeVertexNormals();return g}
function load(T,name,base){if(!cache[name])cache[name]=fetch((base||'./')+name).then(r=>{if(!r.ok)throw new Error(name+' '+r.status);return r.arrayBuffer()}).then(b=>{const m=parse(b),o={};for(const k in m)o[k]={geo:geometry(T,m[k]),deck:m[k].deck,scale:m[k].scale,mast:m[k].mast,lamps:m[k].lamps||[]};return o}).catch(e=>{delete cache[name];throw e});return cache[name]}
const KINDS=['small','raft','mid','big'],FILE={raft:'world.bin',small:'world.bin',mid:'fleet.bin',big:'fleet.bin'};
let MT=null;const mats=T=>MT||(MT={hull:timber(T),lamp:new T.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:0})});
/** 배 한 척의 모습을 바꾼다. b: healing.js boat()가 만든 무리. 돛 색(꾸미기 '라임 돛')과 돛대 깃발은 그대로 이어진다. */
function dressBoat(T,b,kind){const u=b.userData;if(!KINDS.includes(kind))kind='small';if(u.kind===kind)return Promise.resolve(false);u.want=kind;
 return load(T,FILE[kind]).then(m=>{if(u.want!==kind||u.kind===kind)return false;const h=m[kind+'_hull'],s=m[kind+'_sail'],[hull,dk,mast,sl]=u.parts,E=mats(T);u.kind=kind;
  hull.geometry=h.geo;hull.material=E.hull;hull.rotation.set(0,0,0);hull.position.set(0,0,0);hull.scale.set(1,1,1);dk.geometry=new T.BufferGeometry();
  // 돛대는 새 모형에 들어 있다. 깃발이 달리는 자리만 돛대 꼭대기로 옮긴다(원래 돛대 길이 15, 가운데가 원점).
  mast.geometry=new T.BufferGeometry();mast.position.set(0,h.mast[1]-7.5,h.mast[0]);
  const old=sl.material.color.clone();sl.geometry=s.geo;sl.material=cloth(T);sl.material.color.copy(old);u.pale=1.55;
  if(u.lampG)b.remove(u.lampG);const g=new T.Group(),q=new T.SphereGeometry(.62,10,8);h.lamps.forEach(p=>{const o=new T.Mesh(q,E.lamp);o.position.set(p[0],p[1],p[2]);g.add(o)});u.lampG=g;g.visible=hull.visible;b.add(g);if(!u.lampIn){u.lampIn=1;u.parts.push({get visible(){return u.lampG.visible},set visible(v){u.lampG.visible=v}})}
  u.deck=h.deck[0];u.whoZ=h.deck[1];if(!u.land)u.who.position.z=u.whoZ;u.sc=h.scale;if(u.fit)u.fit(b);return true})}
// 느린 휴대폰: 한 장면 그리는 데 오래 걸리면 화면의 촘촘함을 두 번까지 낮춘다. 다시 올리지는 않는다(오락가락하지 않게).
function pace(r,ratio){let last=0,sum=0,n=0,at=0,q=ratio;const step=[1.5,1.1];const f=t=>{const d=t-last;last=t;if(at>=step.length||q<=1.1)return;if(d<700){sum+=d;n++}if(n>=70){if(sum/n>34){while(at<step.length&&step[at]>=q)at++;if(at<step.length){q=step[at++];r.setPixelRatio(q)}}sum=n=0}requestAnimationFrame(f)};setTimeout(()=>requestAnimationFrame(t=>{last=t;requestAnimationFrame(f)}),4000)}
const night=n=>{if(MT)MT.lamp.opacity=Math.max(0,n-.15)*.95};
const api={WAVES,waveAt,tilt,KINDS,DOME,SKY,sea,moon,rock,mound,load,dressBoat,pace,night,parse,swell};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoWorld3D=api;
})(typeof window!=='undefined'?window:globalThis);
