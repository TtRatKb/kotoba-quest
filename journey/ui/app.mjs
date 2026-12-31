import {createProfile,addAnswerVariant,removeAnswerVariant,setPreferences,prepareSession,setSessionStatus,cancelSession,submitPlacement,markPlacementSupport,startLearning,beginLearning,submitLearning,advanceLearning,markLearningSupport,MAX_PLACEMENTS,exportProfile,previewImport,acceptImport,MAX_FILE_BYTES,START_BANDS,DAILY_MINUTES} from '../profile/profile.mjs';
import {t as translate} from './i18n.mjs';
import {PRIMARY,routeFor} from './router.mjs';
import {h,button,link} from './dom.mjs';
import {sessionHost} from './session-view.mjs';
import {currentItem,SKILLS} from '../core/placement.mjs';
import {exerciseView} from './exercise-view.mjs';
import {createLocalAudio} from './audio.mjs';
import {skillCards,resultsView,recommendationView,focusRecommendations} from './results-view.mjs';

import {currentLearningItem} from '../core/learning.mjs';
import {catalogView,introView,feedbackView,reviewView,immersionView,learningProgressView} from './learning-view.mjs';
import {dailyDraft} from '../core/daily.mjs';
import {dailyPlanView} from './daily-view.mjs';
import {adventureTeaser,adventureView} from './adventure-view.mjs';
const root=document.querySelector('#journey-app');
const skip=document.querySelector('#skip-link');
const audio=createLocalAudio();
let includeOpen=false,query="",minimumDay=false;
let profile=createProfile(), savedRevision=null, savedIdentity=null, downloadCandidate=null, notice=null,error=null, pending=null, consent=false, confirmEnd=false, fileRead=0;
const t=(key,vars)=>translate(profile.preferences.uiLanguage,key,vars);
const route=()=>routeFor(location.hash,profile.preferences.adventureVisible);
const dirty=()=>savedIdentity!==profile.profileId||savedRevision!==profile.revision;

