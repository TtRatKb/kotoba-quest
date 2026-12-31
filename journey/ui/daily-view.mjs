import {h,button,link} from './dom.mjs';
import {OBJECTIVE_BY_ID,MAX_LEARNING_SESSIONS} from '../core/learning.mjs';
import {dailyVariant} from '../core/daily-sequence.mjs';
import {DAILY_MINUTES} from '../profile/profile.mjs';
import {local} from './learning-view.mjs';
const labels={review:'dailyReview',lesson:'dailyLesson',context:'dailyContext',immersion:'dailyImmersion'};
const minLabel=n=>Math.ceil(n/60);
export function dailyPlanView(p,t,draft,{minimum,onMode,onBudget,onStart}){
 const active=p.activeSession,full=p.learningSessions.length>=MAX_LEARNING_SESSIONS;
 const estimated=draft.blocks?Object.values(draft.blocks).reduce((n,b)=>n+b.seconds,0):0;
 const actualMode=active?.kind==='daily'?dailyVariant(active.variant)?.mode:null;
 const target=draft.selectedTarget?OBJECTIVE_BY_ID[draft.selectedTarget]:null;
 const goal=draft.goal*60;
 return h('section',{class:'panel daily-panel','aria-labelledby':'daily-title'},
  h('div',{class:'daily-head'},h('div',{},h('h2',{id:'daily-title'},t('dailyPlan')),h('p',{class:'small'},t('dailyDoneEstimate',{n:draft.progress.tasks,minutes:minLabel(draft.progress.seconds)}))),
   h('div',{class:'field daily-budget'},h('label',{for:'home-minutes'},t('dailyGoalLabel')),h('select',{id:'home-minutes',onChange:e=>onBudget(Number(e.target.value))},DAILY_MINUTES.map(n=>h('option',{value:n,selected:p.preferences.dailyMinutes===n},t('minutes',{n})))))),
  h('div',{class:'daily-meter',role:'progressbar','aria-label':t('dailyGoalLabel'),'aria-valuemin':0,'aria-valuemax':goal,'aria-valuenow':Math.min(goal,draft.progress.seconds)},h('span',{style:'width:'+Math.min(100,draft.progress.seconds/goal*100)+'%'})),
  h('div',{class:'actions',role:'group','aria-label':t('dailyMode')},button(t('dailyNormal'),()=>onMode(false),{id:'daily-normal',class:!minimum?'primary':'secondary','aria-pressed':String(!minimum)}),button(t('dailyMinimum'),()=>onMode(true),{id:'daily-minimum',class:minimum?'primary':'secondary','aria-pressed':String(minimum)})),
  minimum?h('p',{class:'small'},t('dailyMinimumHint')):draft.comeback?h('p',{class:'small'},t('dailyComeback')):null,
  active?h('div',{class:'state-panel'},h('strong',{},t('dailyInProgress')),h('p',{class:'small'},active.kind==='daily'?t('dailyRemaining',{n:active.planIds.length-active.cursor}):t('answered',{n:active.cursor}),actualMode==='minimum'?' · '+t('dailyMinimum'):''),link(t(active.kind==='placement'?'resume':'dailyResume'),'#session',{class:'button primary',id:'daily-resume'})):
   full?h('p',{class:'muted'},t('sessionLimit')):
   draft.session?h('div',{class:'daily-details'},
    h('p',{class:'daily-estimate'},t('dailyPlanEstimate',{n:minLabel(estimated),tasks:draft.session.planIds.length})),
    h('ul',{class:'daily-blocks'},Object.entries(draft.blocks).filter(([,b])=>b.count).map(([key,b])=>h('li',{},h('span',{},t(labels[key])),h('strong',{},t('dailyBlockCount',{n:b.count}))))),
    target?h('p',{class:'small'},t(draft.targetNew?'dailyTargetNew':'dailyTargetDeepen'),': ',local(target.title,p.preferences.uiLanguage)):null,
    draft.focus&&!minimum?h('p',{class:'small'},t('dailyFocus')):null,
    draft.focusFallback&&!minimum?h('p',{class:'small'},t('dailyFallback')):null,
    !draft.audioAvailable?h('p',{class:'small muted'},t('dailyAudioFallback')):null,
    h('p',{class:'small muted'},t('dailyEstimate')),
    button(t('dailyStart'),()=>onStart(draft.session),{class:'primary',id:'start-daily'})):
   h('p',{class:'muted'},t(draft.remaining<60?'dailyRest':'dailyNoPlan')),
  h('div',{class:'actions'},link(t('dailyContinueLearn'),'#learn',{class:'button secondary'}),draft.due?link(t('dailyReviewAll'),'#practice',{class:'button secondary'}):null),
  h('p',{class:'small muted'},t('dueCount',{n:draft.due}),' · ',t('dailyReviewFreedom'))
 );
}
