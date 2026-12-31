import {BANK_VERSION as BASE_BANK_VERSION,BANDS,SKILLS,OPEN_SKILLS,ITEMS as BASE_ITEMS} from '../content/placement-bank.mjs';
import {R6B_BANK_VERSION as BANK_VERSION,ALL_PLACEMENT_ITEMS as ITEMS,ALL_PLACEMENT_BY_ID as BY_ID} from '../content/placement-r6b.mjs';
import {R6_BANK_VERSION,ALL_PLACEMENT_ITEMS as R6A_ITEMS} from '../content/placement-r6.mjs';
import {evaluateItem} from './evaluate.mjs';
export {BANK_VERSION,BANDS,SKILLS,OPEN_SKILLS,BY_ID};
const BASE_RULE_VERSION='adaptive-editorial-v1';
const R6A_RULE_VERSION='adaptive-editorial-v2';
export const RULE_VERSION='adaptive-editorial-v3';
export const supportedPlacementVersion=s=>(s.contentVersion===BASE_BANK_VERSION&&s.ruleVersion===BASE_RULE_VERSION)||(s.contentVersion===R6_BANK_VERSION&&s.ruleVersion===R6A_RULE_VERSION)||(s.contentVersion===BANK_VERSION&&s.ruleVersion===RULE_VERSION);
export const LIMITS=Object.freeze({quick:{min:5,max:6},detailed:{min:14,max:18}});
const grouped=items=>Object.fromEntries([...SKILLS,...OPEN_SKILLS].map(s=>[s,items.filter(i=>i.skill===s)]));
const bySkill=grouped(ITEMS),baseBySkill=grouped(BASE_ITEMS),r6aBySkill=grouped(R6A_ITEMS);
const index=b=>BANDS.indexOf(b);
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const order=(items,seed)=>[...items].sort((a,b)=>hash(seed+'|'+a.id)-hash(seed+'|'+b.id)||a.id.localeCompare(b.id));
export const independent=r=>['matched','unmatched'].includes(r.outcome)&&r.support==='none'&&!r.guessed&&!r.repeated;
const validOutcome=['matched','unmatched','unknown','skipped','unavailable','selfReported'];
const recordsFor=(rs,skill)=>rs.filter(r=>BY_ID[r.itemId]?.skill===skill);
function stat(records,band){
 const all=records.filter(r=>BY_ID[r.itemId]?.band===band),usable=all.filter(independent);
 const matched=usable.filter(r=>r.outcome==='matched').length,unmatched=usable.length-matched;
 const typed=usable.filter(r=>BY_ID[r.itemId].type==='typed'&&r.outcome==='matched').length;
 return {band,attempted:all.length,usable:usable.length,matched,unmatched,typed,
   qualified:matched>=3&&matched/usable.length>=.75,
   gap:unmatched>=2&&matched/usable.length<=.5};
}
export function summarizeSkill(records,skill){
 const rs=recordsFor(records,skill);
 const bands=BANDS.map(b=>stat(rs,b));
 const supported=bands.filter(b=>b.qualified).at(-1)?.band??null;
 const gap=bands.find(b=>b.gap&&(!supported||index(b.band)>index(supported)))?.band??null;
 const contradiction=!!supported&&bands.some(b=>b.gap&&index(b.band)<=index(supported));
 const observed=rs.filter(independent);
 const self=rs.filter(r=>r.outcome==='selfReported');
 return {skill,bands,supported,gap,contradiction,attempted:rs.length,independent:observed.length,matched:observed.filter(r=>r.outcome==='matched').length,
 skipped:rs.filter(r=>r.outcome==='skipped'||r.outcome==='unknown').length,unavailable:rs.filter(r=>r.outcome==='unavailable').length,
 assisted:rs.filter(r=>r.support!=='none'||r.guessed).length,repeated:rs.filter(r=>r.repeated).length,
 selfReports:self.length,selfCriteria:self.at(-1)?.rubricCount??null,
 subskills:skill==='grammar'?['grammar','particle','conjugation'].map(subskill=>({subskill,independent:observed.filter(r=>BY_ID[r.itemId].subskill===subskill).length,matched:observed.filter(r=>BY_ID[r.itemId].subskill===subskill&&r.outcome==='matched').length})):[],
 state:!observed.length?'Unknown':observed.some(r=>r.outcome==='unmatched')?'Learning':observed.some(r=>r.outcome==='matched')?'Familiar':'Unknown'};
}
function needsMore(session,skill){
 const count=recordsFor(session.records,skill).length,lim=LIMITS[session.variant];
 if(count<lim.min)return true;
 if(count>=lim.max)return false;
 const s=summarizeSkill(session.records,skill);
 // Further items around an unresolved skill boundary. Missing data remain unknown.
 return !s.supported||(!s.gap&&s.supported!=='N2')||s.contradiction;
}
function targetBands(session,skill){
 const rs=recordsFor(session.records,skill);
 const stats=BANDS.map(b=>stat(rs,b));
 const last=rs.at(-1);let target=index(last?BY_ID[last.itemId].band:session.startBand);
 const current=stats[target];
 if(current.qualified&&target<3)target++;
 else if(current.gap&&target>0)target--;
 else if(current.attempted>=4&&current.usable<2&&target>0)target--;
 // Avoid oscillation on proven boundary; choose more independent questions at the nearest uncertainty.
 const high=stats.findLastIndex(x=>x.qualified),low=stats.findIndex((x,j)=>x.gap&&j>high);
 if(high>=0&&low===high+1&&low>=0)target=stats[low].attempted<stats[high].attempted?low:high;
 return [target,...[0,1,2,3].filter(i=>i!==target).sort((a,b)=>Math.abs(a-target)-Math.abs(b-target)||a-b)].map(i=>BANDS[i]);
}
export function currentItem(session){
 if(!session||session.status==='paused')return null;
 const used=new Set(session.records.map(r=>r.itemId)),prior=new Set(session.priorItemIds);
 const catalogue=session.contentVersion===BASE_BANK_VERSION?baseBySkill:session.contentVersion===R6_BANK_VERSION?r6aBySkill:bySkill;
 // Round-robin strands, stopping each independently once evidence/budget allows.
 const candidates=SKILLS.filter(s=>needsMore(session,s)).sort((a,b)=>recordsFor(session.records,a).length-recordsFor(session.records,b).length||SKILLS.indexOf(a)-SKILLS.indexOf(b));
 for(const skill of candidates){
  const pool=catalogue[skill].filter(i=>!used.has(i.id));if(!pool.length)continue;
  const ranked=targetBands(session,skill);
  // Try novel items in target band before allowing repeated exposure from previous placements.
  for(const allowRepeat of [false,true])for(const band of ranked){
   const subset=pool.filter(i=>i.band===band&&(allowRepeat||!prior.has(i.id)));
   if(subset.length)return order(subset,session.sessionId+'|'+skill+'|'+session.records.length)[0];
  }
 }
 if(!session.includeOpen)return null;
 for(const skill of OPEN_SKILLS){
  if(recordsFor(session.records,skill).length)continue;
  const relevant=skill==='speaking'?'vocabularyProduction':'grammar',summary=summarizeSkill(session.records,relevant);
  const preferred=summary.supported??session.startBand;
  const pool=catalogue[skill];
  return pool.find(i=>i.band===preferred&&!prior.has(i.id))??pool.find(i=>!prior.has(i.id))??pool.find(i=>i.band===preferred);
 }
 return null;
}
export function choiceOrder(session,item){
 return item.options?item.options.map((_,i)=>({id:String(i)})).sort((a,b)=>hash(session.sessionId+'|'+item.id+'|'+a.id)-hash(session.sessionId+'|'+item.id+'|'+b.id)||a.id.localeCompare(b.id)).map(x=>Number(x.id)):[];
}
export function newPlacement(base,startBand,includeOpen,priorItemIds,now){
 return {...base,status:base.status==='paused'?'paused':'prepared',cursor:0,contentVersion:BANK_VERSION,ruleVersion:RULE_VERSION,startBand,includeOpen,priorItemIds:[...new Set(priorItemIds)].sort(),records:[],pending:{support:'none',heard:false},updatedAt:now};
}
export function makeRecord(session,item,input,answeredAt=session.updatedAt){
 const expected=currentItem(session);
 return expected?.id===item.id?makeExerciseRecord(session,item,input,answeredAt):null;
}
export function makeExerciseRecord(session,item,{response,outcome,guessed=false,language='de',rubricCount=null}={},answeredAt=session.updatedAt){
 if(outcome!==undefined&&!['unknown','skipped','unavailable','selfReported'].includes(outcome))return null;
 const assessed=outcome??evaluateItem(item,response,language);
 const record={itemId:item.id,outcome:assessed,support:session.pending.support,guessed,heard:session.pending.heard,language,rubricCount,repeated:session.priorItemIds.includes(item.id),answeredAt};
 return validRecord(session,item,record)?record:null;
}
export function validRecord(session,item,r){
 const keys=['itemId','outcome','support','guessed','heard','language','rubricCount','repeated','answeredAt'];
 if(!r||Object.keys(r).length!==keys.length||keys.some(k=>!Object.hasOwn(r,k))||r.itemId!==item.id||!validOutcome.includes(r.outcome)||!['none','help','transcript'].includes(r.support)||typeof r.guessed!=='boolean'||typeof r.heard!=='boolean'||!['de','en'].includes(r.language)||r.repeated!==session.priorItemIds.includes(item.id))return false;
 if(typeof r.answeredAt!=='string'||!Number.isFinite(Date.parse(r.answeredAt))||new Date(r.answeredAt).toISOString()!==r.answeredAt||r.answeredAt<session.createdAt||r.answeredAt<(session.records.at(-1)?.answeredAt??session.createdAt))return false;
 if(!item.audioText&&(r.heard||r.support==='transcript'||r.outcome==='unavailable'))return false;
 if(item.audioText&&['matched','unmatched'].includes(r.outcome)&&!r.heard&&r.support!=='transcript')return false;
 if(r.outcome==='unavailable'&&r.heard)return false;
 if(r.guessed&&!['matched','unmatched'].includes(r.outcome))return false;
 if(item.type==='open')return (!item.audioText||r.outcome!=='selfReported'||r.heard||r.support==='transcript')&&(['selfReported','skipped','unknown'].includes(r.outcome)||(item.audioText&&r.outcome==='unavailable'))&&(r.outcome==='selfReported'?Number.isInteger(r.rubricCount)&&r.rubricCount>=0&&r.rubricCount<=item.rubric.length:r.rubricCount===null)&&!r.guessed;
 return r.outcome!=='selfReported'&&r.rubricCount===null;
}
// Replay deterministic selection for import validation, no accepted raw answer/transcript stored.
export function validSequence(session){
 let replay={...session,status:'prepared',records:[],cursor:0};
 for(const r of session.records){
  const item=currentItem(replay);if(!item||!validRecord(replay,item,r))return false;
  replay={...replay,records:[...replay.records,r],cursor:replay.cursor+1};
 }
 return true;
}
export function placementSummary(placements){
 // Only the latest submitted observation per family contributes; a repeated attempt never overwrites earlier independent evidence.
 const all=placements.flatMap(p=>p.records);
 return [...SKILLS,...OPEN_SKILLS].map(s=>summarizeSkill(all,s));
}
export function recommendations(summary){
 // Explicit gaps first; otherwise independently unknown skills, then highest sampled band for continued practice.
 return [...summary.filter(s=>SKILLS.includes(s.skill))].sort((a,b)=>Number(!!b.gap)-Number(!!a.gap)||a.independent-b.independent||SKILLS.indexOf(a.skill)-SKILLS.indexOf(b.skill)).slice(0,3).map(s=>({skill:s.skill,band:s.gap??s.supported??null,reason:s.gap?'gap':s.supported?'continue':'unknown'}));
}
export function evidenceFor(placement){
 return placement.records.map(r=>{
  const item=BY_ID[r.itemId];
  return {eventId:placement.sessionId+':'+r.itemId,profileId:placement.profileId,sessionId:placement.sessionId,itemId:r.itemId,objectiveId:item.objectiveId,objectiveIds:[item.objectiveId],skill:item.skill,subskill:item.subskill,band:item.band,direction:item.direction,mode:'placement',outcome:r.outcome,support:r.support,guessed:r.guessed,repeated:r.repeated,heard:r.heard,independent:independent(r),recordedAt:r.answeredAt,schemaVersion:2,contentVersion:placement.contentVersion};
 });
}

// Placement supplies at most single-family evidence for individual objectives.
export function objectiveStates(placements){
 const states={};
 for(const p of placements)for(const r of p.records){
  const item=BY_ID[r.itemId];if(!item)continue;
  const before=states[item.objectiveId];
  if(independent(r))states[item.objectiveId]=r.outcome==='matched'?'Familiar':'Learning';
  else if(!before)states[item.objectiveId]='Unknown';
 }
 return states;
}
