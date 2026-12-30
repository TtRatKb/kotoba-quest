import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {situations} from '../content/language/situations-v1.mjs';
import {expressions} from '../content/language/expressions.mjs';
import {planPractice,describeTask,targetComparison,ratePractice} from '../language-practice.mjs';
test('original scenario content has distinct IDs, model responses and translations',()=>{
  assert.equal(situations.length,12);
  assert.equal(new Set([...situations,...expressions].map(c=>c.id)).size,situations.length+expressions.length);
  assert.equal(new Set(situations.map(c=>c.theme)).size,4);
  for(const c of situations){
    assert.equal(c.source,'original');assert.equal(c.frequency,null);
    for(const key of ['lead','response','translation','question','understanding','prompt','model','modelTranslation','grammar','note','transfer'])assert(c[key].trim());
    assert.match(c.lead,/^A：/);assert.match(c.response,/^B：/);
    assert.notEqual(c.response,'B：'+c.model);
  }
});
test('mixed sessions alternate available pools and respect weak items, priorities and exclusions within pools',()=>{
  const weak=situations.at(-1),excluded=situations[0];
  const evidence={[weak.id]:{context:{recalled:0,practice:1,last:'practice'}}};
  const items=[...expressions,...situations];
  for(const length of [4,8,12]){
    const s=planPractice(items,{length,evidence,choices:{[excluded.id]:'excluded'}});
    assert.equal(s.tasks.length,length);
    assert.equal(s.tasks.filter(t=>t.card.kind==='dialogue').length,length/2);
    assert.equal(s.tasks[1].card.id,weak.id);assert.equal(s.tasks[1].strand,'context');
    assert(!s.tasks.some(t=>t.card.id===excluded.id));
  }
  assert.equal(planPractice([...expressions.slice(0,1),...situations],{length:8}).tasks.length,8);
});
test('dialogues offer comprehension and open production, never isolated listening or exact grading',()=>{
  const s=planPractice(situations,{length:12,audio:true});
  assert.deepEqual(new Set(s.tasks.map(t=>t.strand)),new Set(['meaning','context']));
  for(const t of s.tasks){
    const d=describeTask(t);
    assert(!d.prompt.includes(d.answer));assert(!d.instruction.includes(d.answer));
    assert.equal(targetComparison(t,'別の答え'),'self-check');
    if(t.strand==='meaning')assert(d.prompt.includes(t.card.response));
    else assert.equal(d.answer,t.card.model);
  }
  const missed=ratePractice(s,'practice');
  assert.equal(missed.tasks[3].card.id,s.tasks[0].card.id);
  assert.equal(ratePractice(s,'skipped').evidence[s.tasks[0].card.id],undefined);
});
test('situation UI starts with a filtered pool and reveals model/grammar only on request',async()=>{
  class El{constructor(){this.value='';this.hidden=false;this.handlers={};this.textContent='';}setAttribute(){}addEventListener(n,f){this.handlers[n]=f;}trigger(n){this.handlers[n]?.({preventDefault(){}});}}
  const html=readFileSync(new URL('../language-lab.html',import.meta.url),'utf8');
  const els=new Map([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new El()]));
  const get=id=>els.get(id);
  get('practice-mode').value='situations';get('practice-length').value='4';
  globalThis.document={getElementById:get};
  try{
    const {initGuidedPractice}=await import('../language-practice-ui.mjs');
    let pool=situations.filter(c=>c.theme==='Social');
    const api=initGuidedPractice({getItems:()=>[],getChoices:()=>({}),getSituations:()=>pool});api.update();
    assert.equal(get('practice-start').disabled,false);assert.match(get('practice-source-status').textContent,/3 situations available/);
    get('practice-start').trigger('click');
    assert.equal(get('practice-revealed').hidden,true);
    assert.match(get('practice-progress').textContent,/1 of 3/);
    get('practice-form').trigger('submit');
    assert.equal(get('practice-revealed').hidden,false);
    assert.equal(get('practice-word').textContent,pool[0].grammar);
    get('practice-recalled').trigger('click');
    assert.equal(get('practice-revealed').hidden,true);
    get('practice-form').trigger('submit');
    assert.match(get('practice-feedback').textContent,/self-check/);
    get('practice-exit').trigger('click');get('practice-back').trigger('click');
    pool=[];api.update();assert.equal(get('practice-start').disabled,true);assert.match(get('practice-source-status').textContent,/No matching material/);
  }finally{delete globalThis.document;}
});
