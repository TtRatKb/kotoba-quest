import {h,button,link} from './dom.mjs';
import {UNIT,OBJECTIVES,OBJECTIVE_BY_ID,LEARNING_BY_ID,learningStates,unitProgress,dueRecords,MAX_LEARNING_SESSIONS} from '../core/learning.mjs';
import {itemsFor} from '../content/curriculum.mjs';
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
 const l=lang(p),states=learningStates(p.evidence),progress=unitProgress(p.learningSessions);
 const filters=p.preferences;
 const focus=filters.focusSkill||filters.focusBand?{skill:filters.focusSkill,band:filters.focusBand}:recommendations[0];
 const recommended=focus?OBJECTIVES.filter(o=>(!focus.skill||o.skills.includes(focus.skill))&&(!focus.band||o.band===focus.band)):[];
 const q=query.toLowerCase(),visible=OBJECTIVES.filter(o=>!q||[local(o.title,l),local(o.explanation,l),o.band,...o.skills.map(t)].join(' ').toLowerCase().includes(q));
 return [
 panel(t('themes'),h('h3',{},local(UNIT.title,l)),h('p',{},local(UNIT.description,l)),h('p',{class:'small muted'},t('unitCoverage')),h('p',{class:'status'},t(progress.completed?'unitComplete':'unitIncomplete')),actions(p,t,button(t('unitStart'),()=>onStart('unit',UNIT.id,'full'),{class:'primary',id:'start-unit'}),button(t('checkpoint'),()=>onStart('unit',UNIT.id,'checkpoint'),{class:'secondary'}))),
 focus?panel(t('recommendCatalog'),recommended.length?recommended.map(o=>goalCard(p,t,o,onStart,states)):h('p',{},t('coverageGap'))):null,
 panel(t('subjects'),h('form',{class:'actions',onSubmit:e=>{e.preventDefault();onSearch(document.getElementById('goal-search').value);}},h('label',{for:'goal-search'},t('search')),h('input',{id:'goal-search',type:'search',value:query}),h('button',{type:'submit',class:'secondary'},t('searchAction'))),h('div',{class:'goal-grid'},visible.map(o=>goalCard(p,t,o,onStart,states))),!visible.length?h('p',{},t('noResults')):null)];
}
export function introView(p,s,t,onBegin){
 const l=lang(p),ids=s.kind==='unit'?UNIT.objectiveIds:[s.target];
 return h('section',{},h('h3',{id:'item-prompt',tabindex:'-1'},t('introTitle')),h('div',{class:'goal-grid'},ids.map(id=>{const o=OBJECTIVE_BY_ID[id];return h('article',{class:'state-panel'},h('h4',{},local(o.title,l)),h('p',{},local(o.explanation,l)),h('p',{lang:'ja',class:'jp-stimulus'},o.example),h('p',{},local(o.translation,p.preferences.answerLanguage)),h('p',{class:'small muted'},local(o.canDo,l)));})),button(t('beginTasks'),onBegin,{class:'primary',id:'begin-learning'}));
}
function solution(i,l){return i.type==='choice'?local(i.options[i.correct],l):i.type==='order'?i.tokens.join(''):i.model??i.accepted?.join(' / ');}
function answer(r,p,t){const i=LEARNING_BY_ID[r.itemId];return h('div',{},h('p',{class:'status'},t(outcome[r.outcome])),h('p',{},local(i.prompt,r.language)),i.stimulus?h('p',{},local(i.stimulus,r.language)):null,i.audioText?h('p',{lang:'ja'},i.audioText):null,h('p',{},h('strong',{},t('solution'),': '),solution(i,r.language)),h('p',{class:'muted'},local(OBJECTIVE_BY_ID[i.objectiveId].explanation,lang(p))),r.support!=='none'?h('p',{class:'small'},t('assistedItem')):null);}
export function feedbackView(p,s,t,onNext){return h('section',{class:'state-panel'},h('h3',{id:'item-prompt',tabindex:'-1'},t('feedbackTitle')),answer(s.records.at(-1),p,t),button(t('nextTask'),onNext,{class:'primary',id:'learning-next'}));}
export function reviewView(p,t,onStart){
 const records=dueRecords(p.reviewRecords,new Date().toISOString()),states=learningStates(p.evidence);
 return [panel(t('practiceTitle'),h('p',{},t('dueCount',{n:records.length})),h('p',{class:'small muted'},t('reviewHint')),records.length?actions(p,t,button(t('startDue'),()=>onStart('review',null,'due'),{class:'primary',id:'start-review'})):h('p',{},t('noDue')),records.length?h('ul',{},records.map(r=>h('li',{},local(OBJECTIVE_BY_ID[r.objectiveId].title,lang(p)),' · ',t(direction[r.direction]??r.direction)))):null),
 panel(t('freePractice'),h('div',{class:'goal-grid'},OBJECTIVES.map(o=>goalCard(p,t,o,onStart,states,true))))];
}
export function immersionView(p,t,onStart){const states=learningStates(p.evidence);return panel(t('immersionTitle'),h('p',{},t('immersionPending')),OBJECTIVES.filter(o=>o.skills.some(s=>['reading','listening','speaking','writing'].includes(s))).map(o=>goalCard(p,t,o,onStart,states)));}
export function learningProgressView(p,t){
 const states=learningStates(p.evidence),last=p.learningSessions.at(-1),progress=unitProgress(p.learningSessions);
 return panel(t('learningProgress'),h('p',{},t('learningProgressHint')),h('p',{},t(progress.completed?'unitComplete':'unitIncomplete'),progress.checkpointCompleted?' · '+t('checkpointDone'):''),h('p',{},t('dueCount',{n:dueRecords(p.reviewRecords,new Date().toISOString()).length})),
 h('div',{class:'goal-grid'},OBJECTIVES.map(o=>{const s=states[o.id],next=p.reviewRecords.filter(r=>r.objectiveId===o.id).sort((a,b)=>a.dueAt.localeCompare(b.dueAt))[0];return h('article',{class:'state-panel'},h('h3',{},local(o.title,lang(p))),h('p',{class:'status'},t('state'+s.state)),h('ul',{},s.facets.map(f=>h('li',{},t(direction[f.direction]??f.direction),': ',t('state'+f.state)))),s.selfReports?h('p',{},t('selfReports',{n:s.selfReports})):null,next?h('p',{class:'small'},t('nextReview'),': ',new Date(next.dueAt).toLocaleString(lang(p))):null);})),
 last?h('details',{},h('summary',{},t('lastLearning'),' · ',t(last.status==='completed'?'resultComplete':'resultPartial')),h('ol',{class:'answer-review-list'},last.records.map(r=>h('li',{},answer(r,p,t))))):null);
}
