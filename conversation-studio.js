import {SCENES,getScene,createStudio,promptFor,setDraft,setMode,setScene,step,toggle,escapeHTML as e} from './conversation-studio-core.mjs';
import {createRecorder,localJapaneseVoices} from './conversation-recorder.mjs';
import {makeQuest,parseQuest,createExchange,registerQuest,inspectFeedback,acceptFeedback,discardPreview,promptForChatGPT,MAX_JSON} from './conversation-quest.mjs';
import {renderPrompt,renderMedia,renderPreview,renderAccepted} from './conversation-studio-view.mjs';
const $=id=>document.getElementById(id);
let studio=createStudio(),exchange=createExchange(),activeQuest=null,tab='studio',utterance=null,voices=[];
const synth=window.speechSynthesis;
const options=SCENES.map(s=>`<option value="${e(s.id)}">${e(s.title)}</option>`).join('');
$('cs-scene').innerHTML=options;$('q-scene').innerHTML=options;
const recorder=createRecorder({
 getUserMedia:navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices),Recorder:window.MediaRecorder,
 createURL:window.URL?.createObjectURL?.bind(window.URL),revokeURL:window.URL?.revokeObjectURL?.bind(window.URL),
 onChange:s=>{$('cs-media').innerHTML=renderMedia(s);}
});
const selectedVoice=()=>voices.find(v=>v.voiceURI===$('cs-voice').value)||voices[0]||null;
const supportsVoice=()=>!!selectedVoice()&&typeof window.SpeechSynthesisUtterance==='function';
function render(focus='',scroll=false){$('cs-prompt').innerHTML=renderPrompt(studio,{voice:supportsVoice()});if(focus){const el=$('cs-prompt').querySelector(focus);(el&&!el.disabled?el:$('cs-prompt')).focus({preventScroll:!scroll});}}
function audioStatus(text){$('cs-audio-status').textContent=text;}
function stopAudio(){utterance=null;try{synth?.cancel();}catch{}audioStatus(supportsVoice()?'Choose a voice and play a line.':'No local Japanese voice available. Reveal the text or practise manually.');}
function updateVoices(){
 const before=$('cs-voice').value;voices=localJapaneseVoices(synth);
 $('cs-voice').innerHTML=voices.length?voices.map(v=>`<option value="${e(v.voiceURI)}">${e(v.name)} (${e(v.lang)})</option>`).join(''):'<option value="">No local Japanese voice</option>';
 if(voices.some(v=>v.voiceURI===before))$('cs-voice').value=before;$('cs-voice').disabled=!voices.length;
 if(!utterance)audioStatus(supportsVoice()?'Choose a voice and play a line.':'No local Japanese voice available. Reveal the text or practise manually.');
 render();
}
function speak(which){
 const p=promptFor(studio),voice=selectedVoice();
 if(!p||!supportsVoice())return;
 stopAudio();
 try{
  const u=new window.SpeechSynthesisUtterance(which==='model'?p.turn.model:p.japanese);u.lang=voice.lang;u.voice=voice;u.rate=[1,.85,.7].includes(Number($('cs-speed').value))?Number($('cs-speed').value):1;utterance=u;
  u.onstart=()=>{if(utterance===u)audioStatus('Playing synthetic local voice…');};
  u.onend=()=>{if(utterance===u){utterance=null;audioStatus('Playback finished. Repeat whenever you need.');}};
  u.onerror=()=>{if(utterance===u){utterance=null;audioStatus('Playback unavailable. You can show the text instead.');}};
  audioStatus('Requesting local voice…');synth.speak(u);
 }catch{utterance=null;audioStatus('Playback unavailable. You can show the text instead.');}
}
function move(next,focus=''){
 if(next===studio)return;
 stopAudio();recorder.stop();studio=next;
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===studio.mode)));render(focus);
}
function chooseTab(value){
 if(!['studio','exchange'].includes(value)||tab===value)return;
 // Switching between practice prompts keeps the stream; leaving the studio releases it.
 stopAudio();if(value==='exchange')recorder.release();else recorder.stop();tab=value;$('studio').hidden=tab!=='studio';$('exchange').hidden=tab!=='exchange';
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
}
function fillQuest(){
 const scene=getScene($('q-scene').value)||SCENES[0];$('q-situation').value=scene.title+'. '+scene.goal;$('q-character').value=scene.role;
 $('q-goals').value=scene.turns.map(t=>t.intent).join('\n');$('q-expressions').value=scene.turns.map(t=>t.model).join('\n');
}
function id(){return 'kq-'+(window.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));}
const rows=value=>value.split('\n').map(s=>s.trim()).filter(Boolean);
function showExchange(){ $('q-registered').textContent=Object.keys(exchange.quests).length+' registered quest(s) on this page.';$('q-preview').innerHTML=renderPreview(exchange.preview);$('q-accepted').innerHTML=renderAccepted(exchange.accepted);}
function output(q){activeQuest=q;$('q-output').hidden=false;$('q-prompt').value=promptForChatGPT(q);}
function createQuest(){
 try{const q=makeQuest({id:id(),situation:$('q-situation').value.trim(),character:$('q-character').value.trim(),level:$('q-level').value,format:$('q-format').value,goals:rows($('q-goals').value),expressions:rows($('q-expressions').value)});
  exchange=registerQuest(exchange,q);output(q);showExchange();$('q-create-status').textContent='Quest created: '+q.id;
 }catch(err){$('q-create-status').textContent=err.message;}
}
function restoreQuest(){
 try{const q=parseQuest($('q-restore').value);exchange=registerQuest(exchange,q);output(q);showExchange();$('q-restore-status').textContent='Original quest registered: '+q.id;}catch(err){$('q-restore-status').textContent=err.message;}
}
async function copyPrompt(){
 if(!activeQuest)return;try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText($('q-prompt').value);$('q-create-status').textContent='Prompt copied.';}
 catch{$('q-prompt').focus();$('q-prompt').select();$('q-create-status').textContent='Clipboard unavailable. Copy the selected prompt manually.';}
}
function downloadQuest(){
 if(!activeQuest)return;
 try{const url=window.URL.createObjectURL(new Blob([JSON.stringify(activeQuest,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=activeQuest.id+'.json';document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>window.URL.revokeObjectURL(url),1000);$('q-create-status').textContent='Quest file requested.';}
 catch{$('q-create-status').textContent='Download unavailable; copy the quest JSON from the prompt.';}
}
function previewFeedback(){
 exchange=discardPreview(exchange);
 try{exchange=inspectFeedback(exchange,$('q-feedback').value);$('q-feedback-status').textContent='Schema and quest ID checked. Please review before accepting.';}
 catch(err){$('q-feedback-status').textContent=err.message;}
 showExchange();
}
function accept(){
 const previous=exchange;exchange=acceptFeedback(exchange,$('q-consent')?.checked===true);
 if(exchange!==previous){$('q-feedback-status').textContent='Accepted into this page only. No learning data changed.';showExchange();}
}
async function loadFile(input,field,status){
 const file=input.files?.[0];if(!file)return;
 if(file.size>MAX_JSON){$(status).textContent='File too large (64 KiB maximum).';return;}
 try{const text=await file.text();if(field==='q-feedback'){exchange=discardPreview(exchange);showExchange();}$(field).value=text;$(status).textContent='File loaded for review; not accepted.';}
 catch{$(status).textContent='File could not be read.';}
 finally{input.value='';}
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 const d=button.dataset;
 if(d.tab){chooseTab(d.tab);return;}
 if(d.mode){move(setMode(studio,d.mode));return;}
 if(d.step){move(step(studio,Number(d.step)),'[data-step="'+d.step+'"]');return;}
 if(d.toggle){studio=toggle(studio,d.toggle);render('[data-toggle="'+d.toggle+'"]');return;}
 switch(d.action){
 case 'play-line':speak('line');break;case 'play-model':speak('model');break;
 case 'enable-mic':recorder.enable();break;case 'release-mic':recorder.release();break;
 case 'record':{const p=promptFor(studio);recorder.start(p.scene.title+' · '+studio.mode+' · turn '+(studio.index+1));break;}
 case 'stop-record':recorder.stop();break;case 'delete-take':recorder.clearClip();break;
 case 'create-quest':createQuest();break;case 'restore':restoreQuest();break;case 'copy':copyPrompt();break;case 'download-quest':downloadQuest();break;
 case 'preview-feedback':previewFeedback();break;case 'accept-feedback':accept();break;case 'discard-feedback':exchange=discardPreview(exchange);$('q-feedback-status').textContent='Preview discarded.';showExchange();break;
 }
});
document.addEventListener('input',event=>{
 if(event.target.id==='cs-draft')studio=setDraft(studio,event.target.value);
 if(event.target.id==='q-feedback'&&exchange.preview){exchange=discardPreview(exchange);showExchange();$('q-feedback-status').textContent='Feedback edited. Validate again.';}
});
document.addEventListener('change',event=>{
 const target=event.target;
 switch(target.id){
 case 'cs-scene':move(setScene(studio,target.value));break;
 case 'cs-voice':stopAudio();break;
 case 'q-scene':fillQuest();break;
 case 'q-consent':{const b=$('q-preview').querySelector('[data-action=accept-feedback]');if(b)b.disabled=!target.checked;break;}
 case 'q-restore-file':loadFile(target,'q-restore','q-restore-status');break;
 case 'q-feedback-file':exchange=discardPreview(exchange);showExchange();loadFile(target,'q-feedback','q-feedback-status');break;
 }
});
$('cs-stop-audio').addEventListener('click',stopAudio);
synth?.addEventListener?.('voiceschanged',updateVoices);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){stopAudio();recorder.release();}});
window.addEventListener('pagehide',()=>{stopAudio();recorder.dispose();});
window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
$('cs-media').innerHTML=renderMedia(recorder.snapshot());fillQuest();showExchange();updateVoices();
