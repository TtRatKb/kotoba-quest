import {h,button,link} from './dom.mjs';
import {UNIT,UNITS,UNIT_BY_ID,OBJECTIVES,OBJECTIVE_BY_ID,LEARNING_BY_ID,learningStates,unitProgress,dueRecords,MAX_LEARNING_SESSIONS} from '../core/learning.mjs';
import {acceptedFor} from '../core/evaluate.mjs';
export const local=(v,lang)=>typeof v==='string'?v:v?.[lang]??v?.de??'';
const panel=(title,...children)=>h('section',{class:'panel'},h('h2',{},title),...children);
const outcome={matched:'matched',unmatched:'unmatched',unknown:'unknownOutcome',skipped:'skippedOutcome',unavailable:'unavailableOutcome',selfReported:'selfReportedOutcome'};
const direction={'produce-jp':'direction_prod','jp-understand':'direction_rec','read-jp':'direction_read','sentence-build':'direction_order','jp-form':'direction_form'};
const lang=p=>p.preferences.uiLanguage;
const actions=(p,t,...buttons)=>p.activeSession?link(t(p.activeSession.kind==='placement'?'resume':'learningResume'),'#session',{class:'button secondary'}):p.learningSessions.length>=MAX_LEARNING_SESSIONS?h('p',{class:'muted'},t('sessionLimit')):h('div',{class:'actions'},buttons);
function goalCard(p,t,o,onStart,states,free=false){
 const l=lang(p),s=states[o.id];return h('article',{class:'state-panel'},h('div',{class:'exercise-meta'},h('span',{class:'status'},o.band),h('span',{class:'status'},t('state'+s.state))),h('h3',{},local(o.title,l)),h('p',{},local(o.canDo,l)),
 actions(p,t,...(free?[button(t('freePractice'),()=>onStart('free',o.id,'practice'),{class:'secondary'})]:[button(t('subjectStart'),()=>onStart('subject',o.id,'full'),{class:'primary'}),button(t('checkpoint'),()=>onStart('subject',o.id,'checkpoint'),{class:'secondary'})])));
}
export function catalogView(p,t,{onStart,recommendations=[],query='',onSearch}){
 const l=lang(p),states=learningStates(p.evidence);
 const filters=p.preferences;
 const focus=filters.focusSkill||filters.focusBand?{skill:filters.focusSkill,band:filters.focusBand}:recommendations[0];
 const recommended=focus?OBJECTIVES.filter(o=>(!focus.skill||o.skills.includes(focus.skill))&&(!focus.band||o.band===focus.band)):[];
 const unitMatches=u=>focus&&u.objectiveIds.some(id=>{const o=OBJECTIVE_BY_ID[id];return (!focus.skill||o.skills.includes(focus.skill))&&(!focus.band||o.band===focus.band);});
 const orderedUnits=[...UNITS].sort((a,b)=>Number(!!unitMatches(b))-Number(!!unitMatches(a))||Number(unitProgress(p.learningSessions,a.id).completed)-Number(unitProgress(p.learningSessions,b.id).completed));
 const assessSkills=[...new Set(Object.values(LEARNING_BY_ID).filter(i=>i.phase==='checkpoint').map(i=>i.skill))];
 const q=query.toLowerCase(),visible=OBJECTIVES.filter(o=>!q||[local(o.title,l),local(o.explanation,l),o.band,...o.skills.map(t)].join(' ').toLowerCase().includes(q));
 return [
 panel(t('themes'),h('p',{class:'small muted'},t('unitCoverage',{units:UNITS.length,goals:OBJECTIVES.length,tasks:Object.keys(LEARNING_BY_ID).length})),h('div',{class:'goal-grid'},orderedUnits.map(u=>h('article',{class:'state-panel'},h('div',{class:'exercise-meta'},h('span',{class:'status'},u.band),h('span',{class:'status'},t(unitProgress(p.learningSessions,u.id).completed?'unitComplete':'unitIncomplete'))),h('h3',{},local(u.title,l)),h('p',{},local(u.description,l)),actions(p,t,button(t('unitStart'),()=>onStart('unit',u.id,'full'),{class:'primary',id:u.id===UNIT.id?'start-unit':null,'data-unit':u.id}),button(t('checkpoint'),()=>onStart('unit',u.id,'checkpoint'),{class:'secondary'})))))),
 focus?panel(t('recommendCatalog'),recommended.length?recommended.map(o=>goalCard(p,t,o,onStart,states)):h('p',{},t('coverageGap'))):null,
 panel(t('skillAssessments'),h('p',{class:'small muted'},t('skillAssessmentHint')),actions(p,t,...assessSkills.map(skill=>button(t(skill),()=>onStart('skill',null,'checkpoint',skill),{class:'secondary','data-assessment':skill})))),
 panel(t('subjects'),h('form',{class:'actions',onSubmit:e=>{e.preventDefault();onSearch(document.getElementById('goal-search').value);}},h('label',{for:'goal-search'},t('search')),h('input',{id:'goal-search',type:'search',value:query}),h('button',{type:'submit',class:'secondary'},t('searchAction'))),h('div',{class:'goal-grid'},visible.map(o=>goalCard(p,t,o,onStart,states))),!visible.length?h('p',{},t('noResults')):null)];
}
export function introView(p,s,t,onBegin){
 const l=lang(p),ids=s.kind==='unit'?UNIT_BY_ID[s.target].objectiveIds:[s.target];
 return h('section',{},h('h3',{id:'item-prompt',tabindex:'-1'},t(s.kind==='daily'?'dailyIntro':'introTitle')),h('div',{class:'goal-grid'},ids.map(id=>{const o=OBJECTIVE_BY_ID[id];return h('article',{class:'state-panel'},h('h4',{},local(o.title,l)),h('p',{},local(o.explanation,l)),h('p',{lang:'ja',class:'jp-stimulus'},o.example),h('p',{},local(o.translation,p.preferences.answerLanguage)),h('p',{class:'small muted'},local(o.canDo,l)));})),button(t('beginTasks'),onBegin,{class:'primary',id:'begin-learning'}));
}
function solution(i,l){return i.type==='choice'?local(i.options[i.correct],l):i.type==='order'?i.tokens.join(''):local(i.model,l)||acceptedFor(i,l).join(' / ');}
function answer(r,p,t){const i=LEARNING_BY_ID[r.itemId];return h('div',{},h('p',{class:'status'},t(outcome[r.outcome])),h('p',{},local(i.prompt,r.language)),i.stimulus?h('p',{},local(i.stimulus,r.language)):null,i.audioText?h('p',{lang:'ja'},i.audioText):null,h('p',{},h('strong',{},t('solution'),': '),solution(i,r.language)),h('p',{class:'muted'},local(OBJECTIVE_BY_ID[i.objectiveId].explanation,lang(p))),r.support!=='none'?h('p',{class:'small'},t('assistedItem')):null);}
export function feedbackView(p,s,t,onNext,onVariant,audio=null){
 const r=s.records.at(-1),i=LEARNING_BY_ID[r.itemId],field=h('input',{id:'personal-variant',type:'text',maxlength:300,autocomplete:'off'});
 const modelAudio=i.type==='open'&&i.skill==='speaking'&&typeof i.model==='string'&&audio?(()=>{
  const status=h('p',{id:'shadow-status',class:'small muted',role:'status'},t('shadowHint'));
  return h('div',{class:'audio-box'},button(t('shadowModel'),()=>{status.textContent=t('audioPlaying');audio.play(i.model,{onEnd:()=>{status.textContent=t('shadowDone');},onError:()=>{status.textContent=t('shadowFallback');}});},{class:'secondary',id:'shadow-model'}),status);
 })():null;
 return h('section',{class:'state-panel'},h('h3',{id:'item-prompt',tabindex:'-1'},t('feedbackTitle')),answer(r,p,t),modelAudio,
 i.explanation?h('p',{},local(i.explanation,lang(p))):null,
 i.type==='typed'?h('p',{class:'small'},t('acceptedVariants'),': ',acceptedFor(i,r.language).join(' / ')):null,
 i.type==='typed'&&r.outcome==='unmatched'&&['journey-review-v2','journey-daily-v1','journey-review-v3','journey-daily-v2','journey-review-v4','journey-daily-v3'].includes(s.ruleVersion)&&onVariant?h('details',{},h('summary',{},t('personalVariant')),h('p',{class:'small muted'},t('personalVariantHint')),h('label',{for:'personal-variant'},t('personalVariant')),field,button(t('confirmVariant'),()=>onVariant(i.id,field.value,r.language),{class:'secondary',id:'confirm-variant'})):null,
 button(t('nextTask'),onNext,{class:'primary',id:'learning-next'}));
}
export function reviewView(p,t,onStart){
 const records=dueRecords(p.reviewRecords,new Date().toISOString()),states=learningStates(p.evidence);
 return [panel(t('practiceTitle'),h('p',{},t('dueCount',{n:records.length})),h('p',{class:'small muted'},t('reviewHint')),records.length?actions(p,t,button(t('startDue'),()=>onStart('review',null,'due'),{class:'primary',id:'start-review'})):h('p',{},t('noDue')),records.length?h('ul',{},records.map(r=>h('li',{},local(OBJECTIVE_BY_ID[r.objectiveId].title,lang(p)),' · ',t(direction[r.direction]??r.direction)))):null),
 panel(t('freePractice'),h('div',{class:'goal-grid'},OBJECTIVES.map(o=>goalCard(p,t,o,onStart,states,true))))];
}
export function immersionView(p,t,onStart){const states=learningStates(p.evidence);return panel(t('immersionTitle'),h('p',{},t('immersionPending')),OBJECTIVES.filter(o=>o.skills.some(s=>['reading','listening','speaking','writing'].includes(s))).map(o=>goalCard(p,t,o,onStart,states)));}
export function learningProgressView(p,t){
 const states=learningStates(p.evidence),last=p.learningSessions.at(-1);
 return panel(t('learningProgress'),h('p',{},t('learningProgressHint')),h('div',{class:'goal-grid'},UNITS.map(u=>{const progress=unitProgress(p.learningSessions,u.id);return h('article',{class:'state-panel'},h('h3',{},local(u.title,lang(p))),h('p',{class:'status'},t(progress.completed?'unitComplete':'unitIncomplete')),progress.checkpointCompleted?h('p',{class:'small'},t('checkpointDone')):null);})),h('p',{},t('dueCount',{n:dueRecords(p.reviewRecords,new Date().toISOString()).length})),
 h('div',{class:'goal-grid'},OBJECTIVES.map(o=>{const s=states[o.id],next=p.reviewRecords.filter(r=>r.objectiveId===o.id).sort((a,b)=>a.dueAt.localeCompare(b.dueAt))[0];return h('article',{class:'state-panel'},h('h3',{},local(o.title,lang(p))),h('p',{class:'status'},t('state'+s.state)),h('ul',{},s.facets.map(f=>h('li',{},t(direction[f.direction]??f.direction),': ',t('state'+f.state)))),s.selfReports?h('p',{},t('selfReports',{n:s.selfReports})):null,next?h('p',{class:'small'},t('nextReview'),': ',new Date(next.dueAt).toLocaleString(lang(p))):null);})),
 last?h('details',{},h('summary',{},t('lastLearning'),' · ',t(last.status==='completed'?'resultComplete':'resultPartial')),h('ol',{class:'answer-review-list'},last.records.map(r=>h('li',{},answer(r,p,t))))):null);
}
