import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,SKILLS,OPEN_SKILLS,BANDS,BANK_VERSION} from '../journey/content/placement-bank.mjs';
import {BY_ID,currentItem,choiceOrder,placementSummary,objectiveStates,independent,recommendations} from '../journey/core/placement.mjs';
import {evaluateItem,normalizeJapanese} from '../journey/core/evaluate.mjs';
import {createProfile,prepareSession,submitPlacement,setSessionStatus,markPlacementSupport,cancelSession,setPreferences,exportProfile,parseProfile,previewImport,acceptImport} from '../journey/profile/profile.mjs';
import {createLocalAudio} from '../journey/ui/audio.mjs';
const seed='12345678-2222-4222-8222-123456789abc',seed2='12345678-2222-4222-8222-123456789abd';
const now='2026-12-31T12:00:00.000Z';
const fresh=()=>createProfile({now});
function response(i,correct=true){
 if(i.type==='open')return {outcome:'selfReported',rubricCount:2};
 if(i.type==='choice')return {response:correct?i.correct:(i.correct+1)%i.options.length};
 return {response:correct?i.accepted[0]:'全然別の回答'};
}
function run(p,variant,behavior,{id=seed,includeOpen=false,startBand='N3'}={}){
 p=prepareSession(p,variant,{id,includeOpen,startBand,now});
 let count=0;
 while(p.activeSession){
  const i=currentItem(p.activeSession);assert.ok(i);const choice=behavior(i,p.activeSession);
  if(i.audioText&&!['unavailable','unknown','skipped'].includes(choice.outcome))p=markPlacementSupport(p,i.id,'heard',now);
  if(choice.help)p=markPlacementSupport(p,i.id,'help',now);
  const r=submitPlacement(p,i.id,choice,now);assert.equal(r.ok,true,i.id);
  p=r.profile;assert.ok(++count<=150,'Budget limit');
 }
 assert.equal(p.placements.at(-1).status,'completed');return p;
}
test('152 original versioned items: six independent families per core band, one open family per production band',()=>{
 assert.equal(ITEMS.length,152);
 for(const key of ['id','familyId','objectiveId'])assert.equal(new Set(ITEMS.map(i=>i[key])).size,152);
 for(const skill of [...SKILLS,...OPEN_SKILLS])for(const band of BANDS){
  const pool=ITEMS.filter(i=>i.skill===skill&&i.band===band);
  assert.equal(pool.length,SKILLS.includes(skill)?6:1);
  for(const i of pool){
   assert.equal(i.source.version,BANK_VERSION);assert.equal(i.source.origin,'original-journey-editorial');
   assert.ok(i.prompt.de&&i.prompt.en&&i.direction);
   if(i.type==='choice'){assert.equal(i.options.length,4);assert.ok(i.options[i.correct]);for(const l of ['de','en'])assert.equal(new Set(i.options.map(x=>x[l])).size,4,i.id);}
   if(i.type==='typed')assert.ok(i.accepted.length&&i.model);
   if(skill==='listening')assert.ok(i.audioText&&!i.stimulus);
   if(i.type==='open')assert.equal(i.rubric.length,3);
  }
 }
 const targetWords=ITEMS.filter(i=>i.skill==='vocabularyReception').map(i=>i.stimulus);
 for(const i of ITEMS.filter(i=>i.skill==='vocabularyProduction'))assert.ok(!i.accepted.some(x=>targetWords.includes(x)),i.id);
});
test('strong quick and detailed reach higher bands with no fabricated N1 or mastery; shuffled options',()=>{
 for(const variant of ['quick','detailed']){
  const p=run(fresh(),variant,i=>response(i),{includeOpen:true});
  const all=p.placements[0].records,core=all.filter(r=>SKILLS.includes(BY_ID[r.itemId].skill));
  assert.ok(core.length>=(variant==='quick'?30:84)&&core.length<=(variant==='quick'?36:108));
  const summary=placementSummary(p.placements);
  for(const s of summary.filter(x=>SKILLS.includes(x.skill)))assert.equal(s.supported,'N2',s.skill);
  assert.equal(summary.find(s=>s.skill==='writing').selfReports,1);assert.equal(summary.find(s=>s.skill==='writing').independent,0);
  assert.ok(Object.values(objectiveStates(p.placements)).every(v=>['Unknown','Learning','Familiar'].includes(v)));
  assert.equal(p.reviewRecords.length,0);assert.equal(p.evidence.length,all.length);
  assert.deepEqual(parseProfile(exportProfile(p)).profile,p);
 }
 const session=prepareSession(fresh(),'quick',{id:seed,now}).activeSession;
 const correctPositions=ITEMS.filter(x=>x.type==='choice').map(i=>choiceOrder(session,i).indexOf(i.correct));
 assert.ok(new Set(correctPositions).size>=3);
});
test('weak and heterogeneous learners are independently routed, all N5 to N2 bands accessible',()=>{
 const weak=run(fresh(),'detailed',i=>response(i,false));
 const ws=placementSummary(weak.placements);
 for(const s of ws.filter(x=>SKILLS.includes(x.skill))){assert.equal(s.supported,null);assert.equal(s.gap,'N5');}
 const hetero=run(fresh(),'detailed',i=>response(i,i.skill==='reading'||i.skill==='kanji'||i.skill==='listening'||BANDS.indexOf(i.band)<=1));
 const hs=placementSummary(hetero.placements);
 assert.equal(hs.find(x=>x.skill==='reading').supported,'N2');assert.equal(hs.find(x=>x.skill==='vocabularyProduction').supported,'N4');
 assert.ok(recommendations(hs).some(r=>r.reason==='gap'));
 const seen=new Set(weak.placements[0].records.concat(hetero.placements[0].records).map(r=>BY_ID[r.itemId].band));
 assert.deepEqual([...seen].sort(),[...BANDS].sort());
});
test('guesses, assistance, skips, unavailable audio do not become independent negative or positive evidence',()=>{
 const p=run(fresh(),'quick',i=>i.audioText?{outcome:'unavailable'}:i.skill==='reading'?{outcome:'unknown'}:i.skill==='grammar'?{outcome:'skipped'}:i.skill==='kanji'?{...response(i),help:true}:{...response(i),guessed:true});
 const summary=placementSummary(p.placements);
 assert.ok(summary.every(s=>s.supported===null&&s.gap===null&&s.independent===0));
 assert.ok(summary.find(s=>s.skill==='listening').unavailable>=5);
 assert.ok(summary.find(s=>s.skill==='reading').skipped>=5);
});
test('deterministic continuation, locale switch, audio support persisted, no premature feedback/raw responses',()=>{
 let p=prepareSession(fresh(),'quick',{id:seed,now});
 let item=currentItem(p.activeSession);
 const first=item.id;
 assert.equal(submitPlacement(p,item.id,{outcome:'matched'},now).ok,false);
 assert.equal(submitPlacement(p,'wrong-id',{response:0},now).ok,false);
 p=submitPlacement(p,item.id,response(item),now).profile;
 const next=currentItem(p.activeSession).id;
 p=setPreferences(p,{uiLanguage:'en',answerLanguage:'en'},now);assert.equal(currentItem(p.activeSession).id,next);
 p=setSessionStatus(p,'paused',now);assert.equal(currentItem(p.activeSession),null);
 p=parseProfile(exportProfile(p)).profile;p=setSessionStatus(p,'prepared',now);
 assert.equal(currentItem(p.activeSession).id,next);assert.notEqual(first,next);
 while(!currentItem(p.activeSession).audioText){item=currentItem(p.activeSession);p=submitPlacement(p,item.id,response(item),now).profile;}
 item=currentItem(p.activeSession);
 assert.equal(submitPlacement(p,item.id,response(item),now).ok,false);
 p=markPlacementSupport(p,item.id,'transcript',now);
 const restored=parseProfile(exportProfile(p)).profile;assert.equal(restored.activeSession.pending.support,'transcript');assert.equal(currentItem(restored.activeSession).id,item.id);
 p=submitPlacement(restored,item.id,response(item),now).profile;
 const r=p.activeSession.records.at(-1);assert.equal(r.support,'transcript');assert.equal(independent(r),false);
 p=cancelSession(p,now);assert.equal(p.placements.at(-1).status,'ended');assert.equal(p.placements.at(-1).records.at(-1).outcome,'skipped');
 assert.equal(p.evidence.some(x=>Object.hasOwn(x,'response')),false);assert.equal(p.reviewRecords.length,0);
 assert.deepEqual(parseProfile(exportProfile(p)).profile,p);
});
test('repeated attempts cannot inflate independent evidence; import rejects tampered records/owner/sequence',()=>{
 let p=run(fresh(),'detailed',i=>response(i),{id:seed});
 const before=p.placements[0].records.map(r=>r.itemId);
 p=run(p,'detailed',i=>response(i),{id:seed2});
 const later=p.placements.at(-1).records;
 const prior=new Set(before);assert.ok(later.some(r=>r.repeated));assert.ok(later.every(r=>r.repeated===prior.has(r.itemId)));
 assert.ok(later.filter(r=>r.repeated).every(r=>!independent(r)));
 assert.equal(new Set(p.evidence.map(e=>e.eventId)).size,p.evidence.length);
 for(const mutate of [x=>x.evidence[0].independent=false,x=>x.placements[0].records[0].itemId=x.placements[0].records[1].itemId,x=>x.placements[0].profileId=seed,x=>x.placements[1].priorItemIds=[],x=>x.placements[0].records[0].response='hidden raw text']){
  const tampered=structuredClone(p);mutate(tampered);assert.equal(parseProfile(JSON.stringify(tampered)).ok,false);
 }
});
test('R1 file upgrade retains exact profile, revision, paused session and prefs only after consent',()=>{
 let old=createProfile({now});old.schemaVersion=1;delete old.learningSessions;delete old.answerVariants;delete old.preferences.furigana;delete old.preferences.focusSkill;delete old.preferences.focusBand;
 old.activeSession={sessionId:seed,profileId:old.profileId,kind:'placement',variant:'quick',status:'paused',cursor:0,contentVersion:null,createdAt:now,updatedAt:now};old.preferences.uiLanguage='en';old.revision=7;
 const current=fresh(),preview=previewImport(current,JSON.stringify(old));
 assert.equal(preview.ok,true);assert.equal(preview.upgraded,true);assert.equal(acceptImport(current,preview,false).ok,false);
 const loaded=acceptImport(current,preview,true).profile;assert.equal(loaded.profileId,old.profileId);assert.equal(loaded.revision,7);assert.equal(loaded.activeSession.sessionId,seed);assert.equal(loaded.activeSession.status,'paused');assert.equal(loaded.preferences.uiLanguage,'en');assert.equal(loaded.schemaVersion,4);
 assert.equal(parseProfile(JSON.stringify({...old,evidence:[{}]})).ok,false);
});
test('Japanese normalization handles typed variants, kana, kanji and romaji without fuzzy overacceptance',()=>{
 const i=ITEMS.find(i=>i.skill==='vocabularyProduction'&&i.accepted.includes('駅'));
 assert.equal(evaluateItem(i,'えき'),'matched');assert.equal(evaluateItem(i,'エキ'),'matched');assert.equal(evaluateItem(i,'eki'),'matched');assert.equal(evaluateItem(i,'駅'),'matched');assert.equal(evaluateItem(i,'えいき'),'unmatched');assert.equal(evaluateItem(i,''),null);
 assert.equal(normalizeJapanese('shimbun'),'しんぶん');assert.equal(normalizeJapanese(' まって。 '),'まって');
});
test('local audio only: remote/no voice fails closed; completion, errors and cancellation separate',()=>{
 let utterance,done=0,errors=0;
 class U{constructor(text){this.text=text;}}
 const remote={lang:'ja-JP',localService:false},local={lang:'ja-JP',localService:true};
 let voices=[remote];
 const synth={getVoices:()=>voices,cancel:()=>{},speak:u=>{utterance=u;}};
 const player=createLocalAudio({synth,Utterance:U});
 const handlers={onEnd:()=>done++,onError:()=>errors++};
 assert.equal(player.play('test',handlers),false);assert.equal(errors,1);assert.equal(done,0);
 voices=[remote,local];assert.equal(player.play('test',handlers),true);assert.equal(utterance.voice,local);utterance.onend();assert.equal(done,1);
 player.play('test',handlers);const old=utterance;player.cancel();old.onend();assert.equal(done,1);
 player.play('test',handlers);utterance.onerror();assert.equal(errors,2);
});
