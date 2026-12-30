import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conversations} from '../content/language/conversations-v1.mjs';
import {transferPairs} from '../content/language/conversation-transfer-v1.mjs';
import {startConversation,revealTurn,advanceTurn,endConversation,completePlayback,rateListening,revealListeningSupport} from '../language-lab-conversation.mjs';
import {planConversationTransfer,startConversationTransfer,rateConversationTransfer,transferSummary} from '../language-lab-conversation-transfer.mjs';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('18 stable turn keys, 36 distinct local targets, new contexts and German meanings',()=>{
  const turns=conversations.flatMap(s=>s.turns);
  assert.equal(turns.length,18);
  assert.equal(new Set(turns.map(t=>t.reviewKey)).size,18);
  assert.equal(transferPairs.length,18);
  assert.equal(new Set(transferPairs.flatMap(p=>[p.comprehension.id,p.production.id])).size,36);
  for(const t of turns){
    const p=transferPairs.find(p=>p.key===t.reviewKey);assert(p);
    for(const c of [p.comprehension,p.production])assert(c.source&&c.prompt&&c.answer);
    assert(p.production.translation);assert.equal(p.comprehension.strand,'meaning');assert.equal(p.production.strand,'context');
    assert.notEqual(p.comprehension.prompt,t.partner);assert.notEqual(p.production.answer,t.model);
    assert(!p.production.prompt.includes(p.production.answer));
  }
});
test('only explicit completed difficulty selects target strand; no inference from help, skip, or unfinished',()=>{
  let s=startConversation(conversations[0],'listen');
  s=rateListening(completePlayback(s),'practice');
  s=advanceTurn(revealTurn(s,'はい'),'recalled');
  s=revealListeningSupport(s);s=advanceTurn(revealTurn(s,'はい'),'practice');
  assert.equal(planConversationTransfer(s).length,0);
  s=rateListening(completePlayback(s),'practice');s=endConversation(s);
  const c=planConversationTransfer(s);
  assert.deepEqual(c.map(x=>x.id),['kql-transfer-v1-cafe-order-understand','kql-transfer-v1-cafe-change-produce']);
  assert.equal(planConversationTransfer(s,{all:true}).length,4);
  assert.deepEqual(planConversationTransfer(endConversation(startConversation(conversations[0]))),[]);
  let skip=startConversation(conversations[0]);skip=advanceTurn(revealTurn(skip,'',{skip:true}),'skipped');skip=endConversation(skip);
  assert.equal(planConversationTransfer(skip).length,0);
  assert.equal(planConversationTransfer(skip,{all:true}).length,2);
});
test('new context queue bounded and retries require two different intervening targets; skips create no evidence',()=>{
  let s=startConversation(conversations[0]);
  for(let i=0;i<3;i++)s=advanceTurn(revealTurn(s,'はい'),'practice');
  let practice=startConversationTransfer(planConversationTransfer(s,{all:true}));
  assert.equal(practice.tasks.length,6);
  const first=practice.tasks[0];practice=rateConversationTransfer(practice,'practice');
  assert.equal(practice.tasks[3].card.id,first.card.id);
  assert.equal(new Set(practice.tasks.slice(1,3).map(t=>t.card.id)).size,2);
  const skipped=practice.tasks[practice.index].card.id;practice=rateConversationTransfer(practice,'skipped');
  assert.equal(practice.evidence[skipped],undefined);
  while(!practice.finished)practice=rateConversationTransfer(practice,'practice');
  assert(practice.tasks.length<=9);assert.equal(transferSummary(practice).skipped,1);
});
test('transfer code is non-writing and uses only static reviewed contexts',()=>{
  for(const f of ['language-lab-conversation-transfer.mjs','content/language/conversation-transfer-v1.mjs','language-lab-conversation-ui.mjs']){
    assert.doesNotMatch(source(f),/\b(?:localStorage|sessionStorage|indexedDB|firebase|setDoc|updateDoc|postMessage|KotobaQuestExternalReviewApi|fetch|XMLHttpRequest)\b/i);
  }
});
test('transfer UI offers difficulty suggestions, hides transcript and answer until reveal, returns to same results',async()=>{
  class El{
    constructor(){this.value='';this.hidden=false;this.children=[];this.handlers={};this.textContent='';}
    setAttribute(){} addEventListener(name,fn){this.handlers[name]=fn;}
    replaceChildren(...children){this.children=children;}
    trigger(name){this.handlers[name]?.({preventDefault(){}});}
  }
  const html=source('language-lab-conversation.html');
  const els=new Map([...html.matchAll(/id="conversation-([^"]+)"/g)].map(([,id])=>[id,new El()]));
  const get=id=>els.get(id);
  globalThis.document={getElementById:id=>get(id.replace('conversation-','')),createElement:()=>new El()};
  try{
    await import('../language-lab-conversation-ui.mjs');
    get('scenes').children[0].trigger('click');
    get('answer').value='別の答え';get('form').trigger('submit');get('practice').trigger('click');
    get('end').trigger('click');assert.equal(get('transfer-offer').hidden,false);
    assert.match(get('transfer-offer-text').textContent,/1 suggested/);
    const summary=get('summary-text').textContent;
    get('transfer-start').trigger('click');
    assert.equal(get('history').hidden,true);assert.equal(get('summary').hidden,true);
    assert.equal(get('transfer-feedback').hidden,true);assert.equal(get('transfer-model').textContent,'');
    assert.match(get('transfer-prompt').textContent,/Melonenbrötchen/);
    get('transfer-recalled').trigger('click');assert.match(get('progress').textContent,/1 of 1/);
    get('transfer-answer').trigger('compositionstart');get('transfer-form').trigger('submit');assert.equal(get('transfer-feedback').hidden,true);
    get('transfer-answer').trigger('compositionend');get('transfer-form').trigger('submit');
    assert.equal(get('transfer-model').textContent,'メロンパンを一つお願いします。');
    get('transfer-recalled').trigger('click');assert.match(get('transfer-result').textContent,/1 self-checked/);
    get('transfer-back').trigger('click');assert.equal(get('history').hidden,false);assert.equal(get('summary').hidden,false);
    assert.equal(get('summary-text').textContent,summary);
    get('transfer-all').trigger('click');assert.match(get('progress').textContent,/1 of 2/);
    get('transfer-skip').trigger('click');assert.match(get('progress').textContent,/2 of 2/);
    get('transfer-back').trigger('click');assert.equal(get('transfer-panel').hidden,true);
  }finally{delete globalThis.document;}
});
