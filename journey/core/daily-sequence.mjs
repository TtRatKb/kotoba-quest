/* Journey Daily v1: frozen selection rules, replayed from the existing session history. */
export const DAILY_RULE_VERSION='journey-daily-v1';
export const R6A_DAILY_RULE_VERSION='journey-daily-v2';
export const CURRENT_DAILY_RULE_VERSION='journey-daily-v3';
export function dailyVariant(variant){
 const m=/^daily-(normal|minimum|comeback)-([1-9]|[1-3][0-9]|4[0-5])-(audio|text)$/.exec(variant);
 if(!m||(m[1]==='minimum'&&Number(m[2])>5))return null;
 return {mode:m[1],minutes:Number(m[2]),audio:m[3]==='audio'};
}
export function taskSeconds(i){
 return (i.type==='open'?120:i.type==='order'?75:i.type==='typed'?60:45)+(i.audioText?30:i.skill==='reading'?30:0);
}
export const isImmersion=i=>['reading','listening','speaking','writing'].includes(i.skill);
export function dailyItemMode(s,i){
 if(i.evidenceRule==='practice-only')return 'free';
 if(i.phase==='review')return 'review';
 return s.target===i.objectiveId?'lesson':'free';
}
export function dailyCategory(s,i){
 return i.phase==='review'?'review':dailyItemMode(s,i)==='lesson'?'lesson':isImmersion(i)?'immersion':'context';
}
export function dailyBlocks(s,byId){
 const blocks={review:{count:0,seconds:0},lesson:{count:0,seconds:0},context:{count:0,seconds:0},immersion:{count:0,seconds:0}};
 for(const id of s.planIds){const i=byId[id],b=blocks[dailyCategory(s,i)];b.count++;b.seconds+=taskSeconds(i);}
 if(blocks.lesson.count)blocks.lesson.seconds+=45;
 return blocks;
}
export function buildDailySequence(s,sessions,reviewIds,catalogue,byId){
 const config=dailyVariant(s.variant);
 if(!config||(s.target!==null&&(!catalogue.some(i=>i.objectiveId===s.target&&i.phase==='lesson')||config.mode==='minimum'))||(s.filterSkill!==null&&!catalogue.some(i=>i.objectiveId===s.target&&i.phase==='lesson'&&i.skill===s.filterSkill)))return null;
 const budget=config.minutes*60,prior=new Map();
 for(const previous of sessions)for(const r of previous.records)if(!['skipped','unavailable'].includes(r.outcome))prior.set(r.itemId,(prior.get(r.itemId)??0)+1);
 const available=i=>config.audio||!i.audioText;
 const chosen=[],used=new Set(),reviewObjectives=new Set();let seconds=0;
 const add=(i,limit=budget,overhead=0)=>{
  if(!i||used.has(i.id)||!available(i)||seconds+taskSeconds(i)+overhead>Math.min(limit,budget))return false;
  chosen.push(i.id);used.add(i.id);seconds+=taskSeconds(i)+overhead;return true;
 };
 // One direction per objective; practice never primes the day's diagnostic review.
 const reviewCap=Math.max(45,Math.floor(budget*(config.mode==='minimum'?.6:config.mode==='comeback'?.25:.4)));
 for(const id of reviewIds){
  const i=byId[id];if(i.objectiveId===s.target)continue;
  if(config.mode==='minimum'&&reviewObjectives.size>=2)break;
  if(add(i,reviewCap))reviewObjectives.add(i.objectiveId);
 }
 const preferredBand=[R6A_DAILY_RULE_VERSION,CURRENT_DAILY_RULE_VERSION].includes(s.ruleVersion)?(catalogue.find(i=>i.objectiveId===s.target)?.band??byId[sessions.flatMap(x=>x.records).filter(r=>!['skipped','unavailable'].includes(r.outcome)).at(-1)?.itemId]?.band):null;
 const sameBand=(a,b)=>preferredBand?Number(b.band===preferredBand)-Number(a.band===preferredBand):0;
 const order=(a,b)=>config.mode==='minimum'?
  Number(!prior.has(a.id))-Number(!prior.has(b.id))||sameBand(a,b)||(prior.get(a.id)??0)-(prior.get(b.id)??0)||a.id.localeCompare(b.id):
  sameBand(a,b)||(prior.get(a.id)??0)-(prior.get(b.id)??0)||a.id.localeCompare(b.id);
 const pool=catalogue.filter(i=>i.phase==='lesson'&&available(i)&&!reviewObjectives.has(i.objectiveId));
 const lessons=pool.filter(i=>i.objectiveId===s.target&&i.evidenceRule!=='practice-only').sort((a,b)=>Number(b.skill===s.filterSkill)-Number(a.skill===s.filterSkill)||order(a,b));
 let lessonIntro=false;
 // A bounded new-learning block, preserving some budget for contextual transfer.
 for(const i of lessons){
  if(add(i,Math.max(seconds+taskSeconds(i)+(lessonIntro?0:45),Math.floor(budget*.76)),lessonIntro?0:45))lessonIntro=true;
  if(seconds>=budget*.55)break;
 }
 const practice=pool.filter(i=>i.objectiveId!==s.target||i.evidenceRule==='practice-only').sort(order);
 const immersion=practice.filter(isImmersion),context=practice.filter(i=>!isImmersion(i));
 // Alternate transfer formats rather than extending the review queue.
 for(let index=0;index<Math.max(immersion.length,context.length);index++){
  add(immersion[index]);add(context[index]);
 }
 // Where the requested focus is the only content, use remaining eligible lesson items.
 for(const i of lessons)if(add(i,budget,lessonIntro?0:45))lessonIntro=true;
 return chosen;
}
