/* Explicit, browser-local recording. Keep the stream across prompts, not across hidden pages. */
const LIMIT=12*1024*1024;
export function createRecorder({getUserMedia,Recorder,createURL,revokeURL,makeBlob=(parts,type)=>new Blob(parts,{type}),onChange=()=>{}}={}){
 let stream=null,rec=null,clip=null,request=0,pending=false,disposed=false,recordToken=0,message='Microphone off.',recording=false,finishing=false;
 const live=()=>!!stream&&stream.getAudioTracks().some(t=>t.readyState==='live');
 const snapshot=()=>({supported:!!getUserMedia&&!!Recorder&&!!createURL&&!!revokeURL,enabled:live(),pending,recording,finishing,clip,message});
 const emit=()=>{if(!disposed)onChange(snapshot());};
 function stopTracks(s){try{s?.getTracks().forEach(t=>t.stop());}catch{}}
 function stop(){
  if(!rec||!recording)return;
  recording=false;finishing=true;message='Preparing your recording…';emit();
  try{rec.stop();}catch{recordToken++;rec=null;finishing=false;message='Recording could not be finished.';emit();}
 }
 function release(){
  request++;pending=false;stop();const old=stream;stream=null;stopTracks(old);
  message=finishing?'Microphone released. Preparing recording…':'Microphone released.';emit();
 }
 async function enable(){
  if(disposed||pending||live()||!snapshot().supported)return;
  pending=true;const token=++request;message='Waiting for microphone permission…';emit();
  try{
   const next=await getUserMedia({audio:true,video:false});
   if(disposed||token!==request){stopTracks(next);return;}
   if(!next?.getAudioTracks().some(t=>t.readyState==='live')){stopTracks(next);throw Error('No live audio track');}
   stream=next;pending=false;
   for(const track of stream.getAudioTracks())track.addEventListener?.('ended',()=>{if(stream===next)release();});
   message='Microphone ready. Record only when you choose.';emit();
  }catch{if(disposed||token!==request)return;pending=false;message='Microphone unavailable or permission declined. You can type or practise without a recording.';emit();}
 }
 function start(label){
  if(disposed||!live()||recording||finishing)return;
  const token=++recordToken;
  try{
   const instance=new Recorder(stream);rec=instance;let parts=[],bytes=0,limited=false,overflow=false;
   instance.ondataavailable=event=>{
    if(token!==recordToken||disposed)return;
    const blob=event.data;if(!blob?.size)return;
    if(bytes+blob.size>LIMIT){overflow=true;limited=true;stop();return;}
    bytes+=blob.size;parts.push(blob);if(bytes>=LIMIT-1024*1024){limited=true;stop();}
   };
   instance.onerror=()=>{if(token!==recordToken||disposed)return;recordToken++;recording=false;finishing=false;rec=null;try{if(instance.state==='recording')instance.stop();}catch{}message='Recording error. Previous take kept if available.';emit();};
   instance.onstop=()=>{
    if(token!==recordToken||disposed)return;
    recording=false;finishing=false;rec=null;
    try{
     if(overflow)throw Error('Too large');
     if(!parts.length)throw Error('Empty take');
     const blob=makeBlob(parts,instance.mimeType||parts[0]?.type||'audio/webm'),url=createURL(blob);
     const previous=clip;clip={url,type:blob.type,size:blob.size,label:String(label||'Practice take')};if(previous)revokeURL(previous.url);
     message=limited?'Recording reached the memory limit. Available portion kept.':'Recording ready to play. '+(live()?'Microphone remains ready.':'Microphone is off.');
    }catch{message=overflow?'Recording exceeded the memory limit and was discarded. Previous take kept if available.':'No playable recording was returned. Previous take kept if available.';}
    parts=[];emit();
   };
   instance.start(1000);recording=true;finishing=false;message='Recording… stop when you are ready.';emit();
  }catch{recordToken++;rec=null;recording=false;finishing=false;message='This device cannot start a recording. You can continue manually.';emit();}
 }
 function clearClip(){if(clip){revokeURL(clip.url);clip=null;message='Recording deleted from this page.';emit();}}
 function dispose(){disposed=true;request++;recordToken++;pending=false;try{if(rec?.state==='recording')rec.stop();}catch{}rec=null;stopTracks(stream);stream=null;recording=false;finishing=false;if(clip)revokeURL(clip.url);clip=null;}
 return {snapshot,enable,start,stop,release,clearClip,dispose};
}
export function localJapaneseVoices(synth){
 try{return (synth?.getVoices?.()||[]).filter(v=>v.localService===true&&/^ja(?:[-_]|$)/i.test(v.lang));}catch{return [];}
}