const go=target=>{if(location.hash==='#'+target)render();else location.hash=target;};
const invalidateImport=()=>{pending=null;consent=false;fileRead++;};
function update(next,focus){
 if(next!==profile){audio.cancel();profile=next;downloadCandidate=null;invalidateImport();notice=null;error=null;}
 render(focus);
}
const change=(key,value,id)=>update(setPreferences(profile,{[key]:value}),id);
const card=(title,...children)=>h('section',{class:'panel'},h('h2',{},title),...children);
const state=(title,body)=>h('div',{class:'state-panel'},h('h3',{},t(title)),h('p',{},t(body)));
function externalLinks(items){
 return card(t('existing'),h('p',{class:'muted'},t('existingHint')),h('div',{class:'extension-links'},items.map(([label,href])=>link(t(label),href,{class:'extension-link'}))));
}
function skillList(){return skillCards(profile,t);}
function save(){
 try{
  const blob=new Blob([exportProfile(profile)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=h('a',{href:url,download:'kotoba-journey-'+profile.profileId+'.json'});
  document.body.append(a);a.click();a.remove();
  // Only an initiated download, not proof the browser saved a file.
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
  downloadCandidate=profile;notice='downloadStarted';error=null;
 }catch{error='saveError';}
 render('save-profile');
}
function launchLearning(kind,target,variant,filterSkill=null){
 try{update(startLearning(profile,kind,target,variant,{filterSkill}));go('session');}catch{error='sessionUnavailable';render('main-content');}
}
function home(){
 const done=profile.placements.length>0;
 const draft=dailyDraft(profile,{now:new Date().toISOString(),sessionId:crypto.randomUUID(),audioAvailable:audio.available(),minimum:minimumDay,recommendations:focusRecommendations(profile,t)});
 const start=s=>{
  try{update(startLearning(profile,'daily',s.target,s.variant,{filterSkill:s.filterSkill,id:s.sessionId,now:s.createdAt}));go('session');}catch{error='sessionUnavailable';render('main-content');}
 };
 return [
  dailyPlanView(profile,t,draft,{minimum:minimumDay,onMode:value=>{minimumDay=value;render(value?'daily-minimum':'daily-normal');},onBudget:value=>change('dailyMinutes',value,'home-minutes'),onStart:start}),
  !done?card(t('newStart'),h('p',{},t('homeIntro')),link(t('readiness'),'#placement',{class:'button secondary'})):null,
  card(t('skills'),h('p',{class:'muted'},t(done?'resultIntro':'unknownHint')),skillList(),link(t('progressTitle'),'#progress',{class:'button secondary'})),done?recommendationView(profile,t):null,
  adventureTeaser(profile,t,new Date().toISOString())
 ];
}
function learn(){return [h('p',{class:'page-intro'},t('learningIntro')),
 card(t('focus'),h('div',{class:'fields'},selectField('focus-skill','focus','focusSkill',[[null,t('automatic')],...SKILLS.map(s=>[s,t(s)])]),selectField('focus-band','focusBand','focusBand',[[null,t('automatic')],...START_BANDS.map(b=>[b,b])]))),
 ...catalogView(profile,t,{onStart:launchLearning,recommendations:focusRecommendations(profile,t),query,onSearch:q=>{query=q;render('goal-search');}})];}
function practice(){return [...reviewView(profile,t,launchLearning),externalLinks([['dailyLab','./daily.html'],['lab','./language-lab.html']])];}
function immersion(){return [immersionView(profile,t,launchLearning),externalLinks([['conversation','./conversation-studio.html'],['lab','./language-lab.html']])];}
function adventure(){return [...adventureView(profile,t,{now:new Date().toISOString(),onStart:launchLearning,recommendations:focusRecommendations(profile,t)}),externalLinks([['dungeon','./dungeon-modes.html'],['hero','./hero-life.html'],['conversation','./conversation-studio.html'],['legacy','./cloud.html']])];}
function progress(){const result=resultsView(profile,t);return [learningProgressView(profile,t),...(result?[result,recommendationView(profile,t)]:[h('div',{class:'two-columns'},card(t('jlpt'),h('p',{},t('jlptUnknown'))),card(t('canDo'),h('p',{},t('canDoUnknown')))),card(t('skills'),h('p',{class:'muted'},t('unknownHint')),skillList()),link(t('readiness'),'#placement',{class:'button secondary'})]),externalLinks([['mastery','./japanese-mastery.html']])];}
function selectField(id,label,key,values){
 const select=h('select',{id,onChange:e=>change(key,key==='dailyMinutes'?Number(e.target.value):e.target.value||null,id)},values.map(([value,name])=>h('option',{value:value??'',selected:profile.preferences[key]===value},name)));
 return h('div',{class:'field'},h('label',{for:id},t(label)),select);
}
function profileMeta(p){return h('dl',{class:'meta'},h('dt',{},t('profileId')),h('dd',{class:'mono'},p.profileId),h('dt',{},t('revision')),h('dd',{},String(p.revision)));}
function previewPanel(){
 if(!pending)return null;
 const p=pending.candidate;
 const apply=()=>{
  const result=acceptImport(profile,pending,consent);
  if(!result.ok){error=result.error;invalidateImport();render('profile-file');return;}
  audio.cancel();profile=result.profile;minimumDay=false;downloadCandidate=null;savedIdentity=profile.profileId;savedRevision=pending.upgraded?null:profile.revision;
  invalidateImport();confirmEnd=false;notice='loaded';error=null;render('profile-file');
 };
 const check=h('input',{id:'import-consent',type:'checkbox',checked:consent,onChange:e=>{consent=e.target.checked;document.querySelector('#accept-import').disabled=!consent;}});
 return h('section',{class:'confirmation',id:'import-preview','aria-labelledby':'preview-title'},
  h('h3',{id:'preview-title'},t('preview')),h('dl',{class:'meta'},
   h('dt',{},t('currentId')),h('dd',{class:'mono'},profile.profileId),h('dt',{},t('candidateId')),h('dd',{class:'mono'},p.profileId),
   h('dt',{},t('revision')),h('dd',{},String(profile.revision)),h('dt',{},t('candidateRevision')),h('dd',{},String(p.revision)),
   h('dt',{},t('language')),h('dd',{},t(p.preferences.uiLanguage==='de'?'german':'english')),
   h('dt',{},t('answerLanguage')),h('dd',{},t(p.preferences.answerLanguage==='de'?'german':'english')),
   h('dt',{},t('daily')),h('dd',{},t('minutes',{n:p.preferences.dailyMinutes})),
   h('dt',{},t('startBand')),h('dd',{},p.preferences.selfReportedStart??t('noBand')),
   h('dt',{},t('adventure')),h('dd',{},t(p.preferences.adventureVisible?'visible':'hidden')),
   h('dt',{},t('personalVariants')),h('dd',{},String(p.answerVariants.length)),
   h('dt',{},t('existingSession')),h('dd',{},p.activeSession?t(p.activeSession.variant)+' · '+t(p.activeSession.status==='paused'?'sessionPaused':'sessionPrepared')+' · '+t('answered',{n:p.activeSession.cursor}):t('none')),
   h('dt',{},t('importedAssessments')),h('dd',{},p.placements.length),h('dt',{},t('importedEvidence')),h('dd',{},p.evidence.length),h('dt',{},t('importedLearning')),h('dd',{},p.learningSessions.length),h('dt',{},t('importedReviews')),h('dd',{},p.reviewRecords.length)),pending.upgraded?h('p',{},t('upgradedFile')):null,
  h('p',{class:'conflict','role':'status'},t(pending.conflict)),h('label',{class:'checkbox-row',for:'import-consent'},check,h('span',{},t('confirmImport'))),
  h('div',{class:'actions'},button(t('accept'),apply,{id:'accept-import',class:'primary',disabled:!consent}),button(t('cancel'),()=>{invalidateImport();render('profile-file');},{class:'secondary'})));
}
async function inspectFile(e){
 const file=e.target.files?.[0];invalidateImport();error=null;notice=null;
 if(!file){render();return;}
 const token=fileRead, baseline=profile;
 if(file.size>MAX_FILE_BYTES){error='fileTooLarge';render('profile-file');return;}
 let text;
 try{text=await file.text();}catch{if(token===fileRead){error='readError';render('profile-file');}return;}
 if(token!==fileRead||baseline!==profile)return;
 const result=previewImport(profile,text);
 if(result.ok)pending=result;else error=result.error;
 render(result.ok?'import-consent':'profile-file');
}
function settings(){
 const languageOptions=[['de',t('german')],['en',t('english')]];
 return [
  card(t('settingsTitle'),h('div',{class:'fields'},
   selectField('ui-language','language','uiLanguage',languageOptions),
   selectField('answer-language','answerLanguage','answerLanguage',languageOptions),
   selectField('daily-minutes','daily','dailyMinutes',DAILY_MINUTES.map(n=>[n,t('minutes',{n})])),
   h('div',{},selectField('start-band','startBand','selfReportedStart',[[null,t('noBand')],...START_BANDS.map(b=>[b,b])]),h('p',{class:'small muted'},t('bandHint')))),
   h('label',{class:'checkbox-row',for:'adventure-visible'},h('input',{id:'adventure-visible',type:'checkbox',checked:profile.preferences.adventureVisible,onChange:e=>change('adventureVisible',e.target.checked,'adventure-visible')}),h('span',{},t('adventureVisible'))),h('p',{class:'small muted'},t('adventureHint'))),
  card(t('personalVariants'),h('label',{class:'checkbox-row',for:'furigana'},h('input',{id:'furigana',type:'checkbox',checked:profile.preferences.furigana,onChange:e=>change('furigana',e.target.checked,'furigana')}),h('span',{},t('furiganaSetting'))),h('p',{class:'small muted'},t('personalVariantHint')),profile.answerVariants.map((v,index)=>h('div',{class:'actions'},h('span',{},v.text,' · ',v.itemId),button(t('removeVariant'),()=>update(removeAnswerVariant(profile,index)),{class:'secondary'})))),
  card(t('profileInfo'),profileMeta(profile),h('p',{class:'muted'},t('legacyHint'))),
  card(t('storage'),h('p',{},t('memory')),h('div',{class:'actions'},button(t('save'),save,{class:'primary'})),
   h('div',{class:'field file-field'},h('label',{for:'profile-file'},t('chooseFile')),h('input',{id:'profile-file',type:'file',accept:'.json,application/json',onChange:inspectFile}),h('p',{class:'small muted'},t('fileHint'))),previewPanel())
 ];
}
function placement(){
 const p=profile.activeSession,limit=profile.placements.length>=MAX_PLACEMENTS;
 return [h('p',{class:'page-intro'},t('placementIntro')),
  h('p',{class:'small muted'},t('startHeuristic',{band:profile.preferences.selfReportedStart??'N3'}),' ',link(t('editPreferences'),'#settings')),
  ...(p?[card(t('alreadyPrepared'),link(t(profile.activeSession?.kind==='placement'?'resume':'learningResume'),'#session',{class:'button primary'}))]:limit?[card(t('placementLimit'))]:
  [h('label',{class:'checkbox-row',for:'include-open'},h('input',{id:'include-open',type:'checkbox',checked:includeOpen,onChange:e=>{includeOpen=e.target.checked;}}),h('span',{},t('includeOpen'))),
  h('div',{class:'two-columns'},['quick','detailed'].map(variant=>card(t(variant),h('span',{class:'status'},t(variant+'Range')),h('p',{},t(variant+'Desc')),button(t('prepare'),()=>{update(prepareSession(profile,variant,{includeOpen}));go('session');},{class:'primary','data-variant':variant}))))]),
  h('p',{class:'small muted'},t('prepareHint'))];
}
function session(){
 const submit=(itemId,input)=>{
  const destination=profile.activeSession.kind==='daily'?'home':'progress';
  const result=(profile.activeSession.kind==='placement'?submitPlacement:submitLearning)(profile,itemId,input);
  if(!result.ok){error=result.error;render('main-content');return;}
  update(result.profile,'item-prompt');if(!result.profile.activeSession)go(destination);
 };
 return [sessionHost({session:profile.activeSession,t,confirmEnd,
  onPause:()=>update(setSessionStatus(profile,'paused'),'toggle-session'),
  onResume:()=>update(setSessionStatus(profile,'prepared'),'toggle-session'),
  onEnd:()=>{if(!confirmEnd){audio.cancel();confirmEnd=true;render('confirm-end');return;}confirmEnd=false;const destination=profile.activeSession.kind==='daily'?'home':'progress';update(cancelSession(profile));go(destination);},
  onCancelEnd:()=>{confirmEnd=false;render('end-session');},
  renderContent:s=>{
   if(s.status==='paused')return h('div',{class:'state-panel'},h('p',{},t('pausedHint')),h('p',{},t('answered',{n:s.cursor})));
   if(confirmEnd)return h('p',{class:'muted'},t('answered',{n:s.cursor}));
   const learning=s.kind!=='placement';
   if(learning&&!s.introDone)return introView(profile,s,t,()=>update(beginLearning(profile),'item-prompt'));
   if(learning&&s.feedback)return feedbackView(profile,s,t,()=>{const destination=s.kind==='daily'?'home':'progress';const p=advanceLearning(profile);update(p,'item-prompt');if(!p.activeSession)go(destination);},(id,value,language)=>{const next=addAnswerVariant(profile,id,value,language,true);if(next!==profile){update(next,'item-prompt');notice='variantSaved';render('item-prompt');}else{error='invalidVariant';render('personal-variant');}},audio);
   const item=learning?currentLearningItem(s):currentItem(s);if(!item)return h('p',{},t('sessionUnavailable'));
   return h('div',{class:'session-task'},h('p',{class:'small muted'},t('answered',{n:s.cursor})),exerciseView({session:s,item,t,uiLanguage:profile.preferences.uiLanguage,answerLanguage:profile.preferences.answerLanguage,onSubmit:submit,diagnostic:!learning||item.phase==='checkpoint',furigana:profile.preferences.furigana,onSupport:(id,kind)=>{const next=(learning?markLearningSupport:markPlacementSupport)(profile,id,kind);if(next!==profile)update(next,'item-prompt');},audio}));
  }})];
}
const pageViews={home,learn,practice,immersion,adventure,progress,settings,placement,session};
const pageTitles={home:'welcome',learn:'learningTitle',practice:'practice',immersion:'immersion',adventure:'adventure',progress:'progressTitle',settings:'settings',placement:'placementTitle',session:'sessionTitle'};
function render(focus){
 const current=route();
 // Normalize invalid routes and disabled Adventure without touching data.
 if(location.hash!=='#'+current)history.replaceState(null,'','#'+current);
 document.documentElement.lang=profile.preferences.uiLanguage;document.title=t(current==='session'&&profile.activeSession&&profile.activeSession.kind!=='placement'?'learningSession':pageTitles[current])+' · '+t('brand');
 skip.textContent=t('skip');
 const nav=h('nav',{'aria-label':t('nav'),class:'nav'},PRIMARY.filter(x=>x!=='adventure'||profile.preferences.adventureVisible).map(x=>link(t(x),'#'+x,{class:'nav-link','aria-current':current===x?'page':null})));
 const sidebar=h('aside',{class:'sidebar'},link(t('brand'),'#home',{class:'brand'}),h('p',{class:'brand-sub'},t('journey')),nav,
  h('div',{class:'sidebar-bottom'},link(t('settings'),'#settings',{class:'nav-link','aria-current':current==='settings'?'page':null}),
   link(t('legacy'),'./cloud.html',{class:'legacy-link'})));
 const header=h('header',{class:'topbar'},h('div',{class:'mode'},h('span',{class:'mode-dot','aria-hidden':'true'}),t('fileMode')),
  h('div',{class:'topbar-actions'},link(t('settings'),'#settings',{class:'button secondary mobile-settings'}),button(t('save'),save,{id:'save-profile',class:'secondary'})));
 const main=h('main',{id:'main-content',tabindex:'-1'},h('div',{class:'page-heading'},h('div',{},h('p',{class:'eyebrow'},t('candidate')),h('h1',{},t(current==='session'&&profile.activeSession&&profile.activeSession.kind!=='placement'?'learningSession':pageTitles[current])))),
  h('div',{class:'notice'},h('p',{},t('memory')),dirty()?h('span',{class:'dirty'},t('unsaved')):null),
  h('div',{role:'status','aria-live':'polite',class:notice?'feedback success':'feedback'},notice?t(notice):'',
   notice==='downloadStarted'&&downloadCandidate===profile?button(t('confirmDownload'),()=>{savedIdentity=profile.profileId;savedRevision=profile.revision;downloadCandidate=null;notice='downloadConfirmed';render('save-profile');},{class:'secondary',id:'confirm-download'}):null),
  error?h('p',{role:'alert',class:'feedback error'},t(error)):null,
  h('div',{class:'page-content'},pageViews[current]()),h('footer',{class:'footer'},t('legacyHint'),' ',link(t('legacy'),'./cloud.html')));
 root.replaceChildren(h('div',{class:'layout'},sidebar,h('div',{class:'workspace'},header,main)));
 if(focus)document.getElementById(focus)?.focus();
}
skip.addEventListener('click',e=>{e.preventDefault();document.getElementById('main-content')?.focus();});
window.addEventListener('hashchange',()=>{audio.cancel();confirmEnd=false;error=null;notice=null;invalidateImport();render('main-content');window.scrollTo(0,0);});
window.addEventListener('beforeunload',e=>{if(dirty()&&profile.revision>0){e.preventDefault();e.returnValue='';}});
render();
