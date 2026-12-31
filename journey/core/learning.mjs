/* Journey-only unit, subject, free-practice and due-review plans. No persistence side effects. */
import {UNIT,UNIT_ID,LEARNING_ITEMS as BASE_ITEMS,CURRICULUM_VERSION as BASE_VERSION} from '../content/curriculum.mjs';
import {ALL_LEARNING_ITEMS as R4_ITEMS,R4_CONTENT_VERSION} from '../content/extension-r4.mjs';
import {ALL_LEARNING_ITEMS as LEARNING_ITEMS,ALL_LEARNING_BY_ID as LEARNING_BY_ID,ALL_OBJECTIVES as OBJECTIVES,ALL_OBJECTIVE_BY_ID as OBJECTIVE_BY_ID,R6B_CONTENT_VERSION as CURRICULUM_VERSION,UNITS,UNIT_BY_ID} from '../content/curriculum-r6b.mjs';
import {ALL_LEARNING_ITEMS as R6A_ITEMS,R6_CONTENT_VERSION,UNIT_BY_ID as R6A_UNIT_BY_ID} from '../content/curriculum-r6.mjs';
import {DAILY_RULE_VERSION,R6A_DAILY_RULE_VERSION,CURRENT_DAILY_RULE_VERSION,buildDailySequence,dailyItemMode} from './daily-sequence.mjs';
import {validRecord,makeExerciseRecord,independent} from './placement.mjs';
export {UNIT,UNIT_ID,UNITS,UNIT_BY_ID,OBJECTIVES,OBJECTIVE_BY_ID,LEARNING_BY_ID,CURRICULUM_VERSION};
export const KINDS=Object.freeze(['unit','subject','free','review','skill','daily']);
export const MAX_LEARNING_SESSIONS=40;
const hour=3600000,day=24*hour,delay=[4*hour,day,3*day,7*day,14*day,30*day,60*day];
const R4_RULE='journey-review-v2';
const R6A_RULE='journey-review-v3';
export const REVIEW_RULE_VERSION='journey-review-v4';
const BASE_RULE='journey-review-v1';
const itemsFor=(catalogue,id,phase)=>catalogue.filter(i=>i.objectiveId===id&&i.phase===phase);
const catalogueFor=rule=>rule===BASE_RULE?BASE_ITEMS:[R4_RULE,DAILY_RULE_VERSION].includes(rule)?R4_ITEMS:[R6A_RULE,R6A_DAILY_RULE_VERSION].includes(rule)?R6A_ITEMS:LEARNING_ITEMS;
export const reviewKey=i=>i.objectiveId+'|'+i.direction;
const dateAfter=(stamp,ms)=>new Date(Date.parse(stamp)+ms).toISOString();
const usable=r=>['matched','unmatched'].includes(r.outcome)&&r.support==='none'&&!r.guessed;
const previousLearningIds=sessions=>[...new Set(sessions.flatMap(s=>s.records.map(r=>r.itemId)))].sort();
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
export function dueRecords(records,now){
 return records.filter(r=>r.dueAt<=now).sort((a,b)=>a.dueAt.localeCompare(b.dueAt)||Number(b.direction==='produce-jp')-Number(a.direction==='produce-jp')||a.key.localeCompare(b.key));
}
function interleave(items){
 // Rotate objectives to separate inverse directions and closely related prompts in training.
 const groups=new Map();
 for(const i of items){if(!groups.has(i.objectiveId))groups.set(i.objectiveId,[]);groups.get(i.objectiveId).push(i);}
 const out=[];while([...groups.values()].some(xs=>xs.length))for(const xs of groups.values())if(xs.length)out.push(xs.shift());
 return out;
}
function chooseCheckpoint(items,sessions,seed,filterSkill){
 const groups=new Map();
 for(const i of items){if(!groups.has(i.objectiveId))groups.set(i.objectiveId,[]);groups.get(i.objectiveId).push(i);}
 const chosen=[];
 for(const [id,pool] of groups){
  const opposite=pool.filter(i=>['jp-understand','produce-jp','read-jp'].includes(i.direction)&&i.type!=='open');
  if(opposite.length>1){
   // A diagnostic sequence never reveals the answer by asking the opposite direction within that sequence.
   const last=sessions.flatMap(s=>s.records).filter(r=>opposite.some(x=>x.id===r.itemId)).at(-1);
   const other=last?opposite.find(x=>x.direction!==LEARNING_BY_ID[last.itemId].direction):null;
   chosen.push(other??opposite[hash(seed+'|'+id)%opposite.length]);
   chosen.push(...pool.filter(x=>!opposite.includes(x)));
  }else chosen.push(...pool);
 }
 return chosen;
}
export function planLearning({kind,target,variant,filterSkill,createdAt,sessionId,ruleVersion=REVIEW_RULE_VERSION},sessions,reviewRecords){
 if(kind==='daily'){
  if(![DAILY_RULE_VERSION,R6A_DAILY_RULE_VERSION,CURRENT_DAILY_RULE_VERSION].includes(ruleVersion))return null;
  const base={kind,target,variant,filterSkill,createdAt,sessionId,ruleVersion};
  const reviews=planLearning({...base,kind:'review',target:null,variant:'due',filterSkill:null,ruleVersion:ruleVersion===DAILY_RULE_VERSION?R4_RULE:ruleVersion===R6A_DAILY_RULE_VERSION?R6A_RULE:REVIEW_RULE_VERSION},sessions,reviewRecords);
  return buildDailySequence(base,sessions,reviews,catalogueFor(ruleVersion),LEARNING_BY_ID);
 }
 if(![BASE_RULE,R4_RULE,R6A_RULE,REVIEW_RULE_VERSION].includes(ruleVersion))return null;
 const classic=ruleVersion===BASE_RULE, catalogue=catalogueFor(ruleVersion);
 const poolFor=(id,phase)=>itemsFor(catalogue,id,phase);
 if(kind==='review'){
  if(target!==null||variant!=='due'||filterSkill!==null)return null;
  const seen=new Set(),plan=[];
  const due=dueRecords(reviewRecords,createdAt);
  if(!classic){
   // Keep oldest objective first; once selected, use its least recently tested due direction.
   const byObjective=new Map();
   for(const r of due){if(!byObjective.has(r.objectiveId))byObjective.set(r.objectiveId,[]);byObjective.get(r.objectiveId).push(r);}
   due.splice(0,due.length,...[...byObjective.values()].map(group=>group.sort((a,b)=>
    (a.lastReviewedAt??'').localeCompare(b.lastReviewedAt??'')||Number(b.direction==='produce-jp')-Number(a.direction==='produce-jp')||a.dueAt.localeCompare(b.dueAt)||a.key.localeCompare(b.key))[0]));
  }
  for(const record of due){
   if(seen.has(record.objectiveId))continue;
   const pool=poolFor(record.objectiveId,'review').filter(i=>i.direction===record.direction);
   if(!pool.length)continue;
   const prior=previousLearningIds(sessions);
   const candidate=classic?pool[record.attempts%pool.length]:[...pool].sort((a,b)=>
    Number(a.id===record.lastItemId)-Number(b.id===record.lastItemId)||
    Number(prior.includes(a.id))-Number(prior.includes(b.id))||
    (record.lastOutcome==='unmatched'?Number(Boolean(b.format))-Number(Boolean(a.format)):0)||
    Number(b.type==='typed')-Number(a.type==='typed')||
    hash(sessionId+a.id)-hash(sessionId+b.id))[0];
   if(plan.length>=12)break;
   plan.push(candidate.id);seen.add(record.objectiveId);
  }
  return plan;
 }
 if(kind==='skill'){
  if(classic||target!==null||variant!=='checkpoint'||!filterSkill)return null;
  return interleave(chooseCheckpoint(catalogue.filter(i=>i.skill===filterSkill&&i.phase==='checkpoint'),sessions,sessionId,filterSkill)).map(i=>i.id);
 }
 if(!['unit','subject','free'].includes(kind))return null;
 const selectedUnit=ruleVersion===REVIEW_RULE_VERSION?UNIT_BY_ID[target]:ruleVersion===R6A_RULE?R6A_UNIT_BY_ID[target]:target===UNIT.id?UNIT:null;
 const ids=kind==='unit'&&selectedUnit&&filterSkill===null?selectedUnit.objectiveIds:kind!=='unit'&&OBJECTIVE_BY_ID[target]?[target]:null;
 if(!ids||!(kind==='free'?variant==='practice':['full','checkpoint'].includes(variant))||!(filterSkill===null||ids.every(id=>OBJECTIVE_BY_ID[id].skills.includes(filterSkill))))return null;
 const matches=i=>ids.includes(i.objectiveId)&&(filterSkill===null||i.skill===filterSkill);
 const lesson=catalogue.filter(i=>matches(i)&&i.phase==='lesson');
 const checkpoint=catalogue.filter(i=>matches(i)&&i.phase==='checkpoint');
 const checks=chooseCheckpoint(checkpoint,sessions,sessionId,filterSkill);
 return interleave(kind==='free'?lesson:variant==='checkpoint'?checks:lesson).concat(kind==='free'||variant==='checkpoint'?[]:interleave(checks)).map(i=>i.id);
}
export function makeLearningSession(base,sessions,reviewRecords){
 const ruleVersion=base.kind==='daily'?CURRENT_DAILY_RULE_VERSION:REVIEW_RULE_VERSION;
 const planIds=planLearning({...base,ruleVersion},sessions,reviewRecords);
 if(!planIds?.length)throw Error('No eligible learning tasks');
 const introDone=base.kind==='review'||base.kind==='free'||base.variant==='checkpoint'||(base.kind==='daily'&&!planIds.some(id=>dailyItemMode(base,LEARNING_BY_ID[id])==='lesson'));
 return {...base,status:'prepared',contentVersion:CURRICULUM_VERSION,ruleVersion,planIds,cursor:0,records:[],priorItemIds:previousLearningIds(sessions),pending:{support:'none',heard:false},introDone,feedback:false,updatedAt:base.createdAt};
}
export function currentLearningItem(s){
 return s&&KINDS.includes(s.kind)&&s.status==='prepared'&&s.introDone&&!s.feedback?LEARNING_BY_ID[s.planIds[s.cursor]]??null:null;
}
export function recordLearning(s,item,input,time){
 if(currentLearningItem(s)?.id!==item.id)return null;
 return makeExerciseRecord(s,item,input,time);
}
export function appendLearning(s,r,time){
 const item=LEARNING_BY_ID[r.itemId],feedback=item.phase!=='checkpoint';
 return {...s,records:[...s.records,r],cursor:s.cursor+1,pending:{support:'none',heard:false},feedback,updatedAt:time};
}
export function validLearningSequence(s,sessions,reviewRecords){
 const keys=['sessionId','profileId','kind','target','variant','filterSkill','status','contentVersion','ruleVersion','planIds','cursor','records','priorItemIds','pending','introDone','feedback','createdAt','updatedAt'];
 if(!s||Object.keys(s).length!==keys.length||keys.some(k=>!Object.hasOwn(s,k))||!KINDS.includes(s.kind)||!((s.contentVersion===BASE_VERSION&&s.ruleVersion===BASE_RULE)||(s.contentVersion===R4_CONTENT_VERSION&&[R4_RULE,DAILY_RULE_VERSION].includes(s.ruleVersion))||(s.contentVersion===R6_CONTENT_VERSION&&[R6A_RULE,R6A_DAILY_RULE_VERSION].includes(s.ruleVersion))||(s.contentVersion===CURRICULUM_VERSION&&[REVIEW_RULE_VERSION,CURRENT_DAILY_RULE_VERSION].includes(s.ruleVersion)))||
 !Array.isArray(s.records)||s.records.length>100||!Array.isArray(s.planIds)||s.cursor!==s.records.length||s.cursor>s.planIds.length||!Array.isArray(s.priorItemIds)||JSON.stringify(s.priorItemIds)!==JSON.stringify(previousLearningIds(sessions))||
 typeof s.introDone!=='boolean'||typeof s.feedback!=='boolean'||(!s.introDone&&s.cursor!==0))return false;
 const expected=planLearning(s,sessions,reviewRecords);
 if(!expected?.length||JSON.stringify(s.planIds)!==JSON.stringify(expected))return false;
 if((s.kind==='review'||s.kind==='free'||s.variant==='checkpoint'||(s.kind==='daily'&&!s.planIds.some(id=>dailyItemMode(s,LEARNING_BY_ID[id])==='lesson')))&&!s.introDone)return false;
 let replay={...s,status:'prepared',cursor:0,records:[],introDone:true,feedback:false};
 for(let index=0;index<s.records.length;index++){
  const r=s.records[index],i=LEARNING_BY_ID[expected[index]];
  if(!i||!validRecord(replay,i,r)||r.answeredAt>s.updatedAt)return false;
  replay={...replay,records:[...replay.records,r],cursor:index+1};
 }
 if(s.feedback&&(!s.records.length||LEARNING_BY_ID[s.records.at(-1).itemId].phase==='checkpoint'))return false;
 if(!s.pending||Object.keys(s.pending).length!==2||!['none','help','transcript'].includes(s.pending.support)||typeof s.pending.heard!=='boolean')return false;
 const current=LEARNING_BY_ID[s.planIds[s.cursor]];
 if((s.feedback||!s.introDone||!current)&&(s.pending.support!=='none'||s.pending.heard))return false;
 if((s.pending.heard||s.pending.support==='transcript')&&!current?.audioText)return false;
 if(['completed','ended'].includes(s.status))return !s.feedback&&s.pending.support==='none'&&!s.pending.heard&&(s.status==='ended'||s.cursor===s.planIds.length);
 return s.cursor<s.planIds.length||s.feedback;
}
export function learningEvidence(s){
 return s.records.map(r=>{
  const i=LEARNING_BY_ID[r.itemId];
  const mode=s.kind==='daily'?dailyItemMode(s,i):i.evidenceRule==='practice-only'?'free':s.kind==='review'?'review':s.kind==='free'?'free':i.phase==='checkpoint'?'checkpoint':'lesson';
  return {eventId:s.sessionId+':'+r.itemId,profileId:s.profileId,sessionId:s.sessionId,itemId:r.itemId,objectiveId:i.objectiveId,objectiveIds:[i.objectiveId],skill:i.skill,subskill:i.subskill,band:i.band,direction:i.direction,mode,outcome:r.outcome,support:r.support,guessed:r.guessed,repeated:r.repeated,heard:r.heard,independent:['checkpoint','review'].includes(mode)&&independent(r)&&i.evidenceRule!=='practice-only',recordedAt:r.answeredAt,schemaVersion:3,contentVersion:s.contentVersion,rubricCount:r.rubricCount};
 });
}
// Initial enrollment from a real lesson/checkpoint attempt only. Existing records change only through due review commits.
export function applyLearningSchedule(records,s){
 if(s.kind==='daily'){
  const subset=mode=>s.records.filter(r=>dailyItemMode(s,LEARNING_BY_ID[r.itemId])===mode);
  // Only actual due-review answers and genuine lesson attempts reach the existing scheduler.
  const reviewed=applyLearningSchedule(records,{...s,kind:'review',records:subset('review')});
  return applyLearningSchedule(reviewed,{...s,kind:'subject',records:subset('lesson')});
 }
 const map=new Map(records.map(r=>[r.key,r]));
 if(s.kind==='free')return records;
 if(s.kind==='review'){
  for(const r of s.records){
   const i=LEARNING_BY_ID[r.itemId],key=reviewKey(i),old=map.get(key),eventId=s.sessionId+':'+r.itemId;
   if(!old||old.lastEventId===eventId||old.dueAt>s.createdAt||!usable(r))continue;
   const stage=r.outcome==='matched'?Math.min(old.stage+1,delay.length-1):Math.max(0,old.stage-1);
   map.set(key,{...old,stage,dueAt:dateAfter(r.answeredAt,r.outcome==='matched'?delay[stage]:10*60000),attempts:old.attempts+1,lastEventId:eventId,lastReviewedAt:r.answeredAt,lastItemId:i.id,lastOutcome:r.outcome});
  }
 }else{
  // Prefer unassisted checkpoint over lesson for new direction. Skips/assistance never seed.
  const seeds=new Map();
  for(const r of s.records){
   const i=LEARNING_BY_ID[r.itemId],key=reviewKey(i);
   if(i.evidenceRule==='practice-only'||!usable(r)||!itemsFor(catalogueFor(s.ruleVersion),i.objectiveId,'review').some(x=>x.direction===i.direction)||map.has(key))continue;
   const old=seeds.get(key);
   if(!old||i.phase==='checkpoint')seeds.set(key,r);
  }
  for(const [key,r] of seeds){
   const i=LEARNING_BY_ID[r.itemId];
   map.set(key,{key,objectiveId:i.objectiveId,direction:i.direction,stage:0,dueAt:dateAfter(r.answeredAt,r.outcome==='matched'?delay[0]:10*60000),attempts:0,lastEventId:s.sessionId+':'+r.itemId,lastReviewedAt:null,lastItemId:null,lastOutcome:'seeded',seededAt:r.answeredAt});
  }
 }
 return [...map.values()].sort((a,b)=>a.key.localeCompare(b.key));
}
export function learningStates(evidence){
 const states={};
 for(const o of OBJECTIVES){
  const dirs=[...new Set(LEARNING_ITEMS.filter(i=>i.objectiveId===o.id&&i.type!=='open').map(i=>i.direction))];
  const observations=evidence.filter(e=>e.objectiveId===o.id);
  const facets=dirs.map(direction=>{
   const es=observations.filter(e=>e.direction===direction&&e.independent&&['matched','unmatched'].includes(e.outcome)).sort((a,b)=>a.recordedAt.localeCompare(b.recordedAt));
   const last=es.at(-1),matches=es.filter(e=>e.outcome==='matched'),families=new Set(matches.map(e=>LEARNING_BY_ID[e.itemId]?.familyId).filter(Boolean));
   let state=observations.some(e=>e.direction===direction&&e.mode==='lesson'&&['matched','unmatched'].includes(e.outcome))?'Learning':'Unknown';
   if(last?.outcome==='unmatched')state='Learning';
   else if(last){state='Familiar';if(families.size>=2)state='Practiced';if(families.size>=3&&matches.some(e=>e.mode==='review')&&Date.parse(matches.at(-1).recordedAt)-Date.parse(matches[0].recordedAt)>=day)state='Mastered';}
   return {direction,state,independent:es.length,matched:matches.length};
  });
  const state=facets.length&&facets.every(f=>f.state==='Mastered')?'Mastered':facets.some(f=>f.state==='Learning')?'Learning':facets.length&&facets.every(f=>['Practiced','Mastered'].includes(f.state))?'Practiced':facets.some(f=>f.state!=='Unknown')?'Familiar':'Unknown';
  states[o.id]={state,facets,selfReports:observations.filter(e=>e.outcome==='selfReported').length};
 }
 return states;
}
export function unitProgress(sessions,unitId=UNIT.id){
 const related=sessions.filter(s=>s.kind==='unit'&&s.target===unitId);
 return {completed:related.some(s=>s.status==='completed'&&s.variant==='full'),checkpointCompleted:related.some(s=>s.status==='completed'&&s.records.some(r=>LEARNING_BY_ID[r.itemId].phase==='checkpoint')),attempts:related.length};
}
