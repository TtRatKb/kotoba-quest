/* Derived daily guidance, never persisted as a second progress ledger. */
import {OBJECTIVES,LEARNING_BY_ID,learningStates,dueRecords,planLearning,MAX_LEARNING_SESSIONS} from './learning.mjs';
import {CURRENT_DAILY_RULE_VERSION,dailyBlocks,dailyItemMode,taskSeconds} from './daily-sequence.mjs';
const dateKey=stamp=>{const d=new Date(stamp);return [d.getFullYear(),d.getMonth(),d.getDate()].join('-');};
const real=r=>!['skipped','unavailable'].includes(r.outcome);
export function dailyProgress(profile,now){
 const today=dateKey(now);let tasks=0,seconds=0;
 for(const session of profile.learningSessions){
  for(const r of session.records){
   if(dateKey(r.answeredAt)!==today||!real(r))continue;
   tasks++;seconds+=taskSeconds(LEARNING_BY_ID[r.itemId]);
  }
  if(session.kind==='daily'&&session.records.find(r=>real(r)&&dailyItemMode(session,LEARNING_BY_ID[r.itemId])==='lesson'&&dateKey(r.answeredAt)===today)&&
     dateKey(session.records.find(r=>real(r)&&dailyItemMode(session,LEARNING_BY_ID[r.itemId])==='lesson').answeredAt)===today)seconds+=45;
 }
 // Estimate only actual answered exercises: no fabricated timer or credit for skips.
 return {tasks,seconds};
}
export function dailyDraft(profile,{now,sessionId,audioAvailable=false,minimum=false,recommendations=[]}){
 now=now<profile.updatedAt?profile.updatedAt:now;
 const progress=dailyProgress(profile,now),due=dueRecords(profile.reviewRecords,now);
 const last=profile.learningSessions.flatMap(s=>s.records).filter(real).at(-1)?.answeredAt;
 const comeback=!!last&&Date.parse(now)-Date.parse(last)>=7*86400000;
 const mode=minimum?'minimum':comeback?'comeback':'normal',goal=minimum?5:profile.preferences.dailyMinutes;
 const remaining=Math.max(0,goal*60-progress.seconds);
 const minutes=Math.floor(remaining/60);
 const common={mode,goal,remaining,progress,due:due.length,comeback,audioAvailable};
 if(profile.activeSession||profile.learningSessions.length>=MAX_LEARNING_SESSIONS||minutes<1)return {...common,session:null,blocks:null};
 const items=Object.values(LEARNING_BY_ID),states=learningStates(profile.evidence);
 const manual=profile.preferences.focusSkill||profile.preferences.focusBand;
 const focus=manual?{skill:profile.preferences.focusSkill,band:profile.preferences.focusBand}:recommendations[0]??{};
 const fits=o=>(!focus.skill||o.skills.includes(focus.skill))&&(!focus.band||o.band===focus.band);
 const eligible=OBJECTIVES.filter(o=>items.some(i=>i.objectiveId===o.id&&i.phase==='lesson'&&i.evidenceRule!=='practice-only'&&(audioAvailable||!i.audioText)));
 const dueSet=new Set(due.map(r=>r.objectiveId));
 const rank={Learning:0,Unknown:1,Familiar:2,Practiced:3,Mastered:4};
 const count=o=>profile.evidence.filter(e=>e.objectiveId===o.id&&e.mode==='lesson'&&['matched','unmatched'].includes(e.outcome)).length;
 const candidates=eligible.filter(o=>!dueSet.has(o.id));
 candidates.sort((a,b)=>Number(fits(b))-Number(fits(a))||Number(states[a.id].state==='Mastered')-Number(states[b.id].state==='Mastered')||count(a)-count(b)||rank[states[a.id].state]-rank[states[b.id].state]||a.id.localeCompare(b.id));
 const target=minimum?null:candidates[0]?.id??null;
 const chosen=candidates[0];
 const targetSkill=target&&focus.skill&&items.some(i=>i.objectiveId===target&&i.phase==='lesson'&&i.skill===focus.skill&&(audioAvailable||!i.audioText))?focus.skill:null;
 const base={kind:'daily',target,variant:'daily-'+mode+'-'+minutes+'-'+(audioAvailable?'audio':'text'),filterSkill:targetSkill,createdAt:now,sessionId,ruleVersion:CURRENT_DAILY_RULE_VERSION};
 let planIds=planLearning(base,profile.learningSessions,profile.reviewRecords);
 if(!planIds?.length&&target){base.target=null;base.filterSkill=null;planIds=planLearning(base,profile.learningSessions,profile.reviewRecords);}
 if(!planIds?.length)return {...common,session:null,blocks:null};
 const session={...base,planIds},blocks=dailyBlocks(session,LEARNING_BY_ID);
 return {...common,session,blocks,focusFallback:!!(focus.skill||focus.band)&&(!chosen||!fits(chosen)),focus:chosen&&fits(chosen)&&!!manual,selectedTarget:blocks.lesson.count?base.target:null,targetNew:!!chosen&&count(chosen)===0};
}
