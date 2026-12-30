import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expressions} from '../content/language/expressions.mjs';
import {planPractice,ratePractice,practiceSummary,describeTask,targetComparison} from '../language-practice.mjs';
const selected=expressions.filter(c=>c.track!=='foundation');
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('small bounded sessions diversify strands without audio or duplicate initial expressions',()=>{
  const session=planPractice(selected,{length:8});
  assert.equal(session.tasks.length,8);
  assert.equal(new Set(session.tasks.map(t=>t.card.id)).size,8);
  assert.deepEqual(new Set(session.tasks.map(t=>t.strand)),new Set(['meaning','production','context']));
  assert.throws(()=>planPractice(selected,{length:100}));
  assert.equal(planPractice([]).finished,true);
});
test('priorities, exclusions, weak dimensions and evidence guide later selection without mutating input',()=>{
  const first=selected[0],last=selected.at(-1),excluded=selected[1];
  const evidence=Object.freeze({[first.id]:Object.freeze({production:Object.freeze({recalled:0,practice:1,last:'practice'})})});
  const choices={[last.id]:'priority',[excluded.id]:'excluded'};
  const before=JSON.stringify(evidence);
  const s=planPractice(selected,{length:4,evidence,choices});
  assert.equal(s.tasks[0].card.id,first.id);assert.equal(s.tasks[0].strand,'production');
  assert.equal(s.tasks[1].card.id,last.id);
  assert(!s.tasks.some(t=>t.card.id===excluded.id));
  const next=ratePractice(s,'recalled');
  assert.equal(next.evidence[first.id].production.last,'recalled');
  assert.equal(next.evidence[first.id].meaning,undefined);
  assert.equal(JSON.stringify(evidence),before);
});
test('unknown items precede partly assessed items and no score invented for unknown dimensions',()=>{
  const s=planPractice(selected,{length:4});
  const evidence=Object.fromEntries(s.tasks.map(t=>[t.card.id,{[t.strand]:{recalled:1,practice:0,last:'recalled'}}]));
  const next=planPractice(selected,{length:4,evidence});
  assert(!next.tasks.some(t=>evidence[t.card.id]));
});
test('missed prompt repeats only after two distinct intervening items, retry cap and no unbounded loop',()=>{
  let s=planPractice(selected,{length:8});
  const original=s.tasks[0];
  s=ratePractice(s,'practice');
  assert.equal(s.tasks[3].card.id,original.card.id);assert.equal(s.tasks[3].strand,original.strand);assert(s.tasks[3].retry);
  assert.equal(new Set(s.tasks.slice(1,3).map(t=>t.card.id)).size,2);
  while(!s.finished)s=ratePractice(s,'practice');
  assert(s.tasks.length<=11);
  const ids=s.tasks.filter(t=>t.retry).map(t=>t.card.id);
  assert.equal(ids.length,new Set(ids).size);
  assert.equal(s.retryCount,3);
  assert.equal(practiceSummary(s).reviewed,s.tasks.length);
  assert.equal(ratePractice(s,'recalled'),s);
});
test('short/last-item failure deferred, skip never creates evidence or retry',()=>{
  let s=planPractice(selected.slice(0,2),{length:4});
  s=ratePractice(s,'practice');assert.equal(s.tasks.length,2);
  const last=s.tasks[s.index];s=ratePractice(s,'skipped');
  assert.equal(s.evidence[last.card.id],undefined);
  assert.equal(practiceSummary(s).needsPractice,1);
  assert.equal(practiceSummary(s).skipped,1);
  const n=planPractice(selected,{length:4,evidence:s.evidence});
  assert.equal(n.tasks[0].card.id,s.tasks[0].card.id);
});
test('listening only included with audio enabled, no visible answer until reveal, suffix patterns excluded',()=>{
  const s=planPractice(selected,{length:12,audio:true});
  assert(s.tasks.some(t=>t.strand==='listening'));
  const listening=s.tasks.find(t=>t.strand==='listening');
  const d=describeTask(listening);
  assert(!d.prompt.includes(listening.card.word));assert(!d.instruction.includes(listening.card.word));
  const suffix=expressions.find(c=>c.word.startsWith('〜'));
  const se={[suffix.id]:{listening:{recalled:0,practice:1,last:'practice'}}};
  assert.notEqual(planPractice([suffix],{length:4,evidence:se,audio:true}).tasks[0].strand,'listening');
});
test('target comparison is neutral; free meaning not auto-graded',()=>{
  const card=selected[0];
  assert.equal(targetComparison({card,strand:'production'},card.word),'target');
  assert.equal(targetComparison({card,strand:'production'},card.reading),'target');
  assert.equal(targetComparison({card,strand:'context'},card.answer),'target');
  assert.equal(targetComparison({card,strand:'context'},'ほかの答え'),'compare');
  assert.equal(targetComparison({card,strand:'meaning'},'alternative'),'self-check');
});
test('practice modules contain no user data or canonical mutation APIs',()=>{
  for(const name of ['language-practice.mjs','language-practice-ui.mjs']){
    const text=source(name);
    assert.doesNotMatch(text,/\b(?:localStorage|sessionStorage|indexedDB|firebase|setDoc|updateDoc|postMessage|KotobaQuestExternalReviewApi|fetch)\b/i);
  }
});
test('guided UI smoke: start, reveal, rate, delayed retry, skip, end, restart and return',async()=>{
  class El{
    constructor(){this.value='';this.hidden=false;this.handlers={};this.textContent='';}
    setAttribute(){} addEventListener(name,fn){this.handlers[name]=fn;}
    trigger(name){this.handlers[name]?.({preventDefault(){}});}
  }
  const elements=new Map([...source('language-lab.html').matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new El()]));
  const get=id=>elements.get(id);get('practice-length').value='4';
  const originalSpeech=globalThis.speechSynthesis;
  globalThis.document={getElementById:get};
  // Stub a device providing no local voice.
  globalThis.speechSynthesis={getVoices:()=>[{lang:'ja-JP',localService:false}],addEventListener(){}};
  try{
    const {initGuidedPractice}=await import('../language-practice-ui.mjs');
    const api=initGuidedPractice({getItems:()=>selected,getChoices:()=>({})});api.update();
    assert.match(get('practice-audio-status').textContent,/omitted/);
    assert.match(get('practice-source-status').textContent,/58 expressions available/);
    get('practice-start').trigger('click');assert.equal(get('browse-layout').hidden,true);
    assert.equal(get('lab-alternative-modes').hidden,true);assert.equal(get('lab-intro').hidden,true);
    assert.equal(get('practice-revealed').hidden,true);assert.match(get('practice-progress').textContent,/1 of 4/);
    get('practice-recalled').trigger('click');assert.match(get('practice-progress').textContent,/1 of 4/);
    get('practice-answer').trigger('compositionstart');get('practice-form').trigger('submit');assert.equal(get('practice-revealed').hidden,true);
    get('practice-answer').trigger('compositionend');get('practice-form').trigger('submit');assert.equal(get('practice-revealed').hidden,false);
    get('practice-again').trigger('click');assert.match(get('practice-progress').textContent,/2 of 5/);
    get('practice-form').trigger('submit');get('practice-recalled').trigger('click');
    get('practice-skip').trigger('click');assert.match(get('practice-progress').textContent,/delayed retry/);
    get('practice-exit').trigger('click');assert.equal(get('practice-summary').hidden,false);
    assert.equal(get('lab-alternative-modes').hidden,false);
    assert.match(get('practice-summary-text').textContent,/2 prompts self-checked/);assert.match(get('practice-strand-listening').textContent,/not practised/);
    get('practice-restart').trigger('click');assert.equal(get('practice-question').hidden,false);assert.equal(get('lab-alternative-modes').hidden,true);
    get('practice-exit').trigger('click');get('practice-back').trigger('click');assert.equal(get('browse-layout').hidden,false);assert.equal(get('lab-alternative-modes').hidden,false);
  }finally{delete globalThis.document;globalThis.speechSynthesis=originalSpeech;}
});
test('listening UI requires completed local audio before any recall evidence, and ignores stale callbacks',async()=>{
  class El{constructor(){this.value='';this.hidden=false;this.handlers={};this.textContent='';}setAttribute(){}addEventListener(n,f){this.handlers[n]=f;}trigger(n){this.handlers[n]?.({preventDefault(){}});}}
  const elements=new Map([...source('language-lab.html').matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new El()]));
  const get=id=>elements.get(id);get('practice-length').value='4';
  globalThis.document={getElementById:get};
  let utterance;
  globalThis.speechSynthesis={getVoices:()=>[{lang:'ja-JP',localService:true}],addEventListener(){},speak(u){utterance=u;},cancel(){}};
  globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  try{
    const {initGuidedPractice}=await import('../language-practice-ui.mjs');
    initGuidedPractice({getItems:()=>selected,getChoices:()=>({})});
    get('practice-start').trigger('click');
    while(get('practice-play').hidden)get('practice-skip').trigger('click');
    assert.equal(get('practice-reveal').disabled,true);
    get('practice-form').trigger('submit');assert.equal(get('practice-revealed').hidden,true);
    get('practice-play').trigger('click');assert(utterance.text);
    utterance.onend();assert.equal(get('practice-reveal').disabled,false);
    get('practice-form').trigger('submit');assert.equal(get('practice-revealed').hidden,false);
    get('practice-recalled').trigger('click');
    assert.match(get('practice-summary-text').textContent,/1 prompts self-checked/);
    utterance.onend();assert.equal(get('practice-summary').hidden,false);
  }finally{delete globalThis.document;delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance;}
});
