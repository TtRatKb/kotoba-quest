/* Journey R2 independent, file-only profile. No browser storage/account APIs. */
import {supportedPlacementVersion,SKILLS,newPlacement,currentItem,makeRecord,validSequence,evidenceFor} from '../core/placement.mjs';
import {evaluateItem,normalizeFor,acceptedFor} from '../core/evaluate.mjs';
import {LEARNING_BY_ID,makeLearningSession,currentLearningItem,recordLearning,appendLearning,validLearningSequence,learningEvidence,applyLearningSchedule,MAX_LEARNING_SESSIONS} from '../core/learning.mjs';
export const SCHEMA='kotoba-journey-profile';
export const VERSION=4;
export const MAX_PLACEMENTS=8;
export const MAX_FILE_BYTES=2*1024*1024;
export const LOCALES=Object.freeze(['de','en']);
export const START_BANDS=Object.freeze(['N5','N4','N3','N2']);
export const VARIANTS=Object.freeze(['quick','detailed']);
export const DAILY_MINUTES=Object.freeze([5,10,20,30,45]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isId=x=>typeof x==='string'&&uuid.test(x);
const exact=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const newer=(a,b)=>a>b?a:b;
const defaultId=()=>globalThis.crypto.randomUUID();
const defaultTime=()=>new Date().toISOString();
const clone=x=>JSON.parse(JSON.stringify(x));
export function createProfile({id=defaultId(),now=defaultTime()}={}){
 if(!isId(id)||!iso(now))throw Error('Invalid profile identity');
 return {schema:SCHEMA,schemaVersion:VERSION,profileId:id,revision:0,createdAt:now,updatedAt:now,
  preferences:{uiLanguage:'de',answerLanguage:'de',adventureVisible:true,dailyMinutes:20,selfReportedStart:null,focusSkill:null,focusBand:null,furigana:false},
  answerVariants:[],evidence:[],reviewRecords:[],placements:[],learningSessions:[],activeSession:null};
}
export function validateProfile(p){
 if(!exact(p,['schema','schemaVersion','profileId','revision','createdAt','updatedAt','preferences','evidence','reviewRecords','placements','learningSessions','answerVariants','activeSession']))return 'invalidShape';
 if(p.schema!==SCHEMA||p.schemaVersion!==VERSION)return 'unsupportedVersion';
 if(!isId(p.profileId)||!Number.isSafeInteger(p.revision)||p.revision<0||p.revision>=Number.MAX_SAFE_INTEGER||!iso(p.createdAt)||!iso(p.updatedAt)||p.updatedAt<p.createdAt)return 'invalidIdentity';
 const v=p.preferences;
 if(!exact(v,['uiLanguage','answerLanguage','adventureVisible','dailyMinutes','selfReportedStart','focusSkill','focusBand','furigana'])||typeof v.furigana!=='boolean'||!LOCALES.includes(v.uiLanguage)||!LOCALES.includes(v.answerLanguage)||typeof v.adventureVisible!=='boolean'||!DAILY_MINUTES.includes(v.dailyMinutes)||!(v.selfReportedStart===null||START_BANDS.includes(v.selfReportedStart))||!(v.focusSkill===null||SKILLS.includes(v.focusSkill))||!(v.focusBand===null||START_BANDS.includes(v.focusBand)))return 'invalidPreferences';
 if(!validVariants(p.answerVariants,p))return 'invalidShape';
 if(!Array.isArray(p.evidence)||!Array.isArray(p.reviewRecords)||!Array.isArray(p.placements)||p.placements.length>MAX_PLACEMENTS||!Array.isArray(p.learningSessions)||p.learningSessions.length>MAX_LEARNING_SESSIONS)return 'unsupportedLearningData';
 const seen=[],sessionIds=new Set(),expectedEvidence=[];let priorEnd=p.createdAt;
 for(const placement of p.placements){
  if(!validPlacement(p,placement,seen,true)||sessionIds.has(placement.sessionId)||placement.createdAt<priorEnd)return 'invalidSession';
  priorEnd=placement.updatedAt;sessionIds.add(placement.sessionId);seen.push(...placement.records.map(r=>r.itemId));expectedEvidence.push(...evidenceFor(placement));
 }
 let schedule=[],earlier=[];
 for(const session of p.learningSessions){
  if(!validLearning(p,session,earlier,schedule,true)||sessionIds.has(session.sessionId))return 'invalidSession';
  sessionIds.add(session.sessionId);expectedEvidence.push(...learningEvidence(session));schedule=applyLearningSchedule(schedule,session);earlier.push(session);
 }
 const chronological=[...p.placements,...p.learningSessions].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.updatedAt.localeCompare(b.updatedAt));
 priorEnd=p.createdAt;
 for(const session of chronological){if(session.createdAt<priorEnd)return 'invalidSession';priorEnd=session.updatedAt;}
 const order=xs=>[...xs].sort((a,b)=>String(a.eventId).localeCompare(String(b.eventId)));
 if(digest(order(p.evidence))!==digest(order(expectedEvidence))||digest(p.reviewRecords)!==digest(schedule))return 'unsupportedLearningData';
 const active=p.activeSession;
 if(active!==null&&(sessionIds.has(active.sessionId)||active.createdAt<priorEnd||
 (active.kind==='placement'?p.placements.length>=MAX_PLACEMENTS||!validPlacement(p,active,seen,false):p.learningSessions.length>=MAX_LEARNING_SESSIONS||!validLearning(p,active,earlier,schedule,false))))return 'invalidSession';
 return null;
}
function validLearning(p,s,earlier,schedule,finished){
 return !!s&&isId(s.sessionId)&&s.sessionId!==p.profileId&&s.profileId===p.profileId&&
 (finished?['completed','ended']:['prepared','paused']).includes(s.status)&&iso(s.createdAt)&&iso(s.updatedAt)&&
 s.createdAt>=p.createdAt&&s.updatedAt>=s.createdAt&&s.updatedAt<=p.updatedAt&&s.createdAt>=(earlier.at(-1)?.updatedAt??p.createdAt)&&validLearningSequence(s,earlier,schedule);
}
function validPlacement(p,s,prior,finished){
 if(!exact(s,['sessionId','profileId','kind','variant','status','cursor','contentVersion','ruleVersion','startBand','includeOpen','priorItemIds','records','pending','createdAt','updatedAt'])||
 !isId(s.sessionId)||s.sessionId===p.profileId||s.profileId!==p.profileId||s.kind!=='placement'||!VARIANTS.includes(s.variant)||
 !(finished?['completed','ended']:['prepared','paused']).includes(s.status)||!supportedPlacementVersion(s)||
 !START_BANDS.includes(s.startBand)||typeof s.includeOpen!=='boolean'||!Array.isArray(s.records)||s.records.length>150||s.cursor!==s.records.length||
 !Array.isArray(s.priorItemIds)||digest(s.priorItemIds)!==digest([...new Set(prior)].sort())||
 !iso(s.createdAt)||!iso(s.updatedAt)||s.createdAt<p.createdAt||s.updatedAt<s.createdAt||s.updatedAt>p.updatedAt)return false;
 if(!validSequence(s)||s.records.some(r=>r.answeredAt>s.updatedAt))return false;
 const next=currentItem({...s,status:'prepared'});
 if(!exact(s.pending,['support','heard'])||!['none','help','transcript'].includes(s.pending.support)||typeof s.pending.heard!=='boolean'||((finished||!next?.audioText)&&(s.pending.heard||s.pending.support==='transcript'))||(finished&&s.pending.support!=='none'))return false;
 return finished?(s.status==='ended'||next===null):!!next;
}
function replace(p,patch,now){
 if(validateProfile(p))throw Error('Invalid source profile');
 const next={...p,...patch,revision:p.revision+1,updatedAt:newer(now,p.updatedAt)};
 if(validateProfile(next))throw Error('Invalid profile change');
 return next;
}
const variantLanguage=(item,language)=>item.answerLocale==='target'?language:'ja';
function validVariants(variants,p){
 if(!Array.isArray(variants)||variants.length>100)return false;
 const seen=new Set();
 return variants.every(v=>{
  const item=LEARNING_BY_ID[v?.itemId];
  if(!exact(v,['itemId','language','text','createdAt'])||item?.type!=='typed'||item.phase==='checkpoint'||!['de','en','ja'].includes(v.language)||variantLanguage(item,v.language)!==v.language||(item.answerLocale==='target'&&!LOCALES.includes(v.language))||typeof v.text!=='string'||!v.text.trim()||v.text.length>300||!iso(v.createdAt)||v.createdAt<p.createdAt||v.createdAt>p.updatedAt||evaluateItem(item,v.text,v.language)==='matched')return false;
  const key=v.itemId+'|'+v.language+'|'+normalizeFor(item,v.text);if(seen.has(key)||!normalizeFor(item,v.text))return false;seen.add(key);return true;
 });
}
export function addAnswerVariant(p,itemId,text,language,confirmed,now=defaultTime()){
 const item=LEARNING_BY_ID[itemId],s=p.activeSession,r=s?.records.at(-1);
 if(!confirmed||!s?.feedback||r?.itemId!==itemId||r.outcome!=='unmatched'||item?.type!=='typed'||typeof text!=='string'||!LOCALES.includes(language)||r.language!==language)return p;
 const time=newer(now,p.updatedAt),variant={itemId,language:variantLanguage(item,language),text:text.trim(),createdAt:time};
 const answerVariants=[...p.answerVariants,variant];
 return validVariants(answerVariants,{...p,updatedAt:time})?replace(p,{answerVariants},time):p;
}
export function removeAnswerVariant(p,index,now=defaultTime()){
 return Number.isInteger(index)&&index>=0&&index<p.answerVariants.length?replace(p,{answerVariants:p.answerVariants.filter((_,i)=>i!==index)},now):p;
}
export function setPreferences(p,patch,now=defaultTime()){
 const allowed=Object.keys(p.preferences);
 if(Object.keys(patch).some(k=>!allowed.includes(k)))throw Error('Unsupported preference');
 if(Object.entries(patch).every(([k,v])=>p.preferences[k]===v))return p;
 return replace(p,{preferences:{...p.preferences,...patch}},now);
}
export function prepareSession(p,variant,{id=defaultId(),now=defaultTime(),includeOpen=false,startBand=p.preferences.selfReportedStart??'N3'}={}){
 if(p.activeSession)throw Error('A session already exists');
 if(p.placements.length>=MAX_PLACEMENTS)throw Error('Placement limit reached');
 const time=newer(now,p.updatedAt);
 const base={sessionId:id,profileId:p.profileId,kind:'placement',variant,status:'prepared',createdAt:time};
 return replace(p,{activeSession:newPlacement(base,startBand,includeOpen,p.placements.flatMap(s=>s.records.map(r=>r.itemId)),time)},time);
}
export function setSessionStatus(p,status,now=defaultTime()){
 if(!p.activeSession||!['prepared','paused'].includes(status))throw Error('Invalid session transition');
 if(p.activeSession.status===status)return p;
 const time=newer(now,p.updatedAt);
 return replace(p,{activeSession:{...p.activeSession,status,updatedAt:time}},time);
}
function finalize(p,s,status,time){
 const placement={...s,status,updatedAt:time};
 return replace(p,{activeSession:null,placements:[...p.placements,placement],evidence:[...p.evidence,...evidenceFor(placement)]},time);
}
export function markPlacementSupport(p,itemId,kind,now=defaultTime()){
 const s=p.activeSession,item=currentItem(s);
 if(!item||item.id!==itemId||!['help','transcript','heard'].includes(kind)||(kind!=='help'&&!item.audioText))return p;
 const pending={...s.pending};
 if(kind==='heard')pending.heard=true;
 else if(kind==='transcript'||pending.support==='none')pending.support=kind;
 if(digest(pending)===digest(s.pending))return p;
 const time=newer(now,p.updatedAt);
 return replace(p,{activeSession:{...s,pending,updatedAt:time}},time);
}
export function submitPlacement(p,itemId,input,now=defaultTime()){
 const s=p.activeSession,item=currentItem(s);
 if(!item||item.id!==itemId)return {ok:false,error:'invalidResponse'};
 const time=newer(now,p.updatedAt),r=makeRecord(s,item,input,time);if(!r)return {ok:false,error:'invalidResponse'};
 const next={...s,records:[...s.records,r],cursor:s.cursor+1,pending:{support:'none',heard:false},updatedAt:time};
 return {ok:true,profile:currentItem(next)?replace(p,{activeSession:next},time):finalize(p,next,'completed',time)};
}
export function cancelSession(p,now=defaultTime()){
 if(!p.activeSession)return p;
 if(p.activeSession.kind!=='placement')return endLearning(p,now);
 const s={...p.activeSession,status:'prepared'},item=currentItem(s),time=newer(now,p.updatedAt);
 // An exposed question counts as skipped, never as incorrect; keep it in the exposure history.
 const r=item?makeRecord(s,item,{outcome:'skipped',language:p.preferences.answerLanguage},time):null;
 const next=r?{...s,records:[...s.records,r],cursor:s.cursor+1,pending:{support:'none',heard:false}}:{...s,pending:{support:'none',heard:false}};
 return finalize(p,next,'ended',time);
}
export function startLearning(p,kind,target,variant,{filterSkill=null,id=defaultId(),now=defaultTime()}={}){
 if(p.activeSession||p.learningSessions.length>=MAX_LEARNING_SESSIONS)throw Error('Learning session unavailable');
 const time=newer(now,p.updatedAt);
 const s=makeLearningSession({sessionId:id,profileId:p.profileId,kind,target,variant,filterSkill,createdAt:time},p.learningSessions,p.reviewRecords);
 return replace(p,{activeSession:s},time);
}
export function beginLearning(p,now=defaultTime()){
 const s=p.activeSession;if(!s||s.kind==='placement'||s.status!=='prepared'||s.introDone)return p;
 const time=newer(now,p.updatedAt);return replace(p,{activeSession:{...s,introDone:true,updatedAt:time}},time);
}
function finalizeLearning(p,s,status,time){
 const session={...s,status,feedback:false,pending:{support:'none',heard:false},updatedAt:time};
 return replace(p,{activeSession:null,learningSessions:[...p.learningSessions,session],evidence:[...p.evidence,...learningEvidence(session)],reviewRecords:applyLearningSchedule(p.reviewRecords,session)},time);
}
export function submitLearning(p,itemId,input,now=defaultTime()){
 const s=p.activeSession,item=currentLearningItem(s);
 if(!item||item.id!==itemId)return {ok:false,error:'invalidResponse'};
 const time=newer(now,p.updatedAt);
 // A personal synonym is an explicitly assisted practice match, never independent evidence.
 let scoringItem=item,scoringSession=s;
 if(['journey-review-v2','journey-daily-v1','journey-review-v3','journey-daily-v2','journey-review-v4','journey-daily-v3'].includes(s.ruleVersion)&&item.phase!=='checkpoint'&&item.type==='typed'&&input?.outcome===undefined&&evaluateItem(item,input.response,input.language??'de')==='unmatched'){
  const language=input.language??'de',alias=p.answerVariants.find(v=>v.itemId===item.id&&v.language===variantLanguage(item,language)&&normalizeFor(item,v.text)===normalizeFor(item,input.response));
  if(alias){scoringItem={...item,accepted:item.answerLocale==='target'?{...item.accepted,[language]:[...acceptedFor(item,language),alias.text]}:[...item.accepted,alias.text]};scoringSession={...s,pending:{...s.pending,support:s.pending.support==='transcript'?'transcript':'help'}};}
 }
 const r=recordLearning(scoringSession,scoringItem,input,time);if(!r)return {ok:false,error:'invalidResponse'};
 const next=appendLearning(s,r,time);
 return {ok:true,profile:next.cursor===next.planIds.length&&!next.feedback?finalizeLearning(p,next,'completed',time):replace(p,{activeSession:next},time)};
}
export function advanceLearning(p,now=defaultTime()){
 const s=p.activeSession;if(!s||s.kind==='placement'||s.status!=='prepared'||!s.feedback)return p;
 const time=newer(now,p.updatedAt),next={...s,feedback:false,updatedAt:time};
 return next.cursor===next.planIds.length?finalizeLearning(p,next,'completed',time):replace(p,{activeSession:next},time);
}
export function markLearningSupport(p,itemId,kind,now=defaultTime()){
 const s=p.activeSession,item=currentLearningItem(s);
 if(!item||item.id!==itemId||!['help','transcript','heard'].includes(kind)||(kind!=='help'&&!item.audioText))return p;
 const pending={...s.pending};
 if(kind==='heard')pending.heard=true;else if(kind==='transcript'||pending.support==='none')pending.support=kind;
 if(digest(pending)===digest(s.pending))return p;
 const time=newer(now,p.updatedAt);return replace(p,{activeSession:{...s,pending,updatedAt:time}},time);
}
function endLearning(p,now){
 const s={...p.activeSession,status:'prepared'},item=currentLearningItem(s),time=newer(now,p.updatedAt);
 const r=item?recordLearning(s,item,{outcome:'skipped',language:p.preferences.answerLanguage},time):null;
 return finalizeLearning(p,r?appendLearning(s,r,time):s,'ended',time);
}
// Explicit, lossless upgrade of an R1 file only. R1 never had learning records.
function upgradeR1(p){
 if(!exact(p,['schema','schemaVersion','profileId','revision','createdAt','updatedAt','preferences','evidence','reviewRecords','placements','activeSession'])||
 ![p.evidence,p.reviewRecords,p.placements].every(x=>Array.isArray(x)&&x.length===0))return null;
 const s=p.activeSession;
 if(s!==null&&(!exact(s,['sessionId','profileId','kind','variant','status','cursor','contentVersion','createdAt','updatedAt'])||s.cursor!==0||s.contentVersion!==null||!['prepared','paused'].includes(s.status)))return null;
 if(!exact(p.preferences,['uiLanguage','answerLanguage','adventureVisible','dailyMinutes','selfReportedStart']))return null;
 const upgraded={...p,schemaVersion:VERSION,learningSessions:[],answerVariants:[],preferences:{...p.preferences,focusSkill:null,focusBand:null,furigana:false},activeSession:s===null?null:newPlacement(s,p.preferences.selfReportedStart??'N3',false,[],s.updatedAt)};
 return validateProfile(upgraded)?null:upgraded;
}
export function exportProfile(p){
 if(validateProfile(p))throw Error('Invalid profile');
 return JSON.stringify(p,null,2)+'\n';
}
export function parseProfile(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_FILE_BYTES)return {ok:false,error:'fileTooLarge'};
 let p;try{p=JSON.parse(text);}catch{return {ok:false,error:'invalidJson'};}
 try{if(p&&typeof p==='object'&&Object.hasOwn(p,'schema')){
  if(p.schema!==SCHEMA||![1,2,3,VERSION].includes(p.schemaVersion))return {ok:false,error:'unsupportedVersion'};
  if(p.schemaVersion===2){if(!exact(p,['schema','schemaVersion','profileId','revision','createdAt','updatedAt','preferences','evidence','reviewRecords','placements','activeSession'])||!exact(p.preferences,['uiLanguage','answerLanguage','adventureVisible','dailyMinutes','selfReportedStart','focusSkill','focusBand']))return {ok:false,error:'invalidShape'};const upgraded={...p,schemaVersion:VERSION,learningSessions:[],answerVariants:[],preferences:{...p.preferences,furigana:false}};return validateProfile(upgraded)?{ok:false,error:'invalidShape'}:{ok:true,profile:upgraded,upgraded:true};}
  if(p.schemaVersion===3){if(!exact(p,['schema','schemaVersion','profileId','revision','createdAt','updatedAt','preferences','evidence','reviewRecords','placements','learningSessions','activeSession'])||!exact(p.preferences,['uiLanguage','answerLanguage','adventureVisible','dailyMinutes','selfReportedStart','focusSkill','focusBand']))return {ok:false,error:'invalidShape'};const upgraded={...p,schemaVersion:VERSION,answerVariants:[],preferences:{...p.preferences,furigana:false}};return validateProfile(upgraded)?{ok:false,error:'invalidShape'}:{ok:true,profile:upgraded,upgraded:true};}
  if(p.schemaVersion===1){const upgraded=upgradeR1(p);return upgraded?{ok:true,profile:upgraded,upgraded:true}:{ok:false,error:'invalidShape'};}
 }
 const error=validateProfile(p);return error?{ok:false,error}:{ok:true,profile:p};
 }catch{return {ok:false,error:'invalidShape'};}
}
// Stable semantic comparison independent of JSON key order.
function canonical(x){return Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;}
const digest=p=>JSON.stringify(canonical(p));
export function previewImport(current,text){
 const parsed=parseProfile(text);if(!parsed.ok)return parsed;
 const candidate=parsed.profile;
 let conflict='differentProfile';
 if(current.profileId===candidate.profileId){
  conflict=digest(current)===digest(candidate)?'identical':candidate.revision<current.revision?'olderRevision':candidate.revision>current.revision?'newerRevision':'divergentRevision';
 }
 return {ok:true,conflict,candidate,upgraded:!!parsed.upgraded,baseline:digest(current),reviewedCandidate:digest(candidate)};
}
export function acceptImport(current,preview,confirmed){
 if(!confirmed||!preview?.ok||preview.baseline!==digest(current)||validateProfile(preview.candidate)||preview.reviewedCandidate!==digest(preview.candidate))return {ok:false,error:'importChanged'};
 return {ok:true,profile:preview.conflict==='identical'&&digest(current)===digest(preview.candidate)?current:clone(preview.candidate)};
}
