// 독도 월드 중계 서버의 규칙. 화면과 서버에서 떼어 시험한다(room-server/test/rules.test.mjs).
// 받는 것은 배의 자리와 모양, 정해진 인사의 번호뿐이다. 이름과 자유 문장은 받지 않는다.
export const AUTO_CAP=24,   // 저절로 배정되는 바다 하나의 정원
 LINK_CAP=40,               // 친구가 보낸 주소로 들어올 때의 정원(한 반이 함께 들어올 수 있게)
 ALL_CAP=400,               // 서버 전체 정원
 MAX_BYTES=200,             // 한 번에 받는 글자 수
 MIN_GAP=180,               // 이보다 잦은 소식은 버린다(ms)
 STALE=75000,               // 이만큼 소식이 없으면 끊는다(ms)
 PHRASES=5;                 // 정해진 인사의 수(camp/room.js SAY와 같아야 한다)
const VIEWS=['','camp','stay','dock'],ABC='abcdefghjkmnpqrstuvwxyz23456789';
const CODE=/^[a-hjkmnp-z2-9]{5}$/;
export const goodCode=x=>typeof x==='string'&&CODE.test(x);
export const newCode=(n=5,rand=k=>crypto.getRandomValues(new Uint8Array(k)))=>[...rand(n)].map(b=>ABC[b%ABC.length]).join('');
const num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):null;

/** 받은 글을 정해진 모양으로만 다시 만든다. 모르는 칸은 버리고, 자리가 없으면 null. */
export function tidy(text){
 if(typeof text!=='string'||text.length>MAX_BYTES)return null;
 let q;try{q=JSON.parse(text)}catch{return null}
 if(!q||typeof q!=='object'||Array.isArray(q))return null;
 const x=num(q.x,-3000,3000),z=num(q.z,-3000,3000);
 if(x===null||z===null)return null;
 return{x:Math.round(x*10)/10,z:Math.round(z*10)/10,r:Math.round((num(q.r,-1000,1000)??0)*100)/100,h:Math.round((num(q.h,0,1)??.5)*1000)/1000,
  k:Number.isInteger(q.k)?q.k&127:0,...(Number.isInteger(q.b)&&q.b>0&&q.b<4?{b:q.b}:{}),v:VIEWS.includes(q.v)?q.v:'',s:Number.isInteger(q.s)&&q.s>0&&q.s<=PHRASES?q.s:0};
}

/** 들어갈 바다를 고른다. 친구 주소가 먼저이고, 아니면 자리가 남은 가장 북적이는 바다. */
export function pickRoom(counts,wanted){
 let all=0;for(const n of counts.values())all+=n;
 if(all>=ALL_CAP)return null;
 if(goodCode(wanted)&&(counts.get(wanted)||0)<LINK_CAP)return wanted;
 let best=null,most=0;
 for(const[c,n]of counts)if(n<AUTO_CAP&&n>most){best=c;most=n}
 return best||newCode();
}

const HOME='https://dokdo-school-v2.vercel.app',PREVIEW=/^https:\/\/dokdo-school-v2-[a-z0-9-]+-dokdo-korea\.vercel\.app$/,LOCAL=/^http:\/\/(127\.0\.0\.1|localhost):\d+$/;
export const goodOrigin=(o,local)=>o===HOME||PREVIEW.test(o||'')||(!!local&&LOCAL.test(o||''));
