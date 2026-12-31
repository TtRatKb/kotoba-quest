import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProfile,parseProfile,exportProfile,startLearning,submitLearning,advanceLearning,beginLearning,addAnswerVariant,removeAnswerVariant,cancelSession,markLearningSupport} from '../journey/profile/profile.mjs';
import {currentLearningItem,LEARNING_BY_ID,planLearning,applyLearningSchedule,learningEvidence} from '../journey/core/learning.mjs';
import {R4_ITEMS} from '../journey/content/extension-r4.mjs';
import {evaluateItem} from '../journey/core/evaluate.mjs';
const now='2026-01-01T00:00:00.000Z',later='2026-01-02T00:00:00.000Z';
const objective='journey:books:impression';
const id='books-v2:experience-conjugation';
test('immutable R3 fixture: all prior evidence, exact due dates, session IDs, and active plan preserved',()=>{
 const old=JSON.parse(readFileSync(new URL('./fixtures/journey-r3-profile.json',import.meta.url)));
 const loaded=parseProfile(JSON.stringify(old));assert.equal(loaded.ok,true);assert.equal(loaded.upgraded,true);
 const {answerVariants,preferences,schemaVersion,...rest}=loaded.profile;
 const {furigana,...oldPreferences}=preferences;
 assert.deepEqual({...rest,preferences:oldPreferences,schemaVersion:3},old);
 assert.equal(schemaVersion,4);assert.deepEqual(answerVariants,[]);assert.equal(furigana,false);
 assert.deepEqual(parseProfile(exportProfile(loaded.profile)).profile,loaded.profile);
 const resumed=beginLearning(loaded.profile,later);assert.equal(resumed.activeSession.contentVersion,'journey-books-v1');
 assert.equal(resumed.activeSession.ruleVersion,'journey-review-v1');
 assert.ok(cancelSession(resumed,later).learningSessions.length>old.learningSessions.length);
});
test('new format variants, contextual target-language evaluation, no fuzzy meaning',()=>{
 assert.equal(R4_ITEMS.length,12);assert.equal(new Set(R4_ITEMS.map(i=>i.id)).size,12);
 const translation=LEARNING_BY_ID['books-v2:character-translation'];
 assert.equal(evaluateItem(translation,' Charakter. ','de'),'matched');
 assert.equal(evaluateItem(translation,'CHARACTER','en'),'matched');
 assert.equal(evaluateItem(translation,'character','de'),'unmatched');
 assert.equal(evaluateItem(translation,'Autor','de'),'unmatched');
 assert.equal(evaluateItem(LEARNING_BY_ID[id],'yonda'),'matched');
 assert.equal(evaluateItem(LEARNING_BY_ID[id],'yomu'),'unmatched');
});
test('versioned review alternates due directions, prioritizes production first, and avoids last retry item',()=>{
 const rec=direction=>({objectiveId:objective,direction,key:objective+'|'+direction,dueAt:now,attempts:0,lastReviewedAt:null,lastItemId:null,lastOutcome:'seeded'});
 let a=rec('produce-jp'),b=rec('jp-understand');
 const base={kind:'review',target:null,variant:'due',filterSkill:null,createdAt:later,sessionId:'seed'};
 const first=planLearning(base,[],[a,b]);assert.equal(first.length,1);assert.equal(LEARNING_BY_ID[first[0]].direction,'produce-jp');
 a={...a,lastReviewedAt:now,lastItemId:first[0],lastOutcome:'unmatched',attempts:1};
 assert.equal(LEARNING_BY_ID[planLearning(base,[],[a,b])[0]].direction,'jp-understand');
 const retry=planLearning(base,[],[a]);assert.notEqual(retry[0],a.lastItemId);
 assert.equal(planLearning({...base,createdAt:'2025-12-31T00:00:00.000Z'},[],[a,b]).length,0);
});
test('personal variants explicitly confirmed, saved, reusable only as assisted and removable without evidence mutation',()=>{
 let p=createProfile({now});
 const start=()=>startLearning(p,'free','journey:books:experience','practice',{now});
 function reach(p){while(currentLearningItem(p.activeSession)?.id!==id){const i=currentLearningItem(p.activeSession);assert.ok(i);p=submitLearning(p,i.id,{outcome:'skipped'},now).profile;p=advanceLearning(p,now);}return p;}
 p=reach(start());p=submitLearning(p,id,{response:'別の答え',language:'de'},now).profile;
 assert.equal(addAnswerVariant(p,id,'別の答え','de',false,now),p);
 p=addAnswerVariant(p,id,'別の答え','de',true,now);assert.equal(p.answerVariants.length,1);
 assert.equal(addAnswerVariant(p,id,'別の答え','de',true,now),p);
 p=cancelSession(p,now);p=parseProfile(exportProfile(p)).profile;
 p=reach(start());p=submitLearning(p,id,{response:'別の答え'},now).profile;
 assert.equal(p.activeSession.records.at(-1).outcome,'matched');assert.equal(p.activeSession.records.at(-1).support,'help');
 p=cancelSession(p,now);const evidence=p.evidence;assert.equal(p.reviewRecords.length,0);
 p=removeAnswerVariant(p,0,now);assert.deepEqual(p.evidence,evidence);assert.equal(p.answerVariants.length,0);
 assert.deepEqual(parseProfile(exportProfile(p)).profile,p);
});
test('skill checkpoint and audio practice safety; delayed review failure remains idempotent',()=>{
 let p=createProfile({now});p=startLearning(p,'skill',null,'checkpoint',{filterSkill:'grammar',now});
 assert.ok(p.activeSession.planIds.length>1);assert.ok(p.activeSession.planIds.every(id=>LEARNING_BY_ID[id].skill==='grammar'&&LEARNING_BY_ID[id].phase==='checkpoint'));
 p=cancelSession(p,now);p=beginLearning(startLearning(p,'subject','journey:books:recommendation','full',{now}),now);
 while(currentLearningItem(p.activeSession)?.format!=='shadowing'){const i=currentLearningItem(p.activeSession);p=submitLearning(p,i.id,{outcome:'skipped'},now).profile;p=advanceLearning(p,now);}
 const i=currentLearningItem(p.activeSession);assert.equal(submitLearning(p,i.id,{outcome:'selfReported',rubricCount:2},now).ok,false);
 const failed=submitLearning(p,i.id,{outcome:'unavailable'},now);assert.ok(failed.ok);
 p=markLearningSupport(p,i.id,'transcript',now);p=submitLearning(p,i.id,{outcome:'selfReported',rubricCount:2},now).profile;p=cancelSession(p,now);
 assert.equal(p.evidence.find(e=>e.itemId===i.id).independent,false);
 const old={key:objective+'|produce-jp',objectiveId:objective,direction:'produce-jp',dueAt:now,stage:2,attempts:1,lastEventId:'old'};
 const itemId='books-v2:impression-translation',session={kind:'review',sessionId:'new',createdAt:later,records:[{itemId,outcome:'unmatched',support:'none',guessed:false,answeredAt:later}]};
 const updated=applyLearningSchedule([old],session);assert.equal(updated[0].dueAt,'2026-01-02T00:10:00.000Z');assert.equal(updated[0].stage,1);assert.deepEqual(applyLearningSchedule(updated,session),updated);
});
