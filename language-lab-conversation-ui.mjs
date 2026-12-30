import {conversations} from './content/language/conversations-v1.mjs';
import {startConversation,revealTurn,advanceTurn,endConversation,conversationSummary,completePlayback,revealListeningSupport,rateListening,responseReady,listeningSummary} from './language-lab-conversation.mjs';

export function initConversations(){
  const $=id=>document.getElementById('conversation-'+id);
  const text=(id,value)=>{$(id).textContent=value;};
  let session=null,composing=false,generation=0,activeSpeech=false;
  const synth=globalThis.speechSynthesis;
  function localVoice(){
    try{return (synth?.getVoices?.()||[]).find(v=>v.localService===true&&/^ja(?:[-_]|$)/i.test(v.lang))||null;}
    catch{return null;}
  }
  const available=()=>!!(localVoice()&&globalThis.SpeechSynthesisUtterance);
  function voiceStatus(){
    const ready=available();
    $('listen-option').disabled=!ready;
    text('voice-status',ready?'Listening uses a local synthetic Japanese voice.':'No local Japanese voice available. Reading mode remains available.');
    if(session?.mode==='listen'&&session.phase==='answer'&&!activeSpeech){
      $('play').disabled=!ready;$('slow').disabled=!ready;
      if(!ready)text('audio-status','Local Japanese audio unavailable. Show Japanese text or German meaning to continue.');
    }
  }
  function stopSpeech(){
    generation++;
    if(activeSpeech){activeSpeech=false;try{synth?.cancel?.();}catch{}}
  }
  synth?.addEventListener?.('voiceschanged',voiceStatus);
  $('mode').addEventListener('focus',voiceStatus);
  globalThis.addEventListener?.('pagehide',stopSpeech);
  voiceStatus();
  function listeningUI(){
    const listening=session.mode==='listen',l=session.listening;
    $('listen-controls').hidden=!listening||session.phase!=='answer';
    $('listen-check').hidden=!listening||!l.heard||l.assisted||l.rating!==null||session.phase!=='answer';
    $('listen-result').hidden=!listening||l.rating===null;
    text('listen-result',l.rating==='understood'?'Listening self-check: understood.':l.rating==='practice'?'Listening self-check: needs practice.':l.rating==='unchecked'?'Listening not rated.':'');
    $('form').hidden=!responseReady(session);
    if(responseReady(session)&&session.phase==='answer')text('intent',session.scene.turns[session.index].intent);
    if(listening&&l.assisted)$('transcript').hidden=true;
  }
  function play(rate){
    if(!session||session.phase!=='answer'||session.mode!=='listen')return;
    stopSpeech();const token=generation,v=localVoice();
    const fail=()=>{
      if(token!==generation||!session||session.phase!=='answer')return;
      generation++;activeSpeech=false;voiceStatus();
      text('audio-status','Audio could not finish. Retry, or use the Japanese text / German meaning.');
    };
    if(!v||!globalThis.SpeechSynthesisUtterance){fail();return;}
    try{
      const utterance=new SpeechSynthesisUtterance(session.scene.turns[session.index].partner);
      utterance.voice=v;utterance.lang=v.lang;utterance.rate=rate;
      utterance.onend=()=>{
        if(token!==generation||!activeSpeech||!session||session.phase!=='answer')return;
        generation++;activeSpeech=false;session=completePlayback(session);
        text('audio-status','Playback complete. You can listen again.');
        voiceStatus();listeningUI();
        if(!$('listen-check').hidden)$('understood').focus?.();
      };
      utterance.onerror=fail;activeSpeech=true;
      text('audio-status','Playing Japanese…');synth.speak(utterance);
    }catch{fail();}
  }
  $('play').addEventListener('click',()=>play(1));
  $('slow').addEventListener('click',()=>play(.8));
  function listeningRating(rating){
    if(!session)return;const next=rateListening(session,rating);if(next===session)return;
    session=next;listeningUI();$('answer').focus?.();
  }
  $('understood').addEventListener('click',()=>listeningRating('understood'));
  $('listen-practice').addEventListener('click',()=>listeningRating('practice'));
  $('listen-unchecked').addEventListener('click',()=>listeningRating('unchecked'));
  function element(tag,textContent,cls,lang){
    const node=document.createElement(tag);node.textContent=textContent;
    if(cls)node.className=cls;if(lang)node.setAttribute('lang',lang);return node;
  }
  function bubble(label,content,own=false){
    const node=element('div','','conversation-bubble'+(own?' conversation-own':''));
    node.replaceChildren(element('span',label,'muted'),element('p',content,'','ja'));return node;
  }
  function renderHistory(){
    $('history').replaceChildren(...session.entries.flatMap(entry=>{
      const turn=session.scene.turns[entry.index];
      const nodes=[bubble(session.scene.role,turn.partner)];
      if(entry.draft)nodes.push(bubble('Your response',entry.draft,true));
      nodes.push(bubble('Model response · script continues from here',turn.model,true));
      return nodes;
    }));
  }
  function render(){
    stopSpeech();const scene=session.scene;renderHistory();
    text('title',scene.title);text('goal',scene.goal);
    $('launch').hidden=true;$('panel').hidden=false;
    const complete=session.phase==='complete';$('current').hidden=complete;$('summary').hidden=!complete;$('end').hidden=complete;
    composing=false;
    // Clear previous values even when hidden, so future answers are not exposed in the UI.
    for(const id of ['model','model-de','note','meaning','closing-jp','closing-de','partner','intent','audio-status','listen-result','listen-summary'])text(id,'');
    $('feedback').hidden=true;$('meaning').hidden=true;$('hint').hidden=false;
    $('answer').value='';$('answer').readOnly=false;$('reveal').disabled=false;$('skip').disabled=false;$('error').hidden=true;
    if(complete){
      const summary=conversationSummary(session);
      text('progress',session.ended?'Ended':'Complete');
      text('summary-title',session.ended?'Conversation ended':'Conversation complete');
      text('summary-text',summary.attempted+' self-checked · '+summary.recalled+' could say it · '+summary.practice+' need practice · '+summary.skipped+' skipped · '+summary.unfinished+' unfinished');
      $('listen-summary').hidden=session.mode!=='listen';
      if(session.mode==='listen'){
        const l=listeningSummary(session);
        text('listen-summary','Listening (completed turns only): '+l.understood+' understood · '+l.practice+' need practice · '+l.unchecked+' not rated · '+l.assisted+' used text or translation before comparison.');
      }
      $('closing').hidden=session.ended;
      if(!session.ended){text('closing-role',scene.role);text('closing-jp',scene.closing);text('closing-de',scene.closingDE);}
      $('repeat').focus?.();return;
    }
    const turn=scene.turns[session.index];
    text('progress','Turn '+(session.index+1)+' of '+scene.turns.length);
    text('role',scene.role);
    $('partner').hidden=session.mode==='listen';
    if(session.mode==='read')text('partner',turn.partner);
    $('transcript').hidden=false;
    // Do not expose the response intent in audio-first mode until the learner has self-checked or chosen support.
    text('intent',session.mode==='read'?turn.intent:'');
    listeningUI();voiceStatus();
    if(session.mode==='listen'){
      if(available()){$('play').focus?.();}else $('transcript').focus?.();
    }else $('answer').focus?.();
  }
  function start(scene,mode=$('mode').value){session=startConversation(scene,mode);render();}
  $('scenes').replaceChildren(...conversations.map(scene=>{
    const button=element('button','','secondary');button.type='button';
    button.replaceChildren(element('strong',scene.title),element('small',scene.goal));
    button.addEventListener('click',()=>start(scene));return button;
  }));
  function showTranscript(){
    if(!session||session.phase==='complete')return;
    if(session.phase==='answer'&&session.mode==='listen'){
      stopSpeech();session=revealListeningSupport(session);listeningUI();
    }
    text('partner',session.scene.turns[session.index].partner);$('partner').hidden=false;$('transcript').hidden=true;
  }
  $('transcript').addEventListener('click',showTranscript);
  function showMeaning(){
    if(!session||session.phase==='complete')return;
    showTranscript();text('meaning',session.scene.turns[session.index].partnerDE);$('meaning').hidden=false;$('hint').hidden=true;
  }
  $('hint').addEventListener('click',showMeaning);
  $('answer').addEventListener('compositionstart',()=>{composing=true;});
  $('answer').addEventListener('compositionend',()=>{composing=false;});
  function reveal(skip){
    if(!session||session.phase!=='answer'||composing)return;
    const next=revealTurn(session,skip?'':$('answer').value,{skip});
    if(next===session){$('error').hidden=false;return;}
    stopSpeech();session=next;listeningUI();const turn=session.scene.turns[session.index];
    const draft=session.draft;
    $('answer').value=draft;$('answer').readOnly=true;$('error').hidden=true;
    $('reveal').disabled=true;$('skip').disabled=true;
    showMeaning();text('model',turn.model);text('model-de',turn.modelDE);text('note',turn.note);
    $('feedback').hidden=false;$('ratings').hidden=skip;$('continue').hidden=!skip;
    $(skip?'continue':'recalled').focus?.();
  }
  $('form').addEventListener('submit',e=>{e.preventDefault();reveal(false);});
  $('skip').addEventListener('click',()=>reveal(true));
  function advance(rating){
    if(!session)return;const next=advanceTurn(session,rating);if(next===session)return;
    session=next;render();
  }
  $('recalled').addEventListener('click',()=>advance('recalled'));
  $('practice').addEventListener('click',()=>advance('practice'));
  $('continue').addEventListener('click',()=>advance('skipped'));
  $('end').addEventListener('click',()=>{if(session){session=endConversation(session);render();}});
  $('repeat').addEventListener('click',()=>{if(session)start(session.scene,session.mode);});
  $('back').addEventListener('click',()=>{stopSpeech();session=null;$('history').replaceChildren();$('panel').hidden=true;$('launch').hidden=false;$('scenes').children[0]?.focus?.();});
}
initConversations();
