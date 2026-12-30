/* K2: pure training plans from existing read-only snapshots and editorial Lab material. */
import {eligibleWords,acceptedAnswers,contextCloze} from './daily-engine.mjs';
import {displayContext} from './daily-contexts.mjs';
import {buildGuidedQuest,availableGuidedPaths} from './daily-guided.mjs';
import {buildPlaySession} from './daily-play.mjs';
import {expressions} from './content/language/expressions.mjs';
import {situations} from './content/language/situations-v1.mjs';
import {dailyRevisions} from './content/language/daily-revisions-v1.mjs';

export const trainingProfiles=Object.freeze({
  quick:Object.freeze({label:'Quick',minutes:'~5 min',limit:6,personal:3}),
  daily:Object.freeze({label:'Daily',minutes:'~15 min',limit:16,personal:8}),
  deep:Object.freeze({label:'Deep Dive',minutes:'~30+ min',limit:28,personal:14})
});
const identity=x=>String(x?.packEntryId||x?.id||'').trim();
const source=x=>x?.sourceType??x?.source;
const key=x=>source(x)+':'+identity(x);
const text=x=>String(x??'').trim();
const validSource=x=>['core','mining'].includes(source(x));
const validRecord=x=>validSource(x)&&identity(x)&&text(x.word)&&text(x.reading)&&Number.isInteger(x.stage)&&x.stage>=1&&x.stage<9;
const validTime=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;

/* Only uniquely identified raw vocabulary, never fabricate due values from hydrated stages.
   This is a local snapshot, not an authoritative live/cloud review queue. */
