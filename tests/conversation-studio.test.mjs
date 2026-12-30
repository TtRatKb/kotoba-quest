import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SCENES,createStudio,promptFor,getDraft,setDraft,setScene,setMode,step,toggle} from '../conversation-studio-core.mjs';
import {createRecorder,localJapaneseVoices} from '../conversation-recorder.mjs';
import {makeQuest,parseQuest,parseFeedback,QUEST_SCHEMA,FEEDBACK_SCHEMA,createExchange,registerQuest,inspectFeedback,acceptFeedback,discardPreview,promptForChatGPT,MAX_JSON} from '../conversation-quest.mjs';
import {renderPrompt,renderMedia,renderPreview,renderAccepted} from '../conversation-studio-view.mjs';
const src=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const task=()=>makeQuest({id:'kq-test-1234',situation:'Ask for help at a station',character:'Station staff',level:'N3',format:'voice',goals:['Clarify a route'],expressions:['どうしたらいいですか？']});
const feedback=()=>({schema:FEEDBACK_SCHEMA,questId:task().id,feedbackId:'fb-test-1234',summary:'Clear request; try more detail.',observations:[{skill:'speaking',status:'uncertain',evidence:'Only transcript observed.'}],corrections:[{original:'駅にどこ',revision:'駅はどこですか？',explanation:'Use a question about location.'}],suggestions:[{focus:'Clarification',exercise:'Ask a follow-up question.'}]});
test('existing 6 scenes and 18 turns reused; listening/shadowing/dialogue/writing are distinct and reversible',()=>{
 assert.equal(SCENES.length,6);assert.equal(SCENES.flatMap(s=>s.turns).length,18);
 let s=createStudio(),original=structuredClone(s);
 assert.equal(promptFor(s).japanese,SCENES[0].turns[0].partner);
 s=setDraft(s,'what I heard');s=toggle(s,'text');s=setMode(s,'shadowing');assert.equal(promptFor(s).japanese,SCENES[0].turns[0].model);assert.equal(getDraft(s),'');assert.equal(s.text,false);
 s=setMode(s,'conversation');s=setDraft(s,'日本語で答える');s=toggle(s,'model');s=step(s,1);assert.equal(s.model,false);assert.equal(getDraft(s),'');s=step(s,-1);assert.equal(getDraft(s),'日本語で答える');
 s=setMode(s,'listening');assert.equal(getDraft(s),'what I heard');s=setScene(s,SCENES[2].id);assert.equal(s.index,0);assert.equal(getDraft(s),'');assert.deepEqual(original,createStudio());
 assert.equal(setScene(s,'invalid'),s);assert.equal(setMode(s,'fake-ai'),s);
});
test('optional listening support and open model comparisons, manual alternative, no automatic scoring',()=>{
 const s=createStudio(),html=renderPrompt(s);
 assert.match(html,/data-action="play-line" disabled/);assert.doesNotMatch(html,new RegExp(SCENES[0].turns[0].partner.replace(/[?]/g,'\\?')));
 const shown=renderPrompt(toggle(toggle(s,'text'),'meaning'),{voice:true});assert(shown.includes(SCENES[0].turns[0].partner));assert(shown.includes(SCENES[0].turns[0].partnerDE));
 const shadow=renderPrompt(toggle(setMode(s,'shadowing'),'model'),{voice:true});assert(shadow.includes(SCENES[0].turns[0].model));assert.match(shadow,/No automatic correctness or pronunciation score/);
 assert.match(renderPrompt(setMode(s,'conversation')),/fixed dialogue/);assert.match(renderPrompt(setMode(s,'writing')),/Write a natural response/);
 assert.match(renderPrompt(setDraft(s,'<script>')),/&lt;script&gt;/);
});
function mockMedia(){
 let opens=0,stops=0,urls=0;const revoked=[],instances=[],updates=[];
 const track={readyState:'live',stop(){this.readyState='ended';stops++;},addEventListener(){}};
 const stream={getAudioTracks:()=>[track],getTracks:()=>[track]};
 class FakeRecorder{
  constructor(s){this.stream=s;this.state='inactive';this.mimeType='audio/webm';instances.push(this);}
  start(){this.state='recording';}
  stop(){this.state='inactive';this.onstop?.();}
  data(text){this.ondataavailable?.({data:new Blob([text],{type:this.mimeType})});}
 }
 const recorder=createRecorder({getUserMedia:async()=>{opens++;return stream;},Recorder:FakeRecorder,createURL:()=> 'blob:take-'+(++urls),revokeURL:u=>revoked.push(u),onChange:s=>updates.push(s)});
 return {recorder,stream,track,instances,revoked,updates,counts:()=>({opens,stops,urls})};
}
test('real recorder controller preserves microphone stream across takes and prompt changes; explicit play/save/delete',async()=>{
 const m=mockMedia(),r=m.recorder;assert.equal(m.counts().opens,0);assert(!r.snapshot().enabled);
 await r.enable();assert(r.snapshot().enabled);await r.enable();assert.equal(m.counts().opens,1);
 r.start('Listening · turn 1');assert(r.snapshot().recording);m.instances[0].data('first sample');r.stop();
 assert(r.snapshot().enabled);assert(!r.snapshot().recording);assert.equal(r.snapshot().clip.label,'Listening · turn 1');
 assert.match(renderMedia(r.snapshot()),/<audio controls/);assert.match(renderMedia(r.snapshot()),/Save take locally/);
 r.start('Shadowing · turn 2');assert.equal(m.instances[1].stream,m.stream);m.instances[1].data('second sample');r.stop();assert.deepEqual(m.revoked,['blob:take-1']);assert.equal(m.counts().stops,0);
 r.release();assert(!r.snapshot().enabled);assert.equal(m.counts().stops,1);assert(r.snapshot().clip);r.clearClip();assert.deepEqual(m.revoked,['blob:take-1','blob:take-2']);assert.equal(r.snapshot().clip,null);
});
test('permission denial, missing APIs, pending release and page disposal cannot leave live tracks',async()=>{
 const denied=createRecorder({getUserMedia:async()=>{throw Error('denied');},Recorder:class{},createURL:()=>'',revokeURL(){}});await denied.enable();assert.match(denied.snapshot().message,/declined/);assert(!denied.snapshot().enabled);
 const unsupported=createRecorder();assert(!unsupported.snapshot().supported);assert.match(renderMedia(unsupported.snapshot()),/Recording APIs are unavailable/);
 let resolve,stopped=0;const track={readyState:'live',stop(){this.readyState='ended';stopped++;}},stream={getAudioTracks:()=>[track],getTracks:()=>[track]};
 const pending=createRecorder({getUserMedia:()=>new Promise(r=>resolve=r),Recorder:class{},createURL:()=>'',revokeURL(){}});const request=pending.enable();assert(pending.snapshot().pending);pending.release();resolve(stream);await request;assert.equal(stopped,1);assert(!pending.snapshot().enabled);
 const m=mockMedia();await m.recorder.enable();m.recorder.start('test');m.instances[0].data('sample');m.recorder.stop();m.recorder.dispose();assert.equal(m.counts().stops,1);assert.deepEqual(m.revoked,['blob:take-1']);
});
test('empty or oversized take does not replace previous clip; local voices only',async()=>{
 const m=mockMedia(),r=m.recorder;await r.enable();r.start('good');m.instances[0].data('a');r.stop();r.start('empty');r.stop();assert.equal(r.snapshot().clip.label,'good');
 r.start('big');m.instances[2].ondataavailable({data:new Blob([new Uint8Array(13*1024*1024)])});assert.equal(r.snapshot().clip.label,'good');assert.match(r.snapshot().message,/exceeded/);
 const voices=[{lang:'ja-JP',localService:false},{lang:'ja_JP',localService:true},{lang:'de-DE',localService:true},{lang:'ja-JP',localService:true}];assert.deepEqual(localJapaneseVoices({getVoices:()=>voices}),[voices[1],voices[3]]);assert.deepEqual(localJapaneseVoices(null),[]);
});
test('versioned quest roundtrip, custom scenario, text/voice/writing templates, no recording/draft transfer',()=>{
 const q=task();assert.equal(q.schema,QUEST_SCHEMA);assert.deepEqual(parseQuest(JSON.stringify(q)),q);
 const reversed=Object.fromEntries(Object.entries(q).reverse());let ex=registerQuest(createExchange(),q);assert.equal(registerQuest(ex,reversed),ex);
 for(const format of ['text','voice','writing']){const p=promptForChatGPT(makeQuest({...q,format}));assert.match(p,/export feedback/);assert(p.includes(q.id));assert(p.includes(FEEDBACK_SCHEMA));assert.match(p,/No scores or SRS changes/);}
 assert.throws(()=>parseQuest(JSON.stringify({...q,audio:'fake'})));assert.throws(()=>parseQuest(JSON.stringify({...q,level:'certified-N2'})));assert.throws(()=>parseQuest(JSON.stringify({...q,goals:[]})));
 assert.throws(()=>registerQuest(ex,{...q,situation:'changed'}),/different content/);
});
test('strict feedback validation, matching quest, preview/explicit consent/deduplication and restore after reload',()=>{
 const q=task(),f=feedback();let ex=createExchange();
 assert.deepEqual(parseFeedback(JSON.stringify(f)),f);assert.throws(()=>inspectFeedback(ex,JSON.stringify(f)),/Unknown quest/);
 ex=registerQuest(ex,parseQuest(JSON.stringify(q)));
 const before=structuredClone(ex);ex=inspectFeedback(ex,JSON.stringify(f));assert.equal(ex.accepted.length,0);assert.deepEqual(before.accepted,ex.accepted);
 assert.equal(acceptFeedback(ex,false),ex);assert.equal(discardPreview(ex).preview,null);
 ex=acceptFeedback(ex,true);assert.equal(ex.accepted.length,1);assert.equal(ex.preview,null);assert.throws(()=>inspectFeedback(ex,JSON.stringify(f)),/already been accepted/);
 assert.throws(()=>inspectFeedback(ex,JSON.stringify({...f,feedbackId:'fb-changed1234'})),/already been accepted/);
 for(const bad of [{...f,score:99},{...f,observations:[{skill:'speaking',status:'mastered',evidence:'made up'}]},{...f,corrections:[{stage:9}]},{...f,feedbackId:'replace-with-unique-id'}])assert.throws(()=>parseFeedback(JSON.stringify(bad)));
 assert.throws(()=>parseFeedback('x'.repeat(MAX_JSON+1)),/too large/);assert.throws(()=>parseFeedback('```json\n{}\n```'),/Invalid JSON/);
 const markup=renderPreview({...f,summary:'<script>bad</script>'});assert.match(markup,/&lt;script&gt;/);assert.match(markup,/data-action="accept-feedback" disabled/);assert.match(renderAccepted(ex.accepted),/uncertain/);
});
test('new studio does not read/write application data or send audio; original routes survive',()=>{
 for(const f of ['conversation-studio.html','conversation-studio.js','conversation-studio-core.mjs','conversation-studio-view.mjs','conversation-recorder.mjs','conversation-quest.mjs'])assert.doesNotMatch(src(f),/\b(?:localStorage|sessionStorage|indexedDB|fetch|postMessage|setDoc|updateDoc|publish|commitReview|sendBeacon|SpeechRecognition)\b/);
 assert(src('daily-experience-view.mjs').includes('href="./conversation-studio.html"'));assert(src('language-lab.html').includes('href="./language-lab-conversation.html"'));assert(src('language-lab-conversation.html').includes('href="./conversation-studio.html"'));
});
test('actual studio UI wiring: mode switch, model, create/restore quest, preview/consent/accept',async()=>{
 class El {constructor(){this.value='';this.innerHTML='';this.textContent='';this.checked=false;this.hidden=false;this.listeners={};}addEventListener(k,f){this.listeners[k]=f;}focus(){}select(){}querySelector(){return this;}}
 const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new El());return els.get(id);},handlers={};
 for(const [id,value] of Object.entries({'cs-scene':SCENES[0].id,'q-scene':SCENES[0].id,'q-level':'N3','q-format':'voice','cs-speed':'.85'}))get(id).value=value;
 const oldDoc=globalThis.document,oldWin=globalThis.window,oldNav=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 globalThis.document={getElementById:get,querySelectorAll:()=>[],addEventListener:(k,f)=>{handlers[k]=f;}};
 globalThis.window={addEventListener(){},URL:globalThis.URL,crypto:{randomUUID:()=> 'abc123456789'}};
 Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
 const click=dataset=>handlers.click({target:{closest:()=>({dataset})}});
 try{
  await import('../conversation-studio.js?ui-smoke');
  assert.match(get('cs-prompt').innerHTML,/Listen before reading/);
  click({mode:'shadowing'});assert.match(get('cs-prompt').innerHTML,/Headphones/);click({toggle:'model'});assert.match(get('cs-prompt').innerHTML,/Play model response/);
  click({tab:'exchange'});assert.equal(get('studio').hidden,true);click({action:'create-quest'});assert.match(get('q-create-status').textContent,/kq-abc123456789/);assert.match(get('q-prompt').value,/kotoba-conversation-quest-v1/);
  get('q-feedback').value=JSON.stringify({...feedback(),questId:'kq-abc123456789'});click({action:'preview-feedback'});assert.match(get('q-preview').innerHTML,/not accepted/);click({action:'accept-feedback'});assert.match(get('q-accepted').innerHTML,/No feedback accepted/);
  get('q-consent').checked=true;handlers.change({target:{id:'q-consent',checked:true}});click({action:'accept-feedback'});assert.match(get('q-accepted').innerHTML,/Clear request/);click({action:'preview-feedback'});assert.match(get('q-feedback-status').textContent,/already been accepted/);
  get('q-restore').value=JSON.stringify(task());click({action:'restore'});assert.match(get('q-registered').textContent,/2 registered/);
 }finally{globalThis.document=oldDoc;globalThis.window=oldWin;if(oldNav)Object.defineProperty(globalThis,'navigator',oldNav);else delete globalThis.navigator;}
});
