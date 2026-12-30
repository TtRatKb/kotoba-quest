import test from 'node:test';
import assert from 'node:assert/strict';
import {FORMS,SKILLS,CHALLENGES,beginAssessment,itemFor,showListeningText,completedPlayback,submitClosed,selfCheck,revealWithoutEvidence,skip,next,endAssessment,makeReport,parseReport,summarize,compareReports,addReport} from '../japanese-mastery-core.mjs';
import {renderMastery} from '../japanese-mastery-view.mjs';
import {makeQuest,promptForChatGPT} from '../conversation-quest.mjs';
const date='2026-12-29T12:00:00.000Z',later='2026-12-30T12:00:00.000Z';
const start=(form='A',opts={})=>beginAssessment(form,'report-'+form+'-001',{date,...opts});
function complete(form='A',opts={}){
 let s=start(form,opts);
 while(s.phase!=='done'){
  const i=itemFor(s);
  if(opts.skipSkill===i.skill)s=skip(s);
  else if(i.kind==='open')s=selfCheck(s,true,[i.criteria[0]]);
  else{
   if(i.skill==='Listening')s=completedPlayback(s,i.id,opts.voice||'local voice');
   s=submitClosed(s,i.correct??i.accepted[0]);
  }
  s=next(s);
 }
 return makeReport(s);
}
test('parallel forms have twelve original prompts, distinct IDs and equal blueprint',()=>{
 assert.equal(SKILLS.length,6);assert.equal(FORMS.A.length,12);assert.equal(FORMS.B.length,12);
 assert.deepEqual(FORMS.A.map(i=>[i.skill,i.kind]),FORMS.B.map(i=>[i.skill,i.kind]));
 assert.equal(new Set([...FORMS.A,...FORMS.B].map(i=>i.id)).size,24);
 assert.equal(new Set([...FORMS.A,...FORMS.B].map(i=>i.prompt)).size,24);
});
test('unknown evidence is not a zero score',()=>{
 assert(summarize(null).every(s=>s.independent===0&&s.unobserved===s.planned));
 const html=renderMastery();assert(html.includes('Unknown is not zero'));assert(!html.includes('0%'));
});
test('typed normalized target matches, invalid/empty answers and feedback cannot score twice',()=>{
 let s=start();assert.equal(submitClosed(s,''),s);
 s=submitClosed(s,' VORSICHTSHALBER! ');assert.equal(s.results[0].status,'matched');assert.equal(submitClosed(s,'wrong'),s);
 s=next(s);s=submitClosed(s,'unknown');assert.equal(s.results[1].status,'not-matched');
});
test('skip, reveal and early ending remain unobserved or assisted',()=>{
 let s=next(skip(start()));s=next(revealWithoutEvidence(s));const r=makeReport(endAssessment(s));
 assert.equal(r.endedEarly,true);assert.equal(r.results[0].status,'unobserved');assert.equal(r.results[1].status,'assisted');
 assert(r.results.slice(2).every(x=>x.status==='unobserved'));
 assert.equal(summarize(r)[0].independent,0);
});
test('listening cannot produce independent evidence without completed playback; transcript excludes match',()=>{
 let s=start();while(itemFor(s).skill!=='Listening')s=next(skip(s));
 const i=itemFor(s);
 assert.equal(submitClosed(s,i.correct),s);assert.equal(completedPlayback(s,'wrong','voice'),s);
 s=completedPlayback(s,i.id,'voice');
 assert.equal(submitClosed(s,i.correct).results.at(-1).status,'matched');
 s=showListeningText(s);assert.equal(submitClosed(s,i.correct).results.at(-1).status,'assisted');
});
test('speaking and writing are self-report only, invalid criteria rejected',()=>{
 let s=start();while(itemFor(s).kind!=='open')s=next(skip(s));
 const i=itemFor(s);assert.equal(selfCheck(s,false,[]),s);assert.equal(selfCheck(s,true,['invented']),s);assert.equal(submitClosed(s,'anything'),s);
 s=selfCheck(s,true,[i.criteria[0]]);assert.equal(s.results.at(-1).status,'self-report');
 assert.equal(summarize(complete()).find(x=>x.skill==='Speaking').independent,0);
});
test('strict report schema rejects raw answers, invalid states, missing IDs and playback',()=>{
 const r=complete();assert.deepEqual(parseReport(JSON.stringify(r)),r);
 for(const edit of [x=>x.rawAnswer='private',x=>x.results.pop(),x=>x.results[0].status='self-report',x=>x.results[0].id='other',x=>x.results.find(y=>y.voice).voice=null,x=>x.results[0].answer='private']){
  const copy=structuredClone(r);edit(copy);assert.throws(()=>parseReport(JSON.stringify(copy)));
 }
 assert.throws(()=>parseReport(' '.repeat(65537)));
});
test('comparison only new complete editorial forms in order with equal listening conditions',()=>{
 const a=complete(),b=complete('B',{date:later});
 const c=compareReports(a,b);assert.equal(c.filter(x=>x.comparable).length,4);
 assert(c.find(x=>x.skill==='Reading').reason.includes('not a validated skill gain'));
 for(const b of [complete('A',{date:later}),complete('B',{date:later,familiar:true}),complete('B',{date})])assert(compareReports(a,b).every(x=>!x.comparable));
 assert.equal(compareReports(a,complete('B',{date:later,voice:'different'})).find(x=>x.skill==='Listening').comparable,false);
 assert.equal(compareReports(a,complete('B',{date:later,skipSkill:'Reading'})).find(x=>x.skill==='Reading').comparable,false);
});
test('imports are explicit, deduplicated and conflicting report IDs rejected',()=>{
 const r=complete();let entries=addReport([],r,'imported');assert.equal(entries[0].source,'imported');assert.equal(addReport(entries,r),entries);
 const conflict=structuredClone(r);conflict.familiar=true;assert.throws(()=>addReport(entries,conflict));
 assert(renderMastery({importPreview:r}).includes('Report preview · not added'));
 assert(renderMastery({entries}).includes('user-supplied report (not verified)'));
});
test('all five challenges are separate practical tasks and compatible with conversation quests',()=>{
 assert.equal(CHALLENGES.length,5);assert.equal(new Set(CHALLENGES.map(x=>x.id)).size,5);
 for(const c of CHALLENGES){const q=makeQuest({id:'challenge-'+c.id,situation:c.situation,character:c.role,format:c.format,goals:c.goals,expressions:c.expressions});assert(promptForChatGPT(q).includes(q.id));}
 assert(renderMastery({tab:'challenges'}).includes(CHALLENGES[0].name));
});
test('foreign report content is escaped and listening transcript hidden until support',()=>{
 let r=complete();r.results.find(x=>x.voice).voice.label='<script>alert(1)</script>';
 const html=renderMastery({entries:addReport([],r,'imported')});assert(!html.includes('<script>'));assert(html.includes('&lt;script&gt;'));
 let s=start();while(itemFor(s).skill!=='Listening')s=next(skip(s));
 assert(!renderMastery({tab:'assessment',session:s}).includes(itemFor(s).prompt));
 assert(renderMastery({tab:'assessment',session:showListeningText(s)}).includes(itemFor(s).prompt));
});
test('page controller can complete a partial assessment and navigate to a challenge without storage',async()=>{
 const saved={document:globalThis.document,window:globalThis.window};
 const handlers={};
 const root={innerHTML:'',addEventListener:(type,fn)=>{handlers[type]=fn;},querySelector:()=>({disabled:false})};
 globalThis.document={getElementById:id=>id==='mastery'?root:null,addEventListener:()=>{}};
 globalThis.window={addEventListener:()=>{}};
 const click=dataset=>handlers.click({target:{closest:()=>({dataset,disabled:false})}});
 try{
  await import('../japanese-mastery.js');
  assert(root.innerHTML.includes('Unknown is not zero'));
  await click({start:'A'});
  handlers.input({target:{id:'jm-draft',value:'vorsichtshalber'}});
  handlers.submit({target:{id:'jm-answer'},preventDefault:()=>{}});
  assert(root.innerHTML.includes('Next prompt'));
  await click({action:'next'});await click({action:'skip'});await click({action:'end'});
  assert(root.innerHTML.includes('Report ready'));assert(root.innerHTML.includes('Save report JSON'));
  await click({tab:'challenges'});await click({challenge:CHALLENGES[0].id});await click({action:'challenge-quest'});
  assert(root.innerHTML.includes('QUEST:'));
 } finally{globalThis.document=saved.document;globalThis.window=saved.window;}
});
