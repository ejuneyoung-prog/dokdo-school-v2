// 날씨 탭과 일출·일몰 보기(2026-12-31 교수님: "일출도 보고 일몰도 볼 수 있게", "실시간 날씨 탭 만들어서 더보기로 확인하게", "달 사이즈 연동").
// - 왼쪽 위 작은 탭에 지금 날씨와 기온. 누르면 판이 열려 바람·파도와 일출·일몰 단추가 보이고, '더보기'를 누르면 나머지가 펼쳐진다.
// - 날씨와 파도는 Open-Meteo의 예보값이다. 관측값이 아니므로 그렇게 적는다. 자세한 값은 판을 열 때만 받고 30분 동안 다시 받지 않는다.
// - 해·달의 시각과 모양은 heaven.js가 이 기기에서 계산한다. 인터넷이 끊겨도 나온다.
// 위치는 독도로 정해져 있다. 이용자의 위치나 이름은 보내지 않는다.
(function(){
'use strict';
const H=window.DokdoHeal,V=window.DokdoHeaven,$=q=>document.querySelector(q);if(!H||!V||!H.sky)return;
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(c,x)=>{const b=mk('button',c,x);b.type='button';return b};
const HM=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'numeric',minute:'2-digit'}),HR=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'numeric'});
const hm=t=>t?HM.format(new Date(t)):'오늘은 없음',num=(v,n)=>Number.isFinite(v)?(+v.toFixed(n==null?0:n)).toLocaleString('ko-KR'):null;
const SKYS=c=>c===0?['맑음','☀️']:c===1?['대체로 맑음','🌤️']:c===2?['구름 조금','⛅']:c===3?['흐림','☁️']:c===45||c===48?['안개','🌫️']:c>=95?['뇌우','⛈️']:(c>=71&&c<=77)||c===85||c===86?['눈','🌨️']:c>=80&&c<=82?['소나기','🌦️']:c>=51&&c<=67?['비','🌧️']:['날씨','🌊'];
const WAY=['북','북동','동','남동','남','남서','서','북서'],way=d=>Number.isFinite(d)?WAY[Math.round(d/45)%8]:'';
const MOON=a=>['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][Math.round(a*8)%8];
// 바람과 파도를 배 타는 사람 말로
const windSay=v=>v<3.4?'잔잔해요':v<8?'돛이 부풀어요':v<13.9?'바람이 세요':'배가 못 나가요',waveSay=h=>h<.5?'잔잔해요':h<1.5?'조금 출렁여요':h<2.5?'높아요':'아주 높아요';
// ── 받기 ──
const KEY='dokdo-heal-weather-more',TTL=18e5,Q='latitude=37.241&longitude=131.864&timeformat=unixtime&timezone=Asia%2FSeoul&forecast_days=2';
const URLS={air:'https://api.open-meteo.com/v1/forecast?'+Q+'&wind_speed_unit=ms&current=temperature_2m,apparent_temperature,relative_humidity_2m,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,weather_code,wind_speed_10m,precipitation_probability',
 sea:'https://marine-api.open-meteo.com/v1/marine?'+Q+'&hourly=wave_height,wave_direction,wave_period'};
let data={at:0,air:null,sea:null},busy=false;
try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&Date.now()-v.at<TTL)data=v}catch(e){}
const get=u=>fetch(u,{credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():null).catch(()=>null);
async function pull(){if(busy||Date.now()-data.at<TTL)return;busy=true;const[a,s]=await Promise.all([get(URLS.air),get(URLS.sea)]);busy=false;
 if(a||s){data={at:Date.now(),air:a&&a.current?{c:a.current,h:a.hourly||null}:null,sea:s&&s.hourly&&Array.isArray(s.hourly.time)?s.hourly:null};try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}else data.fail=true;paint()}
// 지금 시각이 들어 있는 칸
const slot=h=>{if(!h||!Array.isArray(h.time))return-1;const n=Date.now()/1000;let i=-1;h.time.forEach((t,k)=>{if(t<=n)i=k});return i};
// ── 화면 ──
const tab=btn('',''),card=mk('section','card');tab.id='wx';tab.setAttribute('aria-expanded','false');tab.setAttribute('aria-controls','wx-card');card.id='wx-card';card.hidden=true;card.setAttribute('aria-label','독도 날씨');
const head=mk('div','wx-head'),title=mk('h2','','지금 독도'),shut=btn('','닫기'),list=mk('div','wx-now'),suns=mk('div','wx-sun'),rise=btn('',''),set=btn('',''),moreB=btn('wx-more','더보기'),more=mk('div','wx-full'),src=mk('p','wx-src');
moreB.setAttribute('aria-expanded','false');moreB.setAttribute('aria-controls','wx-full');more.id='wx-full';more.hidden=true;rise.id='sun-rise';set.id='sun-set';
head.append(title,shut);suns.append(rise,set);const link=mk('a','','Open-Meteo');link.href='https://open-meteo.com/';link.target='_blank';link.rel='noopener noreferrer';
src.append('날씨와 파도: ',link,' 예보값(관측값이 아니에요). 해와 달: 이 기기에서 계산한 값.');more.append(mk('div','wx-rows'),mk('div','wx-hours'),mk('div','wx-moon'),src);
card.append(head,list,suns,moreB,more);document.body.append(tab,card);
const cell=(ic,k,v,s)=>{const d=mk('div','wx-cell');const i=mk('i','',ic);i.setAttribute('aria-hidden','true');d.append(i,mk('span','',k),mk('b','',v));if(s)d.append(mk('small','',s));return d};
function paint(){const w=H.sky.now(),A=data.air&&data.air.c||{},code=Number.isInteger(w.code)?w.code:A.weather_code,temp=Number.isFinite(w.temp)?w.temp:A.temperature_2m,S=SKYS(code),known=Number.isInteger(code);
 const x=known?S[1]+' '+S[0]+(Number.isFinite(temp)?' '+num(temp)+'℃':''):'🌊 독도 날씨';if(tab.dataset.t!==x){tab.dataset.t=x;tab.textContent='';const i=mk('i','',x.slice(0,x.indexOf(' ')));i.setAttribute('aria-hidden','true');const ar=mk('u','','▾');ar.setAttribute('aria-hidden','true');tab.append(i,mk('span','wx-name',known?S[0]:'독도 날씨'));if(known&&Number.isFinite(temp))tab.append(mk('span','',num(temp)+'℃'));tab.append(ar);tab.setAttribute('aria-label',(known?'독도 날씨 '+x.slice(x.indexOf(' ')+1):'독도 날씨')+', 눌러서 보기')}
 if(card.hidden)return;const now=Date.now(),R=V.sunrise(now),T=V.sunset(now);
 list.textContent='';const k=slot(data.sea),hgt=k>=0?data.sea.wave_height&&data.sea.wave_height[k]:null;
 list.append(cell(S[1],'하늘',known?S[0]:busy?'받는 중':'받지 못했어요',Number.isFinite(temp)?num(temp,1)+'℃':''),
  cell('💨','바람',Number.isFinite(A.wind_speed_10m)?num(A.wind_speed_10m,1)+' m/s':busy?'받는 중':'받지 못했어요',Number.isFinite(A.wind_speed_10m)?way(A.wind_direction_10m)+'풍 · '+windSay(A.wind_speed_10m):''),
  cell('🌊','파도',Number.isFinite(hgt)?num(hgt,1)+' m':busy?'받는 중':'받지 못했어요',Number.isFinite(hgt)?waveSay(hgt):''));
 const sb=(b,ic,nm,t)=>{b.textContent='';const i=mk('i','',ic);i.setAttribute('aria-hidden','true');b.append(i,mk('b','',nm),mk('small','','오늘 '+hm(t)))};sb(rise,'🌅','일출 보기',R);sb(set,'🌇','일몰 보기',T);
 if(more.hidden)return;const rows=more.children[0],hours=more.children[1],mo=more.children[2];rows.textContent='';
 const row=(a,b)=>{if(b==null)return;const p=mk('p');p.append(mk('span','',a),mk('b','',b));rows.append(p)};
 row('체감 기온',Number.isFinite(A.apparent_temperature)?num(A.apparent_temperature,1)+'℃':null);row('습도',Number.isFinite(A.relative_humidity_2m)?num(A.relative_humidity_2m)+'%':null);row('구름',Number.isFinite(A.cloud_cover)?num(A.cloud_cover)+'%':null);row('돌풍',Number.isFinite(A.wind_gusts_10m)?num(A.wind_gusts_10m,1)+' m/s':null);
 if(k>=0){const p=data.sea.wave_period&&data.sea.wave_period[k],d=data.sea.wave_direction&&data.sea.wave_direction[k];row('파도 간격',Number.isFinite(p)?num(p,1)+'초':null);row('파도가 오는 쪽',Number.isFinite(d)?way(d)+'쪽':null)}
 hours.textContent='';const h=data.air&&data.air.h,i0=slot(h);hours.hidden=i0<0;if(i0>=0){hours.setAttribute('tabindex','0');hours.setAttribute('role','group');hours.setAttribute('aria-label','앞으로 12시간');for(let i=i0+1;i<Math.min(i0+13,h.time.length);i++){const d=mk('div'),s=SKYS(h.weather_code&&h.weather_code[i]);d.append(mk('span','',HR.format(new Date(h.time[i]*1000))));const e=mk('i','',s[1]);e.setAttribute('role','img');e.setAttribute('aria-label',s[0]);d.append(e,mk('b','',Number.isFinite(h.temperature_2m&&h.temperature_2m[i])?num(h.temperature_2m[i])+'°':'-'));const r=h.precipitation_probability&&h.precipitation_probability[i];d.append(mk('small','',Number.isFinite(r)?'비 '+r+'%':''));hours.append(d)}}
 const m=V.moon(now),d=(V.size(m.km)-1)*100;mo.textContent='';const ic=mk('i','',MOON(m.age));ic.setAttribute('aria-hidden','true');const tx=mk('div');tx.append(mk('b','','오늘 달 · '+V.phase(m.age)),mk('span','','밝은 부분 '+Math.round(m.lit*100)+'% · 지구에서 '+num(Math.round(m.km/1000)*1000)+'km'),mk('span','',Math.abs(d)<1?'평소와 비슷한 크기로 보여요':'평소보다 '+num(Math.abs(d),0)+'% '+(d>0?'크게':'작게')+' 보여요'),mk('span','','달 뜸 '+hm(V.moonrise(now))+' · 달 짐 '+hm(V.moonset(now))));mo.append(ic,tx)}
function open(v){card.hidden=!v;tab.setAttribute('aria-expanded',v);document.body.classList.toggle('wx-open',v);if(v){pull();paint()}}
tab.onclick=()=>open(card.hidden);shut.onclick=()=>{open(false);tab.focus()};
moreB.onclick=()=>{more.hidden=!more.hidden;moreB.setAttribute('aria-expanded',!more.hidden);moreB.textContent=more.hidden?'더보기':'접기';paint()};
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(H.sky.showing())stop();else if(!card.hidden){open(false);tab.focus()}});
// ── 일출·일몰 보기 ──
const bar=mk('div','');bar.id='sun-bar';bar.hidden=true;const bt=mk('p','','');bt.setAttribute('role','status');const again=btn('','다시 보기'),end=btn('lime','그만 보기');bar.append(bt,again,end);document.body.append(bar);let kind='',timer=0;
function start(k){kind=k;const w=H.sky.now(),t=k==='rise'?V.sunrise(Date.now()):V.sunset(Date.now());if(!t)return;open(false);H.startAudio&&H.startAudio();H.sky.show(k,t);document.body.classList.add('skyshow');bar.hidden=false;
 bt.textContent=(k==='rise'?'오늘 독도의 일출 ':'오늘 독도의 일몰 ')+hm(t)+(w.grey?' · 맑은 날의 모습으로 보여 드려요':'');again.hidden=true;end.focus({preventScroll:true});clearInterval(timer);timer=setInterval(()=>{if(!H.sky.showing()){clearInterval(timer);return}if(H.sky.showing()>=1)again.hidden=false},500)}
function stop(){clearInterval(timer);H.sky.show('');document.body.classList.remove('skyshow');bar.hidden=true;tab.focus({preventScroll:true})}
rise.onclick=()=>start('rise');set.onclick=()=>start('set');again.onclick=()=>start(kind);end.onclick=stop;
paint();setInterval(paint,20000);setTimeout(paint,1500);setTimeout(paint,5000);
window.DokdoSkyUI={open,start,stop,paint,data:()=>data};
})();
