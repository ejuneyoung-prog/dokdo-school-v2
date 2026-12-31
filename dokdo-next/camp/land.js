// 섬 표면 그림: 블렌더 섬에서 구운 색과 굴곡을 지금 섬 모양 위에 입힌다. 섬의 모양과 높이는 바꾸지 않는다.
// 그림을 받지 못하면 예전 모습 그대로 둔다.
window.DokdoLand=(T,r,geo,mat,base='./land/')=>{
 const WIN=[.128205,.096,.738928,.852];// 그림이 덮는 자리: 전체 격자에서 바다를 잘라 낸 칸
 const phone=matchMedia('(pointer: coarse)').matches,low=(navigator.deviceMemory||8)<=4||r.capabilities.maxTextureSize<4096;
 const cw=low?2048:4096,nw=low||phone?2048:4096,L=new T.TextureLoader(),get=f=>new Promise((ok,no)=>L.load(base+f,ok,undefined,no));
 return Promise.all([get(`land-color-${cw}.webp`),get(`land-normal-${nw}.webp`),get('rock-detail.webp')]).then(([c,n,d])=>{
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-WIN[0])/WIN[2],(uv.getY(i)-WIN[1])/WIN[3]);uv.needsUpdate=true;
  c.colorSpace=T.SRGBColorSpace;c.anisotropy=n.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());d.wrapS=d.wrapT=T.RepeatWrapping;d.anisotropy=4;
  Object.assign(mat,{map:c,normalMap:n,normalMapType:T.ObjectSpaceNormalMap,vertexColors:false,flatShading:false,roughness:.95});mat.color.setRGB(2.05,1.93,1.8);
  mat.onBeforeCompile=k=>{k.uniforms.rockD={value:d};
   k.vertexShader='varying vec3 vLand,vWall;\n'+k.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLand=position;vWall=normal;');
   k.fragmentShader='varying vec3 vLand,vWall;uniform sampler2D rockD;vec3 lN,lO;float lV;\n'+k.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
 lN=normalize(texture2D(normalMap,vNormalMapUv).xyz*2.-1.);{vec3 w=normalize(vWall);lN=normalize(mix(w,lN,smoothstep(.15,.8,dot(lN,w))));}/* 가파른 벽에서 구운 굴곡이 엉뚱한 쪽을 보면 실제 벽 방향을 따른다 */{vec3 b=pow(abs(lN),vec3(4.));b/=b.x+b.y+b.z;float q=length(vLand-cameraPosition),near=1.-smoothstep(40.,150.,q),mid=1.-smoothstep(250.,900.,q);
 vec3 x=texture2D(rockD,vLand.zy*.021).xyz-.5,y=texture2D(rockD,vLand.xz*.021).xyz-.5,z=texture2D(rockD,vLand.xy*.021).xyz-.5;
 lO=(b.x*vec3(0.,x.y,x.x)+b.y*vec3(y.x,0.,y.y)+b.z*vec3(z.x,z.y,0.))*1.5*mid;lV=(b.x*x.z+b.y*y.z+b.z*z.z)*1.1*mid;
 x=texture2D(rockD,vLand.zy*.13).xyz-.5;y=texture2D(rockD,vLand.xz*.13).xyz-.5;z=texture2D(rockD,vLand.xy*.13).xyz-.5;
 lO+=(b.x*vec3(0.,x.y,x.x)+b.y*vec3(y.x,0.,y.y)+b.z*vec3(z.x,z.y,0.))*1.3*near;lV+=(b.x*x.z+b.y*y.z+b.z*z.z)*.9*near;
 diffuseColor.rgb*=max(.25,1.+lV);}`)
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(lN+lO),0.)).xyz);')};
  mat.customProgramCacheKey=()=>'dokdo-land-2';mat.needsUpdate=true;return true}).catch(()=>false)};
