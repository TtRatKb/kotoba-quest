import {UNITS,OBJECTIVE_BY_ID,unitProgress} from '../core/learning.mjs';
import {h,link} from './dom.mjs';
import {BY_ID,SKILLS,OPEN_SKILLS,placementSummary,recommendations,objectiveStates} from '../core/placement.mjs';
const local=(x,lang)=>typeof x==='string'?x:x?.[lang]??x?.de??'';
export function skillLabel(s,t){return s.supported?t('bandEstimate',{band:s.supported}):s.independent?t('notBand'):t('unknown');}
export function skillCards(profile,t){
 return h('ul',{class:'skill-grid'},placementSummary(profile.placements).map(s=>h('li',{class:'skill'},h('span',{class:'skill-name'},t(s.skill)),h('span',{class:'skill-state'},h('span',{class:'dot','aria-hidden':'true'}),SKILLS.includes(s.skill)?skillLabel(s,t):s.selfReports?t('selfEvidence',{n:s.selfReports}):t('noSelfEvidence')),s.independent?h('span',{class:'small muted'},t('sample',{matched:s.matched,n:s.independent})):null)));
}
export function focusRecommendations(profile,t){
 const summary=placementSummary(profile.placements);
 const auto=recommendations(summary).map(r=>!profile.placements.length&&profile.preferences.selfReportedStart?{...r,band:profile.preferences.selfReportedStart}:r);
 const manual=profile.preferences.focusSkill;
 if(manual){
  const found=summary.find(s=>s.skill===manual);
  const rec={skill:manual,band:profile.preferences.focusBand??found.gap??found.supported??null,reason:'manual'};
  return [rec,...auto.filter(x=>x.skill!==manual).slice(0,2)];
 }
 return profile.preferences.focusBand&&auto.length?[{...auto[0],band:profile.preferences.focusBand,reason:'manual'},...auto.slice(1)]:auto;
}
export function recommendationView(profile,t){
 const recs=focusRecommendations(profile,t);
 const known=profile.placements.length>0;
 const focus=recs[0],choices=focus?UNITS.filter(u=>u.objectiveIds.some(id=>{const o=OBJECTIVE_BY_ID[id];return (!focus.skill||o.skills.includes(focus.skill))&&(!focus.band||o.band===focus.band);})):UNITS;
 const candidate=choices.find(u=>!unitProgress(profile.learningSessions,u.id).completed)??choices[0];

 return h('section',{class:'panel'},h('h2',{},t('recommended')),
  h('ul',{class:'recommend-list'},recs.map(r=>h('li',{},h('strong',{},t(r.skill),r.band?' · '+r.band:''),h('p',{class:'small muted'},t('reason'+r.reason[0].toUpperCase()+r.reason.slice(1)))))),
  known?h('div',{class:'state-panel'},h('h3',{},t('unitNext')),candidate?h('p',{},local(candidate.title,profile.preferences.uiLanguage),' · ',candidate.band):h('p',{},t('coverageGap')),h('p',{class:'small muted'},t('unitNextHint'))):null,
  link(t('viewLearnPlan'),'#learn',{class:'button secondary'}));
}
const status=(b,t)=>!b.attempted?t('unobserved'):b.qualified?t('supportedBand'):b.gap?t('sampledGap'):t('notEnough');
const outcomeKeys={matched:'matched',unmatched:'unmatched',unknown:'unknownOutcome',skipped:'skippedOutcome',unavailable:'unavailableOutcome',selfReported:'selfReportedOutcome'};
function resultCard(s,t){
 if(OPEN_SKILLS.includes(s.skill))return h('section',{class:'result-card'},h('h3',{},t(s.skill)),h('p',{},s.selfReports?t('selfEvidence',{n:s.selfReports}):t('noSelfEvidence')),s.selfCriteria!==null?h('p',{class:'small muted'},t('selfRubric',{n:s.selfCriteria})):null);
 const table=h('table',{class:'band-table'},
  h('thead',{},h('tr',{},['bandLabel','attempts','independent','matches','coverage'].map(k=>h('th',{scope:'col'},t(k))))),
  h('tbody',{},s.bands.map(b=>h('tr',{},h('th',{scope:'row'},b.band),h('td',{},b.attempted),h('td',{},b.usable),h('td',{},b.matched),h('td',{},status(b,t))))));
 return h('section',{class:'result-card'},h('h3',{},t(s.skill)),h('p',{class:'result-estimate'},skillLabel(s,t)),
  s.gap?h('p',{},t('gapBand',{band:s.gap})):null,s.contradiction?h('p',{class:'small muted'},t('contradiction')):null,
  h('p',{class:'small'},t('sample',{matched:s.matched,n:s.independent})),
  h('p',{class:'small muted'},t('supportCounts',{skip:s.skipped,audio:s.unavailable,help:s.assisted,repeat:s.repeated})),
  h('details',{},h('summary',{},t('bandDetails')),table,s.subskills.length?h('ul',{class:'subskills'},s.subskills.map(x=>h('li',{},t(x.subskill),': ',t('sample',{matched:x.matched,n:x.independent})))):null));
}
function answerReview(r,lang,t,states){
 const i=BY_ID[r.itemId],model=i.type==='typed'?i.accepted.join(' / '):i.type==='choice'?local(i.options[i.correct],lang):null;
 return h('li',{},h('div',{class:'exercise-meta'},h('strong',{},t(i.skill),' · ',i.band),h('span',{class:'status'},t(outcomeKeys[r.outcome])),h('span',{class:'small muted'},t('state'+(states[i.objectiveId]??'Unknown')))),
  h('p',{},local(i.prompt,lang)),i.stimulus?h('p',{lang:typeof i.stimulus==='string'?'ja':lang},local(i.stimulus,lang)):null,i.audioText?h('p',{lang:'ja'},i.audioText):null,
  model?h('p',{},h('strong',{},t('solution'),': '),model):null,r.support!=='none'?h('p',{class:'small muted'},t('assistedItem')):null,r.repeated?h('p',{class:'small muted'},t('repeatedItem')):null);
}
export function resultsView(profile,t){
 if(!profile.placements.length)return null;
 const latest=profile.placements.at(-1),summary=placementSummary(profile.placements),states=objectiveStates(profile.placements);
 return h('section',{class:'panel','aria-labelledby':'result-title'},
  h('div',{class:'session-header'},h('div',{},h('h2',{id:'result-title'},t('resultReady')),h('p',{class:'muted'},t('resultIntro'))),h('span',{class:'status'},t(latest.status==='completed'?'resultComplete':'resultPartial'))),
  h('p',{class:'small muted'},t('assessmentCount',{n:profile.placements.length}),' · ',t('noCertificate')),
  h('div',{class:'results-grid'},summary.map(s=>resultCard(s,t))),
  h('section',{class:'state-panel'},h('h3',{},t('canDoEvidence')),h('p',{},t('canDoDetail')),
   h('ul',{class:'recommend-list'},summary.filter(s=>SKILLS.includes(s.skill)&&s.matched>0).map(s=>h('li',{},h('strong',{},t('canDo_'+s.skill)),h('span',{class:'small muted'},t('sample',{matched:s.matched,n:s.independent})))))),
  h('details',{class:'answers-review'},h('summary',{},t('reviewAnswers')),h('p',{class:'small muted'},t('answerAlternative')),
   h('ol',{class:'answer-review-list'},latest.records.map(r=>answerReview(r,profile.preferences.answerLanguage,t,states)))),
  link(t('newPlacement'),'#placement',{class:'button secondary'}));
}
