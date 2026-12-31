// 해와 달의 자리(2026-12-31 교수님: 일출·일몰을 볼 수 있게, 달 크기도 실제와 이어지게). 화면과 떼어 노드 시험으로 확인한다(tests/camp-heaven.test.cjs).
// 천문 계산의 간이식이다. 해 뜨고 지는 시각은 해 윗변이 수평선에 닿는 때(고도 -0.833도, 대기 굴절을 넣은 흔한 기준)로 센다.
// 각도: e 고도(라디안, 위가 +), az 방위(라디안, 북 0 → 동 → 남 → 서). 달: lit 밝은 비율(0~1), km 지구까지 거리, wax 차오르는 중인지, age 0 삭 → .5 보름 → 1.
(function(root){
'use strict';
const LAT=37.24,LON=131.87,R=Math.PI/180,DAY=864e5,OB=23.4397*R,MEAN=384400;
const days=t=>t/DAY-.5+2440588-2451545;
const ra=(l,b)=>Math.atan2(Math.sin(l)*Math.cos(OB)-Math.tan(b)*Math.sin(OB),Math.cos(l)),dec=(l,b)=>Math.asin(Math.sin(b)*Math.cos(OB)+Math.cos(b)*Math.sin(OB)*Math.sin(l));
const side=(d,lw)=>R*(280.16+360.9856235*d)-lw;
// 지평 좌표
function local(d,c,lat,lon){const p=lat*R,H=side(d,-lon*R)-c.ra;return{e:Math.asin(Math.sin(p)*Math.sin(c.dec)+Math.cos(p)*Math.cos(c.dec)*Math.cos(H)),az:(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(c.dec)*Math.cos(p))+Math.PI)%(2*Math.PI)}}
function sunC(d){const M=R*(357.5291+.98560028*d),L=M+R*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M))+R*102.9372+Math.PI;return{ra:ra(L,0),dec:dec(L,0),L}}
// 달의 황경·황위·거리: 큰 항만 더한 간이식(자리는 0.5도 안팎, 거리는 1% 안팎).
function moonC(d){const T=d/36525,Lp=218.3165+481267.8813*T,D=(297.8502+445267.1115*T)*R,M=(357.5291+35999.0503*T)*R,m=(134.9634+477198.8676*T)*R,F=(93.2721+483202.0175*T)*R;
 const l=(Lp+6.289*Math.sin(m)+1.274*Math.sin(2*D-m)+.658*Math.sin(2*D)+.214*Math.sin(2*m)-.185*Math.sin(M)-.114*Math.sin(2*F)+.059*Math.sin(2*D-2*m)+.057*Math.sin(2*D-M-m)+.053*Math.sin(2*D+m)+.046*Math.sin(2*D-M)-.041*Math.sin(M-m)-.035*Math.sin(D)-.03*Math.sin(M+m))*R;
 const b=(5.128*Math.sin(F)+.281*Math.sin(m+F)+.278*Math.sin(m-F)+.173*Math.sin(2*D-F)+.055*Math.sin(2*D-m+F)+.046*Math.sin(2*D-m-F))*R;
 const km=385001-20905*Math.cos(m)-3699*Math.cos(2*D-m)-2956*Math.cos(2*D)-570*Math.cos(2*m)+246*Math.cos(2*D-2*m)-205*Math.cos(2*D-M)-171*Math.cos(2*D+m)-152*Math.cos(2*D-M-m);
 return{ra:ra(l,b),dec:dec(l,b),l,b,km}}
const sun=(t,lat=LAT,lon=LON)=>{const d=days(+t);return local(d,sunC(d),lat,lon)};
function moon(t,lat=LAT,lon=LON){const d=days(+t),c=moonC(d),s=sunC(d),q=local(d,c,lat,lon),el=Math.acos(Math.max(-1,Math.min(1,Math.cos(c.b)*Math.cos(c.l-s.L)))),age=(((c.l-s.L)/(2*Math.PI))%1+1)%1;
 // 지구 겉에서 보므로 낮게 뜬 달은 조금 더 낮게 보인다(시차).
 return{e:q.e-Math.asin(6378/c.km)*Math.cos(q.e),az:q.az,lit:(1-Math.cos(el))/2,km:c.km,wax:age<.5,age}}
const size=km=>MEAN/km;// 평균 거리일 때 1. 가까우면 크다.
/** 달 이름: 날짜가 아니라 해와 달이 벌어진 각으로 정한다. */
function phase(age){const a=((age%1)+1)%1,n=[[.034,'삭'],[.216,'초승달'],[.284,'상현달'],[.466,'차오르는 달'],[.534,'보름달'],[.716,'기우는 달'],[.784,'하현달'],[.966,'그믐달'],[1.01,'삭']];return n.find(x=>a<x[0])[1]}
// 한국 시각으로 그날 0시
const dawn0=t=>Math.floor((+t+9*36e5)/DAY)*DAY-9*36e5;
/** 그날(한국 시각) 고도가 h0(도)를 지나는 때. up: 떠오를 때. 없으면 0. */
function cross(body,t,up,h0){const a=dawn0(t),g=x=>body(x).e/R-h0;let p=g(a);for(let i=1;i<=288;i++){const x=a+i*3e5,q=g(x);if(up?p<0&&q>=0:p>=0&&q<0){let lo=x-3e5,hi=x;for(let k=0;k<14;k++){const m=(lo+hi)/2;if((g(m)>=0)===up)hi=m;else lo=m}return Math.round((lo+hi)/2)}p=q}return 0}
const sunrise=t=>cross(sun,t,true,-.833),sunset=t=>cross(sun,t,false,-.833);
const moonrise=t=>cross(moon,t,true,-.833+.26),moonset=t=>cross(moon,t,false,-.833+.26);
/** 하늘 방향(3D 장면: 북 -z, 동 +x) */
const dir=q=>[Math.sin(q.az)*Math.cos(q.e),Math.sin(q.e),-Math.cos(q.az)*Math.cos(q.e)];
const api={LAT,LON,MEAN,sun,moon,size,phase,sunrise,sunset,moonrise,moonset,dir,dawn0};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoHeaven=api;
})(typeof window!=='undefined'?window:globalThis);
