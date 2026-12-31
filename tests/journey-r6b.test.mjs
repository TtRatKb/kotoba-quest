import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {UNITS,R6B_OBJECTIVES,R6B_ITEMS,ALL_LEARNING_ITEMS,ALL_OBJECTIVES,ALL_OBJECTIVE_BY_ID,R6B_CONTENT_VERSION} from '../journey/content/curriculum-r6b.mjs';
import {R6B_PLACEMENT_ITEMS,ALL_PLACEMENT_ITEMS,R6B_BANK_VERSION} from '../journey/content/placement-r6b.mjs';
import {LEARNING_BY_ID,currentLearningItem,unitProgress,learningStates,applyLearningSchedule} from '../journey/core/learning.mjs';
import {currentItem,SKILLS} from '../journey/core/placement.mjs';
import {evaluateItem} from '../journey/core/evaluate.mjs';
import {createProfile,startLearning,beginLearning,submitLearning,advanceLearning,markLearningSupport,prepareSession,submitPlacement,markPlacementSupport,exportProfile,parseProfile,setPreferences,setSessionStatus} from '../journey/profile/profile.mjs';
import {dailyDraft} from '../journey/core/daily.mjs';
const now='2026-01-01T10:00:00.000Z',later='2026-01-02T10:00:00.000Z';
const answer=i=>i.type==='choice'?{response:i.correct}:i.type==='typed'?{response:(i.answerLocale==='target'?i.accepted.de:i.accepted)[0]}:i.type==='order'?{response:i.tokens.map((_,n)=>n)}:{outcome:'selfReported',rubricCount:i.rubric.length};
function finish(p,time=now){
 p=beginLearning(p,time);
 while(p.activeSession){
  if(p.activeSession.feedback){p=advanceLearning(p,time);continue;}
  const i=currentLearningItem(p.activeSession);assert.ok(i);
  if(i.audioText)p=markLearningSupport(p,i.id,'heard',time);
  const r=submitLearning(p,i.id,answer(i),time);assert.ok(r.ok,i.id);p=r.profile;
 }return p;
}
test('R6-B source manifest and structural coverage; 3 themed units, 26 goals, 134 new items',()=>{
 assert.equal(UNITS.length,8);assert.equal(R6B_OBJECTIVES.length,26);assert.equal(R6B_ITEMS.length,134);assert.equal(ALL_LEARNING_ITEMS.length,432);assert.equal(ALL_OBJECTIVES.length,76);
 for(const collection of [ALL_OBJECTIVES,ALL_LEARNING_ITEMS,ALL_PLACEMENT_ITEMS])assert.equal(new Set(collection.map(x=>x.id)).size,collection.length);
 for(const collection of [ALL_LEARNING_ITEMS,ALL_PLACEMENT_ITEMS])assert.equal(new Set(collection.map(x=>x.familyId)).size,collection.length);
 for(const u of UNITS.slice(5)){
  assert.ok(u.objectiveIds.every(id=>ALL_OBJECTIVE_BY_ID[id].band===u.band));
  const pool=R6B_ITEMS.filter(i=>u.objectiveIds.includes(i.objectiveId));
  assert.deepEqual(new Set(pool.map(i=>i.skill)),new Set([...SKILLS,'speaking','writing']));
  for(const id of u.objectiveIds){
   const tasks=pool.filter(x=>x.objectiveId===id);
   assert.ok(tasks.some(i=>i.phase==='lesson')&&tasks.some(i=>i.phase==='checkpoint'));
   for(const direction of new Set(tasks.filter(i=>i.type!=='open').map(i=>i.direction))){
    assert.equal(tasks.filter(i=>i.direction===direction&&i.phase==='review').length,2);
    assert.ok(new Set(tasks.filter(i=>i.direction===direction).map(i=>JSON.stringify(i.stimulus??i.audioText))).size>=4);
   }
  }
 }
 for(const i of R6B_ITEMS){
  assert.ok(i.source.origin==='original-journey-editorial'&&i.source.version===R6B_CONTENT_VERSION&&i.source.rights==='original-project-content');
  assert.ok(i.prompt.de&&i.prompt.en&&ALL_OBJECTIVE_BY_ID[i.objectiveId].skills.includes(i.skill));
  if(i.type==='typed')for(const a of i.accepted)assert.equal(evaluateItem(i,a),'matched',i.id);
  if(i.type==='choice'){assert.ok(i.options.every(x=>x.de&&x.en));assert.equal(new Set(i.options.map(x=>x.de)).size,i.options.length);assert.equal(evaluateItem(i,i.correct),'matched');}
  if(i.type==='open')assert.ok(i.rubric.length>=2&&i.model);
 }
});
test('all three R6-B units run independently; subject and due review use the same objective IDs',()=>{
 for(const u of UNITS.slice(5)){
  let p=createProfile({now});
  p=finish(startLearning(p,'unit',u.id,'full',{now}));
  assert.ok(unitProgress(p.learningSessions,u.id).completed);
  assert.ok(unitProgress(p.learningSessions,u.id).checkpointCompleted);
  assert.ok(p.reviewRecords.length>0&&p.reviewRecords.every(r=>u.objectiveIds.includes(r.objectiveId)));
  assert.ok(p.evidence.some(e=>e.mode==='checkpoint'&&e.independent));
  const old=structuredClone(p.reviewRecords);
  p=finish(startLearning(p,'free',u.objectiveIds[0],'practice',{now}),now);assert.deepEqual(p.reviewRecords,old);
  p=finish(startLearning(p,'review',null,'due',{now:later}),later);
  assert.ok(p.reviewRecords.some(r=>r.attempts>0));
  assert.deepEqual(applyLearningSchedule(p.reviewRecords,p.learningSessions.at(-1)),p.reviewRecords);
  assert.ok(Object.values(learningStates(p.evidence)).every(s=>s.state!=='Mastered'));
  assert.deepEqual(parseProfile(exportProfile(p)).profile,p);
 }
});
test('new placement coverage per N3–N2 strand; diagnostic items not copied from the learning bank',()=>{
 assert.equal(R6B_PLACEMENT_ITEMS.length,12);assert.equal(ALL_PLACEMENT_ITEMS.length,188);
 for(const band of ['N3','N2'])for(const skill of SKILLS)assert.equal(R6B_PLACEMENT_ITEMS.filter(i=>i.band===band&&i.skill===skill).length,1);
 for(const i of R6B_PLACEMENT_ITEMS){
  assert.equal(i.source.version,R6B_BANK_VERSION);assert.ok(ALL_OBJECTIVE_BY_ID[i.objectiveId]);
  assert.ok(!ALL_LEARNING_ITEMS.some(t=>t.id===i.id||(i.stimulus&&JSON.stringify(t.stimulus)===JSON.stringify(i.stimulus))||(i.audioText&&t.audioText===i.audioText)));
 }
 let p=prepareSession(createProfile({now}),'detailed',{now,startBand:'N3',id:'10000000-0000-4000-8000-000000000022'});
 assert.equal(p.activeSession.contentVersion,'journey-placement-v3');
 while(p.activeSession){const i=currentItem(p.activeSession);if(i.audioText)p=markPlacementSupport(p,i.id,'heard',now);const result=submitPlacement(p,i.id,answer(i),now);assert.ok(result.ok,i.id);p=result.profile;}
 assert.ok(p.evidence.some(e=>e.itemId.startsWith('jp-place-v3-')&&e.independent));assert.deepEqual(p.reviewRecords,[]);
 assert.deepEqual(parseProfile(exportProfile(p)).profile,p);
});

test('R6-A profile with completed placement, learning and paused daily replays exactly',()=>{
 const old=JSON.parse(readFileSync(new URL('./fixtures/journey-r6a-profile.json',import.meta.url)));
 const loaded=parseProfile(JSON.stringify(old));
 assert.ok(loaded.ok,loaded.error);assert.deepEqual(loaded.profile,old);
 assert.equal(old.activeSession.ruleVersion,'journey-daily-v2');
 assert.equal(old.placements[0].contentVersion,'journey-placement-v2');
 const done=finish(setSessionStatus(loaded.profile,"prepared",later),later);assert.deepEqual(parseProfile(exportProfile(done)).profile,done);
});
