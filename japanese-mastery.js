import {FORMS,CHALLENGES,MAX_REPORT,beginAssessment,itemFor,showListeningText,completedPlayback,submitClosed,selfCheck,revealWithoutEvidence,skip,next,endAssessment,makeReport,parseReport,addReport} from './japanese-mastery-core.mjs';
import {renderMastery} from './japanese-mastery-view.mjs';
import {localJapaneseVoices} from './conversation-recorder.mjs';
import {makeQuest,promptForChatGPT} from './conversation-quest.mjs';

const root=document.getElementById('mastery');
const seenForms=new Set(),tried={};
let tab='profile',session=null,entries=[],selectedId=null,compareId=null,status='',importPreview=null,importText='',challenge=null,model=false,questPrompt='',quest=null,draft='',checks=[],attempted=false,voices=[],selectedVoice='',audioStatus='',utterance=null;
const byId=id=>document.getElementById(id);
const uid=prefix=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
function render(){
 root.innerHTML=renderMastery({tab,session,entries,selectedId,compareId,seenForms,status,importPreview,challenge,tried,model,questPrompt,draft,checks,attempted,voices,selectedVoice,audioStatus});
 if(byId('jm-import'))byId('jm-import').value=importText;
}
function stopSpeech(){utterance=null;globalThis.speechSynthesis?.cancel();}
function resetItem(){stopSpeech();draft='';checks=[];attempted=false;audioStatus='';}
function advance(s){
 if(s===session)return;
 stopSpeech();session=s;
 if(s.phase==='done'){
  const report=makeReport(s);entries=addReport(entries,report);selectedId=report.id;compareId=null;
  session=null;tab='profile';status='Report ready. Save a copy before closing this page.';
 }
 if(!session||session.phase==='answer')resetItem();
 render();
}
function loadVoices(){
 voices=globalThis.SpeechSynthesisUtterance?localJapaneseVoices(globalThis.speechSynthesis):[];
 if(!voices.some(v=>v.voiceURI===selectedVoice))selectedVoice=voices[0]?.voiceURI||'';
 if(tab==='assessment'&&itemFor(session)?.skill==='Listening')render();
}
function audioMessage(message){audioStatus=message;const el=byId('jm-audio-status');if(el)el.textContent=message;}
function play(){
 const item=itemFor(session),voice=voices.find(v=>v.voiceURI===selectedVoice);
 if(!item||item.skill!=='Listening'||session.phase!=='answer'||!voice)return;
 stopSpeech();
 const u=new SpeechSynthesisUtterance(item.prompt);utterance=u;u.voice=voice;u.lang=voice.lang;u.rate=1;
 audioMessage('Playing local voice…');
 u.onend=()=>{if(utterance!==u)return;utterance=null;if(tab==='assessment'&&session){session=completedPlayback(session,item.id,(voice.name+' ('+voice.lang+')').slice(0,160));audioStatus='Playback completed.';render();}};
 u.onerror=()=>{if(utterance!==u)return;utterance=null;audioMessage('Playback failed. Try another local voice, skip or use supported text.');};
 try{speechSynthesis.speak(u);}catch{utterance=null;audioMessage('Playback unavailable.');}
}
function download(object,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify(object,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function challengeStatus(message){const el=byId('jm-challenge-status');if(el)el.textContent=message;}
root.addEventListener('click',async event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 const d=button.dataset;
 if(d.tab){stopSpeech();tab=d.tab;render();return;}
 if(d.start){
  if(session){tab='assessment';render();return;}
  if(entries.length>=20){status='Save your reports and open a new page session first.';render();return;}
  const familiar=seenForms.has(d.start)||entries.some(e=>e.report.form===d.start);
  session=beginAssessment(d.start,uid('mastery'),{familiar});seenForms.add(d.start);tab='assessment';resetItem();render();return;
 }
 if(d.challenge){challenge=d.challenge;model=false;questPrompt='';quest=null;render();return;}
 if(d.option!==undefined&&session){advance(submitClosed(session,itemFor(session).options[Number(d.option)]));return;}
 switch(d.action){
 case 'play':play();break;
 case 'stop':stopSpeech();audioMessage('Playback stopped.');break;
 case 'transcript':stopSpeech();session=showListeningText(session);render();break;
 case 'end':advance(endAssessment(session));break;
 case 'next':advance(next(session));break;
 case 'skip':advance(skip(session));break;
 case 'reveal':advance(revealWithoutEvidence(session));break;
 case 'self-check':advance(selfCheck(session,attempted,checks));break;
 case 'save-report':{const r=(entries.find(e=>e.report.id===selectedId)||entries.at(-1))?.report;if(r)download(r,r.id+'.json');break;}
 case 'preview-import':try{importPreview=parseReport(importText);status='Review the report before adding it.';}catch(e){importPreview=null;status=e.message;}render();break;
 case 'discard-import':importPreview=null;importText='';status='Report discarded.';render();break;
 case 'accept-import':
  if(!importPreview||!byId('jm-import-consent')?.checked)break;
  try{
   if(session&&entries.length>=19)throw Error('Finish your current assessment before loading more reports.');
   entries=addReport(entries,importPreview,'imported');selectedId=importPreview.id;compareId=null;importPreview=null;importText='';status='Report added to this page only.';
  }catch(e){status=e.message;}render();break;
 case 'challenge-model':model=!model;render();break;
 case 'challenge-tried':tried[challenge]=new Date().toISOString();render();break;
 case 'challenge-quest':{
  const c=CHALLENGES.find(x=>x.id===challenge);
  quest=makeQuest({id:uid('kq'),situation:c.situation,character:c.role,level:'N3',format:c.format,goals:c.goals,expressions:c.expressions});
  questPrompt=promptForChatGPT(quest);render();break;
 }
 case 'copy-quest':try{await navigator.clipboard.writeText(questPrompt);challengeStatus('Prompt copied.');}catch{byId('jm-quest-prompt')?.select();challengeStatus('Copy the selected prompt manually.');}break;
 case 'save-quest':if(quest)download(quest,quest.id+'.json');break;
 }
});
root.addEventListener('submit',e=>{if(e.target.id==='jm-answer'){e.preventDefault();advance(submitClosed(session,draft));}});
root.addEventListener('input',e=>{
 if(e.target.id==='jm-draft')draft=e.target.value;
 if(e.target.id==='jm-import'){importText=e.target.value;importPreview=null;byId('jm-import-preview').textContent='';}
});
root.addEventListener('change',async e=>{
 const el=e.target;
 if(el.id==='jm-report-select'){selectedId=el.value;compareId=null;render();}
 else if(el.id==='jm-compare-select'){compareId=el.value;render();}
 else if(el.id==='jm-voice'){stopSpeech();selectedVoice=el.value;audioMessage('Voice selected.');}
 else if(el.id==='jm-attempted'){attempted=el.checked;root.querySelector('[data-action="self-check"]').disabled=!attempted;}
 else if(el.dataset.criterion!==undefined){const c=itemFor(session).criteria[Number(el.dataset.criterion)];checks=el.checked?[...new Set([...checks,c])]:checks.filter(x=>x!==c);}
 else if(el.id==='jm-import-consent')root.querySelector('[data-action="accept-import"]').disabled=!el.checked;
 else if(el.id==='jm-file'){
  const file=el.files?.[0];if(!file)return;
  try{if(file.size>MAX_REPORT)throw Error('Report is too large (64 KiB maximum).');importText=await file.text();importPreview=parseReport(importText);status='Review the report before adding it.';}catch(err){importPreview=null;status=err.message;}render();
 }
});
globalThis.speechSynthesis?.addEventListener?.('voiceschanged',loadVoices);
window.addEventListener('pagehide',stopSpeech);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech();});
loadVoices();render();
