import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfile,setPreferences,startLearning,beginLearning,submitLearning,advanceLearning,cancelSession,setSessionStatus,exportProfile,parseProfile,markLearningSupport} from '../journey/profile/profile.mjs';
import {currentLearningItem,LEARNING_BY_ID,applyLearningSchedule} from '../journey/core/learning.mjs';
import {dailyDraft,dailyProgress} from '../journey/core/daily.mjs';
import {dailyItemMode,dailyBlocks,taskSeconds} from '../journey/core/daily-sequence.mjs';
const now='2026-01-01T10:00:00.000Z',later='2026-01-09T10:00:00.000Z';
const sid='10000000-0000-4000-8000-000000000099';
const draft=(p,options={})=>dailyDraft(p,{now,sessionId:sid,audioAvailable:false,...options});
const total=p=>Object.values(p.blocks).reduce((sum,b)=>sum+b.seconds,0);
function start(p,d){const s=d.session;return startLearning(p,'daily',s.target,s.variant,{now:s.createdAt,id:s.sessionId,filterSkill:s.filterSkill});}
const answer=i=>i.type==='choice'?{response:i.correct}:i.type==='order'?{response:i.tokens.map((_,n)=>n)}:i.type==='typed'?{response:(i.answerLocale==='target'?i.accepted.de:i.accepted)[0]}:{outcome:'selfReported',rubricCount:i.rubric.length};
function finish(p,time=now,fn=answer){
 p=beginLearning(p,time);
 while(p.activeSession){
  if(p.activeSession.feedback){p=advanceLearning(p,time);continue;}
  const i=currentLearningItem(p.activeSession);assert.ok(i);
  if(i.audioText)p=markLearningSupport(p,i.id,'heard',time);
  const r=submitLearning(p,i.id,fn(i),time);assert.ok(r.ok,i.id);p=r.profile;
 }return p;
}
test('five time budgets dynamically bound real exercises and include contextual/immersion mix',()=>{
 const p=createProfile({now}),plans=[5,10,20,30,45].map(n=>draft(setPreferences(p,{dailyMinutes:n},now)));
 for(const [index,d] of plans.entries()){
  assert.ok(d.session?.planIds.length);assert.ok(total(d)<=d.goal*60);
  assert.equal(new Set(d.session.planIds).size,d.session.planIds.length);
  assert.ok(d.session.planIds.every(id=>!LEARNING_BY_ID[id].audioText));
  if(index>=1){assert.ok(d.blocks.lesson.count);assert.ok(d.blocks.immersion.count);assert.ok(d.blocks.context.count);}
 }
 assert.ok(plans[4].session.planIds.length>plans[0].session.planIds.length);
 assert.ok(new Set(plans.map(d=>d.session.planIds.join())).size>=4);
});
test('focus and coverage fallback, local audio capability, and immutable input',()=>{
 let p=setPreferences(createProfile({now}),{focusSkill:'reading',focusBand:'N3'},now);
 const text=exportProfile(p),d=draft(p);assert.equal(d.selectedTarget,'journey:books:read-review');assert.equal(d.focus,true);assert.equal(exportProfile(p),text);
 p=setPreferences(p,{focusSkill:'listening'},now);assert.equal(draft(p).focusFallback,true);assert.equal(draft(p,{audioAvailable:true}).selectedTarget,'journey:books:listen-recommendation');
 p=setPreferences(p,{focusBand:'N5'},now);const fallback=draft(p);assert.equal(fallback.focusFallback,true);assert.ok(fallback.session.planIds.length);
});
test('Minimum day is practice-only without due records; real daily answer updates estimates, skips do not',()=>{
 const p=createProfile({now}),d=draft(p,{minimum:true});assert.equal(d.goal,5);assert.equal(d.session.target,null);assert.equal(d.blocks.lesson.count,0);
 let next=start(p,d);assert.equal(next.activeSession.introDone,true);next=finish(next);assert.equal(next.learningSessions.length,1);assert.deepEqual(next.reviewRecords,[]);
 assert(next.evidence.every(e=>e.mode==='free'&&!e.independent));assert.equal(dailyProgress(next,now).tasks,d.session.planIds.length);
 const skipped=finish(start(p,d),now,()=>({outcome:'skipped'}));assert.deepEqual(dailyProgress(skipped,now),{tasks:0,seconds:0});assert.deepEqual(skipped.reviewRecords,[]);
 assert.deepEqual(parseProfile(exportProfile(next)).profile,next);
});
test('adaptive comeback: bounded due reviews, no inverse priming, real commits only, exact resume',()=>{
 let p=createProfile({now});p=finish(startLearning(p,'unit','journey-books-opinion-v1','full',{now}),now);
 const before=structuredClone(p.reviewRecords),d=draft(p,{now:later});assert.ok(d.comeback);assert.equal(d.mode,'comeback');assert.ok(d.due>0);assert.ok(d.blocks.review.count>0);
 assert.ok(d.blocks.review.seconds<=d.goal*60*.25);
 const reviews=d.session.planIds.filter(id=>LEARNING_BY_ID[id].phase==='review'),reviewObjectives=new Set(reviews.map(id=>LEARNING_BY_ID[id].objectiveId));
 assert.equal(reviews.length,reviewObjectives.size);assert(d.session.planIds.filter(id=>!reviews.includes(id)).every(id=>!reviewObjectives.has(LEARNING_BY_ID[id].objectiveId)));
 let active=start(p,d);assert.deepEqual(active.activeSession.planIds,d.session.planIds);
 active=beginLearning(active,later);const item=currentLearningItem(active.activeSession);active=submitLearning(active,item.id,answer(item),later).profile;
 active=setSessionStatus(active,'paused',later);
 const restored=parseProfile(exportProfile(active));assert.equal(restored.ok,true);assert.deepEqual(restored.profile,active);assert.deepEqual(active.reviewRecords,before);
 const result=finish(setSessionStatus(restored.profile,'prepared',later),later);
 assert.ok(result.evidence.some(e=>e.sessionId===sid&&e.mode==='review'&&e.independent));assert.ok(result.reviewRecords.some(r=>r.attempts>0));
 assert.deepEqual(applyLearningSchedule(result.reviewRecords,result.learningSessions.at(-1)),result.reviewRecords);
 assert.deepEqual(parseProfile(exportProfile(result)).profile,result);
 assert.equal(draft(active,{now:later}).session,null);
});
test('partial completion never books unattempted or assisted reviews; late profile tampering rejected',()=>{
 let p=createProfile({now});p=finish(startLearning(p,'subject','journey:books:impression','full',{now}),now);
 const d=draft(p,{now:later,minimum:true});assert.ok(d.blocks.review.count);let active=start(p,d),i=currentLearningItem(active.activeSession);
 active=markLearningSupport(active,i.id,'help',later);active=submitLearning(active,i.id,answer(i),later).profile;
 const ended=cancelSession(active,later);assert.deepEqual(ended.reviewRecords,p.reviewRecords);
 assert.equal(ended.learningSessions.at(-1).status,'ended');assert.equal(dailyProgress(ended,later).tasks,1);
 const tampered=structuredClone(active);tampered.activeSession.planIds.reverse();assert.equal(parseProfile(JSON.stringify(tampered)).ok,false);
 assert.equal(draft(ended,{now:later,minimum:true,sessionId:'10000000-0000-4000-8000-000000000098'}).goal,5);
});
test('immutable R4 fixture preserves paused review, due dates, and evidence without migration',async()=>{
 const {readFileSync}=await import('node:fs');
 const old=JSON.parse(readFileSync(new URL('./fixtures/journey-r4-profile.json',import.meta.url)));
 const loaded=parseProfile(JSON.stringify(old));
 assert.ok(loaded.ok);assert.equal(loaded.upgraded,undefined);assert.deepEqual(loaded.profile,old);
 assert.equal(loaded.profile.activeSession.ruleVersion,'journey-review-v2');
 assert.deepEqual(parseProfile(exportProfile(loaded.profile)).profile,old);
});
