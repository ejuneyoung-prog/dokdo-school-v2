// 동도 시작·해안 통발·첫 뗏목 계산(위탁 3호 ③, 2026-12-06). 화면과 떼어 노드 시험으로 확인한다(tests/camp-shore.test.cjs).
// - 새 기록은 배 없이 동도 선착장에서 시작한다(nb=1). 이전부터 기록이 있던 사람은 nb 칸이 없어 배를 가진 그대로다.
// - 해안 통발: 내려놓으면 CAP마리까지 한 마리씩 차오른다. 다 차는 데 걸리는 시간은 trap.js 값 그대로(처음 한 번 3분, 그 뒤 60분).
//   꽉 찬 채 하루(ESCAPE_HOURS)가 지나면 ESCAPE마리가 빠져나간다(한 번만). 건지면 바로 대황이 되고 통발은 다시 내려놓인다.
// - 첫 뗏목(통나무 뗏목, 사다리 3단계): 대황 RAFT.coin이 있으면 만든다(12/06 결정: 처음에는 짧게, 레벨 조건 없음 = RAFT.lv 1). 값은 여기 한 곳만 고치면 된다.
// 저장 칸(dokdo-heal에 덧붙임): nb 배 없음(1), sT 해안 통발을 내려놓은 시각(ms, 0이면 없음), sN 해안 통발을 건진 횟수, sh 배 단계(3=통나무 뗏목).
(function(root){
'use strict';
const CAP=5,ESCAPE=2,ESCAPE_HOURS=24,RAFT={lv:1,coin:120,stage:3,name:'통나무 뗏목'};
function tidy(st){for(const k of ['sT','sN','sh'])if(!Number.isFinite(st[k])||st[k]<0)st[k]=0;st.nb=st.nb===1?1:0;return st}
const boatless=st=>st.nb===1;
// 다 차는 데 걸리는 시간(ms). 이 브라우저에서 통발을 한 번도 건진 적이 없으면 짧게.
function fillMs(st,T){const first=!(st.sN|0)&&!(st.tpN|0);return(first?T.FIRST_TRAP_MINUTES:T.TRAP_MINUTES)*60000}
// 지금 통발 안: n 마리 수, full 꽉 찼는지, escaped 빠져나간 수, next 다음 한 마리까지 남은 시간(ms, 없으면 0).
function look(st,now,T){if(!st.sT)return{set:false,n:0,full:false,escaped:0,next:0};
 const total=fillMs(st,T),step=total/CAP,el=Math.max(0,now-st.sT),got=Math.min(CAP,Math.floor(el/step)),full=got>=CAP;
 const escaped=full&&el-total>=ESCAPE_HOURS*3600000?ESCAPE:0;
 return{set:true,n:got-escaped,full,escaped,next:full?0:Math.ceil((got+1)*step-el)}}
function drop(st,now){if(st.sT)return false;st.sT=now;return true}
function roll(T,r){let c=T.CATCH[T.CATCH.length-1];for(const x of T.CATCH){r-=x.p;if(r<0){c=x;break}}return c}
// 건지기: 든 만큼 대황으로 바꾸고 바로 다시 내려놓는다. 비어 있으면 null.
function pull(st,now,T,rand){const q=look(st,now,T);if(!q.set||q.n<1)return null;const items=[];let coin=0;
 for(let i=0;i<q.n;i++){const c=roll(T,(rand||Math.random)()),k=T.COIN[c.id]||2;coin+=k;items.push({id:c.id,name:c.name,rare:!!c.rare,coin:k})}
 st.c=(st.c||0)+coin;st.t=(st.t||0)+coin;st.sN=(st.sN|0)+1;st.sT=now;return{items,coin,escaped:q.escaped}}
const canRaft=(st,L)=>boatless(st)&&L>=RAFT.lv&&(st.c||0)>=RAFT.coin;
// 뗏목 만들기: 대황을 쓰고 배가 생긴다. 남은 해안 통발은 그대로 거둔다(대황은 호출하는 쪽에서 pull로 먼저 받는다).
function build(st,L){if(!canRaft(st,L))return false;st.c-=RAFT.coin;st.nb=0;st.sh=RAFT.stage;st.sT=0;return true}
// 라임 단추 하나가 맡을 일: raft 뗏목 만들기, drop 통발 내려놓기, pull 통발 건지기, fish 낚시하기, wait 통발 차는 중.
function next(st,L,now,T,fishLeft){if(!boatless(st))return'';if(canRaft(st,L))return'raft';const q=look(st,now,T);if(!q.set)return'drop';if(q.full)return'pull';if(fishLeft>0)return'fish';return q.n>0?'pull':'wait'}
// 건진 것을 한 줄로: '가시배새우 2마리, 문어 1마리'
function tell(items){const m=new Map();items.forEach(i=>m.set(i.name,(m.get(i.name)||0)+1));return[...m].map(([n,k])=>n+' '+k+'마리').join(', ')}
const api={CAP,ESCAPE,ESCAPE_HOURS,RAFT,tidy,boatless,fillMs,look,drop,roll,pull,canRaft,build,next,tell};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoHealShore=api;
})(typeof window!=='undefined'?window:globalThis);
