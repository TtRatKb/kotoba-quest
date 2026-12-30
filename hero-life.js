import {createHeroLife,localDay,setDay,setSupport,openScene,leaveScene,chooseReply,finishScene,setDraft,toggleModel,transcript,findScene,stripReadings} from './hero-life-core.mjs';
import {renderHeroLife} from './hero-life-view.mjs';
const root=document.getElementById('heroLife');
let state=createHeroLife(),tab='inbox',utterance=null,speechStatus='';
const synth=window.speechSynthesis;
function voice(){try{return synth?.getVoices()?.find(v=>v.localService===true&&/^ja(?:-|$)/i.test(v.lang))||null;}catch{return null;}}
function status(text){speechStatus=text;const el=root.querySelector('.hl-audio-status');if(el)el.textContent=text;}
function stopSpeech(){utterance=null;try{synth?.cancel();}catch{}status('');}
function render(focus='',scroll=false){
 root.innerHTML=renderHeroLife(state,{tab,canSpeak:!!voice()&&typeof window.SpeechSynthesisUtterance==='function',speechStatus});
 if(focus){const el=root.querySelector(focus);(el&&!el.disabled?el:root).focus({preventScroll:!scroll});}
}
function speak(id){
 const selected=voice();
 if(!selected||typeof window.SpeechSynthesisUtterance!=='function'){status('No local Japanese voice available.');return;}
 const s=findScene(state.opened),session=state.sessions[state.opened];
 const line=id==='model'&&session?.model?s?.practice?.model:/^line-\d+$/.test(id)?transcript(state)[Number(id.slice(5))]?.ja:null;
 if(!line)return;
 stopSpeech();
 try{
  const u=new window.SpeechSynthesisUtterance(stripReadings(line));u.lang=selected.lang;u.voice=selected;u.rate=.9;utterance=u;
  u.onstart=()=>{if(utterance===u)status('Playing local voice…');};
  u.onend=()=>{if(utterance===u){utterance=null;status('Playback finished.');}};
  u.onerror=()=>{if(utterance===u){utterance=null;status('Playback unavailable on this device.');}};
  status('Requesting local voice…');synth.speak(u);
 }catch{utterance=null;status('Playback unavailable on this device.');}
}
function back(nextTab=tab,focus=''){
 stopSpeech();state=leaveScene(state);tab=nextTab;render(focus||'[data-tab="'+tab+'"]',true);
}
root.innerHTML=renderHeroLife(state,{tab,canSpeak:!!voice()&&typeof window.SpeechSynthesisUtterance==='function'});
root.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 const d=button.dataset;
 if(d.tab){back(d.tab);return;}
 if(d.scene){stopSpeech();state=openScene(state,d.scene);render('.hl-back',true);return;}
 if(d.reply){state=chooseReply(state,d.reply);render('[data-action=finish]',true);return;}
 if(d.speech){speak(d.speech);return;}
 switch(d.action){
 case 'back':back();break;
 case 'finish':state=finishScene(state);render('[data-action=memories]',true);break;
 case 'memories':back('memories');break;
 case 'model':state=toggleModel(state);render('[data-action=model]');break;
 }
});
root.addEventListener('change',event=>{
 const input=event.target;if(input.matches('[data-support]')){
  state=setSupport(state,input.dataset.support,input.checked);render('[data-support="'+input.dataset.support+'"]');
 }
});
root.addEventListener('input',event=>{if(event.target.id==='hl-draft')state=setDraft(state,event.target.value);});
function refreshDay(){const next=setDay(state,localDay());if(next!==state){state=next;render();}}
window.addEventListener('focus',refreshDay);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshDay();});
window.addEventListener('pagehide',stopSpeech);
synth?.addEventListener?.('voiceschanged',()=>{root.querySelectorAll('[data-speech]').forEach(button=>{button.disabled=!voice();});const label=root.querySelector('.hl-support small');if(label)label.textContent=voice()?'Local Japanese device voice available':'Audio unavailable: no local Japanese voice';});
