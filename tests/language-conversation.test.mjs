import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conversations} from '../content/language/conversations-v1.mjs';
import {startConversation,revealTurn,advanceTurn,endConversation,conversationSummary} from '../language-lab-conversation.mjs';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('six original coherent roleplay scripts contain three independent turns and a closing',()=>{
  assert.equal(conversations.length,6);
  assert.equal(new Set(conversations.map(s=>s.id)).size,6);
  for(const s of conversations){
    assert.equal(s.source,'original');assert.equal(s.frequency,null);
    assert.equal(s.turns.length,3);assert(s.closing&&s.closingDE&&s.goal&&s.role);
    for(const t of s.turns){
      for(const field of ['partner','partnerDE','intent','model','modelDE','note'])assert(t[field].trim());
      assert(!t.intent.includes(t.model));
    }
  }
});
test('requires a draft or explicit skip; comparison never auto-grades or advances',()=>{
  const s=startConversation(conversations[0]);
  assert.equal(revealTurn(s,' '),s);assert.equal(advanceTurn(s,'recalled'),s);
  const a=revealTurn(s,'別の答え');
  assert.equal(a.phase,'compare');assert.equal(a.index,0);assert.equal(a.draft,'別の答え');assert.equal(a.entries.length,0);
  assert.equal(revealTurn(a,'other'),a);assert.equal(advanceTurn(a,'skipped'),a);
  const b=advanceTurn(a,'practice');
  assert.equal(b.index,1);assert.equal(b.phase,'answer');assert.equal(b.entries[0].rating,'practice');assert.equal(s.entries.length,0);
});
test('skip cannot become recall; early end excludes unfinished turns; full completion and repeat',()=>{
  let s=startConversation(conversations[1]);s=revealTurn(s,'',{skip:true});
  assert.equal(advanceTurn(s,'recalled'),s);
  s=advanceTurn(s,'skipped');
  assert.deepEqual(conversationSummary(s),{attempted:0,recalled:0,practice:0,skipped:1,unfinished:2});
  const ended=endConversation(revealTurn(s,'はい'));
  assert(ended.ended);assert.equal(conversationSummary(ended).unfinished,2);
  assert.equal(advanceTurn(ended,'recalled'),ended);
  s=advanceTurn(revealTurn(s,'はい'),'recalled');s=advanceTurn(revealTurn(s,'いいよ'),'practice');
  assert.equal(s.phase,'complete');assert.equal(s.ended,false);
  assert.deepEqual(conversationSummary(s),{attempted:2,recalled:1,practice:1,skipped:1,unfinished:0});
  assert.equal(endConversation(s),s);assert.equal(startConversation(s.scene).entries.length,0);
});
test('conversation route isolated from account, saves, review APIs and network calls',()=>{
  for(const file of ['language-lab-conversation.html','language-lab-conversation-ui.mjs','language-lab-conversation.mjs','content/language/conversations-v1.mjs']){
    assert.doesNotMatch(source(file),/\b(?:localStorage|sessionStorage|indexedDB|firebase|setDoc|updateDoc|postMessage|KotobaQuestExternalReviewApi|fetch|XMLHttpRequest)\b/i);
  }
  assert.match(source('language-lab.html'),/href="\.\/language-lab-conversation.html"/);
});
test('simulated UI: hint, IME, answer, model-only continuation, skip, close, repeat and return',async()=>{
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
    assert.equal(get('scenes').children.length,6);
    get('scenes').children[0].trigger('click');
    assert.equal(get('feedback').hidden,true);assert.equal(get('model').textContent,'');assert.equal(get('meaning').textContent,'');
    assert.equal(get('partner').textContent,conversations[0].turns[0].partner);
    get('hint').trigger('click');assert.equal(get('meaning').hidden,false);assert.equal(get('model').textContent,'');
    get('form').trigger('submit');assert.equal(get('error').hidden,false);
    get('answer').value='別の答え';get('answer').trigger('compositionstart');get('form').trigger('submit');assert.equal(get('feedback').hidden,true);
    get('answer').trigger('compositionend');get('form').trigger('submit');
    assert.equal(get('model').textContent,conversations[0].turns[0].model);assert.equal(get('answer').readOnly,true);
    get('recalled').trigger('click');
    assert.equal(get('partner').textContent,conversations[0].turns[1].partner);assert.equal(get('model').textContent,'');assert.equal(get('answer').value,'');
    assert.equal(get('history').children.length,3);
    assert.equal(get('history').children[1].children[1].textContent,'別の答え');
    get('skip').trigger('click');assert.equal(get('ratings').hidden,true);
    get('recalled').trigger('click');assert.match(get('progress').textContent,/2 of 3/);
    get('continue').trigger('click');assert.match(get('progress').textContent,/3 of 3/);
    get('answer').value='持ち帰りでお願いします';get('form').trigger('submit');get('practice').trigger('click');
    assert.equal(get('closing').hidden,false);assert.match(get('summary-text').textContent,/2 self-checked.*1 skipped.*0 unfinished/);
    get('repeat').trigger('click');assert.equal(get('history').children.length,0);assert.equal(get('closing-jp').textContent,'');
    get('end').trigger('click');assert.equal(get('closing').hidden,true);assert.match(get('summary-text').textContent,/3 unfinished/);
    get('back').trigger('click');assert.equal(get('launch').hidden,false);assert.equal(get('panel').hidden,true);
  }finally{delete globalThis.document;}
});
