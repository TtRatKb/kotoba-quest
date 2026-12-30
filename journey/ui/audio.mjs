/* Local-device Japanese TTS only. No network media, recognition or account integration. */
export function createLocalAudio({synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance}={}){
 let generation=0;
 const voice=()=>{try{return synth?.getVoices?.().find(v=>/^ja(?:[-_]|$)/i.test(v.lang)&&v.localService===true)??null;}catch{return null;}};
 return {
  available:()=>!!(synth&&Utterance&&voice()),
  cancel(){generation++;synth?.cancel?.();},
  play(text,{onEnd,onError,onStart=()=>{}}){
   const selected=voice();
   if(!synth||!Utterance||!selected){onError();return false;}
   const token=++generation;synth.cancel();
   try{
    const utterance=new Utterance(text);utterance.lang='ja-JP';utterance.voice=selected;utterance.rate=.95;
    utterance.onstart=()=>{if(token===generation)onStart();};
    utterance.onend=()=>{if(token===generation){generation++;onEnd();}};
    utterance.onerror=()=>{if(token===generation){generation++;onError();}};
    synth.speak(utterance);return true;
   }catch{if(token===generation){generation++;onError();}return false;}
  }
 };
}
