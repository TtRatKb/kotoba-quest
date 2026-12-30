import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseCoreCatalog} from '../language-lab.mjs';
import {contextPack} from '../content/language/core-context-v1.mjs';
import {verifiedContextCards,contextualSession} from '../language-lab-core-context.mjs';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pack=parseCoreCatalog(source('index.html'));
test('every candidate is bound to the exact current Core identity and has a complete original model',()=>{
  const cards=verifiedContextCards(pack);
  assert.equal(cards.length,16);
  assert.equal(new Set(cards.map(c=>c.group)).size,7);
  assert.equal(new Set(cards.map(c=>c.packEntryId)).size,16);
  for(const c of cards){
    assert.equal(c.cloze.split('___').length,2);
    assert.equal(c.example,c.cloze.replace('___',c.answer));
    for(const field of ['cue','word','reading','answer','translation','note'])assert(c[field].trim());
    assert(!c.example.includes('___'));
  }
  assert.equal(cards[0].example,'先生にピアノを習っています。');
  assert(cards.find(c=>c.word==='到着する').note.includes('着く'));
});
test('catalog mismatch, missing ID, changed spelling/reading, duplicate ID and duplicate overlay all fail closed',()=>{
  const {cards}=contextPack, first=cards[0];
  const change=field=>({...pack,entries:pack.entries.map(c=>c.packEntryId===first.packEntryId?{...c,[field]:'変更'}:c)});
  for(const invalid of [null,{...pack,id:'other'},{...pack,version:'other'},change('word'),change('reading'),{...pack,entries:pack.entries.filter(c=>c.packEntryId!==first.packEntryId)},{...pack,entries:[...pack.entries,pack.entries[0]]}]){
    assert.deepEqual(verifiedContextCards(invalid),[]);
  }
  assert.deepEqual(verifiedContextCards(pack,{...contextPack,cards:[...cards,first]}),[]);
});
test('skip, reveal, next, early end, restart and empty sessions never produce mastery or grading',()=>{
  const cards=verifiedContextCards(pack);
  const session=contextualSession(cards);
  assert.equal(session.state().revealed,false);
  session.advance();assert.equal(session.state().skipped,1);
  session.reveal();session.reveal();session.advance();
  assert.equal(session.state().seen,1);assert.equal(session.state().revealed,false);
  session.reveal();session.end();session.end();session.advance();
  assert.deepEqual(session.state(),{card:null,index:2,total:16,revealed:true,seen:2,skipped:1,finished:true});
  assert.equal(contextualSession(cards).state().seen,0);
  assert.equal(contextualSession([]).state().finished,true);
});
test('standalone context UI only reads the public catalog, contains no persistence or review integrations',()=>{
  const files=['language-lab-core-context.mjs','language-lab-core-context-ui.mjs','language-lab-core-context.html','content/language/core-context-v1.mjs'];
  for(const f of files)assert.doesNotMatch(source(f),/\b(?:localStorage|sessionStorage|indexedDB|firebase|setDoc|updateDoc|postMessage|KotobaQuestExternalReviewApi|sendBeacon)\b/i);
  assert.match(source('language-lab-core-context-ui.mjs'),/fetch\('\.\/index\.html',\{cache:'no-store',credentials:'omit'\}\)/);
  assert.match(source('language-lab.html'),/href="\.\/language-lab-core-context.html"/);
});
test('UI smoke: verified catalog, reveal learner draft, clear model on next, skip, end, restart',async()=>{
  const elements=new Map();
  class Element{
    constructor(){this.textContent='';this.value='';this.hidden=true;this.events=new Map();}
    addEventListener(event,fn){this.events.set(event,fn);}
    emit(event,e={preventDefault(){}}){this.events.get(event)?.(e);}
    focus(){}
  }
  const get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  const oldDoc=globalThis.document,oldFetch=globalThis.fetch;
  globalThis.document={getElementById:get};
  globalThis.fetch=async(path,options)=>{
    assert.equal(path,'./index.html');assert.equal(options.credentials,'omit');
    return {ok:true,text:async()=>source('index.html')};
  };
  try{
    await import('../language-lab-core-context-ui.mjs?smoke');
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(get('context-panel').hidden,false);
    assert.equal(get('context-progress').textContent,'1 / 16');
    assert.equal(get('context-word').textContent,'');
    assert.equal(get('context-solution').hidden,true);
    let prevented=false;
    get('context-answer').emit('keydown',{key:'Enter',isComposing:true,preventDefault(){prevented=true;}});
    assert(prevented);
    get('context-answer').value='練習して';
    get('context-form').emit('submit');
    assert.equal(get('context-own').textContent,'練習して');
    assert.equal(get('context-example').textContent,'先生にピアノを習っています。');
    assert.equal(get('context-solution').hidden,false);
    get('context-next').emit('click');assert.equal(get('context-example').textContent,'');assert.equal(get('context-answer').value,'');
    get('context-next').emit('click');get('context-end').emit('click');
    assert.equal(get('context-summary').textContent,'1 model answers viewed · 1 skipped · 14 not completed.');
    get('context-restart').emit('click');assert.equal(get('context-progress').textContent,'1 / 16');
    elements.clear();globalThis.fetch=async()=>({ok:false});
    await import('../language-lab-core-context-ui.mjs?failed');
    await new Promise(resolve=>setImmediate(resolve));
    assert.match(get('context-status').textContent,/could not be verified/);
    assert.equal(get('context-panel').hidden,true);
  }finally{
    globalThis.document=oldDoc;globalThis.fetch=oldFetch;
  }
});
