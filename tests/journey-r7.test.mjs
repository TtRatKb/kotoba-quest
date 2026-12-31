import test from 'node:test';
import assert from 'node:assert/strict';
import {adventureSnapshot} from '../journey/core/adventure.mjs';
import {UNITS,LEARNING_BY_ID,currentLearningItem,learningStates} from '../journey/core/learning.mjs';
import {createProfile,startLearning,beginLearning,submitLearning,advanceLearning,markLearningSupport,setPreferences,setSessionStatus,exportProfile,parseProfile} from '../journey/profile/profile.mjs';
import {dailyDraft} from '../journey/core/daily.mjs';

const now='2026-01-01T10:00:00.000Z',later='2026-01-02T10:00:00.000Z';
const id='10000000-0000-4000-8000-000000000075';
const answer=i=>i.type==='choice'?{response:i.correct}:i.type==='typed'?{response:(i.answerLocale==='target'?i.accepted.de:i.accepted)[0]}:i.type==='order'?{response:i.tokens.map((_,n)=>n)}:{outcome:'selfReported',rubricCount:i.rubric.length};
const start=(p,a,time=now)=>startLearning(p,a.kind,a.target,a.variant,{filterSkill:a.filterSkill,now:time,id});
function finish(p,time=now,skip=false){
 p=beginLearning(p,time);
 while(p.activeSession){
  if(p.activeSession.feedback){p=advanceLearning(p,time);continue;}
  const i=currentLearningItem(p.activeSession);assert.ok(i);
  if(i.audioText&&!skip)p=markLearningSupport(p,i.id,'heard',time);
  const r=submitLearning(p,i.id,skip?{outcome:'skipped'}:answer(i),time);assert.ok(r.ok,i.id);p=r.profile;
 }return p;
}

test('all eight Adventure destinations are freely selectable with the exact normal Unit, checkpoint and field plans',()=>{
 const p=createProfile({now}),before=structuredClone(p);
 const map=adventureSnapshot(p,now);
 assert.equal(map.districts.length,UNITS.length);assert.equal(map.totals.total,UNITS.reduce((n,u)=>n+u.objectiveIds.length,0));
 assert.deepEqual([map.totals.explored,map.totals.evidenced,map.totals.mastered,map.due],[0,0,0,0]);
 assert.equal(map.review,null);
 for(const d of map.districts){
  assert.ok(d.field);assert.ok(d.field.objective.skills.some(s=>['reading','listening','speaking','writing'].includes(s)));
  for(const a of [d.lesson,d.challenge,d.field.action]){
   const session=start(p,a).activeSession;
   assert.ok(session.planIds.length);assert.ok(session.planIds.every(id=>d.unit.objectiveIds.includes(LEARNING_BY_ID[id].objectiveId)));
   assert.deepEqual(session,startLearning(p,a.kind,a.target,a.variant,{filterSkill:a.filterSkill,now,id}).activeSession);
   if(a.variant==='checkpoint')assert.ok(session.planIds.every(id=>LEARNING_BY_ID[id].phase==='checkpoint'));
  }
 }
 assert.deepEqual(p,before);
});

test('Adventure counts real evidence, not completion flags, skips, repetition of views or free practice',()=>{
 const p=createProfile({now}),d=adventureSnapshot(p,now).districts.find(d=>d.unit.key==='education');
 let skipped=finish(start(p,d.challenge),now,true);
 assert.equal(adventureSnapshot(skipped,now).totals.explored,0);
 assert.equal(adventureSnapshot(skipped,now).totals.evidenced,0);
 let q=finish(start(p,d.field.action));
 const map=adventureSnapshot(q,later);
 const region=map.districts.find(x=>x.unit.id===d.unit.id);
 assert.equal(region.explored,1);assert.equal(region.evidenced,1);assert.equal(region.mastered,0);
 assert.ok(map.due>0);assert.ok(map.review);
 const before=structuredClone(q);assert.deepEqual(adventureSnapshot(q,later),map);assert.deepEqual(q,before);
 // Practice-only cannot grant evidence/reward and cannot change the real schedule.
 const free=startLearning(q,'free',d.unit.objectiveIds[0],'practice',{now:later,id:'10000000-0000-4000-8000-000000000076'});
 q=finish(free,later);
 assert.deepEqual(q.reviewRecords,before.reviewRecords);
 assert.deepEqual(adventureSnapshot(q,later).totals,map.totals);
 const due=startLearning(q,map.review.kind,map.review.target,map.review.variant,{now:later,id:'10000000-0000-4000-8000-000000000077'});
 assert.ok(due.activeSession.planIds.every(id=>LEARNING_BY_ID[id].phase==='review'));
});

test('hiding/restoring Adventure leaves plans, evidence, SRS and paused sessions identical; manual focus is honored',()=>{
 const p=setPreferences(createProfile({now}),{focusBand:'N2',focusSkill:'reading'},now);
 const map=adventureSnapshot(p,now);
 assert.equal(map.recommended.unit.band,'N2');assert.ok(map.recommended.field.objective.skills.includes('reading'));
 const hidden=setPreferences(p,{adventureVisible:false},now);
 assert.deepEqual(adventureSnapshot(hidden,now),map);
 assert.deepEqual(start(p,map.recommended.lesson).activeSession,start(hidden,map.recommended.lesson).activeSession);
 assert.deepEqual(dailyDraft(p,{now,sessionId:id}),dailyDraft(hidden,{now,sessionId:id}));
 const prepared=setSessionStatus(start(p,map.recommended.field.action),'paused',now);
 assert.equal(adventureSnapshot(prepared,now).blocked,'resume');
 const off=setPreferences(prepared,{adventureVisible:false},now);
 const on=setPreferences(off,{adventureVisible:true},now);
 for(const k of ['activeSession','evidence','placements','learningSessions','reviewRecords','answerVariants'])assert.deepEqual(on[k],prepared[k]);
 assert.deepEqual(parseProfile(exportProfile(on)).profile,on);
 const completed=finish(setSessionStatus(on,'prepared',now));
 const normal=finish(start(p,map.recommended.field.action));
 assert.deepEqual(completed.evidence,normal.evidence);assert.deepEqual(completed.reviewRecords,normal.reviewRecords);
 assert.deepEqual(learningStates(completed.evidence),learningStates(normal.evidence));
});
