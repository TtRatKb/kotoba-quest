import {h,button,link} from './dom.mjs';
import {local} from './learning-view.mjs';
import {adventureSnapshot} from '../core/adventure.mjs';
const symbols=['📚','🏘️','🚉','🏢','⚖️','🤝','🎓','📰'];
const launch=(onStart,a)=>()=>onStart(a.kind,a.target,a.variant,a.filterSkill);
const metric=(label,value)=>h('div',{class:'adventure-metric'},h('strong',{},String(value)),h('span',{},label));
function meter(t,d){
 return h('div',{class:'adventure-meter'},h('progress',{value:d.evidenced,max:d.total,'aria-label':t('adventureEvidence')}),h('span',{class:'small'},t('adventureEvidenceCount',{n:d.evidenced,total:d.total})));
}
export function adventureTeaser(profile,t,now){
 if(!profile.preferences.adventureVisible)return null;
 const {totals}=adventureSnapshot(profile,now);
 return h('section',{class:'panel adventure-teaser'},h('div',{},h('h2',{},t('adventureTitle')),h('p',{class:'small muted'},t('adventureEvidenceCount',{n:totals.evidenced,total:totals.total}))),link(t('adventureOpen'),'#adventure',{class:'button secondary',id:'open-adventure'}));
}
export function adventureView(profile,t,{now,onStart,recommendations=[]}){
 const s=adventureSnapshot(profile,now,recommendations),lang=profile.preferences.uiLanguage;
 const resume=()=>link(t(profile.activeSession?.kind==='placement'?'resume':'learningResume'),'#session',{class:'button primary',id:'adventure-resume'});
 const available=()=>s.blocked==='resume'?resume():s.blocked==='limit'?h('p',{class:'small muted'},t('sessionLimit')):null;
 const recommended=s.recommended;
 return [
  h('section',{class:'panel expedition-hero'},h('div',{class:'expedition-intro'},h('h2',{},t('adventureTitle')),h('p',{},t('adventureIntro')),
   h('div',{class:'adventure-summary'},metric(t('adventureExplored'),s.totals.explored+'/'+s.totals.total),metric(t('adventureEvidence'),s.totals.evidenced+'/'+s.totals.total),metric(t('adventureMastered'),s.totals.mastered))),
   h('div',{class:'expedition-next'},h('p',{class:'small'},t('adventureNext')),h('h3',{},local(recommended.unit.title,lang)),h('p',{class:'small muted'},local(recommended.unit.description,lang)),
    available()??h('div',{class:'actions'},button(t('adventureQuest'),launch(onStart,recommended.lesson),{class:'primary',id:'adventure-next'}),link(t('home'),'#home',{class:'button secondary'})),
    !s.blocked&&s.review?button(t('adventureReview',{n:s.due}),launch(onStart,s.review),{class:'secondary',id:'adventure-review'}):null)),
  h('section',{class:'panel'},h('h2',{},t('adventureMap')),h('p',{class:'small muted'},t('adventureEvidenceHint')),
   h('div',{class:'expedition-map'},s.districts.map((d,i)=>h('article',{class:'expedition-district'+(d.unit.id===recommended.unit.id?' recommended':''),'data-district':d.unit.id},
    h('div',{class:'district-scene','aria-hidden':'true'},h('span',{},symbols[i% symbols.length])),
    h('div',{class:'district-body'},h('div',{class:'exercise-meta'},h('span',{class:'status'},d.unit.band),d.unit.id===recommended.unit.id?h('span',{class:'status'},t('adventureSuggested')):null),
    h('h3',{},local(d.unit.title,lang)),h('p',{class:'small muted'},local(d.unit.description,lang)),meter(t,d),
    h('p',{class:'small'},t('adventureExploredCount',{n:d.explored,total:d.total}),d.due?' · '+t('dueCount',{n:d.due}):''),
    d.field?h('div',{class:'field-mission'},h('span',{class:'small muted'},t('adventureField')),h('strong',{},local(d.field.objective.title,lang))):null,
    s.blocked?null:h('div',{class:'district-actions'},button(t('adventureQuest'),launch(onStart,d.lesson),{class:'primary','data-adventure-unit':d.unit.id}),
     d.field?button(t('adventureFieldStart'),launch(onStart,d.field.action),{class:'secondary','data-adventure-field':d.field.objective.id}):null,
     button(t('adventureChallenge'),launch(onStart,d.challenge),{class:'secondary','data-adventure-checkpoint':d.unit.id})))))),
   link(t('editPreferences'),'#settings',{class:'text-link'}))
 ];
}
