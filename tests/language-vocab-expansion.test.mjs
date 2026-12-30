import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expressions as original} from '../content/language/expressions-v1.mjs';
import {expressionsV2} from '../content/language/expressions-v2.mjs';
import {expressions} from '../content/language/expressions.mjs';
import {lexicalKey,parseCoreCatalog,matchCore,selectExpressions,setChoice,evaluateCloze} from '../language-lab.mjs';
import {planPractice,describeTask} from '../language-practice.mjs';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('32 editorial items augment, not replace, all 30 original object identities',()=>{
  assert.equal(expressionsV2.length,32);assert.equal(expressions.length,62);
  for(let i=0;i<original.length;i++)assert.equal(expressions[i],original[i]);
  assert.equal(new Set(expressions.map(c=>c.id)).size,62);
  assert.equal(new Set(expressions.map(c=>lexicalKey(c.word,c.reading))).size,62);
  for(const theme of ['Social','Daily life','Work & study','Travel'])assert.equal(expressionsV2.filter(c=>c.theme===theme).length,8);
  assert(expressionsV2.some(c=>c.track==='natural'));assert(expressionsV2.some(c=>c.track==='intermediate'));assert(expressionsV2.some(c=>c.track==='expressions'));
  for(const c of expressionsV2){
    assert(c.id.startsWith('kql-v2-'));assert.equal(c.frequency,null);assert.equal(c.source,'original-editorial-v2');
    assert(c.word&&c.reading&&c.meanings.length&&c.register&&c.collocation&&c.context&&c.translation&&c.transfer);
    assert.equal(c.cloze.split('___').length,2);assert.equal(c.cloze.replace('___',c.answer),c.example);
    assert.equal(evaluateCloze(c,c.answer),'target');assert.equal(evaluateCloze(c,'別の答え'),'compare');
  }
  assert.match(expressionsV2.find(c=>c.word==='進める').usage,/勧める/);
  assert.match(expressionsV2.find(c=>c.word==='見当がつかない').usage,/検討/);
});
test('read-only exact lexical audit of current actual Core pack, no positional match',()=>{
  const pack=parseCoreCatalog(source('index.html'));
  const exact=expressionsV2.map(c=>({word:c.word,...matchCore(c,pack)}));
  assert.deepEqual(Object.fromEntries(exact.filter(c=>c.status==='exact').map(c=>[c.word,c.ids[0]])),{
    '断る':'kc2k-1407','片付ける':'kc2k-0689','なんとなく':'kc2k-1978','進める':'kc2k-1404','乗り換える':'kc2k-0459'
  });
  assert.equal(exact.filter(c=>c.status==='no-exact-match').length,27);
  assert.equal(exact.filter(c=>c.status==='ambiguous').length,0);
});
test('new collection filter and theme work with reversible choices and the existing planner',()=>{
  const selected=selectExpressions({track:'new'});assert.deepEqual(selected,expressionsV2);
  assert.equal(selectExpressions({track:'recommended'}).length,58);
  const theme=selectExpressions({track:'new',theme:'Work & study'});assert.equal(theme.length,8);
  let choices=setChoice({},theme.at(-1).id,'priority');choices=setChoice(choices,theme[0].id,'excluded');
  const filtered=selectExpressions({track:'new',theme:'Work & study',choices});
  assert.equal(filtered[0],theme.at(-1));assert.equal(filtered.length,7);
  const session=planPractice(filtered,{length:8,choices,audio:true});assert.equal(session.tasks.length,7);
  for(const task of session.tasks)assert(describeTask(task).answer);
  choices=setChoice(choices,theme[0].id,'normal');assert.equal(selectExpressions({track:'new',theme:'Work & study',choices}).length,8);
});
test('expanded data and aggregation are standalone original content with no storage or network APIs',()=>{
  for(const name of ['content/language/expressions-v2.mjs','content/language/expressions.mjs','language-lab.mjs','language-lab-ui.mjs','language-practice-ui.mjs']){
    assert.doesNotMatch(source(name),/\b(?:localStorage|sessionStorage|indexedDB|firebase|setDoc|updateDoc|postMessage|KotobaQuestExternalReviewApi)\b/i);
  }
  for(const name of ['content/language/expressions-v2.mjs','content/language/expressions.mjs'])assert.doesNotMatch(source(name),/\b(?:fetch|XMLHttpRequest)\b/i);
});
