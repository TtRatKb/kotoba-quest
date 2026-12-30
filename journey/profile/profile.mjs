/* Journey R1 independent, file-only profile. No browser storage/account APIs. */
export const SCHEMA='kotoba-journey-profile';
export const VERSION=1;
export const MAX_FILE_BYTES=256*1024;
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
  preferences:{uiLanguage:'de',answerLanguage:'de',adventureVisible:true,dailyMinutes:20,selfReportedStart:null},
  evidence:[],reviewRecords:[],placements:[],activeSession:null};
}
export function validateProfile(p){
 if(!exact(p,['schema','schemaVersion','profileId','revision','createdAt','updatedAt','preferences','evidence','reviewRecords','placements','activeSession']))return 'invalidShape';
 if(p.schema!==SCHEMA||p.schemaVersion!==VERSION)return 'unsupportedVersion';
 if(!isId(p.profileId)||!Number.isSafeInteger(p.revision)||p.revision<0||p.revision>=Number.MAX_SAFE_INTEGER||!iso(p.createdAt)||!iso(p.updatedAt)||p.updatedAt<p.createdAt)return 'invalidIdentity';
 const v=p.preferences;
 if(!exact(v,['uiLanguage','answerLanguage','adventureVisible','dailyMinutes','selfReportedStart'])||!LOCALES.includes(v.uiLanguage)||!LOCALES.includes(v.answerLanguage)||typeof v.adventureVisible!=='boolean'||!DAILY_MINUTES.includes(v.dailyMinutes)||!(v.selfReportedStart===null||START_BANDS.includes(v.selfReportedStart)))return 'invalidPreferences';
 // R1 has no item catalogue/evidence rules. Reject rather than discard future or forged learning data.
 if(![p.evidence,p.reviewRecords,p.placements].every(x=>Array.isArray(x)&&x.length===0))return 'unsupportedLearningData';
 const s=p.activeSession;
 if(s!==null&&(!exact(s,['sessionId','profileId','kind','variant','status','cursor','contentVersion','createdAt','updatedAt'])||
 !isId(s.sessionId)||s.sessionId===p.profileId||s.profileId!==p.profileId||s.kind!=='placement'||!VARIANTS.includes(s.variant)||!['prepared','paused'].includes(s.status)||s.cursor!==0||s.contentVersion!==null||
 !iso(s.createdAt)||!iso(s.updatedAt)||s.createdAt<p.createdAt||s.updatedAt<s.createdAt||s.updatedAt>p.updatedAt))return 'invalidSession';
 return null;
}
function replace(p,patch,now){
 if(validateProfile(p))throw Error('Invalid source profile');
 const next={...p,...patch,revision:p.revision+1,updatedAt:newer(now,p.updatedAt)};
 if(validateProfile(next))throw Error('Invalid profile change');
 return next;
}
export function setPreferences(p,patch,now=defaultTime()){
 const allowed=Object.keys(p.preferences);
 if(Object.keys(patch).some(k=>!allowed.includes(k)))throw Error('Unsupported preference');
 if(Object.entries(patch).every(([k,v])=>p.preferences[k]===v))return p;
 return replace(p,{preferences:{...p.preferences,...patch}},now);
}
export function prepareSession(p,variant,{id=defaultId(),now=defaultTime()}={}){
 if(p.activeSession)throw Error('A session already exists');
 const time=newer(now,p.updatedAt);
 return replace(p,{activeSession:{sessionId:id,profileId:p.profileId,kind:'placement',variant,status:'prepared',cursor:0,contentVersion:null,createdAt:time,updatedAt:time}},time);
}
export function setSessionStatus(p,status,now=defaultTime()){
 if(!p.activeSession||!['prepared','paused'].includes(status))throw Error('Invalid session transition');
 if(p.activeSession.status===status)return p;
 const time=newer(now,p.updatedAt);
 return replace(p,{activeSession:{...p.activeSession,status,updatedAt:time}},time);
}
export function cancelSession(p,now=defaultTime()){
 return p.activeSession?replace(p,{activeSession:null},now):p;
}
export function exportProfile(p){
 if(validateProfile(p))throw Error('Invalid profile');
 return JSON.stringify(p,null,2)+'\n';
}
export function parseProfile(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_FILE_BYTES)return {ok:false,error:'fileTooLarge'};
 let p;try{p=JSON.parse(text);}catch{return {ok:false,error:'invalidJson'};}
 // Report incompatible schema explicitly, including files with different top-level fields.
 if(p&&typeof p==='object'&&Object.hasOwn(p,'schema')&&(p.schema!==SCHEMA||p.schemaVersion!==VERSION))return {ok:false,error:'unsupportedVersion'};
 const error=validateProfile(p);return error?{ok:false,error}:{ok:true,profile:p};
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
 return {ok:true,conflict,candidate,baseline:digest(current),reviewedCandidate:digest(candidate)};
}
export function acceptImport(current,preview,confirmed){
 if(!confirmed||!preview?.ok||preview.baseline!==digest(current)||validateProfile(preview.candidate)||preview.reviewedCandidate!==digest(preview.candidate))return {ok:false,error:'importChanged'};
 return {ok:true,profile:preview.conflict==='identical'&&digest(current)===digest(preview.candidate)?current:clone(preview.candidate)};
}
