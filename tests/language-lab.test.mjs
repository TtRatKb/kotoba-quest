import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expressions as expressionsV1} from '../content/language/expressions-v1.mjs';
import {expressions} from '../content/language/expressions.mjs';
import {lexicalKey,parseCoreCatalog,auditCatalog,matchCore,selectExpressions,setChoice,evaluateCloze} from '../language-lab.mjs';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const pack=parseCoreCatalog(source('index.html'));

test('actual embedded Core catalog inventory and identity are checked without evaluating app HTML',()=>{
  const audit=auditCatalog(pack);
  assert.deepEqual(audit,{total:2000,uniqueIds:2000,uniqueLexemes:2000,duplicateLexemes:[],missingContent:0,genericExamples:1968});
  assert.equal(matchCore(expressions.find(c=>c.id.endsWith('mania-u')),pack).ids[0],'kc2k-0390');
  assert.equal(matchCore(expressions.find(c=>c.id.endsWith('enryo-suru')),pack).status,'no-exact-match');
  assert.equal(matchCore(expressions[0],null).status,'unknown');
  assert.throws(()=>parseCoreCatalog('<script>evil()</script>'));
});
test('lexical matching has no index fallback, distinguishes readings and reports ambiguity',()=>{
  const candidate={word:'生',reading:'なま',coreIndex:0};
  const cards={entries:[{packEntryId:'a',word:'生',reading:'せい',coreIndex:0},{packEntryId:'b',word:'生',reading:'なま',coreIndex:9}]};
  assert.deepEqual(matchCore(candidate,cards),{status:'exact',ids:['b']});
  assert.equal(matchCore({...candidate,reading:'いき'},cards).status,'no-exact-match');
  assert.equal(matchCore(candidate,{entries:[...cards.entries,{...cards.entries[1],packEntryId:'c'}]}).status,'ambiguous');
  assert.notEqual(lexicalKey('生','せい'),lexicalKey('生','なま'));
});
test('original collection is complete, unique, atomically paired and no fabricated frequency data',()=>{
  assert.equal(expressionsV1.length,30);assert.equal(expressions.length,62);
  assert.equal(new Set(expressions.map(c=>c.id)).size,expressions.length);
  assert.equal(new Set(expressions.map(c=>lexicalKey(c.word,c.reading))).size,expressions.length);
  for(const c of expressionsV1){
    assert(c.id.startsWith('kql-v1-'));
    assert.equal(c.source,'original-editorial-v1');assert.equal(c.frequency,null);
    assert(c.word&&c.reading&&c.meanings.length&&c.register&&c.collocation&&c.context&&c.translation&&c.transfer);
    assert.equal(c.cloze.split('___').length,2);
    assert.equal(c.cloze.replace('___',c.answer),c.example);
    assert.equal(evaluateCloze(c,c.answer),'target');
    assert.equal(evaluateCloze(c,'別の答え'),'compare');
    assert.equal(evaluateCloze(c,' '),'empty');
  }
});
test('recommended path omits optional foundation, selections are reversible and never mutate cards',()=>{
  const prior=JSON.stringify(expressions);
  let choices=Object.freeze({});
  const recommended=selectExpressions({choices});
  assert.equal(recommended.length,58);
  assert(recommended.every(c=>c.track!=='foundation'));
  const last=recommended.at(-1);
  choices=setChoice(choices,last.id,'priority');
  assert.equal(selectExpressions({choices})[0].id,last.id);
  choices=setChoice(choices,last.id,'excluded');
  assert(!selectExpressions({choices}).some(c=>c.id===last.id));
  choices=setChoice(choices,last.id,'normal');
  assert(selectExpressions({choices}).some(c=>c.id===last.id));
  assert.equal(selectExpressions({track:'foundation'}).length,4);
  assert(selectExpressions({theme:'Travel'}).every(c=>c.theme==='Travel'));
  assert.equal(JSON.stringify(expressions),prior);
});
test('standalone route does not reference storage, fetch saves, auth, bridge, or SRS commits',()=>{
  for(const file of ['language-lab.html','language-lab.mjs','language-lab-ui.mjs','content/language/expressions-v1.mjs']){
    const text=source(file);
    assert.doesNotMatch(text,/\b(?:localStorage|sessionStorage|indexedDB|firebase|setDoc|updateDoc|postMessage|KotobaQuestExternalReviewApi)\b/i);
  }
  assert.match(source('language-lab-ui.mjs'),/fetch\('\.\/index\.html'/);
  assert.match(source('daily.html'),/href="\.\/language-lab\.html"/);
});
test('UI workflow smoke using synthetic DOM, only static catalog fetched',async()=>{
  class Element{
    constructor(){this.value='';this.hidden=false;this.children=[];this.handlers={};this.textContent='';}
    setAttribute(){} addEventListener(name,fn){this.handlers[name]=fn;}
    replaceChildren(...children){this.children=children;}
    trigger(name){this.handlers[name]?.({preventDefault(){}});}
  }
  const elements=new Map([...source('language-lab.html').matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Element()]));
  const get=id=>elements.get(id);
  get('track').value='recommended';get('theme').value='all';
  const originalFetch=globalThis.fetch;
  globalThis.document={getElementById:get,createElement:()=>new Element()};
  globalThis.fetch=async url=>{assert.equal(url,'./index.html');return {ok:true,text:async()=>source('index.html')};};
  try{
    await import('../language-lab-ui.mjs');
    assert.equal(get('queue-count').textContent,'58 expressions available');
    assert.equal(get('solution').hidden,true);
    assert(!get('items').children[0].textContent.includes('遠慮する'));
    get('answer').value='遠慮し';get('answer-form').trigger('submit');
    assert.equal(get('solution').hidden,false);assert.match(get('result').textContent,/matched/);
    get('skip').trigger('click');assert.equal(get('queue-count').textContent,'57 expressions available');
    get('excluded').children[0].trigger('click');assert.equal(get('queue-count').textContent,'58 expressions available');
    get('track').value='new';get('track').trigger('change');assert.equal(get('queue-count').textContent,'32 expressions available');assert.equal(get('usage').hidden,false);
    get('track').value='foundation';get('track').trigger('change');assert.equal(get('queue-count').textContent,'4 expressions available');
    const before=get('cloze').textContent;get('next').trigger('click');assert.notEqual(get('cloze').textContent,before);
    get('priority').trigger('click');assert.equal(get('priority').textContent,'Remove priority');
    get('reset-choices').trigger('click');assert.equal(get('priority').textContent,'Prioritize');
  }finally{delete globalThis.document;globalThis.fetch=originalFetch;}
});
