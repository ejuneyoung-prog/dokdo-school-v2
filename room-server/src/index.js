// 독도 월드 중계 서버(Cloudflare Workers + Durable Object).
// 배의 자리를 같은 바다 사람들에게 전해 주기만 한다. 저장소에 쓰지 않고, 이름·IP·기록을 남기지 않는다.
import{DurableObject}from'cloudflare:workers';
import{tidy,pickRoom,goodOrigin,newCode,MIN_GAP,STALE}from'./rules.js';

export class Sea extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.last=new Map();ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}
 all(){return this.ctx.getWebSockets().map(ws=>[ws,ws.deserializeAttachment()]).filter(([,a])=>a&&!a.gone)}
 async fetch(req){
  const url=new URL(req.url);
  if(url.pathname==='/count')return Response.json({n:this.all().length});
  const counts=new Map();for(const[,a]of this.all())counts.set(a.room,(counts.get(a.room)||0)+1);
  const room=pickRoom(counts,url.searchParams.get('with'));
  if(!room)return new Response('full',{status:503});
  const[client,server]=Object.values(new WebSocketPair()),id=newCode(10);
  const peers=this.all().filter(([,a])=>a.room===room&&a.p).map(([,a])=>({id:a.id,p:a.p}));
  this.ctx.acceptWebSocket(server,[room]);
  server.serializeAttachment({id,room,at:Date.now(),p:null});
  server.send(JSON.stringify({t:'hi',id,room,peers}));
  if(!(await this.ctx.storage.getAlarm()))await this.ctx.storage.setAlarm(Date.now()+60000);
  return new Response(null,{status:101,webSocket:client});
 }
 tell(room,except,message){const text=JSON.stringify(message);
  for(const ws of this.ctx.getWebSockets(room))if(ws!==except&&!ws.deserializeAttachment()?.gone)try{ws.send(text)}catch{}}
 webSocketMessage(ws,text){
  const a=ws.deserializeAttachment();if(!a||a.gone)return;
  const now=Date.now();if(now-(this.last.get(a.id)||0)<MIN_GAP)return;this.last.set(a.id,now);
  const p=tidy(text);if(!p)return;
  ws.serializeAttachment({...a,at:now,p});this.tell(a.room,ws,{t:'p',id:a.id,p});
 }
 bye(ws,code){const a=ws.deserializeAttachment();if(!a||a.gone)return;
  ws.serializeAttachment({...a,gone:true});this.last.delete(a.id);this.tell(a.room,ws,{t:'bye',id:a.id});
  try{ws.close(code||1000)}catch{}}
 webSocketClose(ws){this.bye(ws)}
 webSocketError(ws){this.bye(ws)}
 // 창을 닫지 못하고 사라진 배를 치운다. 아무도 없으면 알람도 끝난다.
 async alarm(){const now=Date.now();
  for(const[ws,a]of this.all()){const beat=this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime()||0;if(now-Math.max(beat,a.at)>STALE)this.bye(ws,4000)}
  if(this.all().length)await this.ctx.storage.setAlarm(now+60000)}
}

export default{
 async fetch(req,env){
  const url=new URL(req.url),sea=env.SEA.get(env.SEA.idFromName('dokdo'));
  if(url.pathname==='/count'&&req.method==='GET'){const r=await sea.fetch(req);return new Response(r.body,{headers:{'content-type':'application/json','access-control-allow-origin':'*','cache-control':'public, max-age=20'}})}
  if(url.pathname==='/ws'){
   if(req.headers.get('Upgrade')!=='websocket')return new Response('websocket only',{status:426});
   if(!goodOrigin(req.headers.get('Origin'),env.ALLOW_LOCAL==='1'))return new Response('not here',{status:403});
   return sea.fetch(req)}
  return new Response('독도 월드 중계 서버입니다.',{status:url.pathname==='/'?200:404,headers:{'content-type':'text/plain; charset=utf-8'}});
 }
};
