/* One private dashboard. Rendering never writes or claims existing device records; record-sync.js does the saving. */
(function(root){'use strict';root.DokdoRecordsUI={mount};
function mount(root){const d=root.document,$=id=>d.getElementById(id),R=root.DokdoRecords;if(!$('my-records')||!R)return null;
 const en=()=>d.documentElement.lang==='en',tr=(ko,us)=>en()?us:ko,plural=(n,word)=>n+' '+word+(n===1?'':'s');const enabled=root.DOKDO_AUTH_CONFIG?.privateRecordsEnabled===true;let account=null,cloudState=null,running=null;
 const paint=()=>{try{const local=R.capture(root.localStorage),s=R.summary(local.snapshot);$('record-name').textContent=tr('이 기기의 독도 기록','Dokdo records on this device');$('record-learning').textContent=tr('배운 문제 '+s.questions+'개 · 정답 '+s.correct+'회',plural(s.questions,'question')+' explored · '+plural(s.correct,'correct answer'));$('record-learning-detail').textContent=tr('학습 '+s.learningXP+' XP · '+s.streak+'일 연속',s.learningXP+' learning XP · '+s.streak+'-day streak');$('record-game').textContent=tr('달리기 최고 '+s.rounds+'라운드','Best run · round '+s.rounds);$('record-game-detail').textContent=tr('바다 청소 '+s.blocks+'점 · 달리기 '+s.runner+'점','Cleanup '+plural(s.blocks,'point')+' · Run '+plural(s.runner,'point'));$('record-island').textContent=s.complete?tr('완성의 별이 빛나요','Your final star is shining'):tr('섬 '+s.island+'단계 · 강치 '+s.seals+'/10마리','Island stage '+s.island+' · Gangchi '+s.seals+'/10');$('record-next').textContent=s.nextGift?tr('다음 선물: '+s.nextGift,'Next gift: '+root.DokdoLanguage.translate(s.nextGift)):tr('모든 선물 완성 · 최고 기록에 도전해요','All gifts unlocked · Beat your best');
 root.DokdoGameArt?.animateIsland($('record-island-canvas'),()=>local.snapshot.game||root.DokdoGames.fresh());
 $('record-local-error').hidden=true;
 }catch(e){$('record-local-error').hidden=false;$('record-local-error').textContent=tr('기기 기록을 읽지 못했어요. 원본을 지우지 말고 기록 복구를 확인해 주세요.','Device records could not be read. Keep the originals and check record recovery.');}
 if(!enabled)return;const s=cloudState||{status:'signed-out'},U=root.DokdoRecordSyncUI;
 $('record-hint').textContent=tr('이 기기에 있는 기록이에요. 로그인하면 내 계정과 이어져요.','These records are on this device. Sign in to connect them to your account.');
 $('account-scope').textContent=tr('배움과 어드벤처 섬 기록이 계정에 저장돼요. 타이쿤, 강치, 낚시 같은 다른 놀이의 기록은 이 기기에만 남아요.','Learning and island records are saved to your account. Records from other games such as Tycoon, Gangchi and Fishing stay on this device.');
 $('record-cloud').hidden=!account;$('record-cloud-status').textContent=U.say(U.WORDS[s.status]||U.WORDS.error);$('record-cloud-status').dataset.error=String(['error','conflict','unsupported'].includes(s.status));
 const date=new Date(s.updatedAt||NaN);$('record-saved-at').textContent=Number.isFinite(date.getTime())?tr('마지막 저장: ','Last saved: ')+date.toLocaleString(en()?'en-US':'ko-KR'):'';
 };
 $('record-refresh').onclick=()=>running?.go();
 d.addEventListener('dokdo:language',paint);root.addEventListener('storage',event=>{if([root.DokdoAppModel.KEY,root.DokdoGames.KEY].includes(event.key))paint();});
 const stop=()=>{running?.stop();running=null;cloudState=null;};
 // 로그인 직후에는 스쿨이나 어드벤처로 넘어가므로 잠시 기다렸다가 시작합니다.
 paint();return{connect(user,client){stop();account=user||null;if(enabled&&user)running=root.DokdoRecordSyncUI.start({client,delay:1500,onDevice:paint,onState:s=>{cloudState=s;paint();}});paint();},
  invalidate(){account=null;stop();paint();},release:id=>running?running.release(id):false};
}
})(globalThis);
