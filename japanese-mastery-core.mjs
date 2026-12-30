/* K7 evidence from bounded independent tasks only. No account data or global competency scoring. */
import {FORMS,SKILLS,CHALLENGES} from './content/mastery/forms-v1.mjs';
export {FORMS,SKILLS,CHALLENGES};
export const SCHEMA='kotoba-mastery-report-v1',CATALOG='editorial-parallel-v1',MAX_REPORT=65536;
const statuses=['matched','not-matched','assisted','unobserved','self-report'];
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const norm=v=>String(v??'').normalize('NFKC').trim().toLocaleLowerCase('de-DE').replace(/\s+/g,' ').replace(/[.!?。！？]+$/u,'');
const emptyResult=id=>({id,status:'unobserved',criteria:[],voice:null});
const fresh=()=>({supported:false,voice:null});
const clone=s=>structuredClone(s);
export const itemFor=s=>FORMS[s.form]?.[s.index]||null;
export function beginAssessment(form,id,{familiar=false,date=new Date().toISOString()}={}){
 if(!Object.hasOwn(FORMS,form))throw Error('Unknown assessment form');
 return {form,id,familiar:!!familiar,date,index:0,phase:'answer',results:[],current:fresh(),endedEarly:false};
}
export function showListeningText(s){
 return s.phase==='answer'&&itemFor(s)?.skill==='Listening'?{...s,current:{...s.current,supported:true}}:s;
}
export function completedPlayback(s,itemId,label){
 if(s.phase!=='answer'||itemFor(s)?.id!==itemId||itemFor(s)?.skill!=='Listening'||typeof label!=='string'||!label.trim()||label.length>160)return s;
 const prior=s.current.voice;
 return {...s,current:{...s.current,voice:{label:prior&&prior.label!==label?'mixed':label,plays:Math.min(1000,(prior?.plays||0)+1)}}};
}
function finishItem(s,result){return {...s,phase:'feedback',results:[...s.results,result]};}
export function submitClosed(s,value){
 const item=itemFor(s);
 if(s.phase!=='answer'||!item||item.kind==='open'||!norm(value))return s;
 if(item.kind==='choice'&&!item.options.includes(value))return s;
 if(item.skill==='Listening'&&!s.current.voice&&!s.current.supported)return s;
 const ok=item.kind==='choice'?item.correct===value:item.accepted.some(a=>norm(a)===norm(value));
 const status=s.current.supported?'assisted':ok?'matched':'not-matched';
 return finishItem(s,{id:item.id,status,criteria:[],voice:item.skill==='Listening'&&status!=='assisted'?clone(s.current.voice):null});
}
export function selfCheck(s,attempted,criteria){
 const item=itemFor(s);
 if(s.phase!=='answer'||item?.kind!=='open'||attempted!==true||!Array.isArray(criteria)||criteria.some(c=>!item.criteria.includes(c))||new Set(criteria).size!==criteria.length)return s;
 return finishItem(s,{id:item.id,status:'self-report',criteria:[...criteria],voice:null});
}
export function revealWithoutEvidence(s){
 const item=itemFor(s);if(s.phase!=='answer'||!item)return s;
 return finishItem(s,{id:item.id,status:'assisted',criteria:[],voice:null});
}
export function skip(s){const item=itemFor(s);return s.phase==='answer'&&item?finishItem(s,emptyResult(item.id)):s;}
export function next(s){
 if(s.phase!=='feedback')return s;
 const index=s.index+1;return {...s,index,phase:index===FORMS[s.form].length?'done':'answer',current:fresh()};
}
export function endAssessment(s){
 if(s.phase==='done')return s;
 const results=[...s.results,...FORMS[s.form].slice(s.results.length).map(x=>emptyResult(x.id))];
 return {...s,index:FORMS[s.form].length,phase:'done',results,endedEarly:s.results.length<FORMS[s.form].length};
}
export function makeReport(s){
 if(s.phase!=='done')throw Error('Finish or end the assessment first.');
 return validateReport({schema:SCHEMA,catalog:CATALOG,id:s.id,form:s.form,familiar:s.familiar,date:s.date,endedEarly:s.endedEarly,results:s.results});
}
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{7,79}$/.test(s);
const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString()===d;
export function validateReport(r){
 if(!exact(r,['schema','catalog','id','form','familiar','date','endedEarly','results'])||r.schema!==SCHEMA||r.catalog!==CATALOG||!validId(r.id)||!Object.hasOwn(FORMS,r.form)||typeof r.familiar!=='boolean'||typeof r.endedEarly!=='boolean'||!validDate(r.date)||!Array.isArray(r.results)||r.results.length!==FORMS[r.form].length)throw Error('Report schema, version or fields are invalid.');
 for(const [i,result] of r.results.entries()){
  const item=FORMS[r.form][i];
  if(!exact(result,['id','status','criteria','voice'])||result.id!==item.id||!statuses.includes(result.status)||!Array.isArray(result.criteria)||new Set(result.criteria).size!==result.criteria.length)throw Error('Invalid item evidence.');
  if(item.kind==='open'){
   if(!['self-report','assisted','unobserved'].includes(result.status)||result.criteria.some(c=>!item.criteria.includes(c))||result.status!=='self-report'&&result.criteria.length||result.voice!==null)throw Error('Invalid open-task evidence.');
  }else if(result.status==='self-report'||result.criteria.length)throw Error('Invalid closed-task evidence.');
  const listening=item.skill==='Listening'&&['matched','not-matched'].includes(result.status);
  if(listening){const v=result.voice;if(!exact(v,['label','plays'])||typeof v.label!=='string'||!v.label.trim()||v.label.length>160||!Number.isInteger(v.plays)||v.plays<1||v.plays>1000)throw Error('Independent listening needs completed playback evidence.');}
  else if(result.voice!==null)throw Error('Unexpected playback evidence.');
 }
 // Rebuild object order and only known fields; no raw answers or invented aggregate scores.
 return {schema:SCHEMA,catalog:CATALOG,id:r.id,form:r.form,familiar:r.familiar,date:r.date,endedEarly:r.endedEarly,results:r.results.map(x=>({id:x.id,status:x.status,criteria:[...x.criteria],voice:x.voice?{label:x.voice.label,plays:x.voice.plays}:null}))};
}
export function parseReport(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_REPORT)throw Error('Report is too large (64 KiB maximum).');
 let r;try{r=JSON.parse(text);}catch{throw Error('Invalid report JSON.');}return validateReport(r);
}
export function summarize(report){
 const form=report?FORMS[report.form]:FORMS.A;
 return SKILLS.map(skill=>{
  const items=form.filter(x=>x.skill===skill),rows=items.map(x=>report?.results.find(r=>r.id===x.id)).filter(Boolean);
  return {skill,planned:items.length,independent:rows.filter(r=>['matched','not-matched'].includes(r.status)).length,matched:rows.filter(r=>r.status==='matched').length,
   assisted:rows.filter(r=>r.status==='assisted').length,selfReport:rows.filter(r=>r.status==='self-report').length,unobserved:items.length-rows.filter(r=>r.status!=='unobserved').length,rows};
 });
}
export function compareReports(older,newer){
 const left=summarize(older),right=summarize(newer);
 return SKILLS.map((skill,i)=>{
  const a=left[i],b=right[i];
  let reason='';
  if(skill==='Speaking'||skill==='Writing')reason='Self-report only; no scored comparison.';
  else if(older.date>=newer.date)reason='Reports are not in chronological order.';
  else if(older.form===newer.form||older.familiar||newer.familiar)reason='Same or previously seen form; not a new transfer comparison.';
  else if(a.independent!==a.planned||b.independent!==b.planned||a.planned!==b.planned)reason='Incomplete or supported independent evidence.';
  else if(skill==='Listening'){
   const conditions=x=>JSON.stringify(x.rows.map(r=>r.voice));
   if(a.rows.some(r=>r.voice?.label==='mixed')||b.rows.some(r=>r.voice?.label==='mixed')||conditions(a)!==conditions(b))reason='Playback voice or repeat conditions differ.';
  }
  return {skill,older:a,newer:b,comparable:!reason,reason:reason||'Editorially parallel item counts only; not a validated skill gain.'};
 });
}
export function addReport(entries,report,source='current'){
 const r=validateReport(report),prior=entries.find(x=>x.report.id===r.id);
 if(prior){if(JSON.stringify(prior.report)!==JSON.stringify(r))throw Error('Report ID already exists with different content.');return entries;}
 if(entries.length>=20)throw Error('This page already contains 20 reports. Save your reports and use a new session.');
 return [...entries,{report:r,source:source==='imported'?'imported':'current'}].sort((a,b)=>a.report.date.localeCompare(b.report.date));
}
export function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