export function snapshotDue(save,cards=[],now=Date.now()){
  const records=save?.vocabulary;
  if(!Array.isArray(records)||!Number.isFinite(now))return {known:false,rows:[],matched:[],unknown:0};
  const counts=new Map();
  for(const r of records)if(r&&validSource(r)&&identity(r))counts.set(key(r),(counts.get(key(r))||0)+1);
  const knownCards=new Map(),duplicateCards=new Set();
  for(const c of (Array.isArray(cards)?cards:[])){
    if(!c||!validSource(c)||!identity(c))continue;
    if(knownCards.has(key(c)))duplicateCards.add(key(c));
    knownCards.set(key(c),c);
  }
  const rows=[];let unknown=0;
  for(const r of records){
    // Stage 0 and 9 are never due by the existing scheduler. Ambiguous active rows are reported.
    if(r?.stage===0||r?.stage===9)continue;
    if(!validRecord(r)||counts.get(key(r))!==1||!validTime(r.availableAt)){unknown++;continue;}
    if(r.availableAt>now)continue;
    const c=knownCards.get(key(r));
    const matched=!!c&&!duplicateCards.has(key(r))&&c.word===r.word&&c.reading===r.reading&&c.stage===r.stage&&eligibleWords([c]).length===1;
    rows.push({id:identity(r),source:source(r),word:r.word,reading:r.reading,availableAt:r.availableAt,matched,card:matched?c:null});
  }
  rows.sort((a,b)=>a.availableAt-b.availableAt||a.id.localeCompare(b.id));
  return {known:true,rows:rows.map(({card,...r})=>r),matched:rows.filter(r=>r.matched).map(r=>r.card),unknown};
}
const rotate=(items,day)=>{
  if(!items.length)return [];
  const n=[...String(day)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0)%items.length;
  return [...items.slice(n),...items.slice(0,n)];
};
const wordTask=(c,i,{comeback=false}={})=>{
  const pair=displayContext(c),gap=contextCloze(c);
  const common={id:'known-'+key(c),word:c.word,reading:c.reading,contextId:pair.id,contextReadings:pair.readings,example:pair.sentence,exampleTranslation:pair.translation,options:null,explanation:'Compare with '+c.word+'（'+c.reading+'）· '+c.meanings.join(' / ')+'. Other natural answers may fit.',scored:true};
  if(i%4===2&&gap)return {...common,kind:'cloze',label:'Word in context',prompt:gap.prompt,secondary:'Complete the gap: '+c.meanings[0],correct:c.word,accepted:acceptedAnswers(c)};
  if(i%4===3&&/\p{Script=Han}/u.test(c.word))return {...common,kind:'production',readingTask:true,label:'Kanji reading',prompt:c.word,secondary:'Recall the reading in kana or romaji.',correct:c.reading,accepted:acceptedAnswers(c).filter(a=>a!==c.word)};
  if(i%2===1)return {...common,kind:'production',label:'Active recall',prompt:c.meanings[0],secondary:'Recall a Japanese expression that fits. Compare alternatives with the model.',correct:c.word,accepted:acceptedAnswers(c)};
  return {...common,kind:'meaning-type',label:comeback?'Familiar word · comeback':'Meaning recall',prompt:c.word,secondary:'Recall the meaning before revealing feedback.',correct:c.meanings[0],accepted:acceptedAnswers(c,'meaning')};
};
function expressionTask(c,i,audio){
  const common={id:'lab-'+c.id,word:c.word,reading:c.reading,options:null,example:c.example,exampleTranslation:c.translation,explanation:c.word+'（'+c.reading+'）· '+c.meanings.join(' / ')+' · '+c.collocation+(c.usage?' · '+c.usage:''),scored:false};
  if(audio&&i%5===1)return {...common,kind:'meaning-type',label:'Listening · local voice',prompt:'Listen and recall the meaning.',secondary:'Play the Japanese expression. Compare your meaning with the model; audio is optional.',audioText:c.word,correct:c.meanings[0],accepted:[]};
  if(i%3===0)return {...common,kind:'open',label:'Context gap',prompt:c.cloze.replace('___','＿＿＿'),promptLang:'ja',secondary:c.context+' Complete the Japanese gap.',explanation:'Target: '+c.answer+' · '+common.explanation};
  if(i%3===1)return {...common,kind:'meaning-type',label:'Understand the expression',prompt:c.word,secondary:c.context+' Recall the meaning.',correct:c.meanings[0],accepted:[]};
  return {...common,kind:'open',label:'Active production',prompt:c.context,secondary:'Respond using Japanese. Compare with one possible expression.',explanation:common.explanation};
}
const situationTask=c=>({id:'lab-'+c.id,kind:'open',label:'Situation · grammar',prompt:c.prompt,secondary:'Respond in Japanese. More than one answer can fit.',example:c.model,exampleTranslation:c.modelTranslation,explanation:c.grammar+' · '+c.note,scored:false,options:null});
export function buildTrainingPlan({profile='quick',comeback=false,cards=[],save=null,day='preview',now=Date.now(),audio=false}={}){
  const p=trainingProfiles[profile];if(!p)throw Error('Unknown training profile');
  const due=snapshotDue(save,cards,now);
  const known=eligibleWords(cards);
  const dueKeys=new Set(due.matched.map(key));
  const ordered=[...due.matched,...rotate(known,day).filter(c=>!dueKeys.has(key(c)))];
  const personal=ordered.slice(0,comeback?Math.min(p.personal,6):p.personal).map((c,i)=>wordTask(c,i,{comeback}));
  // Comeback uses familiar words and proven completed lessons only when available.
  // Never claim unassessed editorial material was previously learned.
  const paths=availableGuidedPaths(save||{},now).sort((a,b)=>b.priority-a.priority);
  const guided=[];
  for(const path of paths.slice(0,comeback?1:profile==='quick'?1:2)){
    const session=buildGuidedQuest(save,day,path.id,now);
    if(session?.tasks?.length)guided.push(session.tasks.map(t=>({...t,id:'guided-'+path.id+'-'+t.id,group:'guided'})));
  }
  const visuals=comeback?[]:buildPlaySession(cards,save||{},day).tasks.slice(0,profile==='quick'?1:profile==='daily'?2:3).map(t=>({...t,id:'visual-'+t.id,group:'visual'}));
  const editorialAllowed=!comeback||personal.length===0&&guided.length===0;
  const limit=comeback?(editorialAllowed?Math.min(p.limit,4):Math.min(p.limit,10)):p.limit;
  const editorial=editorialAllowed?rotate(expressions.filter(c=>c.track!=='foundation'),day).map((c,i)=>expressionTask(c,i,audio)):[];
  const dialogues=editorialAllowed?rotate(situations,day).map(situationTask):[];
  const revisions=editorialAllowed?rotate(dailyRevisions,day).slice(0,profile==='quick'?1:profile==='daily'?2:4).map(t=>({...t})):[];
  // Keep complete guided sequences only when they fit; otherwise old guided mode remains reachable.
  const tasks=[];
  if(personal.length)tasks.push(personal.shift());
  for(const group of guided){if(tasks.length+group.length+1<=limit)tasks.push(...group);}
  while(tasks.length<limit&&(personal.length||editorial.length||dialogues.length||visuals.length||revisions.length)){
    for(const pool of [personal,editorial,visuals,dialogues,revisions])if(pool.length&&tasks.length<limit)tasks.push(pool.shift());
  }
  return {mode:'training',profile,comeback,tasks,readOnly:true,trainingOnly:true,
    dueAvailable:due.known,matchedDue:due.matched.length,
    editorialFallback:comeback&&editorialAllowed,limit};
}
