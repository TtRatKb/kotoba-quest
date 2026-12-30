import {planPractice,ratePractice,practiceSummary,describeTask,targetComparison} from './language-practice.mjs';

export function initGuidedPractice({getItems,getChoices,getSituations=()=>[]}){
  const $=id=>document.getElementById(id);
  const txt=(id,value)=>{$(id).textContent=value;};
  let session=null,evidence={},round=0,revealed=false,heard=false,generation=0,activeSpeech=false,composing=false;
  const synth=globalThis.speechSynthesis;
  const voice=()=> (synth?.getVoices?.()||[]).find(v=>v.localService===true&&/^ja(?:[-_]|$)/i.test(v.lang))||null;
  const canListen=()=>!!(voice()&&globalThis.SpeechSynthesisUtterance);
  function audioStatus(){
    txt('practice-audio-status',canListen()?'Listening uses a device Japanese voice (synthetic).':'No local Japanese voice available; listening prompts omitted.');
  }
  synth?.addEventListener?.('voiceschanged',audioStatus);audioStatus();
  function stopSpeech(){
    generation++;
    if(activeSpeech){activeSpeech=false;synth?.cancel?.();}
  }
  function setFocusMode(active){
    $('lab-intro').hidden=active;$('lab-alternative-modes').hidden=active;
  }
  function showBrowse(){
    stopSpeech();session=null;setFocusMode(false);
    $('practice-panel').hidden=true;$('practice-launch').hidden=false;$('browse-layout').hidden=false;
    $('practice-start').focus?.();
  }
  function showSummary(ended=false){
    stopSpeech();if(ended)session={...session,finished:true};setFocusMode(false);
    $('practice-question').hidden=true;$('practice-summary').hidden=false;$('practice-exit').hidden=true;
    txt('practice-summary-title',ended?'Session ended':'Session complete');
    const s=practiceSummary(session);
    txt('practice-progress',s.items+' items practised');
    txt('practice-summary-text',s.reviewed+' prompts self-checked · '+s.retries+' delayed retries · '+s.skipped+' skipped. '+s.needsPractice+' item/skill pairs still need practice.');
    for(const [strand,label] of Object.entries({meaning:'Understanding',production:'Active recall',context:'Context practice',listening:'Listening'})){
      txt('practice-strand-'+strand,s.strands[strand]?label+' · '+s.strands[strand]+' self-checked':label+' · not practised');
    }
    $('practice-restart').focus?.();
  }
  function render(){
    stopSpeech();
    if(session.finished){showSummary();return;}
    const task=session.tasks[session.index],d=describeTask(task);
    revealed=false;heard=false;composing=false;
    $('practice-question').hidden=false;$('practice-summary').hidden=true;$('practice-exit').hidden=false;
    txt('practice-progress','Prompt '+(session.index+1)+' of '+session.tasks.length+(task.retry?' · delayed retry':''));
    txt('practice-title',d.title);txt('practice-instruction',d.instruction);txt('practice-prompt',d.prompt);
    $('practice-prompt').setAttribute('lang',d.lang);
    $('practice-answer').setAttribute('lang',['production','context'].includes(task.strand)?'ja':'de');
    $('practice-answer').readOnly=false;$('practice-answer').value='';$('practice-own').value='';$('practice-revealed').hidden=true;
    $('practice-form').hidden=false;$('practice-audio-error').hidden=true;
    $('practice-play').hidden=task.strand!=='listening';
    $('practice-reveal').disabled=task.strand==='listening';
    if(task.strand==='listening')$('practice-play').focus?.();else $('practice-answer').focus?.();
  }
  function selectedItems(){
    const mode=$('practice-mode').value;
    if(mode==='situations')return getSituations();
    if(mode==='mixed')return [...getItems(),...getSituations()];
    return getItems();
  }
  $('practice-mode').addEventListener('change',()=>update());
  function update(){
    const items=selectedItems(),mode=$('practice-mode').value;
    $('practice-start').disabled=!items.length;
    const expressions=mode==='situations'?0:getItems().length;
    const situations=mode==='expressions'?0:getSituations().length;
    txt('practice-source-status',items.length
      ?[expressions?expressions+' expressions':null,situations?situations+' situations':null].filter(Boolean).join(' · ')+' available with current filters.'
      :'No matching material. Change the theme or learning path below.');
  }
  function start(){
    const items=selectedItems();if(!items.length)return;
    session=planPractice(items,{length:Number($('practice-length').value)||8,evidence,choices:getChoices(),audio:canListen(),round:round++});
    $('practice-panel').hidden=false;$('practice-launch').hidden=true;$('browse-layout').hidden=true;setFocusMode(true);
    render();
  }
  $('practice-start').addEventListener('click',start);
  $('practice-restart').addEventListener('click',start);
  $('practice-exit').addEventListener('click',()=>{if(session)showSummary(true);});
  $('practice-back').addEventListener('click',showBrowse);
  $('practice-play').addEventListener('click',()=>{
    const task=session?.tasks[session.index];
    if(task?.strand!=='listening'||revealed)return;
    stopSpeech();const token=generation,v=voice();
    const fail=()=>{if(token!==generation)return;activeSpeech=false;txt('practice-audio-error','Audio unavailable. Skip this prompt; no listening evidence will be recorded.');$('practice-audio-error').hidden=false;};
    if(!v||!globalThis.SpeechSynthesisUtterance){fail();return;}
    try{
      const utterance=new SpeechSynthesisUtterance(task.card.word);
      utterance.voice=v;utterance.lang=v.lang;
      utterance.onend=()=>{if(token!==generation)return;activeSpeech=false;heard=true;$('practice-reveal').disabled=false;$('practice-audio-error').hidden=true;};
      utterance.onerror=fail;activeSpeech=true;synth.speak(utterance);
    }catch{fail();}
  });
  $('practice-answer').addEventListener('compositionstart',()=>{composing=true;});
  $('practice-answer').addEventListener('compositionend',()=>{composing=false;});
  $('practice-form').addEventListener('submit',e=>{
    e.preventDefault();
    if(!session||session.finished||revealed||composing)return;
    const task=session.tasks[session.index];if(task.strand==='listening'&&!heard)return;
    const c=task.card,d=describeTask(task),comparison=targetComparison(task,$('practice-answer').value);
    revealed=true;stopSpeech();
    txt('practice-feedback',comparison==='target'?'Target form matched. Compare the full example.':comparison==='compare'?'Compare with the target form; other natural answers may fit.':'Compare your answer with the example, then self-check.');
    txt('practice-target',d.answer);
    txt('practice-usage',c.usage||'');$('practice-usage').hidden=!c.usage;
    if(c.kind==='dialogue'){
      txt('practice-word',c.grammar);txt('practice-meaning',c.note);
      txt('practice-example',c.lead+'\n'+c.response);
      txt('practice-translation',(task.strand==='context'?c.modelTranslation+'\n\n':'')+c.translation);
      txt('practice-transfer',c.transfer);
    }else{
      txt('practice-word',c.word+'（'+c.reading+'）');
      txt('practice-meaning',c.meanings.join(' · '));txt('practice-example',c.example);txt('practice-translation',c.translation);txt('practice-transfer',c.transfer);
    }
    $('practice-target').setAttribute('lang',task.strand==='production'||task.strand==='context'?'ja':'de');
    $('practice-revealed').hidden=false;$('practice-play').hidden=true;
    $('practice-reveal').disabled=true;$('practice-answer').readOnly=true;
    $('practice-recalled').focus?.();
  });
  function next(rating){
    if(!session||session.finished||(rating!=='skipped'&&!revealed))return;
    if(rating!=='skipped'&&session.tasks[session.index]?.strand==='listening'&&!heard)return;
    session=ratePractice(session,rating);evidence=session.evidence;revealed=false;
    $('practice-answer').readOnly=false;render();
  }
  $('practice-recalled').addEventListener('click',()=>next('recalled'));
  $('practice-again').addEventListener('click',()=>next('practice'));
  $('practice-skip').addEventListener('click',()=>next('skipped'));
  return {update};
}
