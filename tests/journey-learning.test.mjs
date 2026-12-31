import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfile,prepareSession,cancelSession,startLearning,beginLearning,submitLearning,advanceLearning,markLearningSupport,setSessionStatus,exportProfile,parseProfile,validateProfile} from '../journey/profile/profile.mjs';
import {UNIT,OBJECTIVES,LEARNING_BY_ID,currentLearningItem,learningStates,dueRecords,unitProgress,applyLearningSchedule,planLearning} from '../journey/core/learning.mjs';
import {LEARNING_ITEMS} from '../journey/content/curriculum.mjs';
import {evaluateItem} from '../journey/core/evaluate.mjs';
const now='2026-01-01T10:00:00.000Z',later='2026-01-01T15:00:00.000Z';
const answer=i=>i.type==='choice'?{response:i.correct}:i.type==='order'?{response:i.tokens.map((_,n)=>n)}:i.type==='typed'?{response:(i.answerLocale==='target'?i.accepted.de:i.accepted)[0]}:{outcome:'selfReported',rubricCount:i.rubric.length};
function finish(p,time=now,fn=answer){
 p=beginLearning(p,time);
 let count=0;
 while(p.activeSession){
  assert.ok(count++<100);
  if(p.activeSession.feedback){p=advanceLearning(p,time);continue;}
  const i=currentLearningItem(p.activeSession);assert.ok(i);
  if(i.audioText)p=markLearningSupport(p,i.id,'heard',time);
  const result=submitLearning(p,i.id,fn(i),time);assert.equal(result.ok,true,i.id);p=result.profile;
 }
 return p;
}
test('one shared versioned catalogue, original tasks and order evaluation',()=>{
 assert.equal(OBJECTIVES.length,76);assert.equal(UNIT.objectiveIds.length,11);assert.equal(LEARNING_ITEMS.length,82);
 assert.equal(new Set(LEARNING_ITEMS.map(i=>i.id)).size,LEARNING_ITEMS.length);
 assert.ok(LEARNING_ITEMS.every(i=>i.source.origin==='original-journey-editorial'&&OBJECTIVES.some(o=>o.id===i.objectiveId)));
 const order=LEARNING_ITEMS.find(i=>i.type==='order');
 assert.equal(evaluateItem(order,order.tokens.map((_,i)=>i)),'matched');assert.equal(evaluateItem(order,[0,0]),null);
});
test('placement → unit → checkpoint → due reviews → exact file roundtrip, shared target & free practice',()=>{
 let p=createProfile({now});p=cancelSession(prepareSession(p,'quick',{now}),now);
 const placements=structuredClone(p.placements);
 p=startLearning(p,'unit',UNIT.id,'full',{now});
 assert.equal(currentLearningItem(p.activeSession),null);
 p=beginLearning(p,now);const item=currentLearningItem(p.activeSession);
 p=submitLearning(p,item.id,answer(item),now).profile;assert.equal(p.activeSession.feedback,true);
 p=setSessionStatus(p,'paused',now);const paused=parseProfile(exportProfile(p));assert.ok(paused.ok);assert.deepEqual(paused.profile,p);
 p=setSessionStatus(paused.profile,'prepared',now);
 p=finish(p);assert.ok(unitProgress(p.learningSessions).completed);assert.ok(unitProgress(p.learningSessions).checkpointCompleted);
 assert.deepEqual(p.placements,placements);assert.ok(p.reviewRecords.length>10);assert.equal(dueRecords(p.reviewRecords,now).length,0);
 assert.ok(Object.values(learningStates(p.evidence)).every(s=>s.state!=='Mastered'));
 const original=structuredClone(p.reviewRecords);const objective=OBJECTIVES[0].id;
 p=finish(startLearning(p,'free',objective,'practice',{now}));assert.deepEqual(p.reviewRecords,original);
 p=finish(startLearning(p,'subject',objective,'checkpoint',{now}));assert.deepEqual(p.reviewRecords,original);
 const reviewed=startLearning(p,'review',null,'due',{now:later});const targets=reviewed.activeSession.planIds.map(id=>LEARNING_BY_ID[id].objectiveId);
 assert.equal(new Set(targets).size,targets.length);assert.ok(targets.length<=12);
 p=finish(reviewed,later);assert.ok(p.reviewRecords.some(r=>r.attempts===1&&r.stage===1));
 assert.deepEqual(applyLearningSchedule(p.reviewRecords,p.learningSessions.at(-1)),p.reviewRecords);
 assert.deepEqual(parseProfile(exportProfile(p)).profile,p);assert.equal(validateProfile(p),null);
 const tampered=structuredClone(p);tampered.reviewRecords[0].stage=6;assert.equal(parseProfile(JSON.stringify(tampered)).ok,false);
});
test('skipping, guessing, help and unavailable audio cannot seed or advance a review; R2 import lossless',()=>{
 let p=createProfile({now});const old={...p,schemaVersion:2};delete old.learningSessions;delete old.answerVariants;old.preferences={...old.preferences};delete old.preferences.furigana;
 assert.deepEqual(parseProfile(JSON.stringify(old)).profile,p);
 const objective=OBJECTIVES[0].id;
 p=finish(startLearning(p,'subject',objective,'full',{now}),now,()=>({outcome:'skipped'}));assert.equal(p.reviewRecords.length,0);
 p=finish(startLearning(p,'subject',objective,'full',{now}));assert.equal(p.reviewRecords.length,2);
 const before=structuredClone(p.reviewRecords);
 let active=startLearning(p,'review',null,'due',{now:later});const i=currentLearningItem(active.activeSession);
 active=markLearningSupport(active,i.id,'help',later);p=finish(active,later);assert.deepEqual(p.reviewRecords,before);
 p=finish(startLearning(p,'review',null,'due',{now:later}),later,()=>({outcome:'skipped'}));assert.deepEqual(p.reviewRecords,before);
 p=finish(startLearning(p,'review',null,'due',{now:later}),later,i=>({...answer(i),guessed:true}));assert.deepEqual(p.reviewRecords,before);
 p=finish(startLearning(p,'review',null,'due',{now:later}),later,i=>i.type==='choice'?{response:(i.correct+1)%i.options.length}:{response:'誤答'});
 assert.ok(p.reviewRecords.some(r=>r.dueAt==='2026-01-01T15:10:00.000Z'&&r.lastOutcome==='unmatched'));
});
