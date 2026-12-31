import {h,button} from './dom.mjs';
import {choiceOrder} from '../core/placement.mjs';
const local=(value,language)=>typeof value==='string'?value:value?.[language]??value?.de??'';
export function exerciseView({session,item,t,uiLanguage,answerLanguage,onSubmit,onSupport,audio,diagnostic=true,furigana=false}){
 const pending=session.pending,heard=pending.heard,transcript=pending.support==='transcript';
 const blocked=!!item.audioText&&!heard&&!transcript;
 const submit=(details)=>onSubmit(item.id,{language:answerLanguage,...details});
 const guess=h('input',{id:'guess-answer',type:'checkbox'});
 let response=null,composing=false;
 const selected=h('button',{id:'submit-answer',type:'submit',class:'primary',disabled:true},t('nextAnswer'));
 const enable=()=>{selected.disabled=blocked||response===null||composing;};
 const fields=[];
 if(item.type==='choice'){
  fields.push(h('fieldset',{class:'choice-list',disabled:blocked},h('legend',{class:'sr-only'},t('chooseAnswer')),choiceOrder(session,item).map(index=>{
   const id='choice-'+index;
   return h('label',{class:'choice-option',for:id},h('input',{id,type:'radio',name:'answer',value:index,onChange:()=>{response=index;enable();}}),h('span',{},local(item.options[index],answerLanguage)));
  })));
 }else if(item.type==='order'){
  let order=[];const group=h('div',{class:'order-builder'}),chosen=h('p',{lang:'ja','aria-live':'polite',class:'jp-stimulus'});
  const draw=()=>{chosen.textContent=order.map(i=>item.tokens[i]).join(' ');group.replaceChildren(...choiceOrder(session,{...item,options:item.tokens}).map(i=>button(item.tokens[i],()=>{order.push(i);draw();},{disabled:order.includes(i),class:'secondary',lang:'ja'})));response=order.length===item.tokens.length?[...order]:null;enable();};
  draw();fields.push(h('p',{},t('orderHint')),chosen,group,button(t('undoToken'),()=>{order.pop();draw();},{class:'text-button'}));
 }else if(item.type==='typed'){
  fields.push(h('div',{class:'field'},h('label',{for:'typed-answer'},t('typeAnswer')),h('input',{id:'typed-answer',type:'text',lang:item.answerLocale==='target'?answerLanguage:'ja',maxlength:300,autocomplete:'off',spellcheck:'false',onInput:e=>{response=e.target.value.trim()||null;enable();},onCompositionstart:()=>{composing=true;enable();},onCompositionend:e=>{composing=false;response=e.target.value.trim()||null;enable();}}),h('p',{class:'small muted'},t(item.answerLocale==='target'?'translationHint':'kanaHint'))));
 }
 let audioControls=null;
 if(item.audioText){
  const audioStatus=h('span',{id:'audio-status',role:'status',class:'small muted'},t(heard?'audioDone':'audioHint'));
  const play=button(t('playAudio'),()=>{audioStatus.textContent=t('audioPlaying');audio.play(item.audioText,{onEnd:()=>{audioStatus.textContent=t('audioDone');onSupport(item.id,'heard');},onError:()=>{audioStatus.textContent=t('audioUnavailable');}});},{id:'play-audio',class:'secondary'});
  audioControls=h('div',{class:'audio-box'},h('div',{class:'actions'},play,
   !transcript?button(t('showTranscript'),()=>onSupport(item.id,'transcript'),{class:'secondary',id:'show-transcript'}):null),
   audioStatus,transcript?h('p',{lang:'ja',class:'jp-stimulus'},item.audioText):null,
   !heard&&!transcript?button(t('audioUnknown'),()=>submit({outcome:'unavailable'}),{class:'text-button'}):null);
 }
 let answerArea;
 if(item.type==='open'){
  const criteria=item.rubric.map((criterion,i)=>{const checkbox=h('input',{id:'criterion-'+i,type:'checkbox'});return {checkbox,node:h('label',{class:'checkbox-row',for:'criterion-'+i},checkbox,h('span',{},local(criterion,answerLanguage)))};});
  answerArea=h('div',{class:'open-task'},h('p',{class:'muted'},t('selfOnly')),h('div',{class:'field'},h('label',{for:'private-draft'},t(item.skill==='speaking'?'speakOffline':'writeDraft')),h('textarea',{id:'private-draft',lang:'ja',rows:4,maxlength:2000,autocomplete:'off'})),h('p',{class:'small muted'},t('draftNotSaved')),h('div',{class:'rubric'},criteria.map(c=>c.node)),button(t('submitSelfCheck'),()=>submit({outcome:'selfReported',rubricCount:criteria.filter(c=>c.checkbox.checked).length}),{class:'primary',id:'submit-self',disabled:blocked}));
 }else{
  answerArea=h('form',{onSubmit:e=>{e.preventDefault();if(!selected.disabled&&!composing&&response!==null)submit({response,guessed:guess.checked});}},
   fields,h('label',{class:'checkbox-row',for:'guess-answer'},guess,h('span',{},t('guess'))),
   h('div',{class:'actions answer-actions'},selected));
 }
 return h('article',{class:'exercise','aria-labelledby':'item-prompt'},
  h('div',{class:'exercise-meta'},h('span',{class:'status'},t(item.skill)),h('span',{class:'status'},item.band),session.priorItemIds.includes(item.id)?h('span',{class:'status'},t('repeatedItem')):null),
  h('h3',{id:'item-prompt',tabindex:'-1'},local(item.prompt,item.answerLocale==='target'||['reading','listening'].includes(item.skill)?answerLanguage:uiLanguage)),
  item.stimulus?h('p',{class:'jp-stimulus',lang:typeof item.stimulus==='string'?'ja':answerLanguage},local(item.stimulus,answerLanguage)):null,
  item.readingHint&&!diagnostic?h('div',{},pending.support!=='none'?h('p',{lang:'ja',class:'jp-stimulus'},item.readingHint):furigana?button(t('revealReading'),()=>onSupport(item.id,'help'),{class:'secondary',id:'reveal-reading'}):null):null,
  audioControls,answerArea,
  h('div',{class:'actions secondary-actions'},button(t('dontKnow'),()=>submit({outcome:'unknown'}),{class:'secondary',id:'dont-know'}),button(t('skipQuestion'),()=>submit({outcome:'skipped'}),{class:'secondary',id:'skip-question'}),
   pending.support==='none'?button(t('usedHelp'),()=>onSupport(item.id,'help'),{class:'text-button'}):h('span',{class:'small muted'},t('assistedItem'))),
  h('p',{class:'small muted'},t(diagnostic?'noImmediateSolutions':'learningFeedbackHint')));
}
