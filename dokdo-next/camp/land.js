// 섬 표면 그림: 블렌더 섬에서 구운 색과 굴곡을 지금 섬 모양 위에 입힌다. 섬의 모양과 높이는 바꾸지 않는다.
// 그림을 받지 못하거나, 지금도 한 장 그리는 데 45ms를 넘기는 버거운 기기에서는 예전 모습 그대로 둔다.
const landPace=()=>new Promise(ok=>{const d=[];let a=0;const t=n=>{if(a)d.push(n-a);a=n;if(d.length<24&&!(d.length>5&&d.reduce((x,y)=>x+y)>2500))return requestAnimationFrame(t);d.sort((x,y)=>x-y);ok(d[d.length>>1])};requestAnimationFrame(t)});
window.DokdoLand=async(T,r,geo,mat,base='./land/')=>{
 if(await landPace()>45)return false;
 const WIN=[.128205,.096,.738928,.852];// 그림이 덮는 자리: 전체 격자에서 바다를 잘라 낸 칸
 const phone=matchMedia('(pointer: coarse)').matches,low=(navigator.deviceMemory||8)<=4||r.capabilities.maxTextureSize<4096;
 const cw=low?2048:4096,nw=low||phone?2048:4096,L=new T.TextureLoader(),get=f=>new Promise((ok,no)=>L.load(base+f,ok,undefined,no));
 return Promise.all([get(`land-color-${cw}.webp`),get(`land-normal-${nw}.webp`),get('rock-detail.webp')]).then(([c,n,d])=>{
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-WIN[0])/WIN[2],(uv.getY(i)-WIN[1])/WIN[3]);uv.needsUpdate=true;
  c.colorSpace=T.SRGBColorSpace;c.anisotropy=n.anisotropy=Math.min(phone||low?2:4,r.capabilities.getMaxAnisotropy());d.wrapS=d.wrapT=T.RepeatWrapping;d.anisotropy=1;
  Object.assign(mat,{map:c,normalMap:n,normalMapType:T.ObjectSpaceNormalMap,vertexColors:false,flatShading:false,roughness:.95});mat.color.setRGB(2.05,1.93,1.8);
   const ROCK=`void rockTap(vec3 b,float k,vec3 px,vec3 py,float g,float v){vec3 t;px*=k;py*=k;vec3 p=vLand*k;
 if(b.x>0.){t=textureGrad(rockD,p.zy,px.zy,py.zy).xyz-.5;lO+=b.x*g*vec3(0.,t.y,t.x);lV+=b.x*v*t.z;}
 if(b.y>0.){t=textureGrad(rockD,p.xz,px.xz,py.xz).xyz-.5;lO+=b.y*g*vec3(t.x,0.,t.y);lV+=b.y*v*t.z;}
 if(b.z>0.){t=textureGrad(rockD,p.xy,px.xy,py.xy).xyz-.5;lO+=b.z*g*vec3(t.x,t.y,0.);lV+=b.z*v*t.z;}}\n`;
  mat.onBeforeCompile=k=>{k.uniforms.rockD={value:d};
   k.vertexShader='varying vec3 vLand,vWall;\n'+k.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLand=position;vWall=normal;');
   k.fragmentShader='varying vec3 vLand,vWall;uniform sampler2D rockD;vec3 lN,lO;float lV;\n'+ROCK+k.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
 lN=normalize(texture2D(normalMap,vNormalMapUv).xyz*2.-1.);{vec3 w=normalize(vWall);lN=normalize(mix(w,lN,smoothstep(.15,.8,dot(lN,w))));}/* 가파른 벽에서 구운 굴곡이 엉뚱한 쪽을 보면 실제 벽 방향을 따른다 */{vec3 b=pow(abs(lN),vec3(4.));b/=b.x+b.y+b.z;b=max(b-.08,0.);b/=b.x+b.y+b.z;float q=length(vLand-cameraPosition),near=1.-smoothstep(40.,150.,q),mid=1.-smoothstep(250.,900.,q);
 vec3 px=dFdx(vLand),py=dFdy(vLand);lO=vec3(0.);lV=0.;/* 멀거나 거의 안 보이는 쪽의 바위 결은 읽지 않는다 */
 if(mid>0.)rockTap(b,.021,px,py,1.5*mid,1.1*mid);
 if(near>0.)rockTap(b,.13,px,py,1.3*near,.9*near);
 diffuseColor.rgb*=max(.25,1.+lV);}`)
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(lN+lO),0.)).xyz);')};
  mat.customProgramCacheKey=()=>'dokdo-land-3';mat.needsUpdate=true;return true}).catch(()=>false)};
